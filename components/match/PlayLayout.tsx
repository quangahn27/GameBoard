// Khung chung của màn hình chơi mọi game: tiêu đề, thanh hai người chơi (kèm đồng hồ), dòng trạng thái,
// bàn cờ tự co theo màn hình, hàng nút (đi lại, gợi ý, hòa, xin thua / ván tiếp).
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Header, PauseButton, PauseCover, Screen } from '@/components/ui';
import { DIFFICULTY_LABEL } from '@/constants/games';
import { SPACE } from '@/constants/theme';
import type { Match } from '@/hooks/useMatch';
import { useTheme } from '@/hooks/useTheme';

import { BOARD_FRAME, BoardFrame } from './BoardFrame';
import { PlayerBar } from './PlayerBar';
import { StatusPill } from './StatusPill';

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
  /** Biểu tượng quân của một bên trên thanh người chơi. */
  renderIcon: (side: Side) => ReactNode;
  /** Màu viền thanh người chơi khi tới lượt. Mặc định là màu chính của theme. */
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
  const [area, setArea] = useState({ w: 0, h: 0 });
  // Chiều cao phần trên / dưới bàn, đo ở độ rộng `w`. Chỉ tăng (dòng trạng thái đổi số dòng không làm bàn co
  // giãn), nhưng đo lại từ đầu khi độ rộng đổi: lần đo đầu lúc màn hình chưa có độ rộng (máy chậm) cho chữ
  // xuống dòng từng chữ, chiều cao rất lớn, nếu giữ lại thì bàn cờ không bao giờ hiện.
  const [chrome, setChrome] = useState({ w: 0, top: 0, bottom: 0 });
  const grow = (k: 'top' | 'bottom', w: number, h: number) =>
    setChrome((c) => (Math.abs(c.w - w) >= 1 ? { w, top: 0, bottom: 0, [k]: h } : h > c[k] ? { ...c, [k]: h } : c));
  const boardWidth =
    area.h > 0 && Math.abs(chrome.w - area.w) < 1 && chrome.top > 0 && chrome.bottom > 0
      ? Math.floor(
          Math.min(
            area.w - 2 * SPACE.md - 2 * BOARD_FRAME,
            (area.h - chrome.top - chrome.bottom - 2 * boardPaddingVertical - 2 * BOARD_FRAME) / boardRatio,
          ),
        )
      : 0;
  const m = match;
  const accentOf = accent ?? (() => t.primary);
  const draws = m.score.draws;

  const bar = (side: Side, name: string, wins: number) => {
    const active = !m.result && m.turn === side;
    const isAI = m.vsAI && side === m.sideOfB;
    return (
      <PlayerBar
        name={name}
        icon={renderIcon(side)}
        wins={wins}
        active={active}
        accent={accentOf(side)}
        note={active && !m.paused ? (isAI ? (m.thinking ? 'Đang nghĩ…' : 'Tới lượt') : 'Tới lượt') : null}
        clock={m.clock}
        side={side}
      />
    );
  };

  return (
    <Screen
      header={
        <Header
          title={title}
          subtitle={`${m.level ? `Chơi với máy · mức ${DIFFICULTY_LABEL[m.level]}` : '2 người'}${draws ? ` · hòa ${draws} ván` : ''}`}
          onBack={m.leave}
          right={m.clock ? <PauseButton onPress={m.pause} disabled={!m.canPause} /> : null}
        />
      }
    >
      {/* Thanh hai bên, dòng trạng thái và bàn cờ đứng sát nhau, cả cụm nằm giữa chỗ trống. Cỡ bàn = chỗ trống trừ
          phần trên / dưới bàn (xem `chrome`). */}
      <View
        style={styles.middle}
        onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        <View onLayout={(e) => grow('top', e.nativeEvent.layout.width, e.nativeEvent.layout.height)}>
          {bar(m.sideOfB, m.nameB, m.score.b)}
          <StatusPill text={m.paused ? 'Tạm dừng' : status} highlight={!!m.result} sub={statusSub} />
        </View>

        <View style={[styles.boardArea, { paddingVertical: boardPaddingVertical }]}>
          {boardWidth > 0 ? (
            <BoardFrame>
              <View>
                {/* Tạm dừng thì che bàn cờ, để không ai được lợi thời gian suy nghĩ. Bàn cờ vẫn giữ nguyên bên
                    dưới (không dựng lại), nên hoạt ảnh nước vừa đi không chạy lại khi tiếp tục. */}
                <View importantForAccessibility={m.paused ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={m.paused}>
                  {renderBoard(boardWidth)}
                </View>
                {m.paused ? <PauseCover sub="Đồng hồ đang dừng. Bàn cờ được che lại." onResume={m.resume} /> : null}
              </View>
            </BoardFrame>
          ) : null}
        </View>

        <View onLayout={(e) => grow('bottom', e.nativeEvent.layout.width, e.nativeEvent.layout.height)}>{bar(m.sideOfA, m.nameA, m.score.a)}</View>
      </View>

      <View style={styles.controls}>
        <Button label="Đi lại" icon="undo" layout="stack" onPress={m.doUndo} disabled={m.undoCount === 0} style={styles.flex} />
        {m.result ? (
          <Button label="Ván tiếp" icon="replay" variant="primary" onPress={m.nextGame} style={styles.flex3} />
        ) : (
          <>
            {m.showHint ? (
              <Button
                label={m.hinting ? 'Đang tìm…' : 'Gợi ý'}
                icon="hint"
                layout="stack"
                onPress={m.requestHint}
                disabled={!m.canHint}
                style={styles.flex}
              />
            ) : null}
            {m.showDraw ? (
              <Button label="Hòa" icon="draw" layout="stack" onPress={m.offerDraw} disabled={!m.canOfferDraw} style={styles.flex} />
            ) : null}
            <Button
              label="Xin thua"
              icon="flag"
              layout="stack"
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

const styles = StyleSheet.create({
  middle: { flex: 1, justifyContent: 'center' },
  boardArea: { alignItems: 'center' },
  controls: { flexDirection: 'row', gap: SPACE.sm, paddingHorizontal: SPACE.md, paddingTop: SPACE.sm, paddingBottom: SPACE.sm },
  flex: { flex: 1 },
  flex3: { flex: 3, minHeight: 60 },
});
