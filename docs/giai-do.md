# Game giải đố: chức năng chung và lưu dữ liệu

Áp dụng cho game 1 người: [2048](luat-2048.md), [Sudoku](luat-sudoku.md), [dò mìn](luat-do-min.md).

**Trạng thái:** đã có khung chung, 2048 (28/12/2026), dò mìn và Sudoku (29/12/2026). Đợt 2 chưa làm. Tiến độ ở [checklist.md](checklist.md).

## 1. Chức năng

| Chức năng | 2048 | Sudoku | Dò mìn | Đợt |
| --- | --- | --- | --- | --- |
| Chơi tiếp ván dở | có | có | có | 1 |
| Kỷ lục | điểm, ô lớn nhất | thời gian | thời gian | 1 |
| Đồng hồ đếm lên, tạm dừng | không | có | có | 1 (làm cùng dò mìn) |
| Đi lại | 3 lần mỗi ván | không giới hạn | không | 1 |
| Gợi ý | đợt 2 | có, kèm lý do | có, kèm lý do | 1 |
| Thử thách hằng ngày, chuỗi ngày | không | có | có | 2 |
| Thống kê (số ván, tỉ lệ thắng, thời gian trung bình) | có | có | có | 2 |
| Rung nhẹ (gộp ô, cắm cờ, điền sai) | có | có | có (đã có khi giữ để cắm cờ) | 2 |
| Bảng xếp hạng, đồng bộ nhiều máy | có | có | có | Để sau, cần Cloudflare |

## 2. Quy tắc chung

- **Chơi tiếp:** mỗi game giữ một ván dở. Ván chưa có thao tác nào thì không giữ. Thoát ra không hỏi, vì ván đã được lưu. Bấm "Bắt đầu" ván mới khi còn ván dở thì app hỏi lại.
- **Đồng hồ:** đếm lên, dừng khi tạm dừng hoặc app xuống nền. Tạm dừng thì che bàn. Không dùng đồng hồ hai bên của game cờ.
- **Kỷ lục thời gian** chỉ tính ván thắng, không dùng gợi ý, không bật "Báo sai ngay". Tính riêng cho từng độ khó và kiểu bàn.
- Ván Sudoku, dò mìn bỏ giữa chừng thì không ghi vào kỷ lục hay thống kê.

## 3. Thử thách hằng ngày (đợt 2)

- Mỗi ngày một đề Sudoku mức Vừa và một bàn dò mìn mức Vừa, kiểu Không cần đoán.
- Đề tạo từ **ngày**, nên mọi máy cùng phiên bản app có cùng đề mà **không cần server**.
- Dò mìn: app mở sẵn vùng ở giữa bàn, vì vị trí mìn phụ thuộc lần chạm đầu.
- Hoàn thành mỗi ngày thì tăng **chuỗi ngày**. Ngày tính theo giờ của điện thoại.
- Ván hằng ngày lưu riêng, không đè lên ván thường đang dở.
- Đổi thuật toán tạo đề thì đề của ngày cũng đổi, nên hạt có kèm số phiên bản.

## 4. Lưu dữ liệu

### 4.1. Kết luận: chưa cần Cloudflare

| Dữ liệu | Lưu ở | Lý do |
| --- | --- | --- |
| Ván dở, kỷ lục, thống kê | Trong máy | Chỉ người chơi trên máy đó cần, phải chạy được khi mất mạng |
| Đề Sudoku, bàn dò mìn | Không lưu kho | App tự tạo (số đo trong hai file luật) |
| Thử thách hằng ngày | Không lưu kho | Tạo từ ngày |

Điểm yếu của lưu trong máy: **gỡ app hoặc đổi điện thoại là mất** kỷ lục.

### 4.2. Trong máy

Dùng `expo-sqlite` (bản khớp Expo SDK 58), hai bảng:

| Bảng | Cột | Nội dung |
| --- | --- | --- |
| `saves` | `slot`, `version`, `summary`, `data`, `updated_at` | Ván dở, mỗi game một dòng (`slot` là id của game). `summary`: mô tả ngắn để hiện ở menu. `data`: JSON |
| `results` | `id`, `game`, `board`, `won`, `score`, `best_tile`, `time_ms`, `clean`, `updated_at` | Mỗi ván một dòng. `board`: khóa của kỷ lục (cỡ bàn, độ khó, kiểu bàn). `clean`: không dùng trợ giúp |

- Kỷ lục 2048 là điểm cao nhất; dò mìn và Sudoku là thời gian nhanh nhất trong các ván thắng có `clean`.
- Đổi cấu trúc bảng thì thêm một bước vào cuối `MIGRATIONS` trong `libs/storage/store.ts`, không sửa bước cũ: máy đã cài app chạy các bước còn thiếu, dữ liệu giữ nguyên.
- Kỷ lục, thống kê và chuỗi ngày đều tính từ `results`, không lưu riêng.
- Ván dở lưu sau mỗi nước. `version` (`saveVersion` trong danh mục game) khác bản app đang dùng thì bỏ ván dở, không làm app lỗi.
- 2048 ghi `results` cùng lúc với ván dở, nên bỏ ván giữa chừng hay app bị tắt đột ngột vẫn không mất kỷ lục.
- Lưu lỗi (hết bộ nhớ, tệp hỏng) thì ghi cảnh báo rồi bỏ qua: vẫn chơi được, chỉ là không lưu.
- `id` là mã ngẫu nhiên, để sau này đồng bộ lên server không bị trùng.
- Các game cờ **giữ nguyên**: không lưu ván, điểm hay thiết lập.

