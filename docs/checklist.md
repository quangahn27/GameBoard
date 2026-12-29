# Checklist nâng cấp

Mỗi đợt nâng cấp một mục. Chỉ đánh dấu `[x]` khi đã làm xong **và** đã kiểm tra.

## Sửa giao diện theo bộ quy tắc ui-ux-pro-max (xong 29/12/2026)

Skill cài ở `.claude/skills/ui-ux-pro-max`. Giữ phong cách "phòng chơi" tối ([giao-dien.md](giao-dien.md)); chỉ dùng skill để soát lỗi và sửa.

### 1. Trang chủ

- [x] Nhóm có số game lẻ không còn để hở ô; trang ngắn lại, thấy nhiều game hơn trên một màn hình.
- [x] Game giải đố còn ván dở có nhãn "Đang dở" ngay trên ô game.
- [x] Chữ trên ảnh bìa đủ tương phản (4.5:1) ở mọi màu bìa.

### 2. Hộp thoại

- [x] Thay 8 hộp thoại xám của hệ điều hành bằng hộp thoại theo tông của app; nút phá bỏ (Thoát, Xin thua, Ván mới) có màu riêng.

### 3. Màn hình thiết lập

- [x] Các mức bấm giờ hiện đủ, không bị cắt ở mép phải.
- [x] Kỷ lục và Rung gọn thành một dòng; Rung dùng công tắc.

### 4. Màn hình chơi

- [x] Số ván thắng có biểu tượng cúp; tên bên chưa tới lượt nằm giữa thanh; dòng phụ ghi mức của máy.
- [x] Số lượt còn lại (Đi lại, Gợi ý của 2048) thành huy hiệu, chữ trên nút không bị cắt.
- [x] Ô ăn quan: dòng điểm đổi sang chữ tối, vì chữ trắng trên gỗ sáng chỉ đạt 1.7:1 (nay 6:1).
- [x] Sửa lỗi có từ trước: Hậu trắng ăn quân đen (Mã, …) hoặc Tốt phong cấp khi ăn quân thì hiện thành Hậu đen.

### 5. Thống kê

- [x] Số liệu không bị co chữ, tên mức không rớt dòng; game chưa có ván nào có nút vào chơi.

### 6. Chung

- [x] Vùng chạm của nút chọn, viên chọn giờ, ô nhập số đủ 48dp; nút chọn có phản hồi khi nhấn.
- [x] Bật "Xóa ảnh động" trong máy thì app bỏ hoạt ảnh trang trí.
- [x] Cỡ chữ hệ thống 1,3 và 2 lần không vỡ bố cục; máy bảng không kéo giãn nội dung.
- [x] Test mới; typecheck; toàn bộ test; chạy thử trên máy ảo, gồm màn hình nhỏ.
- [x] Cập nhật `giao-dien.md`.

## Game giải đố, đợt 2: thử thách, thống kê, rung, gợi ý 2048 (xong 29/12/2026)

Theo [giai-do.md](giai-do.md) mục 2 đến 4 và [luat-2048.md](luat-2048.md) mục 5.

### 1. Thử thách hằng ngày

- [x] Đề theo ngày, mọi máy như nhau; đổi cách tạo đề thì test báo để tăng số phiên bản.
- [x] Chuỗi ngày: hiện tại, dài nhất; qua tháng, qua năm, năm nhuận.
- [x] Sudoku và dò mìn chơi được ván thử thách: lưu riêng, thua thì chơi lại đúng bàn đó, thắng rồi mở lại xem được.
- [x] Thẻ "Thử thách hôm nay" ở trang chủ; sang ngày mới thì tự đổi.

### 2. Thống kê

- [x] Màn hình thống kê: chuỗi ngày, số liệu theo từng mức của ba game.

### 3. Rung

- [x] Rung nhẹ ở 2048 và Sudoku; bật / tắt được, tắt app vẫn nhớ.

