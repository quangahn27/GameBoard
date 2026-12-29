# Game giải đố: chức năng chung và lưu dữ liệu

Áp dụng cho game 1 người: [2048](luat-2048.md), [Sudoku](luat-sudoku.md), [dò mìn](luat-do-min.md).

**Trạng thái:** đã có khung chung, 2048 (28/12/2026), dò mìn, Sudoku và đợt 2 (29/12/2026). Tiến độ ở [checklist.md](checklist.md).

## 1. Chức năng

| Chức năng | 2048 | Sudoku | Dò mìn | Đợt |
| --- | --- | --- | --- | --- |
| Chơi tiếp ván dở | có | có | có | 1 |
| Kỷ lục | điểm, ô lớn nhất | thời gian | thời gian | 1 |
| Đồng hồ đếm lên, tạm dừng | không | có | có | 1 (làm cùng dò mìn) |
| Đi lại | 3 lần mỗi ván | không giới hạn | không | 1 |
| Gợi ý | 3 lần mỗi ván, chỉ hướng vuốt | có, kèm lý do | có, kèm lý do | 1; 2048: đợt 2 |
| Thử thách hằng ngày, chuỗi ngày | không | có | có | 2 |
| Thống kê (mục 2.2) | có | có | có | 2 |
| Rung nhẹ, tắt được (mục 2.1) | có | có | có | 2 |
| Bảng xếp hạng, đồng bộ nhiều máy | có | có | có | Để sau, cần Cloudflare |

## 2. Quy tắc chung

- **Chơi tiếp:** mỗi game giữ một ván dở. Ván chưa có thao tác nào thì không giữ. Thoát ra không hỏi, vì ván đã được lưu. Bấm "Bắt đầu" ván mới khi còn ván dở thì app hỏi lại.
- **Đồng hồ:** đếm lên, dừng khi tạm dừng hoặc app xuống nền. Tạm dừng thì che bàn. Không dùng đồng hồ hai bên của game cờ.
- **Kỷ lục thời gian** chỉ tính ván thắng, không dùng gợi ý, không bật "Báo sai ngay". Tính riêng cho từng độ khó và kiểu bàn.
- Ván Sudoku, dò mìn bỏ giữa chừng thì không ghi vào kỷ lục hay thống kê.

### 2.1. Rung

| Game | Khi nào | Độ dài |
| --- | --- | --- |
| 2048 | Có ô ghép / lên cấp | 12 / 40 ms |
| Sudoku | Số vừa điền bị tô đỏ | 40 ms |
| Dò mìn | Giữ đủ lâu | 25 ms |

- Sudoku chỉ rung khi trên bàn **đã thấy** chỗ sai: trùng số, hoặc khác lời giải ở kiểu Báo sai ngay. Kiểu Chỉ báo số trùng mà rung cả khi khác lời giải thì thành ra mách cho người chơi.
- Bật / tắt ở màn thiết lập, dùng chung cho cả ba game, mặc định bật, tắt app vẫn nhớ.

### 2.2. Thống kê

Mở bằng nút ở đầu trang chủ. Chỉ hiện các mức đã chơi:

| Game | Số liệu theo từng mức |
| --- | --- |
| 2048 | Số ván, số ván tới 2048, điểm cao nhất, điểm trung bình |
| Dò mìn | Số ván, số ván thắng và tỉ lệ, thời gian nhanh nhất, trung bình |
| Sudoku | Số đề đã giải, thời gian nhanh nhất, trung bình. Không có tỉ lệ thắng vì không có thua |

- Thời gian nhanh nhất và trung bình cùng chỉ tính ván đủ điều kiện kỷ lục. Tính khác nhau thì trung bình có thể nhanh hơn cả nhanh nhất.
- 2048 tính cả ván đang chơi dở, vì điểm được ghi ngay từ nước đầu.
- Ván thử thách không tính vào các bảng này, chỉ tính vào chuỗi ngày.

## 3. Thử thách hằng ngày

- Mỗi ngày một đề Sudoku mức Vừa (Chỉ báo số trùng) và một bàn dò mìn mức Vừa (Không cần đoán).
- Đề tạo từ **ngày**, nên mọi máy cùng phiên bản app có cùng đề mà **không cần server**.
- Dò mìn: app mở sẵn vùng ở giữa bàn, vì vị trí mìn phụ thuộc lần chạm đầu. Đồng hồ chạy ngay khi mở đề.
- Ván thử thách lưu riêng, không đè lên ván thường đang dở, và không tính vào kỷ lục của mức Vừa.

| Tình huống | Kết quả |
| --- | --- |
| Thắng | Ngày đó hoàn thành. Trong ngày mở lại thì xem được bàn đã giải, không chơi lại |
| Dò mìn: trúng mìn | Chơi lại đúng bàn đó, đồng hồ về 0, không giới hạn số lần |
| Dùng Gợi ý, Xem ô sai | Vẫn tính là hoàn thành |
| Sang ngày mới mà chưa xong | Lần mở sau là đề mới, ván cũ bỏ. Đang chơi qua nửa đêm thì vẫn chơi nốt được, tính cho ngày của đề |

