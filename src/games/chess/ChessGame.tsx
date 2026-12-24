import { useCallback, useMemo, useReducer, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Chess, type Move, type Square } from 'chess.js';

import { ChessBoard, PieceIcon } from './ChessBoard';
import { type Color, START_FEN, boardResult, checkedKingSquare, movesFrom, other } from './rules';
import { type AiInput, type Difficulty, type SimpleMove, chooseChessMove, evaluateForSideToMove, thinkTimeLimit } from './search';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';
import { useTheme } from '../../ui/theme';

/** Hai người chơi thì Người 1 cầm Trắng ở ván đầu. */
type Settings = MatchSettings<Color>;

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstSide: 'w', clock: null };

const COLOR_NAME: Record<Color, string> = { w: 'Trắng', b: 'Đen' };

const RULES =
  'Luật FIDE. Tự động xử hòa khi hết nước đi (pat), không đủ quân để chiếu hết, lặp lại thế cờ 3 lần, hoặc 50 nước không ăn quân và không đi Tốt. Hai bên đổi màu quân sau mỗi ván.';

export function ChessGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Cờ vua"
          sideOptions={[
            { value: 'w', label: 'Trắng (đi trước)' },
            { value: 'b', label: 'Đen' },
          ]}
          rules={RULES}
        />
      )}
      play={(settings, onBack) => <ChessPlay settings={settings} onBack={onBack} />}
    />
  );
}

// Các hàm chạy ở luồng AI (xem shared/aiWorker.ts).
function aiChooseWorklet(input: AiInput, difficulty: Difficulty, timeMs: number | undefined) {
  'worklet';
  return chooseChessMove(input, difficulty, Math.random, timeMs);
}
/** Gợi ý: AI mức Khó, không nhiễu, trong `timeMs` (docs/goi-y.md). */
function aiHintWorklet(input: AiInput, timeMs: number) {
  'worklet';
  return chooseChessMove(input, 'hard', Math.random, timeMs);
}
function aiEvaluateWorklet(input: AiInput) {
  'worklet';
  return evaluateForSideToMove(input);
}

const toSimple = (m: Move): SimpleMove => ({
  from: m.from,
  to: m.to,
  ...(m.promotion ? { promotion: m.promotion as SimpleMove['promotion'] } : {}),
});

function ChessPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  // Ván cờ (chess.js) là đối tượng thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại.
  const chessRef = useRef(new Chess());
  const chess = chessRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);

  const history = useMemo(() => chess.history({ verbose: true }), [chess, version]);
  const boardRes = useMemo(() => boardResult(chess), [chess, version]);
  const aiInput = () => ({ startFen: START_FEN, moves: history.map(toSimple) });

  const m = useMatch({
    settings,
    firstMover: 'w' as Color,
    other,
    sideName: (c) => COLOR_NAME[c],
    turn: chess.turn(),
    moveCount: history.length,
    moverOf: (i) => history[i].color,
    boardResult: boardRes,
    undo: (n) => {
      for (let i = 0; i < n; i++) chessRef.current.undo();
      setSelected(null);
      setPromotion(null);
      bump();
    },
    reset: () => {
      chessRef.current = new Chess();
      setSelected(null);
      setPromotion(null);
      bump();
    },
    aiMove: async (isCancelled, timeMs) => {
      const mv = await runInBackground(aiChooseWorklet, aiInput(), settings.difficulty, timeMs);
      if (mv && !isCancelled()) {
        chess.move(mv);
        bump();
      }
    },
    aiDelayMs: 120,
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, aiInput()),
    // Hết giờ nhưng bên kia chỉ còn Vua, hoặc trên bàn không đủ quân để chiếu hết: hòa (FIDE 6.9, đơn giản hóa).
    drawOnTimeout: (winner) =>
      chess.isInsufficientMaterial() ||
      chess.board().every((row) => row.every((p) => !p || p.color !== winner || p.type === 'k')),
    // Chỉ được đề nghị hòa sau khi mỗi bên đã đi ít nhất 1 nước (FIDE 5.2.3).
    minMovesForDraw: 2,
    aiHint: async (timeMs) => {
      const mv = await runInBackground(aiHintWorklet, aiInput(), timeMs);
      return mv ? { from: mv.from as Square, to: mv.to as Square } : null;
    },
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });
  const { result, thinking, turn, canMove } = m;
  // Quân đang chọn chỉ hiện khi người chơi đang được đi (xin thua, hết giờ, hòa thì bỏ chọn).
  const sel = canMove ? selected : null;

  const targets = useMemo(() => {
    const map = new Map<Square, boolean>();
    if (sel) for (const mv of movesFrom(chess, sel)) map.set(mv.to, !!mv.captured);
    return map;
  }, [chess, sel, version]);

  const doMove = (from: Square, to: Square, promo?: string) => {
    chess.move({ from, to, promotion: promo });
    setSelected(null);
    setPromotion(null);
    bump();
  };

  const onSquare = useCallback(
    (sq: Square) => {
      if (!canMove) return;
      const piece = chess.get(sq);
      const mine = piece && piece.color === turn;
      if (sel) {
        const moves = movesFrom(chess, sel);
        let candidates = moves.filter((mv) => mv.to === sq);
        // Nhập thành bằng cách chạm Vua rồi chạm Xe của mình.
        if (!candidates.length && mine && piece.type === 'r' && chess.get(sel)?.type === 'k') {
          const flag = sq[0] === 'h' ? 'k' : sq[0] === 'a' ? 'q' : '';
          candidates = flag ? moves.filter((mv) => mv.flags.includes(flag)) : [];
        }
        if (candidates.length) {
          const c = candidates[0];
          if (c.promotion) setPromotion({ from: c.from, to: c.to });
          else doMove(c.from, c.to);
          return;
        }
        setSelected(mine && sq !== sel ? sq : null);
        return;
      }
      if (mine) setSelected(sq);
    },
    [chess, canMove, sel, turn, version],
  );

  const who = m.who;
  let status: string;
  if (result?.kind === 'checkmate') status = `Chiếu hết! ${who(result.winner)} thắng`;
  else if (result?.kind === 'resign') status = `${who(other(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else if (result?.kind === 'timeout') status = `${who(other(result.winner))} hết giờ. ${who(result.winner)} thắng`;
  else if (result?.kind === 'draw') {
    status = {
      stalemate: 'Hòa: hết nước đi (pat)',
      insufficient: 'Hòa: không đủ quân để chiếu hết',
      threefold: 'Hòa: lặp lại thế cờ 3 lần',
      fifty: 'Hòa: luật 50 nước',
      agreed: 'Hòa (thỏa thuận)',
      timeout: 'Hòa: hết giờ, nhưng đối phương không đủ quân để chiếu hết',
    }[result.reason];
  } else if (thinking) status = 'Máy đang nghĩ…';
  else {
    status = m.vsAI ? `Lượt của bạn (${COLOR_NAME[turn]})` : `Lượt ${who(turn)}`;
    if (chess.isCheck()) status += ' · Chiếu!';
  }

  const last = history.length ? history[history.length - 1] : null;
  const orientation: Color = m.vsAI ? m.sideOfA : 'w';

  return (
    <PlayLayout
      title="Cờ vua"
      match={m}
      renderIcon={(c) => <PieceIcon code={`${c}K`} size={30} />}
      status={status}
      renderBoard={(width) => (
        <ChessBoard
          board={chess.board()}
          orientation={orientation}
          width={width}
          selected={sel}
          targets={targets}
          lastMove={last ? { from: last.from, to: last.to } : null}
          checkSquare={checkedKingSquare(chess)}
          hintMove={m.hint}
          disabled={!canMove}
          onSquare={onSquare}
        />
      )}
    >
      <PromotionPicker
        visible={!!promotion && canMove}
        color={turn}
        onPick={(p) => promotion && canMove && doMove(promotion.from, promotion.to, p)}
        onCancel={() => setPromotion(null)}
      />
    </PlayLayout>
  );
}

function PromotionPicker({
  visible,
  color,
  onPick,
  onCancel,
}: {
  visible: boolean;
  color: Color;
  onPick: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onCancel: () => void;
}) {
  const t = useTheme();
  const options = [
    { p: 'q', label: 'Hậu' },
    { p: 'r', label: 'Xe' },
    { p: 'b', label: 'Tượng' },
    { p: 'n', label: 'Mã' },
  ] as const;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <View style={[styles.picker, { backgroundColor: t.surface }]}>
          <Text style={[styles.pickerTitle, { color: t.text }]}>Phong cấp thành</Text>
          <View style={styles.pickerRow}>
            {options.map((o) => (
              <Pressable
                key={o.p}
                onPress={() => onPick(o.p)}
                accessibilityRole="button"
                accessibilityLabel={o.label}
                style={({ pressed }) => [
                  styles.pickerItem,
                  { backgroundColor: t.surfaceAlt },
                  pressed && { opacity: 0.6 },
                ]}
              >
                <PieceIcon code={color + o.p.toUpperCase()} size={52} />
                <Text style={[styles.pickerLabel, { color: t.textMuted }]}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  picker: { borderRadius: 16, padding: 16, gap: 12 },
  pickerTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  pickerRow: { flexDirection: 'row', gap: 10 },
  pickerItem: { alignItems: 'center', borderRadius: 12, padding: 8, width: 72 },
  pickerLabel: { fontSize: 13, marginTop: 2 },
});
