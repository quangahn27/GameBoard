import { useCallback, useMemo, useReducer, useRef, useState } from 'react';

import {
  type Difficulty,
  type Side,
  Position,
  chooseMove,
  colorOf,
  evaluateForSideToMove,
  otherSide,
  positionFromMoves,
  resultOf,
  sideOf,
  thinkTimeLimit,
} from './engine';
import { CoLatBoard, LatPiece, flipDuration } from './CoLatBoard';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { CountIcon } from '../shared/CountIcon';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';

type Settings = MatchSettings<Side>;

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstSide: 'black', clock: null };
const SIDE_NAME: Record<Side, string> = { black: 'Đen', white: 'Trắng' };

const RULES =
  'Mỗi lượt đặt 1 quân vào ô trống sao cho kẹp được ít nhất một dãy quân đối phương (ngang, dọc hoặc chéo) giữa quân vừa đặt và một quân của mình. Mọi quân bị kẹp ở mọi hướng đều bị lật sang màu mình. Không có ô nào đặt được thì bỏ lượt. Khi cả hai bên đều hết nước, bên nhiều quân hơn thắng. Đen đi trước; hai bên đổi màu sau mỗi ván.';

// Các hàm chạy ở luồng AI (xem shared/aiWorker.ts). Thế cờ được dựng lại từ danh sách ô đã đặt.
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

export function CoLatGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Cờ lật"
          sideOptions={[
            { value: 'black', label: 'Đen (đi trước)' },
            { value: 'white', label: 'Trắng (đi sau)' },
          ]}
          rules={RULES}
        />
      )}
      play={(settings, onBack) => <CoLatPlay settings={settings} onBack={onBack} />}
    />
  );
}

function CoLatPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  // Thế cờ thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại. Danh sách nước chỉ gồm các ô đã
  // đặt: lượt bỏ được engine tự xử lý (mục 2), nên một bên có thể đi nhiều nước liền.
  const posRef = useRef(new Position());
  const pos = posRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const movesRef = useRef<number[]>([]);
  /** Số nước lúc vừa đi (để chạy hoạt ảnh lật quân); null sau khi đi lại / ván mới. */
  const [flipKey, setFlipKey] = useState<number | null>(null);

  const moves = movesRef.current;
  const legal = useMemo(() => pos.generate(), [pos, version]);
  const boardRes = useMemo(() => resultOf(pos), [pos, version]);
  const cells = useMemo(() => pos.b.slice(), [pos, version]);
  const last = useMemo(() => pos.last(), [pos, version]);

  const doMove = useCallback(
    (s: number) => {
      pos.play(s);
      movesRef.current.push(s);
      setFlipKey(movesRef.current.length);
      bump();
    },
    [pos],
  );

  const m = useMatch({
    settings,
    firstMover: 'black' as Side,
    other: otherSide,
    sideName: (s) => SIDE_NAME[s],
    turn: sideOf(pos.side),
    moveCount: moves.length,
    moverOf: (i) => sideOf(posRef.current.stack[i].side),
    boardResult: boardRes,
    undo: (n) => {
      for (let i = 0; i < n; i++) {
        posRef.current.unmake();
        movesRef.current.pop();
      }
      setFlipKey(null);
      bump();
    },
    reset: () => {
      posRef.current = new Position();
      movesRef.current = [];
      setFlipKey(null);
      bump();
    },
    aiMove: async (isCancelled, timeMs) => {
      const s = await runInBackground(aiChooseWorklet, moves.slice(), settings.difficulty, timeMs);
      if (s >= 0 && !isCancelled()) doMove(s);
    },
    // Chờ hoạt ảnh lật quân của nước vừa đi chạy xong.
    aiDelayMs: 150 + (last && flipKey !== null ? flipDuration(last.move, last.flips) : 0),
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, moves.slice()),
    minMovesForDraw: 2,
    aiHint: async (timeMs) => {
      const s = await runInBackground(aiHintWorklet, moves.slice(), timeMs);
      return s >= 0 ? s : null;
    },
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });
  const { result, thinking, turn, who } = m;

  const onSquare = useCallback(
    (s: number) => {
      if (result || thinking) return;
      if (legal.includes(s)) doMove(s);
    },
    [result, thinking, legal, doMove],
  );

  let status: string;
  if (!result) {
    if (thinking) status = 'Máy đang nghĩ…';
    else status = m.vsAI ? `Lượt của bạn (${SIDE_NAME[turn]})` : `Lượt ${who(turn)}`;
  } else if (result.kind === 'win' && 'counts' in result) {
    status = `${who(result.winner)} thắng ${Math.max(...result.counts)}–${Math.min(...result.counts)}`;
  } else if (result.kind === 'draw' && result.reason === 'equal') {
    status = `Hòa ${result.counts[0]}–${result.counts[1]}`;
  } else if (result.kind === 'resign') status = `${who(otherSide(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else if (result.kind === 'timeout') status = `${who(otherSide(result.winner))} hết giờ. ${who(result.winner)} thắng`;
  else status = 'Hòa (thỏa thuận)';

  let sub = ' ';
  if (result && 'counts' in result) sub = 'Cả hai bên đều hết nước, đếm quân';
  else if (!result && last) {
    const mover = sideOf(last.side);
    sub = last.passed
      ? `${m.nameOf(otherSide(mover))} không có nước, bỏ lượt`
      : `${m.nameOf(mover)} vừa lật ${last.flips.length} quân`;
  } else if (!result) sub = 'Chạm ô có chấm để đặt quân';

  // Chỉ hiện chấm ô đặt được khi tới lượt người chơi.
  const showTargets = !result && !thinking && !m.paused;

  return (
    <PlayLayout
      title="Cờ lật"
      match={m}
      renderIcon={(s) => (
        <CountIcon
          piece={<LatPiece color={colorOf(s)} size={34} />}
          count={pos.counts[colorOf(s)]}
          textColor={s === 'black' ? '#FFFFFF' : '#1C1C1C'}
        />
      )}
      status={status}
      statusSub={sub}
      renderBoard={(width) => (
        <CoLatBoard
          cells={cells}
          width={width}
          targets={showTargets ? legal : []}
          last={last && last.move ? { move: last.move, flips: last.flips } : null}
          flipKey={flipKey}
          hint={m.hint}
          disabled={thinking || !!result}
          onSquare={onSquare}
        />
      )}
    />
  );
}
