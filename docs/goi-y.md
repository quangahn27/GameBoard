# Gợi ý nước đi: đặc tả cho GameBoard

Dùng chung cho mọi game có AI: cờ vua, cờ tướng, cờ caro, và các game mới (xem các file `luat-*.md`).

## 1. Phạm vi (đã chốt)

- Có ở **cả hai chế độ**: chơi với máy và hai người chơi.
- **Không giới hạn** số lần gợi ý trong một ván.
- **Không lưu dữ liệu.** Gợi ý chỉ tính từ thế cờ đang có trên bàn, xong là bỏ. Đóng app là mất, giống ván cờ.

## 2. Khi nào được bấm

- Nút **"Gợi ý"** nằm cạnh các nút Đi lại / Hòa / Xin thua.
- Chỉ bấm được khi:
  - ván đang diễn ra (chưa có kết quả) và không tạm dừng;
  - chơi với máy: đang đến lượt **người chơi**, máy không đang nghĩ;
  - hai người: lượt của bên nào thì gợi ý cho bên đó.
- Đang tính gợi ý thì nút hiện trạng thái "Đang nghĩ..." và bấm lại không có tác dụng.

## 3. Đồng hồ (đã chốt: có trừ giờ)

- Nếu bật bấm giờ thì thời gian chờ gợi ý **tính vào đồng hồ của bên xin gợi ý**. Đồng hồ không dừng trong lúc máy tính gợi ý.
- Nếu đồng hồ về 0 trong lúc đang tính thì xử thua như hết giờ bình thường (xem [dong-ho.md](dong-ho.md)), gợi ý bị hủy.
- Để không ăn quá nhiều giờ: thời gian tính gợi ý = `min(thời gian mức Khó của game, thời gian còn lại / 20)`, tối thiểu 0,1 giây.

## 4. Cách tính

- Dùng lại AI của game ở **mức Khó**, không nhiễu ngẫu nhiên, chạy ở luồng riêng như khi máy nghĩ (`runInBackground`).
- Kết quả là **một nước đi**. App không tự đi nước đó.
- Khi người chơi đi một nước khác, bấm Đi lại, tạm dừng hoặc thoát ván thì gợi ý đang tính bị hủy, gợi ý đang hiện bị xóa.

## 5. Hiển thị

- Tô sáng ô đi và ô đến của nước gợi ý bằng màu riêng (khác màu nước vừa đi và ô đang chọn), kèm mũi tên nếu game có quân di chuyển.
- Game đặt quân (caro, cờ lật): tô sáng ô nên đặt, hiện quân mờ giống lúc chạm lần một ở caro 15×15.
- Ô ăn quan: tô sáng ô nên bốc và hiện mũi tên chỉ hướng rải.
- Gợi ý tự tắt sau khi có nước đi tiếp theo.
- Chạm vào nước gợi ý **không** tự đi. Người chơi vẫn phải tự đi như bình thường. Riêng bàn phải chạm 2 lần (caro 15×15, cờ lật 12×12): chạm vào ô gợi ý thì tính là chạm lần một (đặt thử).

## 6. Cài đặt

- `MatchConfig` của `useMatch` có thêm `aiHint(timeMs) → Promise<nước | null>` và `hintTimeLimitMs` (thời gian nghĩ mức Khó). Game nào không có `aiHint` thì không hiện nút.
- `useMatch` trả thêm `showHint`, `canHint`, `hinting`, `hint` (nước gợi ý hoặc null) và `requestHint()`. Gợi ý gắn với thế cờ lúc bấm (số ván + số nước). Có nước đi, Đi lại, ván mới, tạm dừng hoặc kết thúc ván thì kết quả đang tính bị bỏ, gợi ý đang hiện bị xóa.
- Thời gian tính: `hintThinkTime` trong `libs/match/clock.ts`. Điều kiện bấm: `canHintFor` trong `libs/match/session.ts`.
- `PlayLayout` hiện nút "Gợi ý" (đang tính thì hiện "Gợi ý…"). Bàn cờ từng game tự vẽ phần tô sáng: cờ vua và cờ tướng nhận `hintMove`, vẽ ô màu `sqHint` và mũi tên `HintArrow`; caro nhận `hint`, vẽ ô màu kèm quân mờ; cờ lật nhận `hint` và `turnColor` (màu bên tới lượt), vẽ ô màu kèm quân mờ, bỏ chấm ô đặt được ở ô đó.
- Gợi ý chạy chung luồng AI với máy. Nếu người chơi đi ngay trong lúc gợi ý đang tính, máy phải chờ gợi ý tính xong (tối đa 1,5 giây) rồi mới bắt đầu nghĩ.

## 7. Kiểm thử

- Hàm `canHint` (thuần): đúng ở từng trạng thái (đang nghĩ, tạm dừng, có kết quả, lượt máy).
- Gợi ý ở thế có nước thắng ngay (chiếu hết 1 nước, caro 4 mở) phải ra đúng nước thắng.
- Đồng hồ: gợi ý xong thì thời gian của bên xin gợi ý giảm đúng bằng thời gian đã tính.
