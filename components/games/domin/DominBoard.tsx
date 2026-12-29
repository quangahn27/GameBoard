// Bàn dò mìn (docs/luat-do-min.md mục 4, 5): các ô vẽ bằng View, và một lớp nhận chạm phủ lên toàn bàn.
import { memo, useEffect, useMemo, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect, Text as SvgText } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import { CONFIGS, FLAG, type Hint, OPEN, type State, numbersOf } from '@/libs/engines/domin/engine';

import { DOMIN_SVGS } from './pieceSvgs';

/** Giữ bao lâu thì tính là giữ (ms). */
const HOLD_MS = 300;
/** Ngón tay lệch khỏi ô đang nhấn quá chừng này (tính theo cạnh ô) thì hủy. Ô nhỏ nên chừa chỗ cho tay rung. */
const SLIDE_SLACK = 0.35;

/** Cách vẽ một ô: đóng, có cờ, đã mở; khi thua thêm ô mìn, ô mìn vừa trúng, cờ cắm sai. */
type Face = 'closed' | 'flag' | 'open' | 'mine' | 'hit' | 'wrong';

const Cell = memo(function Cell({ face, num, size, left, top }: { face: Face; num: number; size: number; left: number; top: number }) {
  const t = useTheme();
  const raised = face === 'closed' || face === 'flag' || face === 'wrong';
  const edge = Math.max(2, Math.round(size * 0.07));
  // `key`: ô đóng và ô mở là hai View khác nhau. Đổi viền ngay trên một View thì Android vẽ sót viền cũ, ô đóng của ván
  // sau bị mất cạnh nổi.
  return (
    <View
      key={raised ? 'closed' : 'open'}
      style={[
        styles.cell,
        { left, top, width: size, height: size },
        raised
          ? {
              backgroundColor: t.mineClosed,
              borderWidth: edge,
              borderTopColor: t.mineClosedLight,
              borderLeftColor: t.mineClosedLight,
              borderBottomColor: t.mineClosedDark,
              borderRightColor: t.mineClosedDark,
            }
          : { backgroundColor: face === 'hit' ? t.mineHit : t.mineOpen, borderWidth: StyleSheet.hairlineWidth, borderColor: t.mineLine },
      ]}
    >
      {face === 'open' && num > 0 ? (
        <Text style={[styles.num, { color: t.mineNumbers[num - 1], fontSize: size * 0.62 }]} allowFontScaling={false}>
          {num}
        </Text>
      ) : null}
      {face === 'flag' || face === 'wrong' ? <SvgXml xml={DOMIN_SVGS.flag} width={size * 0.72} height={size * 0.72} /> : null}
      {face === 'mine' || face === 'hit' ? <SvgXml xml={DOMIN_SVGS.mine} width={size * 0.76} height={size * 0.76} /> : null}
      {face === 'wrong' ? (
        <Svg style={styles.cross} width={size} height={size} viewBox="0 0 100 100">
          <Path d="M18 18 82 82M82 18 18 82" stroke={t.text} strokeWidth={16} strokeLinecap="round" />
          <Path d="M18 18 82 82M82 18 18 82" stroke={t.mineHit} strokeWidth={9} strokeLinecap="round" />
        </Svg>
      ) : null}
    </View>
  );
});

function faceOf(s: State, i: number, mines: Set<number>): Face {
  const c = s.cells[i];
  if (c === OPEN) return 'open';
  if (s.status === 'lost') {
    if (i === s.hit) return 'hit';
    if (c === FLAG) return mines.has(i) ? 'flag' : 'wrong';
    if (mines.has(i)) return 'mine';
  }
  return c === FLAG ? 'flag' : 'closed';
}

/**
 * Lớp nhận chạm. Tự theo dõi ngón tay thay vì đặt nút ở mỗi ô: ô nhỏ nên cần sáng lên khi nhấn và hủy khi trượt ra
 * ngoài, và giữ thì phải có tác dụng ngay khi đủ thời gian, không chờ nhấc tay. Mỗi ngón được tính riêng (onTouch…,
 * không dùng onResponder… vì cái đó chỉ báo nhấc tay khi mọi ngón đã nhấc): chơi nhanh bằng hai ngón cái thì ngón này
 * thường chạm xuống trước khi ngón kia nhấc lên.
 */
