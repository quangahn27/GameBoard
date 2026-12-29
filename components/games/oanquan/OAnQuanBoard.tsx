// Bàn Ô ăn quan (docs/luat-o-an-quan.md mục 7): dải kho bên trên, hai hàng ô dân, hai ô quan bán
// nguyệt ở hai đầu, dải kho bên dưới. Bên ở dưới luôn thấy hàng của mình từ trái sang phải.
import { type ReactElement, memo } from 'react';
import { Pressable, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, G, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { type Move, CELLS, ownerOf } from '@/libs/engines/oanquan/engine';
import { HintArrow } from '@/components/match/HintArrow';
import { useTheme } from '@/hooks/useTheme';

/** Tỉ lệ cao / rộng của bàn: 2 hàng ô (cao 2u) + 2 dải kho (mỗi dải 0,95u), rộng 7u. */
export const OAQ_RATIO = 3.9 / 7;
const STRIP = 0.95;

/** Vị trí các viên dân trong ô vuông (đơn vị: cạnh ô), xếp từ giữa ra ngoài. */
const PEBBLES: ReadonlyArray<readonly [number, number]> = [
  [0.5, 0.6],
  [0.3, 0.62],
  [0.7, 0.58],
  [0.42, 0.4],
  [0.62, 0.8],
  [0.4, 0.82],
  [0.62, 0.38],
  [0.22, 0.42],
  [0.8, 0.78],
  [0.2, 0.8],
  [0.8, 0.38],
  [0.5, 0.2],
];
/** Vị trí các viên dân trong ô quan: (khoảng cách từ cạnh thẳng ra ngoài, độ cao 0..2), đơn vị cạnh ô. */
const QUAN_PEBBLES: ReadonlyArray<readonly [number, number]> = [
  [0.22, 0.52],
  [0.22, 1.48],
  [0.5, 0.42],
  [0.5, 1.58],
  [0.76, 0.72],
  [0.76, 1.28],
  [0.26, 0.24],
  [0.26, 1.76],
  [0.5, 0.18],
  [0.5, 1.82],
  [0.12, 0.8],
  [0.12, 1.2],
];
const MAX_DRAWN = 12;

export interface StoreInfo {
  name: string;
  quan: number;
  dan: number;
  score: number;
  /** Số dân bên này đang nợ đối phương (trừ vào điểm). */
  debt: number;
  /** Số dân đối phương đang nợ bên này (cộng vào điểm). */
  lent: number;
}

interface Props {
  dan: number[];
  quan: number[];
  width: number;
  /** Bên (0/1) ở phía dưới màn hình. */
  bottom: number;
  /** Màu của bên 0 và bên 1. */
  colors: [string, string];
  /** Kho của bên 0 và bên 1. */
  stores: [StoreInfo, StoreInfo];
  /** Bên tới lượt (viền dải kho), null khi ván đã xong. */
  turn: number | null;
  /** Xoay chữ ở dải kho phía trên 180° (hai người ngồi đối diện). */
  flipTop: boolean;
  selected: number | null;
  lastCell: number | null;
  hint: Move | null;
  /** Hoạt ảnh: ô đang rải tới, số quân trên tay, ô vừa bị ăn và bên ăn. */
  focus: number | null;
  hand: number;
  captured: { cell: number; side: number } | null;
  disabled: boolean;
  onCell: (cell: number) => void;
  /** Chạm nút mũi tên: -1 rải sang trái màn hình, 1 sang phải. */
  onArrow: (screenDir: -1 | 1) => void;
  /** Chạm bàn khi `disabled` (ví dụ để bỏ qua hoạt ảnh). */
  onDisabledPress?: () => void;
}

export const OAnQuanBoard = memo(function OAnQuanBoard(props: Props) {
  const { dan, quan, width, bottom, colors, stores, turn, flipTop, selected, lastCell, hint, focus, hand, captured } =
    props;
  const t = useTheme();
  const u = Math.floor(width / 7);
  const W = u * 7;
  const S = Math.round(u * STRIP);
  const H = S * 2 + u * 2;
  const top = 1 - bottom;
  const rowY = (side: number) => (side === bottom ? S + u : S);

  // Ô trên màn hình (mục 1 + xoay 180° khi bên 1 ở dưới).
  const off = bottom === 0 ? 0 : 6;
  /** Ô dân → cột (1..5) và hàng ('top' | 'bottom'). */
  const place = (c: number) => {
    const d = (c - off + CELLS) % CELLS;
    if (d >= 1 && d <= 5) return { col: d, bottomRow: true };
    return { col: CELLS - d, bottomRow: false };
  };
  const leftQuan = off;
  const rightQuan = (off + 6) % CELLS;
  /** Khung chữ nhật bao một ô (ô quan: nửa hình tròn, khung rộng u, cao 2u). */
  const box = (c: number) => {
    if (c === leftQuan) return { x: 0, y: S, w: u, h: 2 * u };
    if (c === rightQuan) return { x: 6 * u, y: S, w: u, h: 2 * u };
    const { col, bottomRow } = place(c);
    return { x: col * u, y: bottomRow ? S + u : S, w: u, h: u };
  };
  const cellAt = (x: number, y: number): number | null => {
    if (y < S || y >= S + 2 * u) return null;
    const col = Math.floor(x / u);
    if (col <= 0 || col >= 6) return null;
    const bottomRow = y >= S + u;
    return bottomRow ? (off + col) % CELLS : (off + CELLS - col) % CELLS;
  };

  const arrowsOn = selected !== null ? (ownerOf(selected) === bottom ? 'bottom' : 'top') : null;

  const handlePress = (e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent;
    if (props.disabled) {
      props.onDisabledPress?.();
      return;
    }
    if (arrowsOn) {
      const inBottom = y >= S + 2 * u;
      const inTop = y < S;
      if ((arrowsOn === 'bottom' && inBottom) || (arrowsOn === 'top' && inTop)) {
        props.onArrow(x < W / 2 ? -1 : 1);
        return;
      }
    }
    const c = cellAt(x, y);
    if (c !== null) props.onCell(c);
  };

  // ── Vẽ ──
  const shapes: ReactElement[] = [];
  const quanPath = (c: number) => {
    const isLeft = c === leftQuan;
    const x = isLeft ? u : 6 * u;
    return `M ${x} ${S} A ${u} ${u} 0 0 ${isLeft ? 0 : 1} ${x} ${S + 2 * u} Z`;
  };
  const tint = (c: number, fill: string, key: string) => {
    if (c === leftQuan || c === rightQuan) shapes.push(<Path key={key} d={quanPath(c)} fill={fill} />);
    else {
      const b = box(c);
      shapes.push(<Rect key={key} x={b.x} y={b.y} width={b.w} height={b.h} fill={fill} />);
    }
  };

  // Màu nền hàng của mỗi bên.
  for (const side of [0, 1]) {
    shapes.push(
      <Rect key={`row${side}`} x={u} y={rowY(side)} width={5 * u} height={u} fill={colors[side]} opacity={0.08} />,
    );
  }
  if (lastCell !== null && focus === null) tint(lastCell, t.sqLastMove, 'last');
  if (captured) {
    shapes.push(
      <G key="cap" opacity={0.4}>
        {captured.cell === leftQuan || captured.cell === rightQuan ? (
          <Path d={quanPath(captured.cell)} fill={colors[captured.side]} />
        ) : (
          <Rect {...rectOf(box(captured.cell))} fill={colors[captured.side]} />
        )}
      </G>,
    );
  }
  if (hint && focus === null) tint(hint.cell, t.sqHint, 'hint');
  if (selected !== null) tint(selected, t.sqSelected, 'sel');

  // Đường kẻ: khung hai hàng ô, các vách ngăn, hai ô quan.
  const line = t.xqLine;
  const lines = [
    <Rect key="rows" x={u} y={S} width={5 * u} height={2 * u} fill="none" stroke={line} strokeWidth={2} />,
    <Path key="mid" d={`M ${u} ${S + u} H ${6 * u}`} stroke={line} strokeWidth={1.5} />,
    <Path key="ql" d={quanPath(leftQuan)} fill="none" stroke={line} strokeWidth={2} />,
    <Path key="qr" d={quanPath(rightQuan)} fill="none" stroke={line} strokeWidth={2} />,
  ];
  for (let col = 2; col <= 5; col++) {
    lines.push(<Path key={`v${col}`} d={`M ${col * u} ${S} V ${S + 2 * u}`} stroke={line} strokeWidth={1.5} />);
  }

  // Quân.
  const r = u * 0.085;
  const stones: ReactElement[] = [];
  const labels: ReactElement[] = [];
  const fontSize = Math.max(10, Math.round(u * 0.24));
  for (let c = 0; c < CELLS; c++) {
    const n = dan[c];
    const b = box(c);
    if (c === leftQuan || c === rightQuan) {
      const isLeft = c === leftQuan;
      // dx: khoảng cách từ cạnh thẳng ra ngoài.
      const px = (dx: number) => (isLeft ? u - dx * u : 6 * u + dx * u);
      if (quan[c] > 0) {
        stones.push(<Circle key={`q${c}`} cx={px(0.48)} cy={S + u} r={u * 0.3} fill="url(#oaqQuan)" stroke="#5A3608" strokeWidth={1.5} />);
      }
      for (let k = 0; k < Math.min(n, MAX_DRAWN); k++) {
        const [dx, dy] = QUAN_PEBBLES[k];
        stones.push(<Circle key={`p${c}_${k}`} cx={px(dx)} cy={S + dy * u} r={r} fill="url(#oaqDan)" stroke="#4A4640" strokeWidth={1} />);
      }
      if (n > 0) {
        labels.push(
          <Text
            key={`n${c}`}
            style={{
              position: 'absolute',
              left: isLeft ? u * 0.6 : 6 * u + u * 0.08,
              top: S + 2 * u - fontSize * 1.5,
              width: u * 0.32,
              textAlign: 'center',
              fontSize,
              fontWeight: '700',
              color: line,
            }}
          >
            {n}
          </Text>,
        );
      }
      continue;
    }
    for (let k = 0; k < Math.min(n, MAX_DRAWN); k++) {
      const [fx, fy] = PEBBLES[k];
      stones.push(<Circle key={`p${c}_${k}`} cx={b.x + fx * u} cy={b.y + fy * u} r={r} fill="url(#oaqDan)" stroke="#4A4640" strokeWidth={1} />);
    }
    if (n > 0) {
      labels.push(
        <Text
          key={`n${c}`}
          style={{ position: 'absolute', left: b.x + 4, top: b.y + 1, fontSize, fontWeight: '700', color: line }}
        >
          {n}
        </Text>,
      );
    }
  }

  // Hoạt ảnh: vòng sáng ở ô đang rải tới và số quân trên tay.
  const overlay: ReactElement[] = [];
  if (focus !== null) {
    const b = box(focus);
    overlay.push(
      <Rect key="focus" x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} rx={6} fill="none" stroke={t.primary} strokeWidth={3} />,
    );
    if (hand > 0) {
      const cx = b.x + b.w - u * 0.2;
      const cy = b.y + u * 0.2;
      overlay.push(
        <G key="hand">
          <Circle cx={cx} cy={cy} r={u * 0.19} fill={t.primary} />
        </G>,
      );
      labels.push(
        <Text
          key="handN"
          style={{
            position: 'absolute',
            left: cx - u * 0.19,
            top: cy - fontSize * 0.68,
            width: u * 0.38,
            textAlign: 'center',
            fontSize,
            fontWeight: '700',
            color: t.primaryText,
          }}
        >
          {hand}
        </Text>,
      );
    }
  }
  if (hint && focus === null) {
    const b = box(hint.cell);
    const bottomRow = ownerOf(hint.cell) === bottom;
    const screenDir = bottomRow ? hint.dir : -hint.dir;
    const cy = b.y + b.h / 2;
    const cx = b.x + b.w / 2;
    overlay.push(
      <HintArrow key="hintArrow" x1={cx - (screenDir * u) / 3} y1={cy} x2={cx + (screenDir * u) / 2} y2={cy} cell={u * 0.8} color={t.hintArrow} />,
    );
  }

  // Dải kho và nút mũi tên.
  const strip = (side: number) => {
    const y = side === bottom ? S + 2 * u : 0;
    const active = turn === side;
    return (
      <Rect
        key={`strip${side}`}
        x={4}
        y={y + 4}
        width={W - 8}
        height={S - 8}
        rx={8}
        fill={colors[side]}
        fillOpacity={active ? 0.2 : 0.08}
        stroke={colors[side]}
        strokeOpacity={active ? 0.9 : 0.3}
        strokeWidth={active ? 2 : 1}
      />
    );
  };
  const arrowButtons: ReactElement[] = [];
  if (arrowsOn) {
    const y = arrowsOn === 'bottom' ? S + 2 * u : 0;
    for (const dir of [-1, 1] as const) {
      const x0 = dir < 0 ? 10 : W / 2 + 4;
      const w = W / 2 - 14;
      const cx = x0 + w / 2;
      const cy = y + S / 2;
      const a = S * 0.22;
      arrowButtons.push(
        <G key={`arrow${dir}`}>
          <Rect x={x0} y={y + 7} width={w} height={S - 14} rx={8} fill={t.primary} />
          <Polygon
            points={`${cx + dir * a},${cy} ${cx - dir * a},${cy - a} ${cx - dir * a},${cy + a}`}
            fill={t.primaryText}
          />
        </G>,
      );
    }
  }

  const storeText = (side: number) => {
    const s = stores[side];
    let sum = `${s.quan} quan + ${s.dan} dân`;
    if (s.lent > 0) sum += ` + ${s.lent} cho vay`;
    if (s.debt > 0) sum += ` − ${s.debt} nợ`;
    return `${s.name}: ${sum} = ${s.score} điểm`;
  };
  const storeLabel = (side: number) => {
    if (arrowsOn === (side === bottom ? 'bottom' : 'top')) return null;
    const y = side === bottom ? S + 2 * u : 0;
    const rotate = side === top && flipTop;
    return (
      <Text
        key={`store${side}`}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          position: 'absolute',
          left: 12,
          width: W - 24,
          top: y,
          height: S,
          lineHeight: S,
          textAlign: 'center',
          textAlignVertical: 'center',
          fontSize: Math.max(12, Math.round(u * 0.28)),
          fontWeight: '600',
          // Dải kho là gỗ sáng nên chữ phải màu tối.
          color: t.xqLine,
          transform: rotate ? [{ rotate: '180deg' }] : undefined,
        }}
      >
        {storeText(side)}
      </Text>
    );
  };

  return (
    <View style={{ width: W, height: H, borderRadius: 6, overflow: 'hidden' }}>
      <Svg width={W} height={H} style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id="oaqDan" cx="38%" cy="32%" r="75%">
            <Stop offset="0" stopColor="#F3F1EC" />
            <Stop offset="0.55" stopColor="#B9B4AA" />
            <Stop offset="1" stopColor="#6E6A63" />
          </RadialGradient>
          <RadialGradient id="oaqQuan" cx="36%" cy="30%" r="80%">
            <Stop offset="0" stopColor="#F6D98A" />
            <Stop offset="0.5" stopColor="#C8922E" />
            <Stop offset="1" stopColor="#7A4E12" />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={H} fill={t.xqBoard} />
        {strip(0)}
        {strip(1)}
        {shapes}
        {lines}
        {stones}
        {overlay}
        {arrowButtons}
      </Svg>
      {labels}
      {storeLabel(top)}
      {storeLabel(bottom)}
      <Pressable
        onPress={handlePress}
        style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }}
        accessibilityLabel="Bàn Ô ăn quan"
      />
    </View>
  );
});

function rectOf(b: { x: number; y: number; w: number; h: number }) {
  return { x: b.x, y: b.y, width: b.w, height: b.h };
}

/** Biểu tượng ở menu: một viên quan và vài viên dân. */
export function OAnQuanIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="iconDan" cx="38%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#F3F1EC" />
          <Stop offset="0.55" stopColor="#B9B4AA" />
          <Stop offset="1" stopColor="#6E6A63" />
        </RadialGradient>
        <RadialGradient id="iconQuan" cx="36%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#F6D98A" />
          <Stop offset="0.5" stopColor="#C8922E" />
          <Stop offset="1" stopColor="#7A4E12" />
        </RadialGradient>
      </Defs>
      <Circle cx={42} cy={44} r={30} fill="url(#iconQuan)" stroke="#5A3608" strokeWidth={3} />
      <Circle cx={76} cy={70} r={13} fill="url(#iconDan)" stroke="#4A4640" strokeWidth={2.5} />
      <Circle cx={50} cy={84} r={11} fill="url(#iconDan)" stroke="#4A4640" strokeWidth={2.5} />
      <Circle cx={80} cy={40} r={10} fill="url(#iconDan)" stroke="#4A4640" strokeWidth={2.5} />
    </Svg>
  );
}
