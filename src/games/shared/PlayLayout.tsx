// Khung chung của màn hình chơi: tỉ số, dòng trạng thái, bàn cờ tự co theo màn hình, hàng nút.
import { type ReactNode, useEffect, useReducer, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BOARD_FRAME, BoardFrame, Button, PlayerCard, ScoreRow, Screen, StatusPlate } from '../../ui/components';
import { SERIF, useTheme } from '../../ui/theme';
import { type ClockState, formatClock, timeLeft } from './clock';
import type { Match } from './useMatch';

export function PlayLayout<Side extends string>({
  title,
  match,
  renderIcon,
  accent,
  status,
  statusSub,
  boardRatio = 1,
  boardPaddingVertical = 8,
  renderBoard,
  children,
}: {
  title: string;
  match: Match<Side, { kind: string }>;
  /** Biểu tượng quân của một bên trên thẻ người chơi. */
  renderIcon: (side: Side) => ReactNode;
  /** Màu viền thẻ người chơi khi tới lượt. Mặc định là màu chính của theme. */
  accent?: (side: Side) => string;
  status: string;
  /** Dòng phụ dưới trạng thái (ví dụ nước vừa đi). */
  statusSub?: string | null;
  /** Tỉ lệ cao / rộng của bàn cờ (cờ tướng 10 / 9). */
  boardRatio?: number;
  boardPaddingVertical?: number;
  /** Vẽ bàn cờ với chiều rộng đã tính sẵn (không gồm khung gỗ). */
  renderBoard: (width: number) => ReactNode;
  /** Phần thêm, vẽ sau cùng (ví dụ hộp chọn phong cấp). */
  children?: ReactNode;
}) {
  const t = useTheme();
  const [boardWidth, setBoardWidth] = useState(0);
  const m = match;
  const accentOf = accent ?? (() => t.primary);

  return (
    <Screen title={title} onBack={m.leave}>
      <ScoreRow
        draws={m.score.draws}
        left={
          <PlayerCard
            name={m.nameA}
            icon={renderIcon(m.sideOfA)}
            wins={m.score.a}
            active={!m.result && m.turn === m.sideOfA}
            accent={accentOf(m.sideOfA)}
          />
        }
        right={
          <PlayerCard
            name={m.nameB}
            icon={renderIcon(m.sideOfB)}
            wins={m.score.b}
            active={!m.result && m.turn === m.sideOfB}
            accent={accentOf(m.sideOfB)}
          />
        }
      />

      {m.clock ? (
        <View style={styles.clockRow}>
          <ClockFace clock={m.clock} side={m.sideOfA} />
          <Pressable
            onPress={m.pause}
            disabled={!m.canPause}
            accessibilityRole="button"
            accessibilityLabel="Tạm dừng"
            hitSlop={8}
            style={({ pressed }) => [
              styles.pauseBtn,
              { borderColor: t.border, backgroundColor: t.surface },
              (pressed || !m.canPause) && { opacity: m.canPause ? 0.6 : 0.35 },
            ]}
          >
            <View style={styles.pauseIcon}>
              <View style={[styles.pauseBar, { backgroundColor: t.text }]} />
              <View style={[styles.pauseBar, { backgroundColor: t.text }]} />
            </View>
          </Pressable>
          <ClockFace clock={m.clock} side={m.sideOfB} />
        </View>
      ) : null}

      <StatusPlate text={m.paused ? 'Tạm dừng' : status} highlight={!!m.result} sub={statusSub} />

      <View
        style={[styles.boardArea, { paddingVertical: boardPaddingVertical }]}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setBoardWidth(Math.floor(Math.min(width - 16 - 2 * BOARD_FRAME, (height - 2 * BOARD_FRAME) / boardRatio)));
        }}
      >
        {boardWidth > 0 ? (
          <BoardFrame>
            <View>
              {/* Tạm dừng thì che bàn cờ, để không ai được lợi thời gian suy nghĩ. Bàn cờ vẫn giữ nguyên bên
                  dưới (không dựng lại), nên hoạt ảnh nước vừa đi không chạy lại khi tiếp tục. */}
              <View importantForAccessibility={m.paused ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={m.paused}>
                {renderBoard(boardWidth)}
              </View>
              {m.paused ? (
                <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: t.surface }]}>
                  <Text style={[styles.coverTitle, { color: t.text }]}>Đã tạm dừng</Text>
                  <Text style={[styles.coverSub, { color: t.textMuted }]}>Đồng hồ đang dừng. Bàn cờ được che lại.</Text>
                  <Button label="Tiếp tục" variant="primary" onPress={m.resume} style={styles.coverBtn} />
                </View>
              ) : null}
            </View>
          </BoardFrame>
        ) : null}
      </View>

      <View style={styles.controls}>
        <Button label="Đi lại" onPress={m.doUndo} disabled={m.undoCount === 0} style={styles.flex} />
        {m.result ? (
          <Button label="Ván tiếp" variant="primary" onPress={m.nextGame} style={styles.flex} />
        ) : (
          <>
            {m.showHint ? (
              <Button
                label={m.hinting ? 'Gợi ý…' : 'Gợi ý'}
                onPress={m.requestHint}
                disabled={!m.canHint}
                style={styles.flex}
              />
            ) : null}
            {m.showDraw ? (
              <Button label="Hòa" onPress={m.offerDraw} disabled={!m.canOfferDraw} style={styles.flex} />
            ) : null}
            <Button
              label="Xin thua"
              variant="danger"
              onPress={m.confirmResign}
              disabled={!m.canResign}
              style={styles.flex}
            />
          </>
        )}
      </View>

      {children}
    </Screen>
  );
}

/** Mặt đồng hồ của một bên. Tự vẽ lại mỗi 100 ms khi đang chạy (màn hình chơi không phải vẽ lại). */
function ClockFace({ clock, side }: { clock: ClockState; side: string }) {
  const t = useTheme();
  const running = clock.running === side;
  const [, tick] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [running]);
  const ms = timeLeft(clock, side, performance.now());
  const low = ms < 10_000;
  return (
    <View
      style={[
        styles.clock,
        { borderColor: running ? t.primary : t.border, backgroundColor: running ? t.primary : t.surface },
      ]}
      accessibilityLabel={`Đồng hồ: còn ${formatClock(ms)}`}
    >
      <Text
        style={[
          styles.clockText,
          { color: running ? t.primaryText : low ? t.danger : t.text },
          low && !running && { fontWeight: '700' },
        ]}
      >
        {formatClock(ms)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clockRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginTop: 8 },
  clock: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  clockText: { fontSize: 24, fontFamily: SERIF, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pauseBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pauseIcon: { flexDirection: 'row', gap: 5 },
  pauseBar: { width: 4, height: 16, borderRadius: 1 },
  cover: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  coverTitle: { fontSize: 24, fontFamily: SERIF, fontWeight: '700' },
  coverSub: { fontSize: 14, textAlign: 'center' },
  coverBtn: { marginTop: 12, alignSelf: 'stretch' },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  // Hàng nút có thể có 4 nút: thu lề trong để chữ không xuống dòng trên máy hẹp.
  flex: { flex: 1, paddingHorizontal: 4 },
});
