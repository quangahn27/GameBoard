# Luật Sudoku: đặc tả cho GameBoard

Game giải đố 1 người. Phần dùng chung với 2048 và dò mìn (đồng hồ, kỷ lục, chơi tiếp, lưu dữ liệu) ở [giai-do.md](giai-do.md).

| Thiết lập | Lựa chọn (mặc định ghi trước) | Lưu ở |
| --- | --- | --- |
| Độ khó | **Dễ**, Vừa, Khó | `difficulty` |
| Báo sai | **Chỉ báo số trùng**, Báo sai ngay (mục 4) | `variant` |

## 1. Luật

- Bàn 9×9, chia thành 9 khối 3×3. Một số ô cho sẵn, không sửa được.
- Điền số 1 đến 9 vào ô trống sao cho mỗi **hàng**, mỗi **cột** và mỗi **khối** có đủ 9 số, không số nào lặp lại.
- Mỗi đề có **đúng một lời giải**, và luôn giải được bằng suy luận, **không cần đoán**.
- Điền đúng hết là **thắng**. Không có thua: điền sai chỉ cần sửa lại.

## 2. Độ khó

Độ khó tính theo **kỹ thuật cần dùng**, không chỉ theo số ô cho sẵn.

| Mức | Số ô cho sẵn | Kỹ thuật cần dùng |
| --- | --- | --- |
| Dễ | khoảng 40 | Chỉ cần tìm "số chỉ còn một chỗ" hoặc "ô chỉ còn một số" |
| Vừa | khoảng 32 | Như Dễ, nhưng ít ô cho sẵn hơn nên phải tìm lâu hơn |
| Khó | 25 đến 31 | Bắt buộc dùng thêm ít nhất một lần: khóa ứng viên, cặp số lộ hoặc cặp số ẩn |

## 3. Tạo đề

App tự tạo đề, không cần kho đề và không cần mạng:

1. Tạo một bàn đầy đủ ngẫu nhiên.
2. Bỏ dần từng cặp ô đối xứng qua tâm. Bỏ mà đề có hơn một lời giải thì trả lại. Dừng khi còn đủ số ô của mức.
3. Chạy bộ giải bằng suy luận để chấm bậc. Không đúng mức thì làm lại từ bước 1.

Đo thử trên máy tính, 300 đề mỗi mức, đề nào cũng có đúng một lời giải:

| Mức | Số lần thử (trung bình / nhiều nhất) | Thời gian (trung bình / lâu nhất) |
| --- | --- | --- |
| Dễ | 1,0 / 2 | 0,3 / 16 ms |
| Vừa | 1,1 / 4 | 0,5 / 4 ms |
| Khó | 9,3 / 69 | 10 / 69 ms |

Điện thoại chậm hơn (ước tính 20–40 lần, chưa đo trên máy thật), nên mức Khó thường mất dưới nửa giây, hiếm khi tới 2–3 giây. Tạo đề ở luồng riêng (`runInBackground`) và hiện "Đang tạo đề…".

## 4. Báo số sai

- **Số trùng** trong cùng hàng, cột hoặc khối luôn được tô đỏ, ở cả hai lựa chọn.
- **Chỉ báo số trùng:** số chưa trùng nhưng khác lời giải thì app không nói gì.
- **Báo sai ngay:** số khác lời giải tô đỏ ngay khi điền. Ván kiểu này **không tính kỷ lục**, vì có thể thử lần lượt từng số.
- Điền kín bàn mà còn sai: hiện "Còn N ô sai" và nút "Xem ô sai". Bấm xem thì tính là đã dùng gợi ý.

## 5. Thao tác

- Chạm ô để chọn, rồi chạm số ở hàng phím 1–9 bên dưới. Chạm lại đúng số đó để xóa.
- Ô đang chọn: tô sáng hàng, cột, khối của nó và mọi ô có cùng số.
- **Ghi chú:** bật nút Ghi chú thì số bấm vào thành số nhỏ trong ô. Điền số thật thì app tự xóa số đó khỏi ghi chú của các ô cùng hàng, cột, khối.
- Phím số ghi số lượng còn thiếu. Đủ 9 thì mờ đi.
- **Đi lại** không giới hạn, tính cả ghi chú. Đi lại vẫn được tính kỷ lục.
- Hàng nút: Đi lại, Xóa, Ghi chú, Gợi ý.
- Màn hình rộng 411dp: mỗi ô khoảng 41dp, phím số rộng khoảng 41dp và cao tối thiểu 48dp.

## 6. Gợi ý

- Có ô đang điền sai thì chỉ ô đó trước: "Ô này đang sai".
- Không có ô sai thì tìm bước **dễ nhất** tiếp theo, tô sáng ô và nói **lý do**. Ví dụ: "Ô này chỉ còn điền được số 7", "Trong khối này, số 5 chỉ còn một chỗ".
- Mức Khó có thể phải loại trừ trước. Khi đó gợi ý nói bước loại trừ: "Trong khối này, số 5 chỉ nằm ở hàng 4, nên các ô khác của hàng 4 không thể là 5".
- App không tự điền, giống gợi ý ở các game cờ. Ván đã dùng gợi ý **không tính kỷ lục thời gian**.

## 7. Engine

- `libs/engines/sudoku/`: `generate(difficulty, seed)`, `solve(cells)` (đếm lời giải), `nextStep(cells)` (bước suy luận tiếp theo kèm lý do, dùng cho cả chấm bậc lẫn gợi ý).
- Ứng viên của mỗi ô lưu bằng số nguyên 9 bit.
- Cùng hạt thì ra cùng đề trên mọi máy. Cần cho thử thách hằng ngày.

## 8. Kiểm thử

- 200 đề mỗi mức: đúng một lời giải, đúng bậc, số ô cho sẵn nằm trong khoảng.
- Từng kỹ thuật suy luận: thế mẫu và ứng viên bị loại đúng.
- Bộ suy luận không bao giờ loại nhầm số của lời giải.
- Gọi gợi ý liên tục từ đề trống và làm theo: luôn giải xong, ở cả 3 mức.
- Đi lại khôi phục đúng cả số và ghi chú.
- Cùng hạt ra cùng đề.