function TouchLayer({
  cols,
  rows,
  size,
  label,
  canHold,
  onTap,
  onHold,
}: {
  cols: number;
  rows: number;
  size: number;
  label: string;
  /** Ô có thao tác giữ không (ô đã mở thì không, giữ lâu vẫn là chạm). */
  canHold: (i: number) => boolean;
  onTap: (i: number) => void;
  onHold: (i: number) => void;
}) {
  const t = useTheme();
  const [touches] = useState(() => new Map<string, { cell: number; timer: ReturnType<typeof setTimeout> | null }>());
  const [pressed, setPressed] = useState<number[]>([]);
  const show = () => setPressed([...new Set([...touches.values()].map((v) => v.cell))]);
  /** Thôi theo dõi một ngón, trả về ô nó đang nhấn (undefined nếu đã hủy hoặc đã tính là giữ). */
  const drop = (id: string): number | undefined => {
    const touch = touches.get(id);
    if (!touch) return undefined;
    if (touch.timer) clearTimeout(touch.timer);
    touches.delete(id);
    show();
    return touch.cell;
  };
  useEffect(
    () => () => {
      for (const { timer } of touches.values()) if (timer) clearTimeout(timer);
      touches.clear();
    },
    [touches],
  );
  const each = (f: (id: string, x: number, y: number) => void) => (e: GestureResponderEvent) => {
    for (const p of e.nativeEvent.changedTouches) f(String(p.identifier), p.locationX / size, p.locationY / size);
  };
  const start = (id: string, x: number, y: number) => {
    drop(id);
    if (x < 0 || x >= cols || y < 0 || y >= rows) return;
    const cell = Math.floor(y) * cols + Math.floor(x);
    const hold = () => {
      drop(id);
      onHold(cell);
    };
    touches.set(id, { cell, timer: canHold(cell) ? setTimeout(hold, HOLD_MS) : null });
    show();
  };
  const track = (id: string, x: number, y: number) => {
    const touch = touches.get(id);
    if (!touch) return;
    const dx = Math.abs(x - (touch.cell % cols) - 0.5);
    const dy = Math.abs(y - Math.floor(touch.cell / cols) - 0.5);
    if (Math.max(dx, dy) > 0.5 + SLIDE_SLACK) drop(id);
  };
  const end = (id: string, x: number, y: number) => {
    track(id, x, y);
    const cell = drop(id);
    if (cell !== undefined) onTap(cell);
  };
  return (
    <View
      style={StyleSheet.absoluteFill}
      accessible
      accessibilityLabel={label}
      onTouchStart={each(start)}
      onTouchMove={each(track)}
      onTouchEnd={each(end)}
      onTouchCancel={each(drop)}
    >
      {pressed.map((i) => (
        <View
          key={i}
          pointerEvents="none"
          style={[
            styles.cell,
            { left: (i % cols) * size, top: Math.floor(i / cols) * size, width: size, height: size, backgroundColor: t.text, opacity: 0.35 },
          ]}
        />
      ))}
    </View>
  );
}

export function DominBoard({
  state,
  width,
  hint,
  onTap,
  onHold,
}: {
  state: State;
  width: number;
  hint: Hint | null;
  onTap: (i: number) => void;
  onHold: (i: number) => void;
}) {
  const t = useTheme();
  const cfg = CONFIGS[state.difficulty];
  const { cols, rows } = cfg;
  const size = Math.floor(width / cols);
  const { mines } = state;
  const nums = useMemo(() => numbersOf(cfg, mines), [cfg, mines]);
  const mineSet = useMemo(() => new Set(mines), [mines]);
  const at = (i: number) => ({ left: (i % cols) * size, top: Math.floor(i / cols) * size });
  const box = (i: number) => [styles.cell, at(i), { width: size, height: size }];
  // Các ô để pointerEvents="none", chỉ lớp trên cùng (không bao giờ bị thay) nhận chạm: xem docs/giai-do.md mục 6.
  return (
    <View style={{ width: cols * size, height: rows * size, backgroundColor: t.mineOpen }}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {state.cells.map((c, i) => (
          <Cell key={i} face={faceOf(state, i, mineSet)} num={c === OPEN ? nums[i] : 0} size={size} {...at(i)} />
        ))}
        {hint ? (
          <>
            {hint.mines.map((i) => (
              <View key={`m${i}`} style={[box(i), styles.center]}>
                <View style={{ width: size * 0.34, height: size * 0.34, borderRadius: size, backgroundColor: t.mineHit, borderWidth: 1.5, borderColor: t.text }} />
              </View>
            ))}
            {hint.from.map((i) => (
              <View key={`f${i}`} style={[box(i), { borderWidth: 2.5, borderRadius: size * 0.2, borderColor: t.primary }]} />
            ))}
            <View style={[box(hint.cell), { backgroundColor: t.success, borderWidth: 2.5, borderColor: t.text, opacity: 0.8 }]} />
          </>
        ) : null}
      </View>
      <TouchLayer
        cols={cols}
        rows={rows}
        size={size}
        label={`Bàn dò mìn ${cols} cột, ${rows} hàng`}
        canHold={(i) => state.cells[i] !== OPEN}
        onTap={onTap}
        onHold={onHold}
      />
    </View>
  );
}

/** Biểu tượng: bốn ô gồm cờ, số 1, số 2 và mìn. */
export function DominIcon({ size }: { size: number }) {
  const t = useTheme();
  const s = size * 0.47;
  const far = size - s;
  const pad = s * 0.13;
  const icon = s - 2 * pad;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Rect x={0} y={0} width={s} height={s} rx={s * 0.16} fill={t.mineClosed} />
        <Rect x={far} y={0} width={s} height={s} rx={s * 0.16} fill={t.mineOpen} />
        <Rect x={0} y={far} width={s} height={s} rx={s * 0.16} fill={t.mineOpen} />
        <Rect x={far} y={far} width={s} height={s} rx={s * 0.16} fill={t.mineHit} />
        <SvgText x={far + s / 2} y={s * 0.74} fontSize={s * 0.68} fontWeight="800" textAnchor="middle" fill={t.mineNumbers[0]}>
          1
        </SvgText>
        <SvgText x={s / 2} y={far + s * 0.74} fontSize={s * 0.68} fontWeight="800" textAnchor="middle" fill={t.mineNumbers[1]}>
          2
        </SvgText>
      </Svg>
      <View style={[styles.cell, { left: pad, top: pad }]}>
        <SvgXml xml={DOMIN_SVGS.flag} width={icon} height={icon} />
      </View>
      <View style={[styles.cell, { left: far + pad, top: far + pad }]}>
        <SvgXml xml={DOMIN_SVGS.mine} width={icon} height={icon} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  num: { fontWeight: '800', includeFontPadding: false, textAlign: 'center' },
  cross: { position: 'absolute' },
});
