// Hộp thoại của app (thay cho Alert của hệ điều hành, vốn xám và không theo bảng màu). Gọi `showDialog` ở bất cứ đâu;
// `DialogHost` ở app/_layout vẽ ra. Mỗi lúc chỉ có một hộp thoại, cái mới thay cái cũ.
import { create } from 'zustand';

export interface DialogAction {
  label: string;
  /** `cancel`: đóng, không làm gì thêm (cũng là nút quay lại của máy). `destructive`: hành động bỏ mất ván. */
  kind?: 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface Dialog {
  title: string;
  message?: string;
  actions: DialogAction[];
}

export const useDialogStore = create<{ dialog: Dialog | null }>(() => ({ dialog: null }));

export function showDialog(title: string, message?: string, actions: DialogAction[] = [{ label: 'Đã hiểu' }]): void {
  useDialogStore.setState({ dialog: { title, message, actions } });
}

export function closeDialog(): void {
  useDialogStore.setState({ dialog: null });
}
