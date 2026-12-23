// Chạy AI ở một runtime JS riêng (luồng nền) bằng react-native-worklets, để giao diện không bị đứng
// trong lúc máy nghĩ. Hàm truyền vào phải là worklet: có chỉ thị 'worklet' ở đầu thân hàm, và mọi hàm
// nó gọi tới cũng phải là worklet (các file engine/AI có chỉ thị 'worklet' ở đầu file).
//
// Lưu ý khi viết code chạy trong worklet: biến ở cấp module được *sao chép* vào từng worklet dùng nó,
// nên không được dùng biến module để chia sẻ trạng thái thay đổi giữa các hàm (truyền qua tham số).
import { type WorkletRuntime, createWorkletRuntime, runOnRuntimeAsync } from 'react-native-worklets';

let runtime: WorkletRuntime | null = null;

export function runInBackground<Args extends unknown[], R>(worklet: (...args: Args) => R, ...args: Args): Promise<R> {
  runtime ??= createWorkletRuntime({ name: 'gameboard-ai' });
  return runOnRuntimeAsync(runtime, worklet, ...args);
}
