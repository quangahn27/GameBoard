// Nơi vẽ hộp thoại của app (store/dialogStore.ts), đặt một lần ở app/_layout.
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { FONT, RADIUS, SPACE, cardShadow } from '@/constants/theme';
import { reduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/hooks/useTheme';
import { type DialogAction, closeDialog, useDialogStore } from '@/store/dialogStore';

import { Button } from './Button';

export function DialogHost() {
  const t = useTheme();
  const dialog = useDialogStore((s) => s.dialog);
  const run = (a: DialogAction | undefined) => {
    closeDialog();
    a?.onPress?.();
  };
  const cancel = () => run(dialog?.actions.find((a) => a.kind === 'cancel'));
  return (
    <Modal
      visible={!!dialog}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduceMotion() ? 'none' : 'fade'}
      onRequestClose={cancel}
    >
      <View style={[styles.backdrop, { backgroundColor: t.scrim }]}>
        {/* Chạm ra ngoài là hủy. Trình đọc màn hình đã có nút hủy nên bỏ qua vùng này. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={cancel} accessible={false} importantForAccessibility="no" />
        {dialog ? (
          <View style={[styles.box, { backgroundColor: t.surface, borderColor: t.border }, cardShadow(t, 3)]} accessibilityViewIsModal>
            <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">
              {dialog.title}
            </Text>
            {dialog.message ? <Text style={[styles.message, { color: t.textMuted }]}>{dialog.message}</Text> : null}
            <View style={styles.actions}>
              {dialog.actions.map((a) => (
                <Button
                  key={a.label}
                  label={a.label}
                  variant={a.kind === 'cancel' ? 'secondary' : a.kind === 'destructive' ? 'destructive' : 'primary'}
                  onPress={() => run(a)}
                  style={styles.action}
                />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.xl },
  box: { width: '100%', maxWidth: 400, borderRadius: RADIUS.xl, borderWidth: 1, padding: SPACE.xl, gap: SPACE.sm },
  title: { fontSize: FONT.h2, fontWeight: '800' },
  message: { fontSize: FONT.bodyLg, lineHeight: 23 },
  // Chữ hệ thống to thì hai nút tự xuống thành hai hàng.
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm, marginTop: SPACE.lg },
  action: { flexGrow: 1, flexBasis: 120 },
});
