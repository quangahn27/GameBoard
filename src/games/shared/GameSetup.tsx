// Luồng chung của một game: màn hình thiết lập ván → màn hình chơi → quay lại thiết lập.
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Button, RulesNote, Screen, Segmented, useBackHandler } from '../../ui/components';
import { SERIF, useTheme } from '../../ui/theme';
import { CUSTOM_LIMITS, TIME_PRESETS, type TimeControl, clampTc, sameTc, tcLabel } from './clock';
import type { MatchSettings } from './session';

/** Giữ thiết lập ván và chuyển giữa màn hình thiết lập và màn hình chơi. */
export function GameFlow<S>({
  defaults,
  onExit,
  setup,
  play,
}: {
  defaults: S;
  /** Rời game, về menu. */
  onExit: () => void;
  setup: (p: { settings: S; onChange: (s: S) => void; onStart: () => void; onBack: () => void }) => ReactNode;
  play: (settings: S, onBack: () => void) => ReactNode;
}) {
  const [settings, setSettings] = useState<S>(defaults);
  const [playing, setPlaying] = useState(false);
  const stop = useCallback(() => setPlaying(false), []);
  if (playing) return play(settings, stop);
  return setup({ settings, onChange: setSettings, onStart: () => setPlaying(true), onBack: onExit });
}

/**
 * Màn hình thiết lập ván: đối thủ, độ khó, quân cầm ở ván đầu, luật chơi, nút "Bắt đầu".
 * `leading`: các lựa chọn riêng của game, đặt trên cùng (ví dụ cỡ bàn caro).
 */
export function GameSetup<Side extends string, S extends MatchSettings<Side>>({
  title,
  settings,
  onChange,
  onStart,
  onBack,
  sideOptions,
  rules,
  leading,
}: {
  title: string;
  settings: S;
  onChange: (s: S) => void;
  onStart: () => void;
  onBack: () => void;
  /** Lựa chọn "Ván đầu bạn cầm". */
  sideOptions: Array<{ value: Side; label: string }>;
  rules: string;
  leading?: ReactNode;
}) {
  const set = <K extends keyof S>(k: K, v: S[K]) => onChange({ ...settings, [k]: v });
  useBackHandler(
    useCallback(() => {
      onBack();
      return true;
    }, [onBack]),
  );

  return (
    <Screen title={title} onBack={onBack}>
      <ScrollView contentContainerStyle={styles.setup}>
        {leading}
        <Segmented
          label="Đối thủ"
          value={settings.opponent}
          onChange={(v) => set('opponent', v)}
          options={[
            { value: 'ai', label: 'Chơi với máy' },
            { value: 'human', label: '2 người' },
          ]}
        />
        {settings.opponent === 'ai' ? (
          <>
            <Segmented
              label="Độ khó"
              value={settings.difficulty}
              onChange={(v) => set('difficulty', v)}
              options={[
                { value: 'easy', label: 'Dễ' },
                { value: 'medium', label: 'Trung bình' },
                { value: 'hard', label: 'Khó' },
              ]}
            />
            <Segmented
              label="Ván đầu bạn cầm"
              value={settings.firstSide}
              onChange={(v) => set('firstSide', v as S['firstSide'])}
              options={sideOptions}
            />
          </>
        ) : null}
        <ClockSetting value={settings.clock} onChange={(c) => set('clock', c as S['clock'])} />
        <RulesNote>{rules}</RulesNote>
        <Button label="Bắt đầu" variant="primary" onPress={onStart} />
      </ScrollView>
    </Screen>
  );
}

/** Công tắc "Bấm giờ" (mặc định tắt) và chọn thể thức thời gian: mức có sẵn hoặc tùy chỉnh. */
function ClockSetting({ value, onChange }: { value: TimeControl | null; onChange: (tc: TimeControl | null) => void }) {
  const t = useTheme();
  /** Thể thức đã chọn gần nhất, để bật lại công tắc thì giữ lựa chọn cũ. */
  const [last, setLast] = useState<TimeControl>(value ?? TIME_PRESETS[2]);
  const [customMode, setCustomMode] = useState(() => !!value && !TIME_PRESETS.some((p) => sameTc(p, value)));
  const choose = (tc: TimeControl) => {
    setLast(tc);
    onChange(tc);
  };

  return (
    <View style={styles.clockBlock}>
      <View style={styles.clockHeader}>
        <Text style={[styles.label, { color: t.textMuted }]}>Bấm giờ</Text>
        <Switch
          value={value !== null}
          onValueChange={(on) => onChange(on ? last : null)}
          trackColor={{ true: t.primary, false: t.border }}
          thumbColor={t.surface}
          accessibilityLabel="Bấm giờ"
        />
      </View>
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
          <Text style={[styles.clockHint, { color: t.textMuted }]}>
            {value.minutes} phút mỗi bên, cộng {value.incrementSec} giây sau mỗi nước. Đồng hồ chạy từ sau nước đầu tiên.
          </Text>
        </>
      ) : null}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        { borderColor: active ? t.primary : t.border, backgroundColor: active ? t.primary : t.surfaceAlt },
      ]}
    >
      <Text style={[styles.chipText, { color: active ? t.primaryText : t.text }, active && { fontWeight: '700' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Ô nhập số: giá trị được chốt (và đưa về giới hạn) khi rời ô. */
function NumberField({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const t = useTheme();
  const [text, setText] = useState(String(value));
  const [editing, setEditing] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: t.textMuted }]}>{label}</Text>
      <TextInput
        value={editing ? text : String(value)}
        onFocus={() => {
          setText(String(value));
          setEditing(true);
        }}
        onChangeText={(s) => setText(s.replace(/[^0-9]/g, ''))}
        onEndEditing={() => {
          setEditing(false);
          onCommit(Number(text));
        }}
        keyboardType="number-pad"
        maxLength={3}
        selectTextOnFocus
        style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.surface }]}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  setup: { padding: 16, paddingTop: 4 },
  clockBlock: { marginBottom: 20 },
  clockHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 15, fontFamily: SERIF, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { minHeight: 44, minWidth: 64, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 15, fontVariant: ['tabular-nums'] },
  customRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  field: { flex: 1 },
  fieldLabel: { fontSize: 13, marginBottom: 4 },
  input: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 17 },
  clockHint: { fontSize: 13, marginTop: 8 },
});
