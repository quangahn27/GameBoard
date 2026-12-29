// Màn hình chơi dò mìn (docs/luat-do-min.md). Ván được lưu sau mỗi thao tác; mở lại màn hình thì chơi tiếp ván dở.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, Vibration, View } from 'react-native';

import { DominBoard } from '@/components/games/domin/DominBoard';
import { SoloLayout } from '@/components/solo/SoloLayout';
import { Button, PauseButton, PauseCover, Segmented } from '@/components/ui';
import { gameInfo } from '@/constants/games';
import { useSoloClock } from '@/hooks/useSoloClock';
import {
  CONFIGS,
  type Hint,
  type State,
  type TapMode,
  findHint,
  holdCell,
  minesLeft,
  newGame,
  parseState,
  progressOf,
  tapCell,
} from '@/libs/engines/domin/engine';
import { formatTime } from '@/libs/format';
import { randomSeed } from '@/libs/rng';
import { bestTime, clearSave, loadSave, newGameId, writeSave } from '@/libs/storage';
import type { GameSettings, PlayProps, SoloGameInfo } from '@/types';

const GAME = 'domin';
const INFO = gameInfo(GAME) as SoloGameInfo;
const TAP_MODES = [
  { value: 'open' as const, label: 'Mở', icon: 'tap' as const },
  { value: 'flag' as const, label: 'Cắm cờ', icon: 'flag' as const },
];
const MODE_NOTE: Record<TapMode, string> = { open: 'Chạm để mở, giữ để cắm cờ', flag: 'Chạm để cắm cờ, giữ để mở' };
/** Rung nhẹ khi giữ đủ lâu (ms), để biết mà nhấc tay. */
const HOLD_BUZZ_MS = 25;

interface Game {
  /** Mã của ván, để mỗi ván chỉ có một dòng kết quả. */
  id: string;
  state: State;
}

const startGame = (s: Pick<State, 'difficulty' | 'noGuess'>): Game => ({ id: newGameId(), state: newGame(s.difficulty, s.noGuess, randomSeed()) });

/** Ván dở nếu có, không thì ván mới theo thiết lập. `timeMs`: thời gian đã chơi. */
function openGame(settings: GameSettings): Game & { timeMs: number } {
  const data = loadSave(GAME, INFO.saveVersion)?.data as { id?: unknown; state?: unknown; timeMs?: unknown } | null | undefined;
  const state = parseState(data?.state);
  if (state && typeof data?.id === 'string' && typeof data.timeMs === 'number' && data.timeMs >= 0) return { id: data.id, state, timeMs: data.timeMs };
  return { ...startGame({ difficulty: settings.difficulty, noGuess: settings.variant !== 'random' }), timeMs: 0 };
}

function hintText(h: Hint): string {
  const why = {
    single: h.mines.length ? 'Số được khoanh đã đủ mìn (chấm đỏ)' : 'Quanh ô được khoanh không có mìn',
    pair: 'So hai số được khoanh',
    count: 'Đã biết hết các ô có mìn',
    guess: 'Khó suy ra, có thể phải đoán',
  }[h.rule];
  return `${why}: ô xanh ${h.wrongFlag ? 'an toàn, cờ ở đó sai' : 'an toàn'}`;
}

