// Mũi tên chỉ nước gợi ý (docs/goi-y.md mục 5), vẽ trong một <Svg> của bàn cờ, nằm trên lớp quân.
import { G, Line, Polygon } from 'react-native-svg';

export function HintArrow({
  x1,
  y1,
  x2,
  y2,
  cell,
  color,
}: {
  /** Tâm ô đi và ô đến (dp). */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Cạnh một ô, để tính độ dày mũi tên. */
  cell: number;
  color: string;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;
  const ux = dx / len;
  const uy = dy / len;
  const head = cell * 0.42;
  const half = cell * 0.24;
  // Thân dừng ở chân đầu mũi tên; đầu mũi tên chạm gần tâm ô đến.
  const tipX = x2 - ux * cell * 0.12;
  const tipY = y2 - uy * cell * 0.12;
  const baseX = tipX - ux * head;
  const baseY = tipY - uy * head;
  return (
    <G>
      <Line
        x1={x1 + ux * cell * 0.15}
        y1={y1 + uy * cell * 0.15}
        x2={baseX}
        y2={baseY}
        stroke={color}
        strokeWidth={cell * 0.16}
        strokeLinecap="round"
      />
      <Polygon
        points={`${tipX},${tipY} ${baseX - uy * half},${baseY + ux * half} ${baseX + uy * half},${baseY - ux * half}`}
        fill={color}
      />
    </G>
  );
}
