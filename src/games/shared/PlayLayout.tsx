// Khung chung của màn hình chơi: tỉ số, dòng trạng thái, bàn cờ tự co theo màn hình, hàng nút.
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BOARD_FRAME, BoardFrame, Button, PlayerCard, ScoreRow, Screen, StatusPlate } from '../../ui/components';
import { useTheme } from '../../ui/theme';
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

      <StatusPlate text={status} highlight={!!m.result} sub={statusSub} />

      <View
        style={[styles.boardArea, { paddingVertical: boardPaddingVertical }]}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setBoardWidth(Math.floor(Math.min(width - 16 - 2 * BOARD_FRAME, (height - 2 * BOARD_FRAME) / boardRatio)));
        }}
      >
        {boardWidth > 0 ? <BoardFrame>{renderBoard(boardWidth)}</BoardFrame> : null}
      </View>

      <View style={styles.controls}>
        <Button label="Đi lại" onPress={m.doUndo} disabled={m.undoCount === 0} style={styles.flex} />
        {m.result ? (
          <Button label="Ván tiếp" variant="primary" onPress={m.nextGame} style={styles.flex} />
        ) : (
          <>
            {m.showDraw ? (
              <Button label="Hòa" onPress={m.offerDraw} disabled={!m.canOfferDraw} style={styles.flex} />
            ) : null}
            <Button
              label="Xin thua"
              variant="danger"
              onPress={m.confirmResign}
              disabled={!m.inProgress || m.thinking}
              style={styles.flex}
            />
          </>
        )}
      </View>

      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  flex: { flex: 1 },
});
