// Mục "Bấm giờ": một hàng nút chọn: Tắt (mặc định), các mức có sẵn, Tùy chỉnh (docs/dong-ho.md).
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui';
import { SPACE } from '@/constants/theme';
import { CUSTOM_LIMITS, TIME_PRESETS, type TimeControl, clampTc, sameTc, tcLabel } from '@/libs/match/clock';

import { Field } from './Field';
import { NumberField } from './NumberField';

export function ClockSetting({ value, onChange }: { value: TimeControl | null; onChange: (tc: TimeControl | null) => void }) {
  const [customMode, setCustomMode] = useState(() => !!value && !TIME_PRESETS.some((p) => sameTc(p, value)));
  const note = value
    ? `${value.minutes} phút mỗi bên, cộng ${value.incrementSec} giây sau mỗi nước. Đồng hồ chạy từ sau nước đầu tiên.`
    : 'Không giới hạn thời gian.';

  return (
    <Field label="Bấm giờ" note={note}>
      {/* Hàng nút tràn ra hai mép bảng để cuộn ngang tự nhiên. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.chips}>
        <Chip
          label="Tắt"
          active={value === null}
          onPress={() => {
            setCustomMode(false);
            onChange(null);
          }}
        />
        {TIME_PRESETS.map((p) => (
          <Chip
            key={tcLabel(p)}
            label={tcLabel(p)}
            active={!customMode && !!value && sameTc(p, value)}
            onPress={() => {
              setCustomMode(false);
              onChange(p);
            }}
          />
        ))}
        <Chip
          label="Tùy chỉnh"
          active={customMode}
          onPress={() => {
            setCustomMode(true);
            if (!value) onChange(TIME_PRESETS[2]);
          }}
        />
      </ScrollView>
      {customMode && value ? (
        <View style={styles.customRow}>
          <NumberField
            label={`Phút mỗi bên (${CUSTOM_LIMITS.minMinutes}–${CUSTOM_LIMITS.maxMinutes})`}
            value={value.minutes}
            onCommit={(v) => onChange(clampTc({ ...value, minutes: v }))}
          />
          <NumberField
            label={`Giây cộng thêm (${CUSTOM_LIMITS.minIncrement}–${CUSTOM_LIMITS.maxIncrement})`}
            value={value.incrementSec}
            onCommit={(v) => onChange(clampTc({ ...value, incrementSec: v }))}
          />
        </View>
      ) : null}
    </Field>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -SPACE.lg },
  chips: { gap: SPACE.sm, paddingHorizontal: SPACE.lg },
  customRow: { flexDirection: 'row', gap: SPACE.md },
});
