// Màn hình thiết lập ván, dùng chung cho mọi game: ảnh bìa game, bảng thiết lập, luật chơi thu gọn và hàng nút ghim
// ở đáy. Bảng thiết lập gồm kiểu bàn và lựa chọn riêng của game; game hai bên thêm đối thủ, độ khó, quân cầm ở ván
// đầu, bấm giờ; game một người thêm độ khó (nếu có), kỷ lục và bật / tắt rung. Nội dung lấy từ danh mục game (constants/games.ts).
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameArt } from '@/components/games/GameArt';
import { Button, Header, Icon, Screen, Segmented, ToggleRow } from '@/components/ui';
import { CONTENT_MAX, FONT, RADIUS, SPACE, TOUCH, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { usePrefsStore } from '@/store';
import type { SavedGame } from '@/libs/storage/store';
import type { Difficulty, Opponent } from '@/libs/match/session';
import type { GameInfo, GameSettings } from '@/types';

import { ClockSetting } from './ClockSetting';
import { Field } from './Field';
import { RulesPanel } from './RulesPanel';

const OPPONENTS = [
  { value: 'ai' as Opponent, label: 'Chơi với máy', icon: 'cpu' as const },
  { value: 'human' as Opponent, label: '2 người', icon: 'users' as const },
];

const DIFFICULTIES: Array<{ value: Difficulty; label: string }> = [
  { value: 'easy', label: 'Dễ' },
  { value: 'medium', label: 'Vừa' },
  { value: 'hard', label: 'Khó' },
];

export function SetupScreen({
  game,
  settings,
  saved = null,
  best = null,
  onChange,
  onStart,
  onResume,
  onBack,
}: {
  game: GameInfo;
  settings: GameSettings;
  /** Game một người: ván đang chơi dở, và kỷ lục (viết thành chữ) của thiết lập đang chọn. */
  saved?: SavedGame | null;
  best?: string | null;
  onChange: (s: GameSettings) => void;
  /** Bắt đầu ván mới. */
  onStart: () => void;
  /** Chơi tiếp ván dở. */
  onResume?: () => void;
  onBack: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { haptics, setHaptics } = usePrefsStore();
  const set = <K extends keyof GameSettings>(k: K, v: GameSettings[K]) => onChange({ ...settings, [k]: v });
  const levels = game.kind === 'solo' ? game.difficulties : undefined;
  const divider = <View style={[styles.divider, { backgroundColor: t.border }]} />;

  return (
    <Screen header={<Header title="Ván mới" onBack={onBack} />} padBottom={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <GameArt id={game.id} iconSize={100} align="right" scrim="left" style={[styles.hero, cardShadow(t, 3)]}>
          <View style={styles.heroText}>
            <Text style={[styles.heroTitle, { color: t.onArt }]} accessibilityRole="header">{game.title}</Text>
            <Text style={[styles.heroSub, { color: t.onArtMuted }]}>{game.subtitle}</Text>
          </View>
        </GameArt>

        <View style={[styles.panel, { backgroundColor: t.surface, borderColor: t.border }]}>
          {levels ? (
            <Field label="Độ khó" note={levels.find((d) => d.value === settings.difficulty)?.note}>
              <Segmented label="Độ khó" options={levels} value={settings.difficulty} onChange={(v) => set('difficulty', v)} />
            </Field>
          ) : null}
          {game.modes ? (
            <Field label={game.modes.label}>
              <Segmented
                label={game.modes.label}
                options={game.modes.options}
                value={settings.mode ?? game.modes.options[0].value}
                onChange={(mode) => set('mode', mode)}
              />
            </Field>
          ) : null}
          {game.choices?.map((c) => {
            const current = c.options.find((o) => o.value === settings[c.key]) ?? c.options[0];
            return (
              <Field key={c.key} label={c.label} note={current.note}>
                <Segmented label={c.label} options={c.options} value={current.value} onChange={(v) => set(c.key, v)} />
              </Field>
            );
          })}
          {levels || game.modes || game.choices ? divider : null}

          {game.kind === 'solo' ? (
            <>
              <View style={styles.best} accessible accessibilityLabel={`Kỷ lục: ${best ?? 'chưa có'}`}>
                <Text style={[styles.bestLabel, { color: t.text }]}>Kỷ lục</Text>
                <Icon name="trophy" size={18} color={best ? t.primary : t.textMuted} />
                <Text style={[styles.bestText, { color: best ? t.primary : t.textMuted }]}>{best ?? 'Chưa có'}</Text>
              </View>
              {divider}
              <ToggleRow label="Rung" note="Dùng chung cho các game giải đố." value={haptics} onChange={setHaptics} />
            </>
          ) : (
            <>
              <Field label="Đối thủ">
                <Segmented label="Đối thủ" options={OPPONENTS} value={settings.opponent} onChange={(v) => set('opponent', v)} />
              </Field>

              {settings.opponent === 'ai' ? (
                <>
                  <Field label="Độ khó">
                    <Segmented label="Độ khó" options={DIFFICULTIES} value={settings.difficulty} onChange={(v) => set('difficulty', v)} />
                  </Field>
                  <Field label="Ván đầu bạn cầm" note="Hai bên đổi quân sau mỗi ván.">
                    <Segmented label="Ván đầu bạn cầm" options={game.sides} value={settings.firstSide} onChange={(v) => set('firstSide', v)} />
                  </Field>
                </>
              ) : null}
              {divider}

              <ClockSetting value={settings.clock} onChange={(c) => set('clock', c)} />
            </>
          )}
        </View>

        <RulesPanel text={game.rules(settings)} />
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: t.bg, borderTopColor: t.border, paddingBottom: insets.bottom + SPACE.md }]}>
        <View style={styles.footerInner}>
          {saved && onResume ? (
            <>
              <Text style={[styles.savedText, { color: t.textMuted }]} numberOfLines={1}>
                Ván đang chơi dở: {saved.summary}
              </Text>
              <View style={styles.actions}>
                <Button label="Chơi tiếp" icon="play" variant="primary" onPress={onResume} style={styles.resume} />
                <Button label="Ván mới" icon="replay" onPress={onStart} style={styles.restart} />
              </View>
            </>
          ) : (
            <Button label="Bắt đầu" icon="play" variant="primary" onPress={onStart} />
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', padding: SPACE.lg, paddingTop: SPACE.xs, gap: SPACE.lg },
  hero: { minHeight: 128, borderRadius: RADIUS.xl },
  heroText: { flex: 1, justifyContent: 'flex-end', padding: SPACE.lg, paddingRight: 140 },
  heroTitle: { fontSize: FONT.h1 + 2, fontWeight: '800' },
  heroSub: { fontSize: FONT.body, marginTop: 2 },
  panel: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.lg, gap: SPACE.lg, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: -SPACE.lg },
  best: { minHeight: TOUCH / 2, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  bestLabel: { flexGrow: 1, fontSize: FONT.bodyLg, fontWeight: '600' },
  bestText: { flexShrink: 1, fontSize: FONT.body, fontWeight: '700', fontVariant: ['tabular-nums'] },
  savedText: { fontSize: FONT.small, textAlign: 'center', marginBottom: SPACE.sm },
  actions: { flexDirection: 'row', gap: SPACE.sm },
  resume: { flex: 3 },
  restart: { flex: 2 },
  footerInner: { width: '100%', maxWidth: CONTENT_MAX - 2 * SPACE.lg, alignSelf: 'center' },
  footer: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.md, borderTopWidth: StyleSheet.hairlineWidth },
});
