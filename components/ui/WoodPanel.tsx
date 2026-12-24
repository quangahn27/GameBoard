import { type ReactNode, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';

/** Tấm gỗ: nền chuyển màu và vân gỗ vẽ bằng SVG, nội dung nằm phía trên. */
export function WoodPanel({
  children,
  style,
  radius = 14,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
}) {
  const t = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View
      style={[{ borderRadius: radius, overflow: 'hidden', backgroundColor: t.wood }, style]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 ? (
        <Svg style={StyleSheet.absoluteFill} width={size.w} height={size.h} pointerEvents="none">
          <Defs>
            <LinearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={t.woodLight} />
              <Stop offset="1" stopColor={t.wood} />
            </LinearGradient>
          </Defs>
          <Rect width={size.w} height={size.h} fill="url(#wood)" />
          {grainPaths(size.w, size.h).map((d, i) => (
            <Path
              key={i}
              d={d}
              stroke={t.woodGrain}
              strokeOpacity={i % 3 === 0 ? 0.28 : 0.16}
              strokeWidth={i % 4 === 0 ? 1.6 : 1}
              fill="none"
            />
          ))}
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

/** Các đường vân gỗ nằm ngang, uốn nhẹ; cố định theo kích thước để không nhấp nháy khi vẽ lại. */
function grainPaths(w: number, h: number): string[] {
  const n = Math.max(3, Math.round(h / 9));
  const paths: string[] = [];
  for (let i = 0; i < n; i++) {
    const y = ((i + 0.5) * h) / n;
    const a = 3 + ((i * 7) % 5);
    const dir = i % 2 ? 1 : -1;
    const y1 = y + dir * a;
    const y2 = y - dir * a * 0.7;
    paths.push(`M0 ${y.toFixed(1)} C${(w * 0.3).toFixed(1)} ${y1.toFixed(1)} ${(w * 0.6).toFixed(1)} ${y2.toFixed(1)} ${w} ${(y + dir).toFixed(1)}`);
  }
  return paths;
}
