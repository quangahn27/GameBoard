// Màn hình chơi 2048 (docs/luat-2048.md). Ván được lưu sau mỗi nước; mở lại màn hình thì chơi tiếp ván dở.
import { useEffect, useMemo, useRef, useState } from 'react';
import { type GestureResponderEvent, PanResponder, StyleSheet } from 'react-native';

import { G2048Board, MOVE_MS } from '@/components/games/g2048/G2048Board';
import { BoardCover } from '@/components/solo/BoardCover';
import { SoloLayout } from '@/components/solo/SoloLayout';
import { Button } from '@/components/ui';
import { gameInfo } from '@/constants/games';
import { runInBackground } from '@/libs/aiWorker';
import { bestDir } from '@/libs/engines/g2048/ai';
import {
  type Dir,
  type MoveResult,
  type Size,
  type State,
  canUndo,
  continueGame,
  isFresh,
  levelOf,
  maxTile,
  move,
  newGame,
  parseState,
  spawnValue,
  spendHint,
  statusOf,
  swipeDir,
  undo,
} from '@/libs/engines/g2048/engine';
import { formatNumber, formatTile } from '@/libs/format';
import { randomSeed } from '@/libs/rng';
import { type GameResult, bestScore, clearSave, loadSave, newGameId, writeSave } from '@/libs/storage';
import { buzz, showDialog } from '@/store';
import type { PlayProps, SoloGameInfo } from '@/types';

const GAME = 'g2048';
const SAVE_VERSION = (gameInfo(GAME) as SoloGameInfo).saveVersion;
/** Quãng vuốt tối thiểu (dp). */
const SWIPE_MIN = 24;
/** Thời gian tô sáng dòng "Lên cấp" (ms). */
const LEVEL_UP_MS = 3000;
/** Rung khi có ô ghép, khi lên cấp (ms). */
const MERGE_BUZZ_MS = 12;
const LEVEL_BUZZ_MS = 40;
/** Gợi ý: nghĩ trước tối đa chừng này lượt vuốt và chừng này thời gian (docs/luat-2048.md mục 7). */
const HINT_DEPTH = 2;
const HINT_MS = 600;
const HINT_TEXT: Record<Dir, string> = { up: 'lên', down: 'xuống', left: 'sang trái', right: 'sang phải' };

interface View2048 {
  /** Mã của ván, để mỗi ván chỉ có một dòng kết quả. */
  id: string;
  state: State;
  /** Nước vừa đi (để chạy hoạt ảnh); null khi ván mới, đi lại, mở ván dở. */
  last: MoveResult | null;
  /** Tăng mỗi khi bàn đổi. */
  moveNo: number;
}

const startGame = (size: Size, moveNo = 0): View2048 => ({ id: newGameId(), state: newGame(size, randomSeed()), last: null, moveNo });

/** Ván dở nếu có, không thì ván mới theo thiết lập. */
function openGame(mode: string | undefined): View2048 {
  const data = loadSave(GAME, SAVE_VERSION)?.data as { id?: unknown; state?: unknown } | null | undefined;
  const state = parseState(data?.state);
  if (state && typeof data?.id === 'string') return { id: data.id, state, last: null, moveNo: 0 };
  return startGame(mode === '5x5' ? 5 : 4);
}

