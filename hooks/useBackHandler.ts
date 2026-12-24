import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** Bắt nút Back của Android. `handler` trả về true nghĩa là đã xử lý. Nên bọc trong useCallback. */
export function useBackHandler(handler: () => boolean) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => sub.remove();
  }, [handler]);
}
