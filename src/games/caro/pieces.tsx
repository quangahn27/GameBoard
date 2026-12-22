// Quân X, O: cùng hình với assets/pieces/caro/{x,o}.svg (khung 100×100), vẽ thẳng bằng react-native-svg.
import { Circle, G, Path } from 'react-native-svg';

/** Vẽ quân X trong ô vuông cạnh `size`, góc trên trái ở (x, y). Dùng bên trong <Svg>. */
export function XMark({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  const k = size / 100;
  return (
    <G transform={`translate(${x} ${y}) scale(${k})`}>
      <Path
        d="M22 22 L78 78 M78 22 L22 78"
        stroke={color}
        strokeWidth={14}
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

export function OMark({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  const k = size / 100;
  return (
    <G transform={`translate(${x} ${y}) scale(${k})`}>
      <Circle cx={50} cy={50} r={30} stroke={color} strokeWidth={14} fill="none" />
    </G>
  );
}
