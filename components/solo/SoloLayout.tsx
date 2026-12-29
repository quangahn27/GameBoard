// Khung chung của màn hình chơi game một người (docs/giai-do.md mục 5): tiêu đề, hàng thông số (điểm, kỷ lục…), bàn
// trong khung gỗ tự co theo màn hình, hàng nút. Không hỏi khi thoát, vì ván đã được lưu.
import { type ReactNode, useState } from 'react';
import { type GestureResponderHandlers, StyleSheet, Text, View } from 'react-native';

import { BOARD_FRAME, BoardFrame } from '@/components/match/BoardFrame';
import { Header, Screen } from '@/components/ui';
import { FONT, RADIUS, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export interface Stat {
  label: string;
  value: string;
  /** Tô màu chính (ví dụ đang lập kỷ lục mới). */
  highlight?: boolean;
}

export function SoloLayout({
  title,
  subtitle,
  right,
  stats,
  note,
  boardRatio = 1,
  renderBoard,
  cover,
  panHandlers,
  noteLines = 1,
  pad,
  controls,
  onBack,
}: {
  title: string;
  subtitle?: string;
  /** Bên phải thanh tiêu đề (ví dụ nút tạm dừng). */
  right?: ReactNode;
  stats: Stat[];
  /** Dòng ghi chú dưới hàng thông số; `highlight` khi có việc đáng chú ý (ví dụ vừa lên cấp). */
  note?: { text: string; highlight?: boolean };
  /** Tỉ lệ cao / rộng của bàn. */
  boardRatio?: number;
  /** Vẽ bàn với chiều rộng đã tính sẵn (không gồm khung gỗ). */
  renderBoard: (width: number) => ReactNode;
  /** Lớp phủ lên bàn: BoardCover khi thắng / hết ván, PauseCover khi tạm dừng. */
  cover?: ReactNode;
  /** Nhận thao tác vuốt ở cả vùng chơi, không chỉ trên bàn. */
  panHandlers?: GestureResponderHandlers;
  /** Số dòng chừa sẵn cho ghi chú. Chữ dài hơn thì nhỏ lại, để bàn không co giãn khi đổi ghi chú. */
  noteLines?: 1 | 2;
  /** Hàng phím giữa bàn và các nút (Sudoku: phím số). */
  pad?: ReactNode;
  /** Các nút dưới bàn. */
  controls: ReactNode;
  onBack: () => void;
}) {
  const t = useTheme();
  const [area, setArea] = useState({ w: 0, h: 0 });
  const boardWidth = Math.floor(
    Math.min(area.w - 2 * SPACE.md - 2 * BOARD_FRAME, (area.h - 2 * SPACE.md - 2 * BOARD_FRAME) / boardRatio),
  );
  return (
    <Screen header={<Header title={title} subtitle={subtitle} onBack={onBack} right={right} />}>
      <View style={styles.play} {...panHandlers}>
        <View style={styles.stats}>
          {stats.map((s) => (
            <View
              key={s.label}
              style={[styles.stat, { backgroundColor: t.surface, borderColor: s.highlight ? t.primary : t.border }]}
              accessible
              accessibilityLabel={`${s.label}: ${s.value}`}
            >
              <Text style={[styles.statLabel, { color: t.textMuted }]}>{s.label.toUpperCase()}</Text>
              <Text style={[styles.statValue, { color: s.highlight ? t.primary : t.text }]} numberOfLines={1} adjustsFontSizeToFit>
                {s.value}
              </Text>
            </View>
          ))}
        </View>
        {note ? (
          <View style={[styles.note, noteLines === 2 && styles.noteTall, { backgroundColor: note.highlight ? t.primary : t.surfaceAlt }]}>
            <Text
              style={[styles.noteText, { color: note.highlight ? t.primaryText : t.textMuted }]}
              numberOfLines={noteLines}
              adjustsFontSizeToFit
              accessibilityLiveRegion="polite"
            >
              {note.text}
            </Text>
          </View>
        ) : null}
        <View style={styles.middle} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {boardWidth > 0 ? (
            <BoardFrame>
              <View>
                {renderBoard(boardWidth)}
                {cover}
              </View>
            </BoardFrame>
          ) : null}
        </View>
      </View>
      {pad}
      <View style={styles.controls}>{controls}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  play: { flex: 1 },
  stats: { flexDirection: 'row', gap: SPACE.sm, paddingHorizontal: SPACE.md, paddingTop: SPACE.xs },
  stat: { flex: 1, borderRadius: RADIUS.md, borderWidth: 1, paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm, alignItems: 'center' },
  statLabel: { fontSize: FONT.caption, fontWeight: '700', letterSpacing: 1 },
  statValue: { fontSize: FONT.h2, fontWeight: '800', fontVariant: ['tabular-nums'] },
  note: { alignSelf: 'center', marginTop: SPACE.sm, marginHorizontal: SPACE.md, borderRadius: RADIUS.pill, paddingHorizontal: SPACE.lg, paddingVertical: 6 },
  noteTall: { height: 48, justifyContent: 'center', borderRadius: RADIUS.lg },
  noteText: { fontSize: FONT.small, fontWeight: '700', textAlign: 'center' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', gap: SPACE.sm, paddingHorizontal: SPACE.md, paddingTop: SPACE.sm, paddingBottom: SPACE.sm },
});
