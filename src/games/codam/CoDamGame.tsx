import { useCallback, useMemo, useReducer, useRef, useState } from 'react';

import {
  type Difficulty,
  type Move,
  type Side,
  BLACK,
  B_MAN,
  KING_MOVES_LIMIT,
  Position,
  WHITE,
  W_MAN,
  chooseMove,
  colorOf,
  colorOfPiece,
  endgameLimit,
  evaluateForSideToMove,
  notation,
  otherSide,
  positionFromMoves,
  resultOf,
  sameMove,
  sideOf,
  thinkTimeLimit,
} from './engine';
import { CoDamBoard, DamPiece } from './CoDamBoard';
import { type Selection, currentSquare, jumpedSoFar, nextTargets, tapSquare } from './selection';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { CountIcon } from '../shared/CountIcon';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';
import { Segmented } from '../../ui/components';

type BoardMode = '10x10' | '8x8';

interface Settings extends MatchSettings<Side> {
  mode: BoardMode;
}

const DEFAULT_SETTINGS: Settings = { mode: '10x10', opponent: 'ai', difficulty: 'medium', firstSide: 'white', clock: null };
const SIZE: Record<BoardMode, number> = { '10x10': 10, '8x8': 8 };
const SIDE_NAME: Record<Side, string> = { white: 'Trắng', black: 'Đen' };

const rules = (n: number) =>
  `Bàn ${n}×${n}, mỗi bên ${n === 10 ? 20 : 12} quân trên các ô tối. Quân thường đi chéo 1 ô về phía trước; ăn bằng cách nhảy qua quân đối phương kề bên, được ăn cả về phía sau, ăn liên tiếp trong cùng một nước. Có thể ăn thì bắt buộc ăn, và phải chọn cách ăn được nhiều quân nhất. Quân dừng ở hàng cuối thì phong Vua: Vua đi chéo xa nhiều ô. Hết quân hoặc hết nước đi là thua. Trắng đi trước; hai bên đổi màu sau mỗi ván.`;

// Các hàm chạy ở luồng AI (xem shared/aiWorker.ts). Thế cờ được dựng lại từ danh sách nước đi.
function aiChooseWorklet(n: number, moves: Move[], difficulty: Difficulty, timeMs: number | undefined) {
  'worklet';
  return chooseMove(positionFromMoves(n, moves), difficulty, Math.random, timeMs);
}
/** Gợi ý: AI mức Khó, trong `timeMs` (docs/goi-y.md). */
function aiHintWorklet(n: number, moves: Move[], timeMs: number) {
  'worklet';
  return chooseMove(positionFromMoves(n, moves), 'hard', Math.random, timeMs);
}
function aiEvaluateWorklet(n: number, moves: Move[]) {
  'worklet';
  return evaluateForSideToMove(positionFromMoves(n, moves));
}

export function CoDamGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Cờ đam"
          leading={
            <Segmented
              label="Bàn cờ"
              value={p.settings.mode}
              onChange={(mode) => p.onChange({ ...p.settings, mode })}
              options={[
                { value: '10x10', label: '10×10 · quốc tế' },
                { value: '8x8', label: '8×8' },
              ]}
            />
          }
          sideOptions={[
            { value: 'white', label: 'Trắng (đi trước)' },
            { value: 'black', label: 'Đen (đi sau)' },
          ]}
          rules={rules(SIZE[p.settings.mode])}
        />
      )}
      play={(settings, onBack) => <CoDamPlay settings={settings} onBack={onBack} />}
    />
  );
}

const DRAW_TEXT = {
  repetition: 'Hòa: lặp thế cờ 3 lần',
  kings: 'Hòa: 25 nước mỗi bên chỉ đi Vua, không ăn quân',
  endgame: 'Hòa: tàn cuộc không thắng được trong số nước quy định',
  agreed: 'Hòa (thỏa thuận)',
  timeout: 'Hòa',
} as const;

function CoDamPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const n = SIZE[settings.mode];
  // Thế cờ thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại.
  const posRef = useRef(new Position(n));
  const pos = posRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const movesRef = useRef<Move[]>([]);
  /** Ký hiệu từng nước, tính lúc đi (cần các nước hợp lệ lúc đó để phân biệt nước ăn trùng ô đi / đến). */
  const notesRef = useRef<string[]>([]);
  /** Quân đang chọn và các ô đáp đã chạm (ăn chuỗi chạm từng ô, mục 5). */
  const [sel, setSel] = useState<Selection | null>(null);

  const moves = movesRef.current;
  const legal = useMemo(() => pos.generate(), [pos, version]);
  const boardRes = useMemo(() => resultOf(pos), [pos, version]);
  const cells = useMemo(() => pos.b.slice(), [pos, version]);

  const doMove = useCallback(
    (mv: Move) => {
      notesRef.current.push(notation(n, mv, pos.generate()));
      pos.make(mv);
      movesRef.current.push(mv);
      setSel(null);
      bump();
    },
    [pos, n],
  );

  const m = useMatch({
    settings,
    firstMover: 'white' as Side,
    other: otherSide,
    sideName: (s) => SIDE_NAME[s],
    turn: sideOf(pos.side),
    moveCount: moves.length,
    // Lượt luôn đổi sau mỗi nước (cả chuỗi ăn là 1 nước), Trắng đi nước đầu.
    moverOf: (i) => (i % 2 === 0 ? 'white' : 'black'),
    boardResult: boardRes,
    undo: (k) => {
      for (let i = 0; i < k; i++) {
        posRef.current.unmake();
        movesRef.current.pop();
        notesRef.current.pop();
      }
      setSel(null);
      bump();
    },
    reset: () => {
      posRef.current = new Position(n);
      movesRef.current = [];
      notesRef.current = [];
      setSel(null);
      bump();
    },
    aiMove: async (isCancelled, timeMs) => {
      const mv = await runInBackground(aiChooseWorklet, n, moves.slice(), settings.difficulty, timeMs);
      if (isCancelled()) return;
      // Nước từ luồng AI là bản sao: tìm nước tương ứng trong danh sách nước hợp lệ rồi mới đi.
      const now = posRef.current.generate();
      const found = mv ? now.find((x) => sameMove(x, mv)) : undefined;
      if (found) doMove(found);
      else if (now.length) {
        // Không xảy ra nếu AI đúng; vẫn đi một nước hợp lệ để ván không treo ở "Máy đang nghĩ…".
        console.warn('[AI] Nước máy chọn không hợp lệ:', mv);
        doMove(now[0]);
      }
    },
    aiDelayMs: 150,
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, n, moves.slice()),
    minMovesForDraw: 2,
    aiHint: (timeMs) => runInBackground(aiHintWorklet, n, moves.slice(), timeMs),
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });
  const { result, thinking, turn, who } = m;

  const humanTurn = m.canMove;
  // Quân đang chọn chỉ hiện khi người chơi đang được đi (xin thua, hết giờ, hòa thì bỏ chọn).
  const shownSel = humanTurn ? sel : null;
  const mustCapture = legal.length > 0 && legal[0].caps.length > 0;
  const movable = useMemo(() => new Set(legal.map((mv) => mv.from)), [legal]);
  const current = currentSquare(shownSel);
  const targets = nextTargets(legal, shownSel);
  const jumped = jumpedSoFar(legal, shownSel);
  const dimmed = useMemo(() => {
    if (!humanTurn || !mustCapture) return [];
    const out: number[] = [];
    for (let s = 0; s < n * n; s++) if (cells[s] && colorOfPiece(cells[s]) === pos.side && !movable.has(s)) out.push(s);
    return out;
  }, [humanTurn, mustCapture, cells, movable, pos, n]);

  const onSquare = (s: number) => {
    if (!humanTurn) return;
    const r = tapSquare(legal, shownSel, s);
    if (r.move) doMove(r.move);
    else setSel(r.sel);
  };

  let status: string;
  if (!result) {
    if (thinking) status = 'Máy đang nghĩ…';
    else status = m.vsAI ? `Lượt của bạn (${SIDE_NAME[turn]})` : `Lượt ${who(turn)}`;
  } else if (result.kind === 'win') {
    const loser = otherSide(result.winner);
    status =
      result.reason === 'blocked'
        ? `${who(loser)} hết nước đi. ${who(result.winner)} thắng`
        : `${who(loser)} hết quân. ${who(result.winner)} thắng`;
  } else if (result.kind === 'resign') status = `${who(otherSide(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else if (result.kind === 'timeout') status = `${who(otherSide(result.winner))} hết giờ. ${who(result.winner)} thắng`;
  else status = DRAW_TEXT[result.reason];

  const last = moves.length ? moves[moves.length - 1] : null;
  const lastBy: Side = moves.length % 2 === 1 ? 'white' : 'black';
  const lastText = last ? `${SIDE_NAME[lastBy]} ${notesRef.current[notesRef.current.length - 1]}` : '';
  const egLimit = endgameLimit(pos.counts);
  let sub = ' ';
  if (result) sub = last ? `Nước cuối: ${lastText}` : ' ';
  else if (shownSel && shownSel.path.length) sub = 'Chạm ô đáp tiếp theo';
  else if (humanTurn && mustCapture) sub = `Bắt buộc ăn: chọn cách ăn được nhiều nhất (${legal[0].caps.length} quân)`;
  else if (egLimit) sub = `Tàn cuộc: còn ${Math.ceil((egLimit - pos.egCount) / 2)} nước mỗi bên thì hòa`;
  else if (pos.kingQuiet >= KING_MOVES_LIMIT - 20)
    sub = `Còn ${Math.ceil((KING_MOVES_LIMIT - pos.kingQuiet) / 2)} nước mỗi bên chỉ đi Vua thì hòa`;
  else if (last) sub = `Nước vừa đi: ${lastText}`;
  else if (humanTurn) sub = 'Chạm quân để chọn, chạm ô có chấm để đi';

  const bottom = m.vsAI ? colorOf(m.sideOfA) : WHITE;

  return (
    <PlayLayout
      title="Cờ đam"
      match={m}
      renderIcon={(s) => (
        <CountIcon
          piece={<DamPiece piece={s === 'white' ? W_MAN : B_MAN} size={34} />}
          count={pos.pieces(colorOf(s))}
          textColor={colorOf(s) === BLACK ? '#FFFFFF' : '#3A2418'}
        />
      )}
      status={status}
      statusSub={sub}
      renderBoard={(width) => (
        <CoDamBoard
          n={n}
          cells={cells}
          bottom={bottom}
          width={width}
          selected={shownSel ? shownSel.from : null}
          current={current}
          targets={targets}
          capture={mustCapture}
          jumped={jumped}
          dimmed={dimmed}
          lastMove={last}
          hint={m.hint}
          disabled={!humanTurn}
          onSquare={onSquare}
        />
      )}
    />
  );
}