### 4.3. Khi nào cần Cloudflare

Khi muốn một trong ba thứ: bảng xếp hạng với người khác, giữ kỷ lục khi đổi máy, hoặc chơi cờ online.

- **Dịch vụ:** Worker (nhận yêu cầu từ app) và D1 (lưu dữ liệu). Chơi online cần thêm Durable Objects. App không nối thẳng vào D1.
- **Cần chuẩn bị:** một tài khoản Cloudflare gói Free. Chưa cần mua tên miền, dùng địa chỉ `workers.dev` có sẵn.
- **Hai bảng khởi đầu:** `players` (mã, tên hiển thị, mã bí mật đã băm) và `scores` (các cột như `results`, thêm mã người chơi).
- **Gian lận:** server kiểm tra được lời giải của thử thách hằng ngày, nhưng không kiểm chứng được thời gian do điện thoại báo lên.
- App vẫn phải chơi được đầy đủ khi không có mạng hoặc khi hết hạn mức miễn phí trong ngày.

## 5. Giao diện

- Màn chính có nhóm thứ ba **"Giải đố"**.
- Thẻ "Chơi nhanh": game vừa chơi là game giải đố có ván dở thì nút chính là "Chơi tiếp".
- Màn thiết lập của game giải đố: độ khó / cỡ bàn, lựa chọn riêng, kỷ lục của mục đang chọn, luật chơi. **Không có** Đối thủ, Ván đầu bạn cầm, Bấm giờ. Còn ván dở thì nút là "Chơi tiếp" và "Ván mới".
- Màn chơi: thanh tiêu đề, hàng thông số (điểm hoặc thời gian, kỷ lục), bàn, hàng phím số (Sudoku), hàng nút. Không có thanh hai người chơi.

## 6. Mã nguồn

| Chỗ | Nội dung |
| --- | --- |
| `types/index.ts` | `GameInfo` có hai loại (`kind`): `match` (hai bên) và `solo` (một người) |
| `constants/games.ts` | Nhóm "Giải đố". Game `solo` có thêm `saveVersion`, `difficulties` (nếu có mức khó), `record` (kỷ lục theo điểm hay thời gian) và `boardKey` (kỷ lục tính riêng theo gì) |
| `components/setup/SetupScreen.tsx` | Chỉ hiện phần thiết lập đúng loại game |
| `components/solo/` | `SoloLayout`: khung màn chơi. `BoardCover`: lớp phủ khi thắng / hết ván / đang tạo đề |
| `hooks/useSoloClock.ts` | Đồng hồ đếm lên: tạm dừng, tự dừng khi app xuống nền, về 0 khi sang ván mới |
| `components/ui/Pause.tsx` | Nút tạm dừng và lớp che bàn, dùng chung với các game cờ có bấm giờ |
| `hooks/useSoloInfo.ts` | Ván dở và kỷ lục cho màn chính, màn thiết lập; đọc lại mỗi khi màn hình hiện ra |
| `libs/storage/` | Đọc, ghi hai bảng ở mục 4.2. `store.ts` test được bằng SQLite của Node, `index.ts` mở cơ sở dữ liệu trên máy |
| `libs/rng.ts` | Bộ sinh ngẫu nhiên có hạt, lưu được trạng thái |

`useMatch`, `PlayLayout` và 8 game cờ không đổi.

Màn chơi nhận thao tác vuốt hoặc giữ thì các ô trên bàn phải để `pointerEvents="none"` nếu ô được tạo lại sau mỗi nước. Nếu không, ô dưới ngón tay bị thay giữa chừng làm mất sự kiện nhấc tay, và lần chạm sau không được nhận.

## 7. Các điểm đã chọn

Lưu trong máy và cỡ bàn dò mìn do người dùng chốt ngày 28/12/2026. Ba điểm còn lại là lựa chọn mặc định, đổi được.

| Điểm | Đã chọn | Cách khác |
| --- | --- | --- |
| Lưu ván dở, kỷ lục trong máy | **Có**, chỉ cho game giải đố | Không lưu: tắt app là mất ván và kỷ lục |
| 2048: Đi lại | 3 lần, vẫn tính kỷ lục | Không giới hạn nhưng không tính kỷ lục; hoặc không có |
| Sudoku: điền sai | Không thua | Sai 3 lần là thua |
| Dò mìn: cỡ bàn | Bàn dọc vừa màn hình | Bàn chuẩn 16×16, 30×16, phải phóng to và kéo |
| Dò mìn: kiểu mặc định | Không cần đoán | Ngẫu nhiên |

## 8. Thứ tự làm

1. Khung chung: loại game `solo`, màn thiết lập, lưu trong máy, `SoloLayout`.
2. 2048 (đơn giản nhất, dùng để thử khung).
3. Dò mìn.
4. Sudoku.
5. Đợt 2: thử thách hằng ngày, thống kê, rung, gợi ý cho 2048.

Mỗi game xong thì test, chạy thử trên máy ảo rồi mới sang game sau.
