import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type Difficulty,
  type Side,
  type XiangqiResult,
  KING,
  Position,
  START_FEN,
  boardResult,
  chooseMove,
  evaluateForSideToMove,
  moveFrom,
  moveTo,
  notation,
  otherSide,
  sideOf,
} from './engine';
import { XiangqiBoard, XiangqiPiece } from './XiangqiBoard';
import type { GameProps } from '../registry';
import { Button, PlayerCard, ScoreRow, Screen, Segmented, useBackHandler } from '../../ui/components';
import { useTheme } from '../../ui/theme';

interface Settings {
  opponent: 'ai' | 'human';
  difficulty: Difficulty;
  /** Bên của bạn ở ván đầu (chơi với máy). Hai người chơi thì Người 1 cầm Đỏ ở ván đầu. */
  firstSide: Side;
}

const DEFAULT_SETTINGS: Settings = { opponent: 'ai', difficulty: 'medium', firstSide: 'r' };
const SIDE_NAME: Record<Side, string> = { r: 'Đỏ', b: 'Đen' };

export function XiangqiGame({ onExit }: GameProps) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [playing, setPlaying] = useState(false);
  if (playing) return <XiangqiPlay settings={settings} onBack={() => setPlaying(false)} />;
  return <XiangqiSetup settings={settings} onChange={setSettings} onStart={() => setPlaying(true)} onBack={onExit} />;
}

// ───────────────────────────── Thiết lập ván ─────────────────────────────

function XiangqiSetup({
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
    <Screen title="Cờ tướng" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.setup}>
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
                { value: 'r', label: 'Đỏ (đi trước)' },
                { value: 'b', label: 'Đen' },
              ]}
            />
          </>
        ) : null}
        <View style={[styles.rules, { backgroundColor: t.surfaceAlt }]}>
          <Text style={[styles.rulesText, { color: t.textMuted }]}>
            Hết nước đi là thua, kể cả khi không bị chiếu. Chiếu mãi bị xử thua; các kiểu lặp nước khác xử hòa. Tự
            động hòa khi cả hai bên hết Xe, Mã, Pháo, Tốt, hoặc 50 nước mỗi bên không ăn quân. Hai bên đổi màu
            quân sau mỗi ván.
          </Text>
        </View>
        <Button label="Bắt đầu" variant="primary" onPress={onStart} />
      </ScrollView>
    </Screen>
  );
}

// ───────────────────────────── Chơi ─────────────────────────────

interface Score {
  a: number;
  b: number;
  draws: number;
}

function addResult(score: Score, result: XiangqiResult | null, sideOfA: Side): Score {
  if (!result) return score;
  if (result.kind === 'draw') return { ...score, draws: score.draws + 1 };
  return result.winner === sideOfA ? { ...score, a: score.a + 1 } : { ...score, b: score.b + 1 };
}

function XiangqiPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const t = useTheme();
  const vsAI = settings.opponent === 'ai';
  const nameA = vsAI ? 'Bạn' : 'Người 1';
  const nameB = vsAI ? 'Máy' : 'Người 2';

  // Thế cờ thay đổi tại chỗ; `version` tăng mỗi lần đi để vẽ lại.
  const posRef = useRef(Position.fromFen(START_FEN));
  const pos = posRef.current;
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  /** Các nước đã đi và ký hiệu của chúng (để đi lại và hiển thị). */
  const movesRef = useRef<Array<{ move: number; text: string }>>([]);
  const [manualResult, setManualResult] = useState<XiangqiResult | null>(null);
  const [sideOfA, setSideOfA] = useState<Side>(vsAI ? settings.firstSide : 'r');
  const [committed, setCommitted] = useState<Score>({ a: 0, b: 0, draws: 0 });
  const [selected, setSelected] = useState<number | null>(null);
  const [boardWidth, setBoardWidth] = useState(0);

  const moves = movesRef.current;
  const legal = useMemo(() => pos.legalMoves(), [pos, version]);
  const result = useMemo(() => manualResult ?? boardResult(pos), [pos, version, manualResult]);
  const turn = sideOf(pos.side);
  const aiSide = vsAI ? otherSide(sideOfA) : null;
  const thinking = !result && turn === aiSide;
  const score = addResult(committed, result, sideOfA);
  const nameOf = (s: Side) => (s === sideOfA ? nameA : nameB);
  const cells = useMemo(() => pos.b.slice(), [pos, version]);

  const doMove = useCallback(
    (m: number) => {
      const text = notation(pos, m);
      pos.make(m);
      movesRef.current.push({ move: m, text });
      setSelected(null);
      bump();
    },
    [pos],
  );

  // Máy đi.
  useEffect(() => {
    if (!thinking) return;
    const id = setTimeout(() => {
      const m = chooseMove(pos, settings.difficulty);
      if (m >= 0) doMove(m);
    }, 120);
    return () => clearTimeout(id);
  }, [thinking, version, pos, settings.difficulty, doMove]);

  const targets = useMemo(() => {
    const map = new Map<number, boolean>();
    if (selected !== null) {
      for (const m of legal) if (moveFrom(m) === selected) map.set(moveTo(m), pos.b[moveTo(m)] !== 0);
    }
    return map;
  }, [legal, selected, pos, version]);

  const onSquare = useCallback(
    (i: number) => {
      if (result || thinking) return;
      const pc = pos.b[i];
      const mine = pc !== 0 && sideOf(pc & 8) === turn;
      if (selected !== null) {
        const m = legal.find((mm) => moveFrom(mm) === selected && moveTo(mm) === i);
        if (m !== undefined) {
          doMove(m);
          return;
        }
        setSelected(mine && i !== selected ? i : null);
        return;
      }
      if (mine) setSelected(i);
    },
    [result, thinking, pos, turn, selected, legal, doMove],
  );

  // Đi lại: chơi với máy thì lùi về lượt của bạn (thường là 2 nước), 2 người thì lùi 1 nước.
  const undoCount = (() => {
    if (manualResult) return 0;
    if (!vsAI) return moves.length ? 1 : 0;
    if (thinking) return 0;
    // Nước thứ i (đếm từ 0) do Đỏ đi nếu i chẵn.
    for (let i = moves.length - 1; i >= 0; i--) {
      if ((i % 2 === 0 ? 'r' : 'b') === sideOfA) return moves.length - i;
    }
    return 0;
  })();

  const doUndo = () => {
    for (let i = 0; i < undoCount; i++) {
      pos.unmake();
      movesRef.current.pop();
    }
    setSelected(null);
    bump();
  };

  const nextGame = () => {
    setCommitted(score);
    setSideOfA(otherSide(sideOfA));
    posRef.current = Position.fromFen(START_FEN);
    movesRef.current = [];
    setManualResult(null);
    setSelected(null);
    bump();
  };

  const confirmResign = () => {
    const loser = vsAI ? sideOfA : turn;
    Alert.alert(
      'Xin thua?',
      vsAI ? 'Bạn chịu thua ván này.' : `${nameOf(loser)} (${SIDE_NAME[loser]}) chịu thua ván này.`,
      [
        { text: 'Không', style: 'cancel' },
        { text: 'Xin thua', style: 'destructive', onPress: () => setManualResult({ kind: 'resign', winner: otherSide(loser) }) },
      ],
    );
  };

  const canOfferDraw = !result && moves.length >= 2 && !thinking;
  const offerDraw = () => {
    if (vsAI) {
      const s = evaluateForSideToMove(pos);
      const aiScore = turn === aiSide ? s : -s;
      if (aiScore <= 50) {
        Alert.alert('Máy đồng ý hòa', undefined, [{ text: 'OK' }]);
        setManualResult({ kind: 'draw', reason: 'agreed' });
      } else {
        Alert.alert('Máy từ chối hòa', 'Máy thấy mình đang có lợi thế.', [{ text: 'OK' }]);
      }
      return;
    }
    const offerer = turn;
    Alert.alert(
      'Đề nghị hòa',
      `${nameOf(offerer)} (${SIDE_NAME[offerer]}) đề nghị hòa. ${nameOf(otherSide(offerer))} (${SIDE_NAME[otherSide(offerer)]}) có đồng ý không?`,
      [
        { text: 'Từ chối', style: 'cancel' },
        { text: 'Đồng ý', onPress: () => setManualResult({ kind: 'draw', reason: 'agreed' }) },
      ],
    );
  };

  const inProgress = moves.length > 0 && !result;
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

  const who = (s: Side) => (vsAI ? nameOf(s) : `${nameOf(s)} (${SIDE_NAME[s]})`);
  const inCheck = pos.inCheck();
  let status: string;
  if (!result) {
    if (thinking) status = 'Máy đang nghĩ…';
    else status = vsAI ? `Lượt của bạn (${SIDE_NAME[turn]})` : `Lượt ${nameOf(turn)} (${SIDE_NAME[turn]})`;
    if (inCheck && !thinking) status += ' · Chiếu tướng!';
  } else if (result.kind === 'checkmate') status = `Chiếu hết! ${who(result.winner)} thắng`;
  else if (result.kind === 'stalemate') status = `${who(otherSide(result.winner))} hết nước đi. ${who(result.winner)} thắng`;
  else if (result.kind === 'perpetual') status = `${who(otherSide(result.winner))} chiếu mãi bị xử thua`;
  else if (result.kind === 'resign') status = `${who(otherSide(result.winner))} xin thua. ${who(result.winner)} thắng`;
  else {
    status = {
      repetition: 'Hòa: lặp nước',
      'no-attackers': 'Hòa: hai bên hết quân tấn công',
      fifty: 'Hòa: 50 nước không ăn quân',
      agreed: 'Hòa (thỏa thuận)',
    }[result.reason];
  }

  const last = moves.length ? moves[moves.length - 1] : null;
  const lastBy: Side = moves.length % 2 === 1 ? 'r' : 'b';
  const orientation: Side = vsAI ? sideOfA : 'r';
  const kingSquare = pos.kings[pos.side ? 1 : 0];

  return (
    <Screen title="Cờ tướng" onBack={leave}>
      <ScoreRow
        draws={score.draws}
        left={
          <PlayerCard
            name={nameA}
            icon={<XiangqiPiece code={`${sideOfA}K`} size={32} />}
            wins={score.a}
            active={!result && turn === sideOfA}
            accent={t.primary}
          />
        }
        right={
          <PlayerCard
            name={nameB}
            icon={<XiangqiPiece code={`${otherSide(sideOfA)}K`} size={32} />}
            wins={score.b}
            active={!result && turn !== sideOfA}
            accent={t.primary}
          />
        }
      />

      <Text
        style={[styles.status, { color: result ? t.primary : t.text }, result && { fontWeight: '700' }]}
        accessibilityLiveRegion="polite"
      >
        {status}
      </Text>
      <Text style={[styles.lastMove, { color: t.textMuted }]}>
        {last ? `Nước vừa đi: ${SIDE_NAME[lastBy]} ${last.text}` : ' '}
      </Text>

      <View
        style={styles.boardArea}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          // Bàn cao 10 ô, rộng 9 ô.
          setBoardWidth(Math.floor(Math.min(width - 16, (height * 9) / 10)));
        }}
      >
        {boardWidth > 0 ? (
          <XiangqiBoard
            cells={cells}
            orientation={orientation}
            width={boardWidth}
            selected={selected}
            targets={targets}
            lastMove={last ? { from: moveFrom(last.move), to: moveTo(last.move) } : null}
            checkSquare={inCheck && (pos.b[kingSquare] & 7) === KING ? kingSquare : null}
            disabled={thinking || !!result}
            onSquare={onSquare}
          />
        ) : null}
      </View>

      <View style={styles.controls}>
        <Button label="Đi lại" onPress={doUndo} disabled={undoCount === 0} style={styles.flex} />
        {result ? (
          <Button label="Ván tiếp" variant="primary" onPress={nextGame} style={styles.flex} />
        ) : (
          <>
            <Button label="Hòa" onPress={offerDraw} disabled={!canOfferDraw} style={styles.flex} />
            <Button
              label="Xin thua"
              variant="danger"
              onPress={confirmResign}
              disabled={!inProgress || thinking}
              style={styles.flex}
            />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  setup: { padding: 16, paddingTop: 4 },
  rules: { borderRadius: 12, padding: 14, marginBottom: 20 },
  rulesText: { fontSize: 14, lineHeight: 20 },
  status: { textAlign: 'center', fontSize: 17, marginTop: 12, paddingHorizontal: 16 },
  lastMove: { textAlign: 'center', fontSize: 14, marginTop: 2 },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  controls: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  flex: { flex: 1 },
});
