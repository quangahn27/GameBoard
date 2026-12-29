// Màn hình chơi Sudoku (docs/luat-sudoku.md). Đề được tạo ở luồng riêng. Ván được lưu sau mỗi thao tác; mở lại màn
// hình thì chơi tiếp ván dở. `daily`: đề thử thách của một ngày (docs/giai-do.md mục 3), lưu riêng với ván thường.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { NumberPad } from '@/components/games/sudoku/NumberPad';
import { SudokuBoard } from '@/components/games/sudoku/SudokuBoard';
import { BoardCover } from '@/components/solo/BoardCover';
import { SoloLayout } from '@/components/solo/SoloLayout';
import { Button, PauseButton, PauseCover } from '@/components/ui';
import { gameInfo } from '@/constants/games';
import { useStreak } from '@/hooks/useDaily';
import { useSoloClock } from '@/hooks/useSoloClock';
import { useTheme } from '@/hooks/useTheme';
import { runInBackground } from '@/libs/aiWorker';
import { dailyBoard, dailySeed, dailySlot, dayLabel } from '@/libs/daily';
import {
  type Difficulty,
  type Hint,
  type Puzzle,
  type State,
  canUndo,
  erase,
  explain,
  findHint,
  isClean,
  isFresh,
  isFull,
  isWon,
  missingOf,
  newGame,
  parseState,
  pressDigit,
  progressOf,
  revealWrong,
  showsError,
  undo,
  wrongCells,
} from '@/libs/engines/sudoku/game';
import { generate } from '@/libs/engines/sudoku/generate';
import { formatTime } from '@/libs/format';
import { randomSeed } from '@/libs/rng';
import { bestTime, clearSave, loadSave, newGameId, writeSave } from '@/libs/storage';
import { buzz } from '@/store';
import type { GameSettings, PlayProps, SoloGameInfo } from '@/types';

const GAME = 'sudoku';
const INFO = gameInfo(GAME) as SoloGameInfo;
const EMPTY_BOARD = new Array<number>(81).fill(0);
/** Tạo đề nhanh hơn chừng này thì không cần hiện "Đang tạo đề…" (ms). */
const COVER_DELAY_MS = 150;
/** Rung khi số vừa điền bị tô đỏ (ms). */
const ERROR_BUZZ_MS = 40;

interface Game {
  /** Mã của ván, để mỗi ván chỉ có một dòng kết quả. */
  id: string;
  difficulty: Difficulty;
  instant: boolean;
  /** null khi đang tạo đề. */
  state: State | null;
  selected: number | null;
  /** Nút Ghi chú đang bật. */
  noting: boolean;
}

const startGame = (difficulty: Difficulty, instant: boolean): Game => ({
  id: newGameId(),
  difficulty,
  instant,
  state: null,
  selected: null,
  noting: false,
});

const slotOf = (daily: string | undefined) => (daily ? dailySlot(GAME) : GAME);

/** Ván dở nếu có, không thì ván mới theo thiết lập. `timeMs`: thời gian đã chơi. */
function openGame(settings: GameSettings, daily: string | undefined): { game: Game; timeMs: number } {
  const data = loadSave(slotOf(daily), INFO.saveVersion)?.data as
    | { id?: unknown; state?: unknown; timeMs?: unknown; day?: unknown }
    | null
    | undefined;
  const state = parseState(data?.state);
  // Ván thử thách của ngày khác thì bỏ.
  if (state && data?.day === daily && typeof data?.id === 'string' && typeof data.timeMs === 'number' && data.timeMs >= 0) {
    return { game: { ...startGame(state.difficulty, state.instant), id: data.id, state }, timeMs: data.timeMs };
  }
  return { game: daily ? startGame('medium', false) : startGame(settings.difficulty, settings.variant === 'instant'), timeMs: 0 };
}