export function DominPlay({ settings, onBack }: PlayProps) {
  const [opened] = useState(() => openGame(settings));
  const [game, setGame] = useState<Game>(opened);
  const [mode, setMode] = useState<TapMode>('open');
  // Gợi ý chỉ đúng với thế bàn lúc hỏi: `for` khác thế hiện tại thì bỏ.
  const [asked, setAsked] = useState<{ for: State; hint: Hint } | null>(null);
  const { id, state } = game;
  const { status, helped } = state;
  const hint = asked?.for === state ? asked.hint : null;
  const playing = status === 'playing';
  const over = status === 'won' || status === 'lost';
  const cfg = CONFIGS[state.difficulty];
  const clock = useSoloClock(id, playing, opened.timeMs);
  const { read } = clock;

  // Lưu ván sau mỗi thao tác, khi tạm dừng (kể cả app xuống nền) và khi rời màn hình. Hết ván thì chỉ giữ kết quả.
  // Đặt sau useSoloClock: lúc này đồng hồ của ván vừa xong đã dừng.
  const board = INFO.boardKey({ ...settings, difficulty: state.difficulty, variant: state.noGuess ? 'safe' : 'random' });
  const save = () => {
    if (status === 'ready') return clearSave(GAME);
    const timeMs = read();
    if (over) return clearSave(GAME, { id, game: GAME, board, won: status === 'won', timeMs, clean: !helped });
    const label = INFO.difficulties?.find((d) => d.value === state.difficulty)?.label;
    writeSave(GAME, INFO.saveVersion, { summary: `${label} · đã mở ${progressOf(state)}%`, data: { id, state, timeMs } });
  };
  const latestSave = useRef(save);
  useEffect(() => {
    latestSave.current = save;
  });
  useEffect(() => latestSave.current(), [id, state, clock.paused]);
  useEffect(() => () => latestSave.current(), []);

  /** Kỷ lục của các ván khác. Ván này thắng nhanh hơn mà không dùng gợi ý thì chính nó là kỷ lục. */
  const bestOther = useMemo(() => bestTime(GAME, board, id), [board, id]);
  const time = clock.shown;
  const isRecord = status === 'won' && !helped && (bestOther === null || time < bestOther);
  const best = isRecord ? time : bestOther;

  // Tính từ thế mới nhất, không từ thế đang vẽ: hai lần chạm sát nhau thì lần sau không đè mất lần trước.
  const act = (f: (s: State) => State) =>
    setGame((g) => {
      const next = f(g.state);
      return next === g.state ? g : { id: g.id, state: next };
    });
  const restart = () => setGame(startGame(state));
  const askRestart = () => {
    if (!playing) return restart();
    Alert.alert('Chơi ván mới?', 'Ván đang chơi sẽ bị bỏ.', [
      { text: 'Không', style: 'cancel' },
      { text: 'Ván mới', style: 'destructive', onPress: restart },
    ]);
  };
  const askHint = () => {
    const found = findHint(state);
    if (!found) return;
    const next = helped ? state : { ...state, helped: true };
    setGame({ id, state: next });
    setAsked({ for: next, hint: found });
  };

  const note = () => {
    if (status === 'won') return `Thắng! ${formatTime(time)}${isRecord ? ' · kỷ lục mới' : helped ? ' · có gợi ý, không tính kỷ lục' : ''}`;
    if (status === 'lost') return `Trúng mìn! Đã mở ${progressOf(state)}% bàn`;
    if (hint) return hintText(hint);
    return state.mayGuess ? 'Bàn này có thể phải đoán' : MODE_NOTE[mode];
  };

  return (
    <SoloLayout
      title="Dò mìn"
      subtitle={`Bàn ${cfg.cols}×${cfg.rows} · ${cfg.mines} mìn${state.noGuess ? '' : ' · ngẫu nhiên'}`}
      right={<PauseButton onPress={clock.pause} disabled={!playing || clock.paused} />}
      stats={[
        { label: 'Mìn', value: String(minesLeft(state)) },
        { label: 'Thời gian', value: formatTime(time) },
        { label: 'Kỷ lục', value: best === null ? '–' : formatTime(best), highlight: isRecord },
      ]}
      note={{ text: note(), highlight: over || !!hint }}
      boardRatio={cfg.rows / cfg.cols}
      renderBoard={(width) => (
        <DominBoard
          state={state}
          width={width}
          hint={hint}
          onTap={(i) => act((s) => tapCell(s, i, mode))}
          onHold={(i) => {
            if (holdCell(state, i, mode) !== state) Vibration.vibrate(HOLD_BUZZ_MS);
            act((s) => holdCell(s, i, mode));
          }}
        />
      )}
      cover={clock.paused ? <PauseCover sub="Đồng hồ đang dừng. Bàn được che lại." onResume={clock.resume} /> : null}
      controls={
        <>
          <View style={styles.mode}>
            <Segmented label="Chạm để" options={TAP_MODES} value={mode} onChange={setMode} layout="stack" />
          </View>
          <Button label="Gợi ý" icon="hint" layout="stack" onPress={askHint} disabled={!playing || clock.paused} style={styles.flex} />
          <Button label="Ván mới" icon="replay" layout="stack" variant={over ? 'primary' : 'secondary'} onPress={askRestart} style={styles.flex} />
        </>
      }
      onBack={onBack}
    />
  );
}

const styles = StyleSheet.create({ mode: { flex: 2 }, flex: { flex: 1 } });
