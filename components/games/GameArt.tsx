// Ảnh bìa của một game: nền chuyển màu riêng của game, hoa văn lưới bàn cờ mờ và biểu tượng game.
// Dùng ở thẻ game (màn hình chính), thẻ "Chơi nhanh" và đầu màn hình thiết lập.
import { type ReactNode, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import type { GameId } from '@/types';

import { GAME_UI } from './index';

export function GameArt({
  id,
  iconSize,
  align = 'center',
  scrim,
  style,
  children,
}: {
  id: GameId;
  iconSize: number;
  /** Vị trí biểu tượng: giữa, hoặc lệch phải (khi bên trái có chữ). */
  align?: 'center' | 'right';
  /** Lớp tối lót dưới chữ đè lên ảnh: mờ dần từ mép trái, hoặc từ đáy. */
  scrim?: 'left' | 'bottom';
  style?: StyleProp<ViewStyle>;
  /** Nội dung đè lên ảnh (chữ, nút). */
  children?: ReactNode;
}) {
  const t = useTheme();
  const { Icon, tint } = GAME_UI[id];
  const [size, setSize] = useState({ w: 0, h: 0 });
  const step = 22;
  const lines: ReactNode[] = [];
  for (let x = step; x < size.w; x += step) lines.push(<Line key={`v${x}`} x1={x} y1={0} x2={x} y2={size.h} />);
  for (let y = step; y < size.h; y += step) lines.push(<Line key={`h${y}`} x1={0} y1={y} x2={size.w} y2={y} />);
  // Có chữ ở đáy thì biểu tượng nằm ở phần trên của ảnh.
  const iconY = scrim === 'bottom' ? iconSize * 0.5 + 22 : size.h / 2;
  const cx = align === 'center' ? size.w / 2 : size.w - iconSize * 0.5 - 20;

  return (
    <View
      style={[styles.art, { backgroundColor: tint[1] }, style]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 ? (
        <Svg style={StyleSheet.absoluteFill} width={size.w} height={size.h} pointerEvents="none">
          <Defs>
            <LinearGradient id="tint" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={tint[0]} />
              <Stop offset="1" stopColor={tint[1]} />
            </LinearGradient>
            <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
            {scrim ? (
              <LinearGradient id="scrim" x1="0" y1={scrim === 'left' ? '0' : '1'} x2={scrim === 'left' ? '1' : '0'} y2="0">
                <Stop offset="0" stopColor={t.artScrim} stopOpacity={0.72} />
                <Stop offset={scrim === 'left' ? '0.75' : '0.6'} stopColor={t.artScrim} stopOpacity={0} />
              </LinearGradient>
            ) : null}
          </Defs>
          <Rect width={size.w} height={size.h} fill="url(#tint)" />
          <G stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={1}>
            {lines}
          </G>
          {scrim ? <Rect width={size.w} height={size.h} fill="url(#scrim)" /> : null}
          <Circle cx={cx} cy={iconY} r={iconSize * 0.95} fill="url(#glow)" />
        </Svg>
      ) : null}
      <View
        pointerEvents="none"
        style={[styles.icon, scrim === 'bottom' && { bottom: undefined, height: 2 * iconY }, align === 'center' ? styles.iconCenter : [styles.iconRight, { width: iconSize + 40 }]]}
      >
        <Icon size={iconSize} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { overflow: 'hidden' },
  icon: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  iconCenter: { left: 0, right: 0 },
  iconRight: { right: 0 },
});
