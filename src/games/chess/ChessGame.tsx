import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chess, type Move, type Square } from 'chess.js';

import { ChessBoard, PieceIcon } from './ChessBoard';
import { type ChessResult, type Color, START_FEN, boardResult, checkedKingSquare, movesFrom, other } from './rules';
import { type Difficulty, type SimpleMove, chooseChessMove, evaluateForSideToMove } from './search';
import type { GameProps } from '../registry';
import { Button, PlayerCard, ScoreRow, Screen, Segmented, useBackHandler } from '../../ui/components';
import { useTheme } from '../../ui/theme';

interface Settings {
  opponent: 'ai' | 'human';
  difficulty: Difficulty;
  /** Màu quân của bạn ở ván đầu (chơi với máy). Hai người chơi thì Người 1 cầm Trắng ở ván đầu. */
  firstColor: Color;
}

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstColor: 'w' };

const COLOR_NAME: Record<Color, string> = { w: 'Trắng', b: 'Đen' };

export function ChessGame({ onExit }: GameProps) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [playing, setPlaying] = useState(false);
  if (playing) return <ChessPlay settings={settings} onBack={() => setPlaying(false)} />;
  return <ChessSetup settings={settings} onChange={setSettings} onStart={() => setPlaying(true)} onBack={onExit} />;
}

// ───────────────────────────── Thiết lập ván ─────────────────────────────

function ChessSetup({
  settings,
  onChange,
  onStart,
  onBack,
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const t = useTheme();
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...settings, [k]: v });
  useBackHandler(
    useCallback(() => {
      onBack();
      return true;
    }, [onBack]),
  );
  return (
    <Screen title="Cờ vua" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.setup}>
        <Segmented
          label="Đối thủ"
          value={settings.opponent}
          onChange={(v) => set('opponent', v)}
          options={[
            { value: 'ai', label: 'Chơi với máy' },
            { value: 'human', label: '2 người' },
          ]}
        />
        {settings.opponent === 'ai' ? (
          <>
            <Segmented
              label="Độ khó"
              value={settings.difficulty}
              onChange={(v) => set('difficulty', v)}
              options={[
                { value: 'easy', label: 'Dễ' },
                { value: 'medium', label: 'Trung bình' },
                { value: 'hard', label: 'Khó' },
              ]}
            />
            <Segmented
              label="Ván đầu bạn cầm"
              value={settings.firstColor}
              onChange={(v) => set('firstColor', v)}
              options={[
                { value: 'w', label: 'Trắng (đi trước)' },
                { value: 'b', label: 'Đen' },
              ]}
            />
          </>
        ) : null}
        <View style={[styles.rules, { backgroundColor: t.surfaceAlt }]}>
          <Text style={[styles.rulesText, { color: t.textMuted }]}>
            Luật FIDE. Tự động xử hòa khi hết nước đi (pat), không đủ quân để chiếu hết, lặp lại thế cờ 3 lần,
            hoặc 50 nước không ăn quân và không đi Tốt. Hai bên đổi màu quân sau mỗi ván.
          </Text>
        </View>
        <Button label="Bắt đầu" variant="primary" onPress={onStart} />
      </ScrollView>
    </Screen>
  );
}

// ───────────────────────────── Chơi ─────────────────────────────

interface Score {
  a: number;
  b: number;
  draws: number;
}

function addResult(score: Score, result: ChessResult | null, colorOfA: Color): Score {
  if (!result) return score;
  if (result.kind === 'draw') return { ...score, draws: score.draws + 1 };
  return result.winner === colorOfA ? { ...score, a: score.a + 1 } : { ...score, b: score.b + 1 };
}

const toSimple = (m: Move): SimpleMove => ({
  from: m.from,
  to: m.to,
  ...(m.promotion ? { promotion: m.promotion as SimpleMove['promotion'] } : {}),
});

function ChessPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const t = useTheme();
  const vsAI = settings.opponent === 'ai';
  const nameA = vsAI ? 'Bạn' : 'Người 1';
  const nameB = vsAI ? 'Máy' : 'Người 2';

  // Ván cờ (chess.js) là đối tượng thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại.
  const chessRef = useRef(new Chess());
  const chess = chessRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  /** Kết quả không đến từ bàn cờ: xin thua, thỏa thuận hòa. */
  const [manualResult, setManualResult] = useState<ChessResult | null>(null);
  const [colorOfA, setColorOfA] = useState<Color>(vsAI ? settings.firstColor : 'w');
  const [committed, setCommitted] = useState<Score>({ a: 0, b: 0, draws: 0 });
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [boardWidth, setBoardWidth] = useState(0);

  const history = useMemo(() => chess.history({ verbose: true }), [chess, version]);
  const result = useMemo(() => manualResult ?? boardResult(chess), [chess, version, manualResult]);
  const turn = chess.turn();
  const aiColor = vsAI ? other(colorOfA) : null;
  const thinking = !result && turn === aiColor;
  const score = addResult(committed, result, colorOfA);
  const nameOf = (c: Color) => (c === colorOfA ? nameA : nameB);

  // Máy đi.
  useEffect(() => {
    if (!thinking) return;
    const id = setTimeout(() => {
      const m = chooseChessMove({ startFen: START_FEN, moves: history.map(toSimple) }, settings.difficulty);
      if (m) {
        chess.move(m);
        bump();
      }
    }, 120);
    return () => clearTimeout(id);
  }, [thinking, history, chess, settings.difficulty]);

  const targets = useMemo(() => {
    const map = new Map<Square, boolean>();
    if (selected) for (const m of movesFrom(chess, selected)) map.set(m.to, !!m.captured);
    return map;
  }, [chess, selected, version]);

  const doMove = (from: Square, to: Square, promo?: string) => {
    chess.move({ from, to, promotion: promo });
    setSelected(null);
    setPromotion(null);
    bump();
  };

  const onSquare = useCallback(
    (sq: Square) => {
      if (result || thinking) return;
      const piece = chess.get(sq);
      const mine = piece && piece.color === turn;
      if (selected) {
        const moves = movesFrom(chess, selected);
        let candidates = moves.filter((m) => m.to === sq);
        // Nhập thành bằng cách chạm Vua rồi chạm Xe của mình.
        if (!candidates.length && mine && piece.type === 'r' && chess.get(selected)?.type === 'k') {
          const flag = sq[0] === 'h' ? 'k' : sq[0] === 'a' ? 'q' : '';
          candidates = flag ? moves.filter((m) => m.flags.includes(flag)) : [];
        }
        if (candidates.length) {
          const c = candidates[0];
          if (c.promotion) setPromotion({ from: c.from, to: c.to });
          else doMove(c.from, c.to);
          return;
        }
        setSelected(mine && sq !== selected ? sq : null);
        return;
      }
      if (mine) setSelected(sq);
    },
    [chess, result, thinking, selected, turn, version],
  );

  // Đi lại: chơi với máy thì lùi về lượt của bạn (thường là 2 nước), 2 người thì lùi 1 nước.
  const undoCount = (() => {
    if (manualResult) return 0;
    if (!vsAI) return history.length ? 1 : 0;
    if (thinking) return 0;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].color === colorOfA) return history.length - i;
    }
    return 0;
  })();

  const doUndo = () => {
    for (let i = 0; i < undoCount; i++) chess.undo();
    setSelected(null);
    bump();
  };

  const nextGame = () => {
    setCommitted(score);
    setColorOfA(other(colorOfA));
    chessRef.current = new Chess();
    setManualResult(null);
    setSelected(null);
    bump();
  };

  const confirmResign = () => {
    const loser = vsAI ? colorOfA : turn;
    Alert.alert(
      'Xin thua?',
      vsAI ? 'Bạn chịu thua ván này.' : `${nameOf(loser)} (${COLOR_NAME[loser]}) chịu thua ván này.`,
      [
        { text: 'Không', style: 'cancel' },
        { text: 'Xin thua', style: 'destructive', onPress: () => setManualResult({ kind: 'resign', winner: other(loser) }) },
      ],
    );
  };

  // Chỉ được đề nghị hòa sau khi mỗi bên đã đi ít nhất 1 nước (FIDE 5.2.3).
  const canOfferDraw = !result && history.length >= 2 && !thinking;
  const offerDraw = () => {
    if (vsAI) {
      const s = evaluateForSideToMove({ startFen: START_FEN, moves: history.map(toSimple) });
      const aiScore = turn === aiColor ? s : -s;
      // Máy đồng ý khi thế cờ gần cân bằng hoặc máy đang bất lợi.
      if (aiScore <= 50) {
        Alert.alert('Máy đồng ý hòa', undefined, [{ text: 'OK' }]);
        setManualResult({ kind: 'draw', reason: 'agreed' });
      } else {
        Alert.alert('Máy từ chối hòa', 'Máy thấy mình đang có lợi thế.', [{ text: 'OK' }]);
      }
      return;
    }
    const offerer = turn;
    Alert.alert(
      'Đề nghị hòa',
      `${nameOf(offerer)} (${COLOR_NAME[offerer]}) đề nghị hòa. ${nameOf(other(offerer))} (${COLOR_NAME[other(offerer)]}) có đồng ý không?`,
      [
        { text: 'Từ chối', style: 'cancel' },
        { text: 'Đồng ý', onPress: () => setManualResult({ kind: 'draw', reason: 'agreed' }) },
      ],
    );
  };

  const inProgress = history.length > 0 && !result;
  const leave = useCallback(() => {
    if (!inProgress) {
      onBack();
      return true;
    }
    Alert.alert('Thoát ván đang chơi?', 'Ván này sẽ không được lưu.', [
      { text: 'Ở lại', style: 'cancel' },
      { text: 'Thoát', style: 'destructive', onPress: onBack },
    ]);
    return true;
  }, [inProgress, onBack]);
  useBackHandler(leave);

  const who = (c: Color) => (vsAI ? nameOf(c) : `${nameOf(c)} (${COLOR_NAME[c]})`);
  let status: string;
  if (result?.kind === 'checkmate') status = `Chiếu hết! ${who(result.winner)} thắng`;
  else if (result?.kind === 'resign') status = `${who(other(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else if (result?.kind === 'draw') {
    status = {
      stalemate: 'Hòa: hết nước đi (pat)',
      insufficient: 'Hòa: không đủ quân để chiếu hết',
      threefold: 'Hòa: lặp lại thế cờ 3 lần',
      fifty: 'Hòa: luật 50 nước',
      agreed: 'Hòa (thỏa thuận)',
    }[result.reason];
  } else if (thinking) status = 'Máy đang nghĩ…';
  else {
    status = vsAI ? `Lượt của bạn (${COLOR_NAME[turn]})` : `Lượt ${nameOf(turn)} (${COLOR_NAME[turn]})`;
    if (chess.isCheck()) status += ' · Chiếu!';
  }

  const last = history.length ? history[history.length - 1] : null;
  const orientation: Color = vsAI ? colorOfA : 'w';

  return (
    <Screen title="Cờ vua" onBack={leave}>
      <ScoreRow
        draws={score.draws}
        left={
          <PlayerCard
            name={nameA}
            icon={<PieceIcon code={`${colorOfA}K`} size={30} />}
            wins={score.a}
            active={!result && turn === colorOfA}
            accent={t.primary}
          />
        }
        right={
          <PlayerCard
            name={nameB}
            icon={<PieceIcon code={`${other(colorOfA)}K`} size={30} />}
            wins={score.b}
            active={!result && turn !== colorOfA}
            accent={t.primary}
          />
        }
      />

      <Text
        style={[styles.status, { color: result ? t.primary : t.text }, result && { fontWeight: '700' }]}
        accessibilityLiveRegion="polite"
      >
        {status}
      </Text>

      <View
        style={styles.boardArea}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setBoardWidth(Math.floor(Math.min(width - 16, height)));
        }}
      >
        {boardWidth > 0 ? (
          <ChessBoard
            board={chess.board()}
            orientation={orientation}
            width={boardWidth}
            selected={selected}
            targets={targets}
            lastMove={last ? { from: last.from, to: last.to } : null}
            checkSquare={checkedKingSquare(chess)}
            disabled={thinking || !!result}
            onSquare={onSquare}
          />
        ) : null}
      </View>

      <View style={styles.controls}>
        <Button label="Đi lại" onPress={doUndo} disabled={undoCount === 0} style={styles.flex} />
        {result ? (
          <Button label="Ván tiếp" variant="primary" onPress={nextGame} style={styles.flex} />
        ) : (
          <>
            <Button label="Hòa" onPress={offerDraw} disabled={!canOfferDraw} style={styles.flex} />
            <Button
              label="Xin thua"
              variant="danger"
              onPress={confirmResign}
              disabled={!inProgress || thinking}
              style={styles.flex}
            />
          </>
        )}
      </View>

      <PromotionPicker
        visible={!!promotion}
        color={turn}
        onPick={(p) => promotion && doMove(promotion.from, promotion.to, p)}
        onCancel={() => setPromotion(null)}
      />
    </Screen>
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
  setup: { padding: 16, paddingTop: 4 },
  rules: { borderRadius: 12, padding: 14, marginBottom: 20 },
  rulesText: { fontSize: 14, lineHeight: 20 },
  status: { textAlign: 'center', fontSize: 17, marginTop: 14, marginBottom: 6, paddingHorizontal: 16 },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  controls: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  picker: { borderRadius: 16, padding: 16, gap: 12 },
  pickerTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  pickerRow: { flexDirection: 'row', gap: 10 },
  pickerItem: { alignItems: 'center', borderRadius: 12, padding: 8, width: 72 },
  pickerLabel: { fontSize: 13, marginTop: 2 },
});
