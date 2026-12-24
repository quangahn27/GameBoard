// Thẻ "Bấm giờ": công tắc (mặc định tắt) và chọn thể thức: mức có sẵn hoặc tùy chỉnh (docs/dong-ho.md).
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Card, Chip } from '@/components/ui';
import { FONT, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { CUSTOM_LIMITS, TIME_PRESETS, type TimeControl, clampTc, sameTc, tcLabel } from '@/libs/match/clock';

import { NumberField } from './NumberField';

export function ClockSetting({ value, onChange }: { value: TimeControl | null; onChange: (tc: TimeControl | null) => void }) {
  const t = useTheme();
  /** Thể thức đã chọn gần nhất, để bật lại công tắc thì giữ lựa chọn cũ. */
  const [last, setLast] = useState<TimeControl>(value ?? TIME_PRESETS[2]);
  const [customMode, setCustomMode] = useState(() => !!value && !TIME_PRESETS.some((p) => sameTc(p, value)));
  const choose = (tc: TimeControl) => {
    setLast(tc);
    onChange(tc);
  };

  return (
    <Card
      title="Bấm giờ"
      icon="clock"
      right={
        <Switch
          value={value !== null}
          onValueChange={(on) => onChange(on ? last : null)}
          trackColor={{ true: t.primary, false: t.border }}
          thumbColor={t.dark ? t.text : t.surface}
          accessibilityLabel="Bấm giờ"
        />
      }
    >
      {value ? (
        <>
          <View style={styles.chips}>
            {TIME_PRESETS.map((p) => (
              <Chip
                key={tcLabel(p)}
                label={tcLabel(p)}
                active={!customMode && sameTc(p, value)}
                onPress={() => {
                  setCustomMode(false);
                  choose(p);
                }}
              />
            ))}
            <Chip label="Tùy chỉnh" active={customMode} onPress={() => setCustomMode(true)} />
          </View>
          {customMode ? (
            <View style={styles.customRow}>
              <NumberField
                label={`Phút mỗi bên (${CUSTOM_LIMITS.minMinutes}–${CUSTOM_LIMITS.maxMinutes})`}
                value={value.minutes}
                onCommit={(v) => choose(clampTc({ ...value, minutes: v }))}
              />
              <NumberField
                label={`Giây cộng thêm (${CUSTOM_LIMITS.minIncrement}–${CUSTOM_LIMITS.maxIncrement})`}
                value={value.incrementSec}
                onCommit={(v) => choose(clampTc({ ...value, incrementSec: v }))}
              />
            </View>
          ) : null}
          <Text style={[styles.hint, { color: t.textMuted }]}>
            {value.minutes} phút mỗi bên, cộng {value.incrementSec} giây sau mỗi nước. Đồng hồ chạy từ sau nước đầu tiên.
          </Text>
        </>
      ) : (
        <Text style={[styles.hint, { color: t.textMuted }]}>Không giới hạn thời gian.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  customRow: { flexDirection: 'row', gap: SPACE.md },
  hint: { fontSize: FONT.small, lineHeight: 19 },
});
