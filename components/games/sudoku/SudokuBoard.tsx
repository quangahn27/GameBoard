// Bàn Sudoku (docs/luat-sudoku.md mục 4 đến 6): bàn màu giấy, ô đang chọn, số trùng, ô sai, ghi chú và phần chỉ dẫn
// của gợi ý.
import { memo, useMemo } from 'react';
import { type GestureResponderEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/hooks/useTheme';
import { conflictsOf } from '@/libs/engines/sudoku/game';
import { PEERS, type Step, UNITS, digitsOf } from '@/libs/engines/sudoku/logic';

/** Bề dày đường kẻ giữa các ô và giữa các khối (dp). */
const THIN = 1;
const THICK = 3;

/** Chỗ của số `d` trong lưới ghi chú 3×3 của một ô. */
const noteAt = (d: number, size: number) => ({
  left: ((d - 1) % 3) * (size / 3),
  top: Math.floor((d - 1) / 3) * (size / 3),
  width: size / 3,
  height: size / 3,
});

const Cell = memo(function Cell({
  value,
  notes,
  size,
  left,
  top,
  bg,
  color,
  bold,
}: {
  value: number;
  notes: number;
  size: number;
  left: number;
  top: number;
  bg: string;
  color: string;
  bold: boolean;
}) {
  const t = useTheme();
  return (
    <View style={[styles.cell, { left, top, width: size, height: size, backgroundColor: bg }]}>
      {value ? (
        <Text style={[styles.value, { color, fontSize: size * 0.62, fontWeight: bold ? '800' : '600' }]} allowFontScaling={false}>
          {value}
        </Text>
      ) : (
        digitsOf(notes).map((d) => (
          <View key={d} style={[styles.cell, noteAt(d, size)]}>
            <Text style={[styles.value, { color: t.paperNote, fontSize: size * 0.27, fontWeight: '600' }]} allowFontScaling={false}>
              {d}
            </Text>
          </View>
        ))
      )}
    </View>
  );
});

/**
 * Số nhỏ của gợi ý, đặt đúng chỗ của ghi chú: ứng viên ở ô làm căn cứ, hoặc số bị loại. Số bị loại giữ màu mực đen, chỉ
 * khung và nét gạch là đỏ; cùng màu thì số 5 bị gạch trông như số 8.
 */
function HintDigit({ d, size, removed }: { d: number; size: number; removed: boolean }) {
  const t = useTheme();
  const color = removed ? t.paperRemoved : t.paperBase;
  return (
    <View style={[styles.cell, styles.hintDigit, noteAt(d, size), { backgroundColor: t.paper, borderColor: color }]}>
      <Text style={[styles.value, { color: removed ? t.paperGiven : color, fontSize: size * 0.27, fontWeight: '800' }]} allowFontScaling={false}>
        {d}
      </Text>
      {removed ? <View style={[styles.strike, { backgroundColor: color }]} /> : null}
    </View>
  );
}

export function SudokuBoard({
  width,
  given,
  cells,
  notes,
  wrong,
  selected,
  step,
  onSelect,
}: {
  width: number;
  given: number[];
  cells: number[];
  notes: number[];
  /** Các ô tô là sai: kiểu "Báo sai ngay", "Xem ô sai", hoặc gợi ý chỉ ô sai. */
  wrong: number[];
  selected: number | null;
  /** Bước gợi ý đang hiện. */
  step: Step | null;
  onSelect: (i: number) => void;
}) {
  const t = useTheme();
  const size = Math.floor((width - 2 * THICK - 6 * THIN) / 9);
  const at = (k: number) => k * size + Math.floor(k / 3) * THICK + (k - Math.floor(k / 3)) * THIN;
  const side = at(8) + size;
  const conflicts = useMemo(() => conflictsOf(cells), [cells]);

  // Bước loại trừ thì tô đơn vị đang xét thay cho hàng, cột, khối của ô đang chọn.
  const place = step && 'digit' in step ? step : null;
  const elim = step && !('digit' in step) ? step : null;
  const near = new Set(elim ? UNITS[elim.unit] : selected === null ? [] : PEERS[selected]);
  const same = !step && selected !== null ? cells[selected] : 0;
  const background = (i: number): string => {
    if (wrong.includes(i)) return t.paperWrong;
    if (place?.cell === i) return t.paperHint;
    if (conflicts.has(i)) return i === selected && !elim ? t.paperSelected : t.paperConflict;
    if (i === selected && !elim) return t.paperSelected;
    if (same && cells[i] === same) return t.paperSame;
    return near.has(i) ? t.paperPeer : t.paper;
  };
  const ink = (i: number): string => {
    if (wrong.includes(i)) return t.onPaperWrong;
    if (given[i]) return t.paperGiven;
    return conflicts.has(i) ? t.paperWrong : t.paperOwn;
  };

  const press = (e: GestureResponderEvent) => {
    const k = (v: number) => Math.min(8, Math.max(0, Math.floor((v / side) * 9)));
    onSelect(k(e.nativeEvent.locationY) * 9 + k(e.nativeEvent.locationX));
  };
  const box = (i: number) => [styles.cell, { left: at(i % 9), top: at(Math.floor(i / 9)), width: size, height: size }];
  const rows = Array.from({ length: 9 }, (_, r) => cells.slice(r * 9, r * 9 + 9).map((v) => v || 'trống').join(', '));
  return (
    <View
      style={{ width: side, height: side, backgroundColor: t.paperLine }}
      accessible
      accessibilityLabel={`Bàn Sudoku. ${rows.map((r, i) => `Hàng ${i + 1}: ${r}`).join('. ')}`}
      // Chọn ô ngay khi chạm xuống. Dùng onTouchStart vì nó không giành quyền nhận chạm với phím số: chọn ô bằng ngón
      // này rồi bấm số bằng ngón kia khi ngón đầu chưa nhấc vẫn được.
      onTouchStart={press}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {[1, 2].map((k) => (
          <View key={k} style={[styles.cell, { left: at(3 * k) - THICK, top: 0, width: THICK, height: side, backgroundColor: t.paperBlockLine }]} />
        ))}
        {[1, 2].map((k) => (
          <View key={k} style={[styles.cell, { top: at(3 * k) - THICK, left: 0, height: THICK, width: side, backgroundColor: t.paperBlockLine }]} />
        ))}
        {cells.map((v, i) => (
          <Cell
            key={i}
            value={v}
            notes={notes[i]}
            size={size}
            left={at(i % 9)}
            top={at(Math.floor(i / 9))}
            bg={background(i)}
            color={ink(i)}
            bold={given[i] > 0}
          />
        ))}
        {/* Ô sai đã tô đỏ kín, nên khi được chọn thì thêm viền để còn nhận ra. */}
        {selected !== null && wrong.includes(selected) ? (
          <View style={[box(selected), { borderWidth: 3, borderColor: t.paperSelected }]} />
        ) : null}
        {(place?.because ?? elim?.cells ?? []).map((i) => (
          <View key={`b${i}`} style={[box(i), { borderWidth: 2.5, borderRadius: size * 0.18, borderColor: t.paperBase }]} />
        ))}
        {elim?.cells.map((i) => (
          <View key={`c${i}`} style={box(i)}>
            {elim.digits.map((d) => (
              <HintDigit key={d} d={d} size={size} removed={false} />
            ))}
          </View>
        ))}
        {elim?.removed.map(({ cell, digits }) => (
          <View key={`r${cell}`} style={box(cell)}>
            {digits.map((d) => (
              <HintDigit key={d} d={d} size={size} removed />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Biểu tượng: một khối 3×3 điền dở. */
export function SudokuIcon({ size }: { size: number }) {
  const t = useTheme();
  const s = size / 3;
  const digits = [5, 0, 7, 0, 2, 0, 9, 0, 4];
  return (
    <Svg width={size} height={size}>
      <Rect width={size} height={size} rx={size * 0.08} fill={t.paper} />
      <Rect x={s} y={s} width={s} height={s} fill={t.paperSelected} />
      <G stroke={t.paperLine} strokeWidth={size * 0.02}>
        {[1, 2].map((k) => (
          <G key={k}>
            <Line x1={k * s} y1={0} x2={k * s} y2={size} />
            <Line x1={0} y1={k * s} x2={size} y2={k * s} />
          </G>
        ))}
      </G>
      {digits.map((d, i) =>
        d ? (
          <SvgText
            key={i}
            x={(i % 3) * s + s / 2}
            y={Math.floor(i / 3) * s + s * 0.75}
            fontSize={s * 0.72}
            fontWeight="800"
            textAnchor="middle"
            fill={d === 2 ? t.paperOwn : t.paperGiven}
          >
            {d}
          </SvgText>
        ) : null,
      )}
      <Rect
        x={size * 0.015}
        y={size * 0.015}
        width={size * 0.97}
        height={size * 0.97}
        rx={size * 0.08}
        fill="none"
        stroke={t.paperBlockLine}
        strokeWidth={size * 0.03}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  value: { includeFontPadding: false, textAlign: 'center' },
  hintDigit: { borderWidth: 1, borderRadius: 3 },
  strike: { position: 'absolute', left: 0, right: 0, height: 1.5, transform: [{ rotate: '-35deg' }] },
});
