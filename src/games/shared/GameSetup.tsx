// Luồng chung của một game: màn hình thiết lập ván → màn hình chơi → quay lại thiết lập.
import { type ReactNode, useCallback, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { Button, RulesNote, Screen, Segmented, useBackHandler } from '../../ui/components';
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
        <RulesNote>{rules}</RulesNote>
        <Button label="Bắt đầu" variant="primary" onPress={onStart} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  setup: { padding: 16, paddingTop: 4 },
});
