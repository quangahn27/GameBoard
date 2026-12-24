import { useCallback, useMemo, useReducer, useRef, useState } from 'react';

import {
  type Difficulty,
  type Side,
  A,
  Position,
  QUIET_LIMIT,
  chooseMove,
  colorOf,
  evaluateForSideToMove,
  moveFrom,
  moveTo,
  otherSide,
  positionFromMoves,
  resultOf,
  sideOf,
  thinkTimeLimit,
} from './engine';
import { CoGanhBoard, GanhPiece } from './CoGanhBoard';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { CountIcon } from '../shared/CountIcon';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';
import { useTheme } from '../../ui/theme';

type Settings = MatchSettings<Side>;

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstSide: 'a', clock: null };
const SIDE_NAME: Record<Side, string> = { a: 'Đỏ', b: 'Xanh' };

const RULES =
  'Mỗi lượt đi 1 quân 1 bước theo đường kẻ tới điểm trống kề bên. Đi vào giữa hai quân đối phương trên cùng một đường thẳng thì gánh: hai quân đó đổi sang màu mình. Làm đối phương hết nước đi (vây) thì toàn bộ quân đối phương đổi màu. Bên nào hết quân thì thua. Lặp thế cờ 3 lần hoặc 60 nước liền không có quân đổi màu thì hòa. Hai bên đổi lượt đi trước sau mỗi ván.';

// Các hàm chạy ở luồng AI (xem shared/aiWorker.ts). Thế cờ được dựng lại từ danh sách nước đi.
function aiChooseWorklet(moves: number[], difficulty: Difficulty, timeMs: number | undefined) {
  'worklet';
  return chooseMove(positionFromMoves(moves), difficulty, Math.random, timeMs);
}
/** Gợi ý: AI mức Khó, trong `timeMs` (docs/goi-y.md). */
function aiHintWorklet(moves: number[], timeMs: number) {
  'worklet';
  return chooseMove(positionFromMoves(moves), 'hard', Math.random, timeMs);
}
function aiEvaluateWorklet(moves: number[]) {
  'worklet';
  return evaluateForSideToMove(positionFromMoves(moves));
}

export function CoGanhGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Cờ gánh"
          sideOptions={[
            { value: 'a', label: 'Đỏ (đi trước)' },
            { value: 'b', label: 'Xanh (đi sau)' },
          ]}
          rules={RULES}
        />
      )}
      play={(settings, onBack) => <CoGanhPlay settings={settings} onBack={onBack} />}
    />
  );
}

const DRAW_TEXT = {
  repetition: 'Hòa: lặp thế cờ 3 lần',
  quiet: `Hòa: ${QUIET_LIMIT} nước không có quân đổi màu`,
  agreed: 'Hòa (thỏa thuận)',
  timeout: 'Hòa',
} as const;

function CoGanhPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const t = useTheme();
  // Thế cờ thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại.
  const posRef = useRef(new Position());
  const pos = posRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const movesRef = useRef<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  /** Số nước tại lúc vừa đi (để chạy hoạt ảnh lật quân); null sau khi đi lại / ván mới. */
  const [flipKey, setFlipKey] = useState<number | null>(null);

  const moves = movesRef.current;
  const legal = useMemo(() => pos.generate(), [pos, version]);
  const boardRes = useMemo(() => resultOf(pos), [pos, version]);
  const cells = useMemo(() => pos.b.slice(), [pos, version]);
  const flips = useMemo(() => pos.lastFlips(), [pos, version]);

  const doMove = useCallback(
    (mv: number) => {
      pos.make(mv);
      movesRef.current.push(mv);
      setSelected(null);
      setFlipKey(movesRef.current.length);
      bump();
    },
    [pos],
  );

  const m = useMatch({
    settings,
    firstMover: 'a' as Side,
    other: otherSide,
    sideName: (s) => SIDE_NAME[s],
    turn: sideOf(pos.side),
    moveCount: moves.length,
    // Lượt luôn đổi sau mỗi nước, Đỏ đi nước đầu.
    moverOf: (i) => (i % 2 === 0 ? 'a' : 'b'),
    boardResult: boardRes,
    undo: (n) => {
      for (let i = 0; i < n; i++) {
        posRef.current.unmake();
        movesRef.current.pop();
      }
      setSelected(null);
      setFlipKey(null);
      bump();
    },
    reset: () => {
      posRef.current = new Position();
      movesRef.current = [];
      setSelected(null);
      setFlipKey(null);
      bump();
    },
    aiMove: async (isCancelled, timeMs) => {
      const mv = await runInBackground(aiChooseWorklet, moves.slice(), settings.difficulty, timeMs);
      if (mv >= 0 && !isCancelled()) doMove(mv);
    },
    // Chờ hoạt ảnh lật quân của nước vừa đi chạy xong.
    aiDelayMs: 300,
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, moves.slice()),
    minMovesForDraw: 2,
    aiHint: async (timeMs) => {
      const mv = await runInBackground(aiHintWorklet, moves.slice(), timeMs);
      return mv >= 0 ? { from: moveFrom(mv), to: moveTo(mv) } : null;
    },
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });
  const { result, thinking, turn, who, canMove } = m;
  // Quân đang chọn chỉ hiện khi người chơi đang được đi (xin thua, hết giờ, hòa thì bỏ chọn).
  const sel = canMove ? selected : null;

  const targets = useMemo(() => {
    const map = new Map<number, number>();
    if (sel !== null) {
      for (const mv of legal) if (moveFrom(mv) === sel) map.set(moveTo(mv), pos.gainAt(moveTo(mv), pos.side));
    }
    return map;
  }, [legal, sel, pos, version]);

  const onPoint = useCallback(
    (i: number) => {
      if (!canMove) return;
      const mine = pos.b[i] === pos.side;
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
    [canMove, pos, sel, legal, doMove],
  );

  let status: string;
  if (!result) {
    if (thinking) status = 'Máy đang nghĩ…';
    else status = m.vsAI ? `Lượt của bạn (${SIDE_NAME[turn]})` : `Lượt ${who(turn)}`;
  } else if (result.kind === 'win') {
    const loser = otherSide(result.winner);
    status =
      result.reason === 'vay'
        ? `${who(loser)} bị vây, hết nước đi. ${who(result.winner)} thắng`
        : `${who(loser)} hết quân. ${who(result.winner)} thắng`;
  } else if (result.kind === 'resign') status = `${who(otherSide(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else if (result.kind === 'timeout') status = `${who(otherSide(result.winner))} hết giờ. ${who(result.winner)} thắng`;
  else status = DRAW_TEXT[result.reason];

  const last = moves.length ? moves[moves.length - 1] : null;
  const lastBy: Side = moves.length % 2 === 1 ? 'a' : 'b';
  let sub = ' ';
  if (result?.kind === 'win' && result.reason === 'vay') sub = 'Toàn bộ quân bên bị vây đổi màu';
  else if (!result) {
    if (last !== null && flips.length) sub = `${m.nameOf(lastBy)} vừa gánh ${flips.length} quân`;
    else if (pos.quiet >= QUIET_LIMIT - 20) sub = `Còn ${QUIET_LIMIT - pos.quiet} nước không có quân đổi màu thì hòa`;
    else if (!moves.length && canMove) sub = 'Chạm quân để chọn, chạm điểm sáng để đi';
  }

  const bottom = m.vsAI ? colorOf(m.sideOfA) : A;

  return (
    <PlayLayout
      title="Cờ gánh"
      match={m}
      renderIcon={(s) => (
        <CountIcon
          piece={<GanhPiece color={colorOf(s)} size={34} />}
          count={pos.counts[colorOf(s)]}
          textColor="#FFFFFF"
        />
      )}
      accent={(s) => (s === 'a' ? t.o : t.x)}
      status={status}
      statusSub={sub}
      renderBoard={(width) => (
        <CoGanhBoard
          cells={cells}
          bottom={bottom}
          width={width}
          selected={sel}
          targets={targets}
          lastMove={last !== null ? { from: moveFrom(last), to: moveTo(last) } : null}
          flips={flips}
          flipKey={flipKey}
          hintMove={m.hint}
          disabled={!canMove}
          onPoint={onPoint}
        />
      )}
    />
  );
}
