import { useCallback, useMemo, useReducer, useRef, useState } from 'react';

import {
  type Blocked,
  type BoardSize,
  type Difficulty,
  type LatConfig,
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
} from '@/libs/engines/colat/engine';
import { CoLatBoard, LatPiece, flipDuration } from './CoLatBoard';
import { runInBackground } from '@/libs/aiWorker';
import { CountIcon } from '@/components/match/CountIcon';
import { PlayLayout } from '@/components/match/PlayLayout';
import type { MatchSettings } from '@/libs/match/session';
import { useMatch } from '@/hooks/useMatch';

type BoardMode = '8x8' | '10x10' | '12x12';

interface Settings extends MatchSettings<Side> {
  mode: BoardMode;
  /** Cách đặt quân: luật chuẩn, hoặc đặt tự do (docs/luat-co-lat.md mục 2). */
  variant: 'standard' | 'free';
  /** 'off': không chấm sẵn các ô đặt được, người chơi tự tìm nước. */
  showMoves: 'on' | 'off';
}

const SIZE: Record<BoardMode, BoardSize> = { '8x8': 8, '10x10': 10, '12x12': 12 };
const SIDE_NAME: Record<Side, string> = { black: 'Đen', white: 'Trắng' };

// Các hàm chạy ở luồng AI (xem libs/aiWorker.ts). Thế cờ được dựng lại từ danh sách ô đã đặt.
function aiChooseWorklet(cfg: LatConfig, moves: number[], difficulty: Difficulty, timeMs: number | undefined) {
  'worklet';
  return chooseMove(positionFromMoves(cfg, moves), difficulty, Math.random, timeMs);
}
/** Gợi ý: AI mức Khó, trong `timeMs` (docs/goi-y.md). */
function aiHintWorklet(cfg: LatConfig, moves: number[], timeMs: number) {
  'worklet';
  return chooseMove(positionFromMoves(cfg, moves), 'hard', Math.random, timeMs);
}
function aiEvaluateWorklet(cfg: LatConfig, moves: number[]) {
  'worklet';
  return evaluateForSideToMove(positionFromMoves(cfg, moves));
}

export function CoLatPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const cfg = useMemo<LatConfig>(() => ({ size: SIZE[settings.mode], free: settings.variant === 'free' }), [settings]);
  // Thế cờ thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại. Danh sách nước chỉ gồm các ô đã
  // đặt: lượt bỏ được engine tự xử lý (mục 2), nên một bên có thể đi nhiều nước liền.
  const posRef = useRef(new Position(cfg));
  const pos = posRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const movesRef = useRef<number[]>([]);
  /** Số nước lúc vừa đi (để chạy hoạt ảnh lật quân); null sau khi đi lại / ván mới. */
  const [flipKey, setFlipKey] = useState<number | null>(null);

  const moves = movesRef.current;
  // Các ô đặt được: lật được quân, và (đặt tự do) chỉ thêm quân.
  const [flipTargets, plainTargets] = useMemo(() => {
    const flips = (s: number) => pos.canFlip(s, pos.side);
    const legal = pos.generate();
    return [legal.filter(flips), legal.filter((s) => !flips(s))];
  }, [pos, version]);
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
      posRef.current = new Position(cfg);
      movesRef.current = [];
      setFlipKey(null);
      bump();
    },
    aiMove: async (isCancelled, timeMs) => {
      const s = await runInBackground(aiChooseWorklet, cfg, moves.slice(), settings.difficulty, timeMs);
      if (s >= 0 && !isCancelled()) doMove(s);
    },
    // Chờ hoạt ảnh lật quân của nước vừa đi chạy xong.
    aiDelayMs: 150 + (last && flipKey !== null ? flipDuration(last.move, last.flips) : 0),
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, cfg, moves.slice()),
    minMovesForDraw: 2,
    aiHint: async (timeMs) => {
      const s = await runInBackground(aiHintWorklet, cfg, moves.slice(), timeMs);
      return s >= 0 ? s : null;
    },
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });
  const { result, thinking, turn, who, canMove } = m;

  // Lần chạm gần nhất chưa thành nước đi: ô không đặt được (`why` là lý do), hoặc ô đang chọn chờ chạm lần
  // nữa (`why` null). Gắn với `version` lúc chạm, nên tự mất khi thế cờ đổi (có nước đi, đi lại, ván mới).
  const [touch, setTouch] = useState<{ square: number; why: Blocked | null; at: number } | null>(null);
  const touched = touch && touch.at === version && canMove ? touch : null;
  const blocked = touched?.why ? touched.square : null;
  const pending = touched && !touched.why ? touched.square : null;
  // Bàn 12×12 (ô nhỏ, dễ chạm nhầm): chạm lần 1 chọn ô, chạm lần 2 vào cùng ô mới đặt quân, như caro 15×15.
  const confirmTap = cfg.size >= 12;

  const onSquare = useCallback(
    (s: number) => {
      if (!canMove) return;
      const why = pos.blocked(s);
      if (why || (confirmTap && s !== pending)) setTouch({ square: s, why, at: version });
      else doMove(s);
    },
    [canMove, pos, version, confirmTap, pending, doMove],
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

  const showMoves = settings.showMoves !== 'off';
  const enemy = SIDE_NAME[otherSide(turn)].toLowerCase();
  let sub = ' ';
  if (result && 'counts' in result) {
    sub = pos.empties() === 0 ? 'Kín bàn, đếm quân' : 'Cả hai bên đều hết nước, đếm quân';
  } else if (touched?.why === 'occupied') sub = 'Ô này đã có quân';
  else if (touched?.why === 'noFlip') sub = `Ô này không kẹp được quân ${enemy} nào`;
  else if (touched?.why === 'noNeighbor') sub = 'Ô này không nằm cạnh quân nào';
  else if (touched) sub = 'Chạm lần nữa vào ô đó để đặt quân';
  else if (!result && last) {
    const mover = sideOf(last.side);
    if (last.passed) sub = `${m.nameOf(otherSide(mover))} không có nước, bỏ lượt`;
    else if (last.flips.length) sub = `${m.nameOf(mover)} vừa lật ${last.flips.length} quân`;
    else sub = `${m.nameOf(mover)} vừa đặt quân, không lật quân nào`;
  } else if (canMove) {
    if (showMoves) sub = cfg.free ? 'Chấm: lật được quân. Vòng nhỏ: chỉ thêm quân' : 'Chạm ô có chấm để đặt quân';
    else sub = cfg.free ? 'Chạm ô trống cạnh một quân bất kỳ để đặt' : `Chạm ô kẹp được quân ${enemy} để đặt`;
  }

  return (
    <PlayLayout
      title={cfg.free ? 'Cờ lật · Đặt tự do' : 'Cờ lật'}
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
          n={cfg.size}
          cells={cells}
          width={width}
          // Chỉ chấm ô đặt được khi tới lượt người chơi.
          targets={canMove && showMoves ? flipTargets : []}
          plainTargets={canMove && showMoves ? plainTargets : []}
          last={last && last.move ? { move: last.move, flips: last.flips } : null}
          flipKey={flipKey}
          hint={m.hint}
          pending={pending}
          turnColor={pos.side}
          blocked={blocked}
          disabled={!canMove}
          onSquare={onSquare}
        />
      )}
    />
  );
}