### 4. Gợi ý cho 2048

- [x] Bộ tìm nước chạy ở luồng riêng; đo tỉ lệ tới 2048 và thời gian.
- [x] Nút Gợi ý 3 lần mỗi ván, mũi tên trên bàn; ván dở lưu từ bản cũ vẫn mở được.

### 5. Kiểm tra và tài liệu

- [x] Test mới; typecheck; toàn bộ test.
- [x] Chạy thử trên máy ảo, gồm cả sang ngày mới và nâng cấp từ dữ liệu bản trước.
- [x] Cập nhật `giai-do.md`, `luat-2048.md`, `giao-dien.md`.

## Game giải đố, đợt 1c: Sudoku (xong 29/12/2026)

Theo [luat-sudoku.md](luat-sudoku.md).

### 1. Engine

- [x] Suy luận: 5 kỹ thuật, chấm bậc, đếm lời giải.
- [x] Tạo đề 3 mức ở luồng riêng, đúng một lời giải, đối xứng, cùng hạt ra cùng đề.
- [x] Gợi ý: ô sai trước, rồi ô điền được ngay, rồi chuỗi loại trừ đã bỏ bước thừa.
- [x] Ván chơi: điền, xóa, ghi chú, Đi lại, số trùng, xem ô sai, mất quyền tính kỷ lục, lưu và đọc lại.

### 2. Giao diện

- [x] Bàn: ô đang chọn, hàng cột khối, cùng số, số trùng, ô sai, ghi chú, phần chỉ dẫn của gợi ý.
- [x] Phím số kèm số lượng còn thiếu; hàng nút Đi lại, Xóa, Ghi chú, Gợi ý.
- [x] Màn chơi: "Đang tạo đề…", đồng hồ, tạm dừng, kỷ lục, thắng, chơi tiếp ván dở.

### 3. Kiểm tra và tài liệu

- [x] Test theo mục 8 của file luật; typecheck; toàn bộ test.
- [x] Chạy thử trên máy ảo: cả 3 mức, gợi ý từng loại, thắng, tạm dừng, tắt app rồi chơi tiếp, màn hình nhỏ; đo thời gian tạo đề.
- [x] Cập nhật `luat-sudoku.md`, `giai-do.md`, `giao-dien.md`.

## Game giải đố, đợt 1b: dò mìn (xong 29/12/2026)

Theo [luat-do-min.md](luat-do-min.md). Bàn dọc vừa màn hình: 9×9, 10×14, 12×18.

### 1. Khung chung

- [x] Đồng hồ đếm lên; tạm dừng bằng nút hoặc khi app xuống nền; che bàn khi tạm dừng.
- [x] Lưu thời gian và "có dùng gợi ý không" vào kết quả; kỷ lục thời gian. Dữ liệu 2048 đã lưu vẫn giữ nguyên.
- [x] Màn thiết lập: độ khó cho game một người.

### 2. Dò mìn

- [x] Engine: đặt mìn sau lần chạm đầu, mở lan, cắm cờ, mở nhanh, thắng, thua.
- [x] Bộ suy luận chỉ dùng phần người chơi nhìn thấy; bàn "Không cần đoán"; gợi ý kèm lý do.
- [x] Bàn: chạm để mở, giữ để cắm cờ, nút đổi Mở / Cắm cờ, trượt ra ngoài để hủy; hai ngón chạm chồng nhau không mất lần nào.
- [x] Màn chơi: mìn còn lại, thời gian, kỷ lục; báo thắng, thua; chơi tiếp ván dở.

### 3. Kiểm tra và tài liệu

- [x] Test engine, bộ suy luận, phần lưu; typecheck; toàn bộ test.
- [x] Chạy thử trên máy ảo: mở bàn cả 3 mức; thắng, thua, gợi ý, tạm dừng, tắt app rồi chơi tiếp; 2048 và cờ vua (có bấm giờ) vẫn như cũ; dữ liệu 2048 của bản trước mở được.
- [x] Cập nhật `luat-do-min.md`, `giai-do.md`, `giao-dien.md`.