export function SudokuPlay({ settings, daily, onBack }: PlayProps) {
  const t = useTheme();
  const [opened] = useState(() => openGame(settings, daily));
  const [game, setGame] = useState(opened.game);
  // Gợi ý chỉ đúng với thế bàn lúc hỏi: `for` khác thế hiện tại thì bỏ. `index`: bước đang hiện.
  const [asked, setAsked] = useState<{ for: State; hint: Hint; index: number } | null>(null);
  const { id, difficulty, instant, state, selected, noting } = game;
  const hint = state && asked?.for === state ? asked : null;
  const won = !!state && isWon(state);
  const playing = !!state && !won;
  const clock = useSoloClock(id, playing, opened.timeMs);
  const { read } = clock;

  // Tạo đề cho ván mới. Lỗi ở luồng riêng thì tạo ngay ở luồng chính.
  const creating = !state;
  useEffect(() => {
    if (!creating) return;
    let left = false;
    const use = (p: Puzzle) => {
      if (!left) setGame((g) => (g.id === id && !g.state ? { ...g, state: newGame(difficulty, instant, p) } : g));
    };
    const seed = daily ? dailySeed(GAME, daily) : randomSeed();
    runInBackground(generate, difficulty, seed).then(use, (e) => {
      console.warn('[Sudoku] Lỗi tạo đề ở luồng riêng:', e);
      use(generate(difficulty, seed));
    });
    return () => {
      left = true;
    };
  }, [creating, id, difficulty, instant, daily]);

  // Lưu ván sau mỗi thao tác, khi tạm dừng (kể cả app xuống nền) và khi rời màn hình. Chưa điền gì thì không để lại
  // ván dở; thắng thì chỉ giữ kết quả. Ván thử thách thì luôn giữ, để mở lại xem được trong ngày. Đặt sau useSoloClock: lúc này đồng hồ của ván vừa thắng đã dừng.
  const slot = slotOf(daily);
  const board = daily ? dailyBoard(daily) : INFO.boardKey({ ...settings, difficulty });
  const label = INFO.difficulties?.find((d) => d.value === difficulty)?.label;
  const save = () => {
    if (!state || (isFresh(state) && !daily)) return clearSave(slot);
    const timeMs = read();
    const result = won ? { id, game: GAME, board, won, timeMs, clean: isClean(state) } : undefined;
    const progress = `đã điền ${progressOf(state)}%`;
    if (daily) return writeSave(slot, INFO.saveVersion, { summary: progress, data: { id, state, timeMs, day: daily } }, result);
    if (won) return clearSave(slot, result);
    writeSave(slot, INFO.saveVersion, { summary: `${label} · ${progress}`, data: { id, state, timeMs } });
  };
  const latestSave = useRef(save);
  useEffect(() => {
    latestSave.current = save;
  });
  useEffect(() => latestSave.current(), [id, state, clock.paused]);
  useEffect(() => () => latestSave.current(), []);

  // Rung khi số vừa điền bị tô đỏ. Xét sau khi bàn đã đổi, không xét lúc bấm: chạm ô rồi bấm số thật nhanh thì lúc bấm
  // màn hình chưa kịp vẽ lại, sẽ xét nhầm ô.
  const before = useRef(state);
  useEffect(() => {
    const steps = before.current?.history.length ?? Infinity;
    before.current = state;
    if (state && state.history.length > steps && showsError(state, state.history[state.history.length - 1].cell)) buzz(ERROR_BUZZ_MS);
  }, [state]);

  /** Kỷ lục của các ván khác. Ván này thắng nhanh hơn mà đủ điều kiện thì chính nó là kỷ lục. */
  const bestOther = useMemo(() => bestTime(GAME, board, id), [board, id]);
  const time = clock.shown;
  const isRecord = won && isClean(state) && (bestOther === null || time < bestOther);
  const best = isRecord ? time : bestOther;
  const streak = useStreak(daily, won);

  // Tính từ ván mới nhất, không từ ván đang vẽ: hai thao tác sát nhau thì lần sau không đè mất lần trước.
  const act = (f: (s: State, g: Game) => State) =>
    setGame((g) => {
      const next = g.state && f(g.state, g);
      return next === g.state ? g : { ...g, state: next };
    });
  const select = (cell: number | null) => setGame((g) => ({ ...g, selected: cell }));
  const doUndo = () =>
    setGame((g) => (g.state && canUndo(g.state) ? { ...g, state: undo(g.state), selected: g.state.history[g.state.history.length - 1].cell } : g));

  /** Hiện bước `index` của gợi ý. Tới ô cần điền (hoặc ô sai) thì chọn luôn ô đó. */
  const showHint = (forState: State, h: Hint, index: number) => {
    setAsked({ for: forState, hint: h, index });
    const step = h.kind === 'steps' ? h.steps[index] : null;
    if (h.kind === 'wrong') select(h.cell);
    else if (step && 'digit' in step) select(step.cell);
  };
  const askHint = () => {
    const found = state && findHint(state, selected);
    if (!found) return;
    const next = state.helped ? state : { ...state, helped: true };
    // Vừa điền thêm số mà màn hình chưa vẽ lại thì gợi ý này đã cũ: giữ số vừa điền, bỏ gợi ý.
    setGame((g) => (g.state === state ? { ...g, state: next } : g));
    showHint(next, found, 0);
  };

  const steps = hint?.hint.kind === 'steps' ? hint.hint.steps : null;
  const more = !!hint && !!steps && hint.index < steps.length - 1;
  const step = steps ? steps[hint!.index] : null;
  const wrong = state ? wrongCells(state) : [];
  const stuck = playing && isFull(state) && !state.marked.length && !instant;
  const shownWrong = !state ? [] : instant ? wrong : [...state.marked, ...(hint?.hint.kind === 'wrong' ? [hint.hint.cell] : [])];

  const note = (): string => {
    if (!state) return 'Đang tạo đề…';
    if (won) {
      if (daily) return `Hoàn thành! ${formatTime(time)} · chuỗi ${streak} ngày`;
      const why = state.helped ? ' · có trợ giúp, không tính kỷ lục' : instant ? ' · báo sai ngay, không tính kỷ lục' : '';
      return `Hoàn thành! ${formatTime(time)}${isRecord ? ' · kỷ lục mới' : why}`;
    }
    if (hint?.hint.kind === 'wrong') return 'Ô này đang sai';
    if (step) return `${steps!.length > 1 ? `Bước ${hint!.index + 1}/${steps!.length}: ` : ''}${explain(step)}`;
    if (isFull(state)) return `Còn ${wrong.length} ô sai`;
    if (noting) return 'Đang ghi chú: số bấm vào thành số nhỏ';
    if (selected === null) return 'Chạm một ô rồi chạm số';
    if (state.given[selected]) return 'Ô cho sẵn, không sửa được';
    return state.cells[selected] ? 'Chạm lại số đó hoặc bấm Xóa để bỏ' : 'Chạm số để điền vào ô';
  };

  const off = !playing || clock.paused;
  return (
    <SoloLayout
      title="Sudoku"
      subtitle={`${daily ? `Thử thách ${dayLabel(daily)} · mức` : 'Mức'} ${label}${state ? ` · ${state.given.filter((v) => v).length} ô cho sẵn` : ''}${instant ? ' · báo sai ngay' : ''}`}
      right={<PauseButton onPress={clock.pause} disabled={off} />}
      stats={[
        { label: 'Ô trống', value: state ? String(state.cells.filter((v) => !v).length) : '–' },
        { label: 'Thời gian', value: formatTime(time) },
        daily
          ? { label: 'Chuỗi ngày', value: String(streak), highlight: won }
          : { label: 'Kỷ lục', value: best === null ? '–' : formatTime(best), highlight: isRecord },
      ]}
      note={{ text: note(), highlight: won || !!hint || stuck }}
      noteLines={2}
      renderBoard={(width) => (
        <SudokuBoard
          width={width}
          given={state?.given ?? EMPTY_BOARD}
          cells={state?.cells ?? EMPTY_BOARD}
          notes={state?.notes ?? EMPTY_BOARD}
          wrong={shownWrong}
          selected={won ? null : selected}
          step={step}
          onSelect={(i) => (off ? undefined : select(i))}
        />
      )}
      cover={
        !state ? (
          <BoardCover title="Đang tạo đề…" delayMs={COVER_DELAY_MS}>
            <ActivityIndicator color={t.primary} />
          </BoardCover>
        ) : clock.paused ? (
          <PauseCover sub="Đồng hồ đang dừng. Bàn được che lại." onResume={clock.resume} />
        ) : null
      }
      pad={
        <NumberPad
          missing={missingOf(state?.cells ?? EMPTY_BOARD)}
          noting={noting}
          disabled={off}
          onPress={(d) => act((s, g) => pressDigit(s, g.selected, d, g.noting))}
        />
      }
      controls={
        won && daily ? (
          <Button label="Về trang chủ" icon="home" variant="primary" onPress={onBack} style={styles.again} />
        ) : won ? (
          <Button label="Ván mới" icon="replay" variant="primary" onPress={() => setGame(startGame(difficulty, instant))} style={styles.again} />
        ) : (
          <>
            <Button label="Đi lại" icon="undo" layout="stack" onPress={doUndo} disabled={off || !canUndo(state)} style={styles.flex} />
            <Button label="Xóa" icon="erase" layout="stack" onPress={() => act((s, g) => erase(s, g.selected))} disabled={off} style={styles.flex} />
            <Button
              label="Ghi chú"
              icon="pencil"
              layout="stack"
              variant={noting ? 'primary' : 'secondary'}
              selected={noting}
              onPress={() => setGame((g) => ({ ...g, noting: !g.noting }))}
              disabled={off}
              style={styles.flex}
            />
            {more ? (
              <Button label="Tiếp" icon="play" layout="stack" variant="primary" onPress={() => showHint(hint.for, hint.hint, hint.index + 1)} disabled={off} style={styles.flex} />
            ) : stuck && !hint ? (
              <Button label="Xem ô sai" icon="hint" layout="stack" variant="primary" onPress={() => act(revealWrong)} disabled={off} style={styles.flex} />
            ) : (
              <Button label="Gợi ý" icon="hint" layout="stack" onPress={askHint} disabled={off} style={styles.flex} />
            )}
          </>
        )
      }
      onBack={onBack}
    />
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 }, again: { flex: 1, minHeight: 60 } });