**Chuỗi ngày:** số ngày liền nhau có hoàn thành **ít nhất một** trong hai đề. Hôm nay chưa chơi thì chuỗi tới hôm qua vẫn còn, bỏ trọn một ngày thì về 0. Ngày tính theo giờ của điện thoại; chỉnh ngày thì gian lận được, chấp nhận vì không có bảng xếp hạng.

**Hạt của đề** tính từ số phiên bản, tên game và ngày (`libs/daily.ts`). Sửa cách tạo đề hoặc bộ sinh ngẫu nhiên thì đề của ngày đổi theo, và người đang chơi dở bị lệch với máy khác, nên phải tăng `DAILY_VERSION`. Test giữ sẵn đề của một ngày mẫu để báo khi quên.

## 4. Lưu dữ liệu

### 4.1. Kết luận: chưa cần Cloudflare

| Dữ liệu | Lưu ở | Lý do |
| --- | --- | --- |
| Ván dở, kỷ lục, thống kê | Trong máy | Chỉ người chơi trên máy đó cần, phải chạy được khi mất mạng |
| Đề Sudoku, bàn dò mìn | Không lưu kho | App tự tạo (số đo trong hai file luật) |
| Thử thách hằng ngày | Không lưu kho | Tạo từ ngày |

Điểm yếu của lưu trong máy: **gỡ app hoặc đổi điện thoại là mất** kỷ lục.

### 4.2. Trong máy

Dùng `expo-sqlite` (bản khớp Expo SDK 58), hai bảng chính:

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
- `prefs` (`key`, `value`): cài đặt cần nhớ, hiện chỉ có bật / tắt rung.
- Ván thử thách: `slot` là `<game>:daily`, `board` là `daily:<ngày>`. Chỉ ghi kết quả khi thắng.
- Các game cờ **giữ nguyên**: không lưu ván, điểm hay thiết lập.

### 4.3. Khi nào cần Cloudflare

Khi muốn một trong ba thứ: bảng xếp hạng với người khác, giữ kỷ lục khi đổi máy, hoặc chơi cờ online.

- **Dịch vụ:** Worker (nhận yêu cầu từ app) và D1 (lưu dữ liệu). Chơi online cần thêm Durable Objects. App không nối thẳng vào D1.
- **Cần chuẩn bị:** một tài khoản Cloudflare gói Free. Chưa cần mua tên miền, dùng địa chỉ `workers.dev` có sẵn.
- **Hai bảng khởi đầu:** `players` (mã, tên hiển thị, mã bí mật đã băm) và `scores` (các cột như `results`, thêm mã người chơi).
- **Gian lận:** server kiểm tra được lời giải của thử thách hằng ngày, nhưng không kiểm chứng được thời gian do điện thoại báo lên.
- App vẫn phải chơi được đầy đủ khi không có mạng hoặc khi hết hạn mức miễn phí trong ngày.

## 5. Giao diện

- Màn chính có nhóm thứ ba **"Giải đố"**, thẻ **"Thử thách hôm nay"** (hai đề của ngày kèm trạng thái, chuỗi ngày) và nút mở Thống kê.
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
| `libs/daily.ts`, `hooks/useDaily.ts` | Hạt của đề theo ngày, chuỗi ngày; trạng thái hai đề hôm nay |
| `components/home/DailyCard.tsx`, `components/stats/` | Thẻ "Thử thách hôm nay", màn hình thống kê. Các cột của từng game khai báo ở `stats` trong danh mục game |
| `store/prefsStore.ts` | Bật / tắt rung (`prefs`), hàm `buzz` |
| `components/ui/Pause.tsx` | Nút tạm dừng và lớp che bàn, dùng chung với các game cờ có bấm giờ |
| `hooks/useSoloInfo.ts` | Ván dở và kỷ lục cho màn chính, màn thiết lập; đọc lại mỗi khi màn hình hiện ra |
| `libs/storage/` | Đọc, ghi hai bảng ở mục 4.2. `store.ts` test được bằng SQLite của Node, `index.ts` mở cơ sở dữ liệu trên máy |
| `libs/rng.ts` | Bộ sinh ngẫu nhiên có hạt, lưu được trạng thái |

`useMatch`, `PlayLayout` và 8 game cờ không đổi.

Màn chơi nhận thao tác vuốt hoặc giữ thì các ô trên bàn phải để `pointerEvents="none"` nếu ô được tạo lại sau mỗi nước. Nếu không, ô dưới ngón tay bị thay giữa chừng làm mất sự kiện nhấc tay, và lần chạm sau không được nhận.

## 7. Các điểm đã chọn

Lưu trong máy và cỡ bàn dò mìn do người dùng chốt ngày 28/12/2026. Các điểm còn lại là lựa chọn mặc định, đổi được.

| Điểm | Đã chọn | Cách khác |
| --- | --- | --- |
| Lưu ván dở, kỷ lục trong máy | **Có**, chỉ cho game giải đố | Không lưu: tắt app là mất ván và kỷ lục |
| 2048: Đi lại | 3 lần, vẫn tính kỷ lục | Không giới hạn nhưng không tính kỷ lục; hoặc không có |
| 2048: Gợi ý | 3 lần, vẫn tính kỷ lục, giống Đi lại | Không giới hạn nhưng không tính kỷ lục |
| Thử thách: tính là xong một ngày | Xong ít nhất 1 trong 2 đề | Phải xong cả hai |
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