## 2048: ô mới tăng theo cấp (xong 29/12/2026)

**Yêu cầu:** chơi lên cao mà ô mới vẫn chỉ là 2 và 4 thì quá lâu. Giá trị ô mới phải tăng theo cấp.

**Cách làm:** ô lớn nhất đạt 1024, 2048, 4096… thì lên một cấp, ô mới gấp đôi. Các ô nhỏ còn sót được nâng theo để không bị kẹt ([luat-2048.md](luat-2048.md) mục 3).

- [x] Engine: tính cấp, ô mới theo cấp, nâng ô nhỏ; đi lại qua lúc lên cấp vẫn đúng; ván đã lưu từ bản trước vẫn mở được.
- [x] Màn chơi: hiện cấp và giá trị ô mới, báo khi lên cấp, hoạt ảnh ô được nâng.
- [x] Số từ 1 triệu trở lên viết gọn (1M), màu ô không bị trùng ở cấp cao.
- [x] Test, typecheck, chạy thử trên máy ảo.
- [x] Cập nhật luật trong app và `luat-2048.md`.

## Game giải đố, đợt 1a: khung chung và 2048 (xong 29/12/2026)

**Yêu cầu:** app có nhiều loại game, không chỉ cờ. Bắt đầu với 2048, sau đó dò mìn và Sudoku ([giai-do.md](giai-do.md)).

**Đã chốt:**

- Lưu ván dở và kỷ lục xuống máy, chỉ cho game giải đố. Các game cờ vẫn không lưu gì.
- Dò mìn dùng bàn dọc vừa màn hình.
- Chưa dùng Cloudflare.

### 1. Khung chung cho game 1 người

- [x] Danh mục game chia hai loại: hai bên (`match`) và một người (`solo`).
- [x] Lưu trong máy bằng `expo-sqlite`: ván dở và kết quả. Lưu lỗi thì game vẫn chơi được.
- [x] Màn chính: nhóm "Giải đố", thẻ "Chơi nhanh" có "Chơi tiếp", sửa câu "không lưu dữ liệu" và "trò chơi bàn cờ".
- [x] Màn thiết lập của game 1 người: kỷ lục, "Chơi tiếp" / "Ván mới"; không có Đối thủ, Ván đầu bạn cầm, Bấm giờ.
- [x] Khung màn chơi `SoloLayout`: hàng thông số, bàn, hàng nút.

### 2. 2048

- [x] Engine theo [luat-2048.md](luat-2048.md): trượt, gộp, thêm ô, thắng, hết nước, đi lại 3 lần, bàn 4×4 và 5×5.
- [x] Bàn và hoạt ảnh: trượt, gộp, ô mới. Vuốt nhanh không bị mất nước.
- [x] Màn chơi: điểm, kỷ lục, Đi lại, Ván mới, báo thắng (chơi tiếp được), báo hết nước.
- [x] Thoát app mở lại vẫn chơi tiếp đúng ván.

### 3. Kiểm tra và tài liệu

- [x] Test engine 2048 và phần lưu dữ liệu.
- [x] `yarn typecheck` và toàn bộ `yarn test`.
- [x] Chạy thử bản debug trên máy ảo: vuốt 4 hướng, vuốt nhanh liên tục, đi lại, thắng, hết nước, ván mới, tắt app rồi chơi tiếp, bàn 5×5; caro vẫn chạy như cũ.
- [x] Build APK release (đã ký, 31 MB).
- [x] Chạy thử bản release trên một máy ảo riêng: chơi 2048, tắt app rồi chơi tiếp, mở cờ vua.
- [x] Cập nhật `giai-do.md`, `giao-dien.md`.

Đồng hồ đếm lên và tạm dừng làm cùng dò mìn, vì 2048 không dùng.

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
