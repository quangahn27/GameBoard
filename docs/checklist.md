# Checklist nâng cấp

Mỗi đợt nâng cấp một mục. Chỉ đánh dấu `[x]` khi đã làm xong **và** đã kiểm tra.

## Cờ lật: tự chọn ô đặt, bàn lớn hơn (xong 25/12/2026)

**Yêu cầu:** hiện chỉ đặt được vào các ô có chấm, không tự chọn ô được; bàn 8×8 hơi nhỏ, muốn chọn bàn nhiều ô hơn.

**Đã chốt:**

- Luật chuẩn, bàn 8×8, có chấm vẫn là mặc định.
- Thêm kiểu chơi "Đặt tự do" (luật riêng của app): đặt được vào mọi ô trống nằm cạnh một quân bất kỳ. Kẹp được thì lật, không kẹp được thì chỉ thêm một quân.
- Thêm bàn 10×10 và 12×12, dùng được với cả hai luật.

### 1. Luật chuẩn: tự tìm nước

- [x] Thiết lập "Ô đặt được": Hiện chấm / Ẩn chấm.
- [x] Chạm ô không đặt được thì tô đỏ ô đó và ghi lý do dưới dòng trạng thái.

### 2. Đặt tự do

- [x] Engine: luật đặt tự do, không có bỏ lượt, ván kết thúc khi kín bàn.
- [x] AI chơi được luật đặt tự do, ba mức độ khó vẫn hơn nhau (số đo ở `luat-co-lat.md` mục 5).
- [x] Thiết lập "Cách đặt quân": Luật chuẩn / Đặt tự do.
- [x] Phân biệt ô lật được quân (chấm) và ô chỉ thêm quân (vòng nhỏ).

### 3. Cỡ bàn

- [x] Engine và AI nhận cỡ bàn 8, 10, 12.
- [x] Thiết lập "Bàn cờ": 8×8 / 10×10 / 12×12.
- [x] Bàn 12×12 chạm 2 lần để đặt quân (ô nhỏ, tránh chạm nhầm), giống caro 15×15.

### 4. Kiểm tra và tài liệu

- [x] Test luật và AI cho cả 3 cỡ bàn × 2 luật; test cũ vẫn qua.
- [x] `yarn typecheck` và toàn bộ `yarn test`.
- [x] Chạy thử trên máy ảo: từng thiết lập, chạm ô sai, đi lại, gợi ý, hết ván.
- [x] Cập nhật `luat-co-lat.md`, `goi-y.md`, `giao-dien.md`.