export function G2048Play({ settings, onBack }: PlayProps) {
  const [view, setView] = useState(() => openGame(settings.mode));
  const { id, state, last, moveNo } = view;
  const { size, score } = state;
  const board = `${size}x${size}`;
  const status = statusOf(state);

  // Lưu ván sau mỗi thay đổi. Ván chưa đi nước nào thì không để lại ván dở; hết nước thì chỉ giữ kết quả (bấm
  // "Đi lại" sau đó thì ván dở được ghi lại).
  useEffect(() => {
    if (isFresh(state)) return clearSave(GAME);
    const result: GameResult = { id, game: GAME, board, won: state.reached, score, bestTile: maxTile(state.cells) };
    if (status === 'over') clearSave(GAME, result);
    else writeSave(GAME, SAVE_VERSION, { summary: `${size}×${size} · ${formatNumber(score)} điểm`, data: { id, state } }, result);
  }, [id, state, board, size, score, status]);

  /** Kỷ lục của các ván khác; ván này vượt qua thì chính nó là kỷ lục. */
  const bestOther = useMemo(() => bestScore(GAME, board, id)?.score ?? 0, [board, id]);

  // Rung nhẹ khi có ô ghép. Đặt trước phần lên cấp, để nước vừa ghép vừa lên cấp thì rung kiểu lên cấp.
  useEffect(() => {
    if (last?.gained) buzz(MERGE_BUZZ_MS);
  }, [last]);

  // Lên cấp thì tô sáng dòng ghi chú vài giây. Đi lại, ván mới (cấp giảm hoặc giữ nguyên) thì tắt ngay.
  const level = levelOf(state.cells);
  const prevLevel = useRef(level);
  const [leveledUp, setLeveledUp] = useState(false);
  useEffect(() => {
    const up = level > prevLevel.current;
    prevLevel.current = level;
    setLeveledUp(up);
    if (!up) return;
    buzz(LEVEL_BUZZ_MS);
    const timer = setTimeout(() => setLeveledUp(false), LEVEL_UP_MS);
    return () => clearTimeout(timer);
  }, [level]);
  const small = spawnValue(level);
  const spawns = `Ô mới: ${formatTile(small)} hoặc ${formatTile(small * 2)}`;

  // Gợi ý chỉ đúng với thế bàn lúc hỏi: `for` khác thế hiện tại thì bỏ. Bàn đổi trong lúc nghĩ thì không hiện, không trừ lượt.
  const [hinted, setHinted] = useState<{ for: State; dir: Dir } | null>(null);
  const [thinking, setThinking] = useState(false);
  const hint = hinted?.for === state ? hinted.dir : null;
  const current = useRef(state);
  useEffect(() => {
    current.current = state;
  });
  const busy = useRef(false);
  const askHint = async () => {
    // Bấm hai lần thật nhanh, trước khi nút kịp khóa: chỉ tính lần đầu.
    if (busy.current) return;
    busy.current = true;
    setThinking(true);
    let dir: Dir | null;
    try {
      dir = await runInBackground(bestDir, state.cells, size, HINT_MS, HINT_DEPTH);
    } catch (e) {
      console.warn('[2048] Lỗi gợi ý ở luồng riêng:', e);
      dir = bestDir(state.cells, size, HINT_MS, 1);
    }
    busy.current = false;
    setThinking(false);
    if (!dir || current.current !== state) return;
    const next = spendHint(state);
    setView((v) => (v.state === state ? { ...v, state: next } : v));
    setHinted({ for: next, dir });
  };

  const swipe = (dir: Dir) =>
    setView((v) => {
      const r = move(v.state, dir);
      return r ? { id: v.id, state: r.state, last: r, moveNo: v.moveNo + 1 } : v;
    });
  const doUndo = () => setView((v) => ({ id: v.id, state: undo(v.state), last: null, moveNo: v.moveNo + 1 }));
  const doContinue = () => setView((v) => ({ ...v, state: continueGame(v.state) }));
  const restart = () => setView((v) => startGame(v.state.size, v.moveNo + 1));
  const askRestart = () => {
    if (isFresh(state) || status === 'over') return restart();
    showDialog('Chơi ván mới?', 'Ván đang chơi sẽ bị bỏ, điểm của ván vẫn được tính kỷ lục.', [
      { label: 'Không', kind: 'cancel' },
      { label: 'Ván mới', kind: 'destructive', onPress: restart },
    ]);
  };

  // Đi ngay khi ngón tay trượt đủ xa, không chờ nhấc tay; mỗi lần vuốt chỉ đi một nước. Vuốt thật nhanh thì có khi
  // không có sự kiện di chuyển nào kịp tới, nên xét cả vị trí lúc nhấc tay. Tự tính quãng vuốt từ điểm chạm đầu, vì
  // PanResponder không cập nhật dx / dy lúc nhấc tay.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const pan = useMemo(() => {
    const track = (e: GestureResponderEvent) => {
      const from = touch.current;
      const dir = from && swipeDir(e.nativeEvent.pageX - from.x, e.nativeEvent.pageY - from.y, SWIPE_MIN);
      if (!dir) return;
      touch.current = null;
      swipe(dir);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        touch.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      },
      onPanResponderMove: track,
      onPanResponderRelease: track,
      onPanResponderTerminationRequest: () => false,
    });
  }, []);

  const undoable = canUndo(state);
  const top = maxTile(state.cells);
  return (
    <SoloLayout
      title="2048"
      subtitle={`Bàn ${size}×${size}`}
      stats={[
        { label: 'Cấp', value: String(level), highlight: leveledUp },
        { label: 'Điểm', value: formatNumber(score) },
        { label: 'Kỷ lục', value: formatNumber(Math.max(bestOther, score)), highlight: score > bestOther && bestOther > 0 },
      ]}
      note={{ text: hint ? `Gợi ý: vuốt ${HINT_TEXT[hint]}` : leveledUp ? `Lên cấp ${level}! ${spawns}` : spawns, highlight: leveledUp || !!hint }}
      renderBoard={(width) => <G2048Board size={size} width={width} cells={state.cells} last={last} moveNo={moveNo} hint={hint} />}
      cover={
        status === 'won' ? (
          <BoardCover title="Bạn đã ghép được 2048!" sub={`${formatNumber(score)} điểm`} delayMs={MOVE_MS + 200}>
            <Button label="Chơi tiếp" icon="play" variant="primary" onPress={doContinue} />
            <Button label="Ván mới" icon="replay" onPress={restart} />
          </BoardCover>
        ) : status === 'over' ? (
          <BoardCover title="Hết nước" sub={`${formatNumber(score)} điểm · cấp ${level} · ô lớn nhất ${formatTile(top)}`} delayMs={MOVE_MS + 200}>
            <Button label="Ván mới" icon="replay" variant="primary" onPress={restart} />
            {undoable ? <Button label="Đi lại" icon="undo" onPress={doUndo} /> : null}
          </BoardCover>
        ) : null
      }
      panHandlers={pan.panHandlers}
      controls={
        <>
          <Button label="Đi lại" left={state.undoLeft} icon="undo" layout="stack" onPress={doUndo} disabled={!undoable} style={styles.flex} />
          <Button
            label={thinking ? 'Đang nghĩ…' : 'Gợi ý'}
            left={state.hintLeft}
            icon="hint"
            layout="stack"
            onPress={askHint}
            disabled={thinking || !!hint || !state.hintLeft || status !== 'playing'}
            style={styles.flex}
          />
          <Button label="Ván mới" icon="replay" layout="stack" onPress={askRestart} style={styles.flex} />
        </>
      }
      onBack={onBack}
    />
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
