import { useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Circle } from 'react-native-svg';

import {
  type Difficulty,
  type Frame,
  type Move,
  type Pos,
  type Side,
  chooseMove,
  evaluateForSideToMove,
  indexOf,
  initialPos,
  isLegal,
  ownerOf,
  otherSide,
  play,
  resultOf,
  score,
  sideOf,
  summarize,
  thinkTimeLimit,
} from './engine';
import { OAQ_RATIO, OAnQuanBoard, type StoreInfo } from './OAnQuanBoard';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';
import { useTheme } from '../../ui/theme';

type Settings = MatchSettings<Side>;

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstSide: 'r', clock: null };
const SIDE_NAME: Record<Side, string> = { r: 'Đỏ', b: 'Xanh' };

const RULES =
  'Mỗi bên 5 ô dân (5 dân mỗi ô), hai đầu là 2 ô quan. Chọn một ô của mình và hướng rải, rải mỗi ô 1 viên. Ô kế tiếp còn dân thì bốc rải tiếp; gặp một ô trống thì ăn ô sau nó, ăn dây được. Hết dân thì lấy 5 dân trong kho rải lại (thiếu thì vay). Hết hai ô quan thì thu quân tính điểm: quan 10, dân 1. Hai bên đổi lượt đi trước sau mỗi ván.';

// Các hàm chạy ở luồng AI (xem shared/aiWorker.ts).
function aiChooseWorklet(p: Pos, difficulty: Difficulty, timeMs: number | undefined) {
  'worklet';
  return chooseMove(p, difficulty, Math.random, timeMs);
}
/** Gợi ý: AI mức Khó, trong `timeMs` (docs/goi-y.md). */
function aiHintWorklet(p: Pos, timeMs: number) {
  'worklet';
  return chooseMove(p, 'hard', Math.random, timeMs);
}
function aiEvaluateWorklet(p: Pos) {
  'worklet';
  return evaluateForSideToMove(p);
}

export function OAnQuanGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Ô ăn quan"
          sideOptions={[
            { value: 'r', label: 'Đỏ (đi trước)' },
            { value: 'b', label: 'Xanh (đi sau)' },
          ]}
          rules={RULES}
        />
      )}
      play={(settings, onBack) => <OAnQuanPlay settings={settings} onBack={onBack} />}
    />
  );
}

interface Game {
  positions: Pos[];
  moves: Move[];
  infos: Array<ReturnType<typeof summarize>>;
}
const newGame = (): Game => ({ positions: [initialPos()], moves: [], infos: [] });

/** Mỗi bước hoạt ảnh tối đa 140 ms, cả nước tối đa khoảng 2 giây (mục 7). */
const stepMs = (frames: number) => Math.max(20, Math.min(140, 2000 / Math.max(1, frames)));

function OAnQuanPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const t = useTheme();
  const [game, setGame] = useState<Game>(newGame);
  const cur = game.positions[game.positions.length - 1];
  const gameRef = useRef(game);
  gameRef.current = game;
  const [anim, setAnim] = useState<{ frames: Frame[]; i: number } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const boardRes = useMemo(() => resultOf(cur), [cur]);

  const doMove = (m: Move) => {
    const at = gameRef.current.positions[gameRef.current.positions.length - 1];
    if (!isLegal(at, m)) return;
    const frames: Frame[] = [];
    const next = play(at, m, frames);
    setGame((g) => ({ positions: [...g.positions, next], moves: [...g.moves, m], infos: [...g.infos, summarize(frames)] }));
    setSelected(null);
    setAnim({ frames, i: 0 });
  };

  const m = useMatch({
    settings,
    firstMover: 'r' as Side,
    other: otherSide,
    sideName: (s) => SIDE_NAME[s],
    turn: sideOf(cur.turn),
    moveCount: game.moves.length,
    // Lượt luôn đổi sau mỗi nước, Đỏ đi nước đầu.
    moverOf: (i) => (i % 2 === 0 ? 'r' : 'b'),
    boardResult: boardRes,
    undo: (n) => {
      setGame((g) => ({
        positions: g.positions.slice(0, g.positions.length - n),
        moves: g.moves.slice(0, g.moves.length - n),
        infos: g.infos.slice(0, g.infos.length - n),
      }));
      setAnim(null);
      setSelected(null);
    },
    reset: () => {
      setGame(newGame());
      setAnim(null);
      setSelected(null);
    },
    aiMove: async (isCancelled, timeMs) => {
      const at = cur;
      const mv = await runInBackground(aiChooseWorklet, at, settings.difficulty, timeMs);
      const latest = gameRef.current.positions[gameRef.current.positions.length - 1];
      if (mv && !isCancelled() && latest === at) doMove(mv);
    },
    // Đang rải quân: máy chờ, đồng hồ dừng, kết quả báo sau khi rải xong.
    animating: anim !== null,
    aiDelayMs: 250,
    aiTimeLimitMs: thinkTimeLimit(settings.difficulty),
    aiEvaluate: () => runInBackground(aiEvaluateWorklet, cur),
    minMovesForDraw: 2,
    aiHint: (timeMs) => runInBackground(aiHintWorklet, cur, timeMs),
    hintTimeLimitMs: thinkTimeLimit('hard'),
    onBack,
  });

  // Chạy hoạt ảnh từng bước.
  useEffect(() => {
    if (!anim) return;
    const ms = stepMs(anim.frames.length);
    const id = setTimeout(() => {
      setAnim((a) => (a && a.i + 1 < a.frames.length ? { ...a, i: a.i + 1 } : null));
    }, ms);
    return () => clearTimeout(id);
  }, [anim]);

  const frame = anim ? anim.frames[anim.i] : null;
  const shown = frame ?? cur;
  const bottom = indexOf(m.sideOfA);
  const colors: [string, string] = [t.o, t.x];
  const sideOfIndex = (i: number) => sideOf(i);
  const storeOf = (i: number): StoreInfo => ({
    name: m.vsAI ? m.nameOf(sideOfIndex(i)) : `${m.nameOf(sideOfIndex(i))} (${SIDE_NAME[sideOfIndex(i)]})`,
    quan: shown.storeQuan[i],
    dan: shown.storeDan[i],
    score: score({ ...cur, storeDan: shown.storeDan, storeQuan: shown.storeQuan, debt: shown.debt }, i),
    debt: shown.debt[i],
    lent: shown.debt[1 - i],
  });

  const canAct = m.canMove;
  // Ô đang chọn chỉ hiện khi người chơi đang được đi (xin thua, hết giờ, hòa thì bỏ chọn).
  const sel = canAct ? selected : null;
  const onCell = (c: number) => {
    if (!canAct) return;
    if (ownerOf(c) !== cur.turn || cur.dan[c] === 0) {
      setSelected(null);
      return;
    }
    setSelected((s) => (s === c ? null : c));
  };
  const onArrow = (screenDir: -1 | 1) => {
    if (!canAct || sel === null) return;
    // Hàng dưới: sang phải là tăng chỉ số ô; hàng trên thì ngược lại.
    const dir = (ownerOf(sel) === bottom ? screenDir : -screenDir) as 1 | -1;
    doMove({ cell: sel, dir });
  };

  const who = m.who;
  const r = m.result;
  let status: string;
  let sub: string | null = null;
  const scoreLine = (s: [number, number]) => {
    const a = s[indexOf(m.sideOfA)];
    const b = s[indexOf(m.sideOfB)];
    return `${m.nameA} ${a} – ${b} ${m.nameB}`;
  };
  if (anim && !r) {
    // Đang chạy hoạt ảnh nước vừa đi: chưa báo kết quả của bàn cờ, chưa báo lượt mới.
    const mover = sideOf((game.moves.length - 1) % 2);
    status = m.vsAI ? (mover === m.sideOfA ? 'Bạn đang rải quân…' : 'Máy đang rải quân…') : `${who(mover)} đang rải quân…`;
  } else if (r?.kind === 'win' && 'scores' in r) {
    status = m.vsAI ? (r.winner === m.sideOfA ? 'Bạn thắng!' : 'Máy thắng') : `${who(r.winner)} thắng!`;
    sub = `${scoreLine(r.scores)} · ${END_TEXT[cur.end]}`;
  } else if (r?.kind === 'draw' && r.reason === 'equal') {
    status = 'Hòa: bằng điểm';
    sub = `${scoreLine(r.scores)} · ${END_TEXT[cur.end]}`;
  } else if (r?.kind === 'resign') {
    status = `${who(otherSide(r.winner))} xin thua. ${who(r.winner)} thắng`;
  } else if (r?.kind === 'timeout') {
    status = `${who(otherSide(r.winner))} hết giờ. ${who(r.winner)} thắng`;
  } else if (r?.kind === 'draw') {
    status = r.reason === 'agreed' ? 'Hòa (thỏa thuận)' : 'Hòa';
  } else if (m.thinking) {
    status = 'Máy đang nghĩ…';
  } else {
    status = m.vsAI ? `Lượt của bạn (${SIDE_NAME[sideOf(cur.turn)]})` : `Lượt ${who(sideOf(cur.turn))}`;
  }
  if (anim && !r) {
    sub = 'Chạm bàn để bỏ qua';
  } else if (!r) {
    if (sel !== null) sub = 'Chọn hướng rải: chạm mũi tên ◀ hoặc ▶';
    else if (game.infos.length) {
      const info = game.infos[game.infos.length - 1];
      const mover = sideOf((game.moves.length - 1) % 2);
      sub = info.captured > 0 ? `${m.nameOf(mover)} vừa ăn ${info.captured} điểm` : `${m.nameOf(mover)} không ăn được quân nào`;
      if (info.scatter) {
        const s = sideOf(info.scatter.side);
        sub += ` · ${m.nameOf(s)} hết dân, rải lại 5 dân${info.scatter.borrowed ? ` (vay ${info.scatter.borrowed})` : ''}`;
      }
    } else if (canAct) sub = m.vsAI ? 'Chạm một ô của bạn để bốc quân' : 'Chạm một ô của mình để bốc quân';
  }

  const lastMove = game.moves.length ? game.moves[game.moves.length - 1] : null;
  const captureFrame = frame?.kind === 'capture' ? { cell: frame.cell, side: frame.side } : null;

  return (
    <PlayLayout
      title="Ô ăn quan"
      match={m}
      renderIcon={(s) => <SideDot color={colors[indexOf(s)]} />}
      accent={(s) => colors[indexOf(s)]}
      status={status}
      statusSub={sub ?? ' '}
      boardRatio={OAQ_RATIO}
      renderBoard={(width) => (
        <OAnQuanBoard
          dan={shown.dan}
          quan={shown.quan}
          width={width}
          bottom={bottom}
          colors={colors}
          stores={[storeOf(0), storeOf(1)]}
          turn={anim ? (game.moves.length - 1) % 2 : r ? null : cur.turn}
          flipTop={!m.vsAI}
          selected={sel}
          lastCell={lastMove ? lastMove.cell : null}
          hint={anim ? null : m.hint}
          focus={frame && frame.cell >= 0 ? frame.cell : null}
          hand={frame ? frame.hand : 0}
          captured={captureFrame}
          disabled={!canAct}
          onCell={onCell}
          onArrow={onArrow}
          onDisabledPress={() => setAnim(null)}
        />
      )}
    />
  );
}

const END_TEXT: Record<Pos['end'], string> = {
  '': '',
  quan: 'hết quan, thu quân tính điểm',
  stuck: 'không bên nào đủ dân để rải lại',
  long: 'ván dài 200 nước, thu quân tính điểm',
};

function SideDot({ color }: { color: string }) {
  return (
    <Svg width={28} height={28}>
      <Circle cx={14} cy={14} r={11} fill={color} />
      <Circle cx={14} cy={14} r={7} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} />
    </Svg>
  );
}
