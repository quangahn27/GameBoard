// Màn hình thiết lập ván, dùng chung cho mọi game: kiểu bàn, đối thủ, độ khó, quân cầm ở ván đầu,
// bấm giờ, luật chơi, nút "Bắt đầu". Nội dung lấy từ danh mục game (constants/games.ts).
import type { ComponentType } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Header, IconTile, Screen, Segmented } from '@/components/ui';
import { FONT, SPACE } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { Difficulty } from '@/libs/match/session';
import type { GameInfo, GameSettings } from '@/types';

import { ClockSetting } from './ClockSetting';
import { OpponentPicker } from './OpponentPicker';

const DIFFICULTIES: Array<{ value: Difficulty; label: string }> = [
  { value: 'easy', label: 'Dễ' },
  { value: 'medium', label: 'Vừa' },
  { value: 'hard', label: 'Khó' },
];

export function SetupScreen({
  game,
  Icon,
  settings,
  onChange,
  onStart,
  onBack,
}: {
  game: GameInfo;
  Icon: ComponentType<{ size: number }>;
  settings: GameSettings;
  onChange: (s: GameSettings) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const set = <K extends keyof GameSettings>(k: K, v: GameSettings[K]) => onChange({ ...settings, [k]: v });

  return (
    <Screen header={<Header title="Thiết lập ván" onBack={onBack} />} padBottom={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <IconTile size={76}>
            <Icon size={52} />
          </IconTile>
          <View style={styles.heroText}>
            <Text style={[styles.heroTitle, { color: t.text }]}>{game.title}</Text>
            <Text style={[styles.heroSub, { color: t.textMuted }]}>{game.subtitle}</Text>
          </View>
        </View>

        {game.modes ? (
          <Card title={game.modes.label}>
            <Segmented
              label={game.modes.label}
              options={game.modes.options}
              value={settings.mode ?? game.modes.options[0].value}
              onChange={(mode) => set('mode', mode)}
            />
          </Card>
        ) : null}

        <Card title="Đối thủ">
          <OpponentPicker value={settings.opponent} onChange={(v) => set('opponent', v)} />
        </Card>

        {settings.opponent === 'ai' ? (
          <Card title="Máy">
            <Text style={[styles.label, { color: t.textMuted }]}>Độ khó</Text>
            <Segmented label="Độ khó" options={DIFFICULTIES} value={settings.difficulty} onChange={(v) => set('difficulty', v)} />
            <Text style={[styles.label, { color: t.textMuted }]}>Ván đầu bạn cầm</Text>
            <Segmented label="Ván đầu bạn cầm" options={game.sides} value={settings.firstSide} onChange={(v) => set('firstSide', v)} />
            <Text style={[styles.note, { color: t.textMuted }]}>Hai bên đổi quân sau mỗi ván.</Text>
          </Card>
        ) : null}

        <ClockSetting value={settings.clock} onChange={(c) => set('clock', c)} />

        <Card title="Luật chơi" icon="book">
          <Text style={[styles.rules, { color: t.textMuted }]}>{game.rules(settings)}</Text>
        </Card>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: t.bg, borderTopColor: t.border, paddingBottom: insets.bottom + SPACE.md }]}>
        <Button label="Bắt đầu" icon="play" variant="primary" onPress={onStart} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACE.lg, paddingTop: SPACE.xs, gap: SPACE.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: SPACE.lg, marginBottom: SPACE.xs },
  heroText: { flex: 1 },
  heroTitle: { fontSize: FONT.h1, fontWeight: '800' },
  heroSub: { fontSize: FONT.body, marginTop: 2 },
  label: { fontSize: FONT.small, fontWeight: '600', marginBottom: -4 },
  note: { fontSize: FONT.small },
  rules: { fontSize: FONT.body, lineHeight: 22 },
  footer: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.md, borderTopWidth: StyleSheet.hairlineWidth },
});
