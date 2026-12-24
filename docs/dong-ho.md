# Đồng hồ bấm giờ: đặc tả cho GameBoard

Dùng chung cho mọi game: cờ vua, cờ tướng, cờ caro (cả 15×15 và 3×3), ô ăn quan, cờ gánh, cờ lật, cờ đam, cờ úp.

## 1. Mặc định là không bấm giờ

- Ở màn hình thiết lập ván có công tắc **"Bấm giờ"**. Mặc định công tắc **tắt**, tức là ván chơi không giới hạn thời gian.
- Khi tắt, giao diện không hiện đồng hồ và không có luật hết giờ.

## 2. Khi bật bấm giờ

- Có các mức chọn sẵn, ghi theo dạng "số phút mỗi bên + số giây cộng thêm sau mỗi nước": 3+2, 5+0, 10+0, 10+5, 15+10, 30+0.
- Có mục **Tùy chỉnh**: số phút mỗi bên từ 1 đến 180, số giây cộng thêm từ 0 đến 60.
- Kiểu cộng giờ: sau khi đi xong một nước, bên vừa đi được cộng thêm số giây đã chọn (kiểu Fischer).
- Đồng hồ **bắt đầu chạy sau nước đi đầu tiên** của bên đi trước. Từ lúc đó đồng hồ của bên kia chạy. Như vậy người đi trước có thời gian chuẩn bị cho nước đầu.
- Đồng hồ hiển thị phút:giây. Khi còn dưới 10 giây thì hiển thị thêm phần mười giây.

## 3. Tạm dừng (dành cho app giải trí)

- Có nút **Tạm dừng**. Khi tạm dừng thì che bàn cờ, để không ai được lợi thời gian suy nghĩ.
- Đồng hồ **tự động dừng** khi app chuyển xuống chạy nền (theo dõi qua `AppState` của React Native) và chạy tiếp khi người chơi bấm "Tiếp tục".

## 4. Hết giờ

| Game | Bên hết giờ | Ngoại lệ: xử hòa khi |
| --- | --- | --- |
| Cờ vua (FIDE 6.9) | **Thua** | Đối thủ không thể chiếu hết bằng bất kỳ chuỗi nước hợp lệ nào. App đơn giản hóa thành: đối thủ **chỉ còn Vua**, hoặc trên bàn đã rơi vào thế không đủ quân (xem luat-co-vua.md mục 7.1). |
| Cờ tướng | **Thua** | Đối thủ không còn quân tấn công nào (Xe, Mã, Pháo, Tốt). |
| Cờ caro | **Thua** | Không có ngoại lệ. |
| Ô ăn quan, cờ gánh, cờ lật, cờ đam | **Thua** | Không có ngoại lệ. |
| Cờ úp | **Thua** | Đối phương chỉ còn Tướng (ở cờ úp mọi quân khác đều có thể chiếu bí, xem luat-co-up.md mục 6). |

- Nếu nước đi kết thúc ván (chiếu hết, pat, hòa...) xảy ra trước khi đồng hồ về 0 thì giữ nguyên kết quả đó.

## 5. Cách cài đặt

- **Không** trừ thời gian bằng cách đếm từng tick của `setInterval`, vì cách này bị trôi giờ và sai khi app chạy nền.
- Thay vào đó, với mỗi bên lưu `remainingMs` và `turnStartedAt`. Thời gian còn lại của bên đang đi bằng `remainingMs − (now − turnStartedAt)`, với `now` lấy từ đồng hồ đơn điệu (`performance.now()`).
- Bộ đếm chạy liên tục (ví dụ mỗi 100 ms) chỉ dùng để vẽ lại giao diện và phát hiện khi về 0.
- Khi đi xong một nước:
  1. Chốt thời gian còn lại của bên vừa đi.
  2. Cộng số giây cộng thêm cho bên vừa đi.
  3. Ghi `turnStartedAt` cho bên kia.

## 6. Tương tác với các tính năng khác

- **Chơi với máy:** máy cũng có đồng hồ riêng. Thời gian máy được nghĩ cho mỗi nước là `min(thời gian còn lại / 30 + 0,8 × số giây cộng thêm, giới hạn theo độ khó)`.
- **Đồng hồ chỉ chạy khi bên tới lượt đi được:**
  - Đồng hồ của máy chạy từ lúc máy **bắt đầu nghĩ**. Khoảng chờ trước đó (để giao diện vẽ "Máy đang nghĩ…", chờ hoạt ảnh lật quân của nước vừa đi) không tính giờ của máy.
  - Bàn đang chạy hoạt ảnh mà chưa ai đi tiếp được (ô ăn quan rải quân) thì **không đồng hồ nào chạy**; hoạt ảnh xong đồng hồ bên tới lượt mới chạy. Vì vậy không thể thua vì hết giờ giữa lúc đang xem đối phương rải quân.
  - Hoạt ảnh lật quân ngắn (cờ lật, cờ gánh, cờ úp) không chặn người chơi: chạm đi được ngay, nên đồng hồ người chơi vẫn chạy như bình thường.
- Cài đặt: `useMatch` nhận `animating` (bàn đang chạy hoạt ảnh, chưa ai đi được); đồng hồ máy do lượt máy cho chạy khi hết `aiDelayMs`.
- **Đi lại (undo):** vẫn cho phép khi bật bấm giờ, nhưng không hoàn lại thời gian đã dùng.
- **Không lưu ván:** app không lưu ván đang chơi (kể cả trạng thái đồng hồ). Khi app xuống nền, đồng hồ tự tạm dừng như mục 3; nếu hệ điều hành tắt app thì ván mất.
- **Tạm dừng:** trong lúc tạm dừng, máy không nghĩ và các nút "Đi lại", "Hòa" bị khóa.
