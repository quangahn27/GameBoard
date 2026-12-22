import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';

import { chooseMove, type Difficulty } from './ai';
import { CaroBoard } from './CaroBoard';
import {
  CARO_MODES,
  type CaroModeId,
  type CaroResult,
  type CaroState,
  type Player,
  agreeDraw,
  createGame,
  other,
  play,
  resign,
  undo,
} from './engine';
import { OMark, XMark } from './pieces';
import type { GameProps } from '../registry';
import { Button, Screen, Segmented } from '../../ui/components';
import { useTheme } from '../../ui/theme';

interface Settings {
  mode: CaroModeId;
  opponent: 'ai' | 'human';
  difficulty: Difficulty;
  /** Quân của bạn ở ván đầu (chơi với máy). Hai người chơi thì Người 1 cầm X ở ván đầu. */
  firstSide: Player;
}

const DEFAULT_SETTINGS: Settings = {
  mode: '15x15',
  opponent: 'ai',
  difficulty: 'medium',
  firstSide: 'X',
};

/** Toàn bộ game caro: màn hình thiết lập → màn hình chơi. */
export function CaroGame({ onExit }: GameProps) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return <CaroPlay settings={settings} onBack={() => setPlaying(false)} />;
  }
  return (
    <CaroSetup
      settings={settings}
      onChange={setSettings}
      onStart={() => setPlaying(true)}
      onBack={onExit}
    />
  );
}

function useBackHandler(handler: () => boolean) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => sub.remove();
  }, [handler]);
}

// ───────────────────────────── Thiết lập ván ─────────────────────────────

function CaroSetup({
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
    <Screen title="Cờ caro" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.setup}>
        <Segmented
          label="Bàn cờ"
          value={settings.mode}
          onChange={(v) => set('mode', v)}
          options={[
            { value: '15x15', label: '15×15 · 5 quân' },
            { value: '3x3', label: 'X O 3×3' },
          ]}
        />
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
              value={settings.firstSide}
              onChange={(v) => set('firstSide', v)}
              options={[
                { value: 'X', label: 'X (đi trước)' },
                { value: 'O', label: 'O (đi sau)' },
              ]}
            />
          </>
        ) : null}

        <View style={[styles.rules, { backgroundColor: t.surfaceAlt }]}>
          {settings.mode === '15x15' ? (
            <Text style={[styles.rulesText, { color: t.textMuted }]}>
              5 quân liên tiếp trở lên là thắng. Dãy bị quân đối phương chặn cả hai đầu thì không
              tính. Mép bàn không tính là bị chặn. X đi trước, hai bên đổi quân sau mỗi ván.
            </Text>
          ) : (
            <Text style={[styles.rulesText, { color: t.textMuted }]}>
              3 quân liên tiếp (ngang, dọc, chéo) là thắng. Kín bàn thì hòa. X đi trước, hai bên đổi
              quân sau mỗi ván.
            </Text>
          )}
        </View>

        <Button label="Bắt đầu" variant="primary" onPress={onStart} />
      </ScrollView>
    </Screen>
  );
}

// ───────────────────────────── Chơi ─────────────────────────────

/** Điểm trong phiên chơi: `a` là Bạn/Người 1, `b` là Máy/Người 2. */
interface Score {
  a: number;
  b: number;
  draws: number;
}

function addResult(score: Score, result: CaroResult | null, sideOfA: Player): Score {
  if (!result) return score;
  if (result.kind === 'draw') return { ...score, draws: score.draws + 1 };
  return result.winner === sideOfA ? { ...score, a: score.a + 1 } : { ...score, b: score.b + 1 };
}

function CaroPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const t = useTheme();
  const config = CARO_MODES[settings.mode];
  const vsAI = settings.opponent === 'ai';
  const nameA = vsAI ? 'Bạn' : 'Người 1';
  const nameB = vsAI ? 'Máy' : 'Người 2';

  const [state, setState] = useState<CaroState>(() => createGame(config));
  /** Quân của bên A ở ván hiện tại; đổi sau mỗi ván. */
  const [sideOfA, setSideOfA] = useState<Player>(vsAI ? settings.firstSide : 'X');
  /** Điểm các ván đã xong (không tính ván đang chơi). */
  const [committed, setCommitted] = useState<Score>({ a: 0, b: 0, draws: 0 });
  const [boardWidth, setBoardWidth] = useState(0);

  const aiSide = vsAI ? other(sideOfA) : null;
  const thinking = !state.result && state.turn === aiSide;
  const score = addResult(committed, state.result, sideOfA);
  const nameOf = (p: Player) => (p === sideOfA ? nameA : nameB);

  // Máy đi.
  useEffect(() => {
    if (!thinking) return;
    const id = setTimeout(
      () => {
        const m = chooseMove(state, settings.difficulty);
        setState((s) => (s === state ? play(s, m) : s));
      },
      config.size === 3 ? 450 : 250,
    );
    return () => clearTimeout(id);
  }, [thinking, state, settings.difficulty, config.size]);

  const onPressCell = useCallback(
    (i: number) => setState((s) => (s.board[i] || s.result ? s : play(s, i))),
    [],
  );

  // Đi lại: chơi với máy thì lùi về lượt của bạn (thường là 2 nước), 2 người thì lùi 1 nước.
  const undoCount = useMemo(() => {
    const r = state.result;
    if (r && r.kind !== 'win' && !(r.kind === 'draw' && r.reason === 'full')) return 0;
    if (!vsAI) return state.moves.length ? 1 : 0;
    if (thinking) return 0;
    for (let i = state.moves.length - 1; i >= 0; i--) {
      const mover: Player = i % 2 === 0 ? 'X' : 'O';
      if (mover === sideOfA) return state.moves.length - i;
    }
    return 0;
  }, [state, vsAI, thinking, sideOfA]);

  const nextGame = () => {
    setCommitted(score);
    setSideOfA(other(sideOfA));
    setState(createGame(config));
  };

  const confirmResign = () => {
    const loser = vsAI ? sideOfA : state.turn;
    Alert.alert('Xin thua?', vsAI ? 'Bạn chịu thua ván này.' : `${nameOf(loser)} (${loser}) chịu thua ván này.`, [
      { text: 'Không', style: 'cancel' },
      { text: 'Xin thua', style: 'destructive', onPress: () => setState((s) => resign(s, loser)) },
    ]);
  };

  const confirmDraw = () => {
    Alert.alert('Hòa?', 'Hai bên đồng ý hòa ván này.', [
      { text: 'Không', style: 'cancel' },
      { text: 'Hòa', onPress: () => setState((s) => agreeDraw(s)) },
    ]);
  };

  const inProgress = state.moves.length > 0 && !state.result;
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

  let status: string;
  const r = state.result;
  if (r?.kind === 'win' || r?.kind === 'resign') {
    const who = nameOf(r.winner);
    const how = r.kind === 'resign' ? ' (đối phương xin thua)' : '';
    status = vsAI ? (r.winner === sideOfA ? `Bạn thắng!${how}` : `Máy thắng${how}`) : `${who} (${r.winner}) thắng!${how}`;
  } else if (r?.kind === 'draw') {
    status = r.reason === 'full' ? 'Hòa: kín bàn' : 'Hòa';
  } else if (thinking) {
    status = 'Máy đang nghĩ…';
  } else {
    status = vsAI ? `Lượt của bạn (${state.turn})` : `Lượt ${nameOf(state.turn)} (${state.turn})`;
  }

  const title = settings.mode === '15x15' ? 'Caro 15×15' : 'X O 3×3';

  return (
    <Screen title={title} onBack={leave}>
      <View style={styles.scoreRow}>
        <PlayerCard name={nameA} side={sideOfA} wins={score.a} active={!r && state.turn === sideOfA} />
        <View style={styles.draws}>
          <Text style={[styles.drawsNum, { color: t.textMuted }]}>{score.draws}</Text>
          <Text style={[styles.drawsLabel, { color: t.textMuted }]}>hòa</Text>
        </View>
        <PlayerCard name={nameB} side={other(sideOfA)} wins={score.b} active={!r && state.turn !== sideOfA} />
      </View>

      <Text
        style={[styles.status, { color: r ? t.primary : t.text }, r && { fontWeight: '700' }]}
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
          <CaroBoard state={state} width={boardWidth} disabled={thinking || !!r} onPressCell={onPressCell} />
        ) : null}
      </View>

      <View style={styles.controls}>
        <Button
          label="Đi lại"
          onPress={() => setState((s) => undo(s, undoCount))}
          disabled={undoCount === 0}
          style={styles.flex}
        />
        {r ? (
          <Button label="Ván tiếp" variant="primary" onPress={nextGame} style={styles.flex} />
        ) : (
          <>
            {!vsAI ? <Button label="Hòa" onPress={confirmDraw} disabled={!inProgress} style={styles.flex} /> : null}
            <Button label="Xin thua" variant="danger" onPress={confirmResign} disabled={!inProgress || thinking} style={styles.flex} />
          </>
        )}
      </View>
    </Screen>
  );
}

function PlayerCard({ name, side, wins, active }: { name: string; side: Player; wins: number; active: boolean }) {
  const t = useTheme();
  const color = side === 'X' ? t.x : t.o;
  return (
    <View
      style={[
        styles.player,
        { backgroundColor: t.surface, borderColor: active ? color : t.border },
        active && { borderWidth: 2 },
      ]}
    >
      <Svg width={28} height={28}>
        {side === 'X' ? <XMark x={0} y={0} size={28} color={color} /> : <OMark x={0} y={0} size={28} color={color} />}
      </Svg>
      <Text style={[styles.playerName, { color: t.text }]} numberOfLines={1}>
        {name}
      </Text>
      <Text style={[styles.playerWins, { color: t.text }]}>{wins}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  setup: { padding: 16, paddingTop: 4 },
  rules: { borderRadius: 12, padding: 14, marginBottom: 20 },
  rulesText: { fontSize: 14, lineHeight: 20 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 },
  player: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 52,
  },
  playerName: { flex: 1, fontSize: 16, fontWeight: '600' },
  playerWins: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  draws: { alignItems: 'center', minWidth: 36 },
  drawsNum: { fontSize: 18, fontWeight: '600' },
  drawsLabel: { fontSize: 12 },
  status: { textAlign: 'center', fontSize: 17, marginTop: 14, marginBottom: 6, paddingHorizontal: 16 },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  controls: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  flex: { flex: 1 },
});
