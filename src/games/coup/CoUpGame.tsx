// Cờ úp (docs/luat-co-up.md): dùng chung engine, AI và bàn cờ với cờ tướng.
import { useCallback, useMemo, useReducer, useRef, useState } from 'react';
import { View } from 'react-native';

import {
  type Difficulty,
  type Side,
  ADVISOR,
  CANNON,
  ELEPHANT,
  KING,
  KNIGHT,
  PAWN,
  PIECE_NAME,
  ROOK,
  boardResult,
  chooseMove,
  colorOf,
  dealFromSeed,
  evaluateForSideToMove,
  moveCaptureReveal,
  moveFrom,
  moveReveal,
  moveTo,
  notation,
  otherSide,
  positionFromMoves,
  revealMove,
  sideOf,
  thinkTimeLimit,
  upStartPosition,
} from '../xiangqi/engine';
import { XiangqiBoard, XiangqiPiece, pieceCode } from '../xiangqi/XiangqiBoard';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';

/** Hai người chơi thì Người 1 cầm Đỏ ở ván đầu. */
type Settings = MatchSettings<Side>;

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstSide: 'r', clock: null };
const SIDE_NAME: Record<Side, string> = { r: 'Đỏ', b: 'Đen' };

const RULES =
  'Hai Tướng đặt ngửa, 15 quân còn lại của mỗi bên được xáo trộn rồi úp ở các vị trí xuất phát. Quân úp đi theo quân cờ tướng ở vị trí đó, đi xong thì lật ngửa và từ nước sau đi theo quân thật. Sĩ, Tượng đã lật đi khắp bàn. Còn lại giống cờ tướng: hết nước đi là thua, chiếu mãi bị xử thua. Đi lại rồi đi lại nước cũ thì vẫn lật ra quân cũ.';

/** Chiều cao mỗi khay quân bị ăn, tính theo cạnh ô bàn cờ. */
const TRAY = 0.72;
/** Thứ tự quân trong khay: quân mạnh trước. */
const TRAY_ORDER = [ROOK, CANNON, KNIGHT, ELEPHANT, ADVISOR, PAWN];

// Các hàm chạy ở luồng AI (xem shared/aiWorker.ts). Máy chỉ nhận các nước đã đi, kèm những quân đã lật
// (thông tin công khai); cách xáo quân úp chỉ nằm ở luồng giao diện nên máy không biết quân úp là gì.
function aiChooseWorklet(moves: number[], difficulty: Difficulty, timeMs: number | undefined) {
  'worklet';
  return chooseMove(positionFromMoves(moves, true), difficulty, Math.random, timeMs);
}
/** Gợi ý: AI mức Khó, không nhiễu, trong `timeMs` (docs/goi-y.md). */
function aiHintWorklet(moves: number[], timeMs: number) {
  'worklet';
  return chooseMove(positionFromMoves(moves, true), 'hard', Math.random, timeMs);
}
function aiEvaluateWorklet(moves: number[]) {
  'worklet';
  return evaluateForSideToMove(positionFromMoves(moves, true));
}

/** Hạt xáo quân mới cho mỗi ván. */
const newDeal = () => dealFromSeed(Math.floor(Math.random() * 2 ** 31));

export function CoUpGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Cờ úp"
          sideOptions={[
            { value: 'r', label: 'Đỏ (đi trước)' },
            { value: 'b', label: 'Đen' },
          ]}
          rules={RULES}
        />
      )}
      play={(settings, onBack) => <CoUpPlay settings={settings} onBack={onBack} />}
    />
  );
}

function CoUpPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  // Thế cờ thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại.
  const posRef = useRef(upStartPosition());
  const pos = posRef.current;
  /** Loại thật của các quân úp, xáo một lần đầu ván (mục 5). Máy không được đọc. */
  const dealRef = useRef<Int8Array>(newDeal());
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  /** Các nước đã đi (kèm quân lật ra) và ký hiệu của chúng. */
  const movesRef = useRef<Array<{ move: number; text: string }>>([]);
  const [selected, setSelected] = useState<number | null>(null);
  /** Quân vừa lật (để chạy hoạt ảnh lật); null khi đi lại hoặc ván mới. */
  const [flip, setFlip] = useState<{ square: number; key: number } | null>(null);

  const moves = movesRef.current;
  const legal = useMemo(() => pos.legalMoves(), [pos, version]);
  const boardRes = useMemo(() => boardResult(pos), [pos, version]);
  const cells = useMemo(() => pos.b.slice(), [pos, version]);
  const captured = useMemo(() => pos.capturedPieces(), [pos, version]);

  /** Đi nước `raw` (chưa kèm quân lật): lật quân theo cách xáo của ván. */
  const doMove = useCallback(
    (raw: number) => {
      const mv = revealMove(pos, raw, dealRef.current);
      const text = notation(pos, mv);
      pos.make(mv);
      movesRef.current.push({ move: mv, text });
      setSelected(null);
      if (moveReveal(mv)) setFlip({ square: moveTo(mv), key: movesRef.current.length });
      bump();
    },
    [pos],
  );

  const m = useMatch({
    settings,
    firstMover: 'r' as Side,
    other: otherSide,
    sideName: (s) => SIDE_NAME[s],
    turn: sideOf(pos.side),
    moveCount: moves.length,
    // Nước thứ i (đếm từ 0) do Đỏ đi nếu i chẵn.
    moverOf: (i) => (i % 2 === 0 ? 'r' : 'b'),
    boardResult: boardRes,
    undo: (n) => {
      for (let i = 0; i < n; i++) {
        posRef.current.unmake();
        movesRef.current.pop();
      }
      setSelected(null);
      setFlip(null);
      bump();
    },
    reset: () => {
      posRef.current = upStartPosition();
      dealRef.current = newDeal();
      movesRef.current = [];
      setSelected(null);
      setFlip(null);
      bump();
    },
    aiMove: async (isCancelled, timeMs) => {
      const mv = await runInBackground(aiChooseWorklet, moves.map((x) => x.move), settings.difficulty, timeMs);
      if (isCancelled()) return;
      // Nước máy chọn không kèm quân lật: so với danh sách nước hợp lệ rồi mới đi.
      if (legal.includes(mv)) doMove(mv);
      else if (legal.length) {
        // Không xảy ra nếu AI đúng; vẫn đi một nước hợp lệ để ván không treo ở "Máy đang nghĩ…".
        console.warn('[AI] Nước máy chọn không hợp lệ:', mv);
        doMove(legal[0]);
      }
    },
    // Chờ hoạt ảnh lật quân của người chơi xong rồi máy mới đi.
    aiDelayMs: 350,
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    // Hết giờ nhưng bên kia chỉ còn Tướng (cờ úp: mọi quân khác đều có thể chiếu bí): hòa.
    drawOnTimeout: (winner) => !pos.hasAttackers(colorOf(winner)),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, moves.map((x) => x.move)),
    minMovesForDraw: 2,
    aiHint: async (timeMs) => {
      const mv = await runInBackground(aiHintWorklet, moves.map((x) => x.move), timeMs);
      return mv >= 0 ? { from: moveFrom(mv), to: moveTo(mv) } : null;
    },
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });
  const { result, thinking, turn, canMove } = m;
  // Quân đang chọn chỉ hiện khi người chơi đang được đi (xin thua, hết giờ, hòa thì bỏ chọn).
  const sel = canMove ? selected : null;

  const targets = useMemo(() => {
    const map = new Map<number, boolean>();
    if (sel !== null) {
      for (const mv of legal) if (moveFrom(mv) === sel) map.set(moveTo(mv), pos.b[moveTo(mv)] !== 0);
    }
    return map;
  }, [legal, sel, pos, version]);

  const onSquare = useCallback(
    (i: number) => {
      if (!canMove) return;
      const pc = pos.b[i];
      const mine = pc !== 0 && sideOf(pc & 8) === turn;
      if (sel !== null) {
        const mv = legal.find((x) => moveFrom(x) === sel && moveTo(x) === i);
        if (mv !== undefined) {
          doMove(mv);
          return;
        }
        setSelected(mine && i !== sel ? i : null);
        return;
      }
      if (mine) setSelected(i);
    },
    [canMove, pos, turn, sel, legal, doMove],
  );

  const who = m.who;
  const inCheck = pos.inCheck();
  let status: string;
  if (!result) {
    if (thinking) status = 'Máy đang nghĩ…';
    else status = m.vsAI ? `Lượt của bạn (${SIDE_NAME[turn]})` : `Lượt ${who(turn)}`;
    if (inCheck && !thinking) status += ' · Chiếu tướng!';
  } else if (result.kind === 'checkmate') status = `Chiếu hết! ${who(result.winner)} thắng`;
  else if (result.kind === 'stalemate') status = `${who(otherSide(result.winner))} hết nước đi. ${who(result.winner)} thắng`;
  else if (result.kind === 'perpetual') status = `${who(otherSide(result.winner))} chiếu mãi bị xử thua`;
  else if (result.kind === 'resign') status = `${who(otherSide(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else if (result.kind === 'timeout') status = `${who(otherSide(result.winner))} hết giờ. ${who(result.winner)} thắng`;
  else {
    status = {
      repetition: 'Hòa: lặp nước',
      'no-attackers': 'Hòa: hai bên chỉ còn Tướng',
      fifty: 'Hòa: 50 nước không ăn quân',
      agreed: 'Hòa (thỏa thuận)',
      timeout: 'Hòa: hết giờ, nhưng đối phương chỉ còn Tướng',
    }[result.reason];
  }

  const last = moves.length ? moves[moves.length - 1] : null;
  const lastBy: Side = moves.length % 2 === 1 ? 'r' : 'b';
  let sub = 'Quân úp đi như quân cờ tướng ở vị trí đó';
  if (last) {
    const eaten = moveCaptureReveal(last.move);
    sub = `Nước vừa đi: ${SIDE_NAME[lastBy]} ${last.text}${eaten ? `, ăn ${PIECE_NAME[eaten]}` : ''}`;
  }
  const orientation: Side = m.vsAI ? m.sideOfA : 'r';
  const kingSquare = pos.kings[pos.side ? 1 : 0];
  /** Quân bên `side` đã ăn được (quân của đối phương). */
  const capturedBy = (side: Side) => captured.filter((pc) => sideOf(pc & 8) !== side);

  return (
    <PlayLayout
      title="Cờ úp"
      match={m}
      renderIcon={(s) => <XiangqiPiece code={`${s}K`} size={32} />}
      status={status}
      statusSub={sub}
      // Bàn cao 10 ô, rộng 9 ô, thêm hai khay quân bị ăn ở trên và dưới.
      boardRatio={(10 + 2 * TRAY) / 9}
      boardPaddingVertical={4}
      renderBoard={(width) => {
        const cell = Math.floor(width / 9);
        const trayH = Math.round(cell * TRAY);
        const top = otherSide(orientation);
        return (
          <View>
            <CapturedTray pieces={capturedBy(top)} width={cell * 9} height={trayH} owner={who(top)} />
            <XiangqiBoard
              cells={cells}
              orientation={orientation}
              width={width}
              selected={sel}
              targets={targets}
              lastMove={last ? { from: moveFrom(last.move), to: moveTo(last.move) } : null}
              checkSquare={inCheck && (pos.b[kingSquare] & 7) === KING ? kingSquare : null}
              hintMove={m.hint}
              flip={flip}
              disabled={!canMove}
              onSquare={onSquare}
            />
            <CapturedTray pieces={capturedBy(orientation)} width={cell * 9} height={trayH} owner={who(orientation)} />
          </View>
        );
      }}
    />
  );
}

/** Khay quân bị ăn của một bên (mục 4, 7): quân úp bị ăn hiện mặt thật. */
function CapturedTray({ pieces, width, height, owner }: { pieces: number[]; width: number; height: number; owner: string }) {
  const size = Math.round(height * 0.86);
  const sorted = [...pieces].sort((a, b) => TRAY_ORDER.indexOf(a & 7) - TRAY_ORDER.indexOf(b & 7));
  const pad = 4;
  // Đủ chỗ thì xếp sát nhau, không thì chồng lên nhau một chút.
  const step = sorted.length > 1 ? Math.min(size + 2, (width - 2 * pad - size) / (sorted.length - 1)) : 0;
  const names = sorted.map((pc) => PIECE_NAME[pc & 7]).join(', ');
  return (
    <View
      style={{ width, height }}
      accessible
      accessibilityLabel={sorted.length ? `${owner} đã ăn: ${names}` : `${owner} chưa ăn quân nào`}
    >
      {sorted.map((pc, i) => (
        <View key={i} style={{ position: 'absolute', left: pad + i * step, top: (height - size) / 2 }}>
          <XiangqiPiece code={pieceCode(pc)} size={size} />
        </View>
      ))}
    </View>
  );
}

/** Biểu tượng ở menu: một quân úp và một quân đã lật. */
export function CoUpIcon({ size }: { size: number }) {
  const s = Math.round(size * 0.68);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: 'absolute', left: 0, top: 0 }}>
        <XiangqiPiece code="bBack" size={s} />
      </View>
      <View style={{ position: 'absolute', right: 0, bottom: 0 }}>
        <XiangqiPiece code="rC" size={s} />
      </View>
    </View>
  );
}
