# Luật dò mìn: đặc tả cho GameBoard

Game giải đố 1 người. Phần dùng chung với 2048 và Sudoku (đồng hồ, kỷ lục, chơi tiếp, lưu dữ liệu) ở [giai-do.md](giai-do.md).

| Thiết lập | Lựa chọn (mặc định ghi trước) | Lưu ở |
| --- | --- | --- |
| Độ khó | **Dễ**, Vừa, Khó (mục 2) | `difficulty` |
| Kiểu bàn | **Không cần đoán**, Ngẫu nhiên (mục 3) | `variant` |

## 1. Luật

- Bàn gồm các ô đóng, một số ô có mìn. Mở một ô không có mìn thì hiện **số mìn trong 8 ô xung quanh**.
- Mở ô có số 0 (để trống) thì các ô xung quanh **tự mở theo**, lan tới khi gặp ô có số.
- Nghi ô có mìn thì **cắm cờ**. Cờ chỉ để ghi nhớ, không bắt buộc.
- **Thắng:** mở hết mọi ô không có mìn. **Thua:** mở trúng mìn.
- **Lần chạm đầu luôn an toàn:** mìn chỉ được đặt sau lần chạm đầu, tránh ô đó và 8 ô quanh nó, nên lần đầu luôn mở ra một vùng.

## 2. Cỡ bàn

Bàn chuẩn trên máy tính là 9×9 (10 mìn), 16×16 (40 mìn) và 30×16 (99 mìn). Bàn 16 cột trên điện thoại chỉ còn khoảng 23dp mỗi ô, quá nhỏ để chạm. App dùng bàn dọc và giữ **mật độ mìn** gần như bàn chuẩn:

| Mức | Cột × hàng | Mìn | Mật độ (bàn chuẩn) | Cỡ ô ở màn hình 411dp |
| --- | --- | --- | --- | --- |
| Dễ | 9×9 | 10 | 12,3% (12,3%) | 41dp |
| Vừa | 10×14 | 22 | 15,7% (15,6%) | 37dp |
| Khó | 12×18 | 45 | 20,8% (20,6%) | 31dp |

Màn hình thấp thì ô nhỏ hơn: mức Khó còn 26dp ở máy 360×800dp, và chỉ 17dp ở máy 360×640dp (máy cũ, tỉ lệ 16:9), khó chạm trúng.

## 3. Không cần đoán

Dò mìn thường hay có thế bắt buộc đoán 50/50. Kiểu **Không cần đoán** bảo đảm từ lần chạm đầu có thể suy luận tới hết bàn:

1. Sau lần chạm đầu, đặt mìn ngẫu nhiên.
2. Chạy bộ giải bằng suy luận. Không giải hết được thì đặt mìn lại.

Đo trên máy tính, 400 bàn mỗi mức:

| Mức | Bàn ngẫu nhiên giải được không cần đoán | Số lần thử (trung bình / nhiều nhất) | Thời gian (trung bình / lâu nhất) |
| --- | --- | --- | --- |
| Dễ | 87% | 1,2 / 4 | 0,1 / 1 ms |
| Vừa | 62% | 1,6 / 7 | 0,1 / 0,3 ms |
| Khó | 16% | 6,3 / 30 | 0,5 / 8 ms |

Đủ nhanh để người chơi không thấy chờ. Giới hạn 500 lần thử làm chốt an toàn; chạm giới hạn thì dùng bàn cuối và ghi "Bàn này có thể phải đoán" ở dòng ghi chú.

Bộ giải dùng 3 cách suy luận:

- **Một số:** đủ cờ thì các ô còn lại an toàn; số ô đóng bằng số mìn còn thiếu thì tất cả là mìn.
- **So hai số gần nhau** có chung ô đóng.
- **Đếm mìn còn lại** trên cả bàn, dùng ở cuối ván.

## 4. Thao tác

| Thao tác | Nút đang ở "Mở" | Nút đang ở "Cắm cờ" |
| --- | --- | --- |
| Chạm ô đóng | Mở ô | Cắm / bỏ cờ |
| Giữ ô đóng 0,3 giây | Cắm / bỏ cờ | Mở ô |
| Chạm ô có cờ | Không làm gì (tránh mở nhầm) | Bỏ cờ |
| Chạm ô số đã đủ cờ xung quanh | Mở các ô còn lại quanh nó | Như bên trái |

- Đủ 0,3 giây thì có tác dụng ngay (kèm rung nhẹ), không chờ nhấc tay.
- Mỗi ngón tay được tính riêng, nên chơi nhanh bằng hai ngón cái không bị mất lần chạm.
- Mở nhanh quanh ô số mà **cắm cờ sai** thì có thể trúng mìn và thua.
- Ô có cờ không tự mở khi vùng trống lan tới.
- Đặt ngón tay xuống thì ô sáng lên, trượt ra ngoài (quá mép ô 0,35 lần cạnh ô, để chừa chỗ cho tay rung) thì hủy. Ô ở mức Khó nhỏ nên cần chỗ này để tránh chạm nhầm.
- **Không có Đi lại**, vì mở ô là đã biết thông tin.

## 5. Giao diện

- Trên bàn: số mìn còn lại (tổng mìn − số cờ, có thể âm), đồng hồ, kỷ lục. Dưới bàn: nút đổi Mở / Cắm cờ, Gợi ý, Ván mới.
- Đồng hồ chạy từ lần chạm đầu. Nút tạm dừng ở thanh tiêu đề; app xuống nền thì tự tạm dừng. Đang tạm dừng thì bàn bị che.
- Một dòng ghi chú trên bàn: cách chạm, lời gợi ý, hoặc kết quả ván. Hết ván không che bàn, để xem lại.
- Thua: hiện mọi quả mìn, ô vừa trúng tô đỏ, cờ cắm sai có dấu gạch.
- Thắng: tự cắm cờ các ô mìn còn lại.
- Hình mìn và cờ ở `assets/pieces/do-min/`.
- Ván dở lưu sau mỗi thao tác, khi tạm dừng và khi rời màn hình. Kỷ lục tính riêng cho từng độ khó và kiểu bàn; ván thua hoặc bỏ dở không tính.

## 6. Gợi ý

- Tìm một ô **chắc chắn an toàn** từ các số đang hiện, tô xanh ô đó, khoanh các số dùng để suy ra, và chấm đỏ các ô chắc chắn có mìn quanh những số đó. Dòng ghi chú nói lý do.
- Không dựa vào cờ của người chơi, vì cờ có thể sai.
- Người chơi cắm cờ nhầm ở ô được gợi ý thì báo luôn là cờ đó sai.
- Kiểu Ngẫu nhiên có lúc 3 cách ở mục 3 không suy ra được: app dùng vị trí mìn để chỉ một ô an toàn và ghi "Khó suy ra, có thể phải đoán". Không nói chắc "phải đoán", vì có thể còn cách suy luận phức tạp hơn.
- App không tự mở. Ván đã dùng gợi ý **không tính kỷ lục thời gian**.

## 7. Engine

- `libs/engines/domin/engine.ts`: `placeMines` (tạo bàn), `openCell`, `toggleFlag`, `openAround`, `tapCell` / `holdCell` (bảng ở mục 4), `findHint`, và `deduce(view)` (suy luận, dùng cho cả tạo bàn lẫn gợi ý).
- Giao diện: `components/games/domin/` (`DominBoard`: bàn và lớp nhận chạm; `DominPlay`: màn chơi).
- `deduce` chỉ nhận **phần người chơi nhìn thấy**, không nhận vị trí mìn, để không thể "nhìn trộm".
- Lan vùng trống bằng vòng lặp, không đệ quy.

## 8. Kiểm thử

- Số trên mỗi ô khớp với đếm trực tiếp. Tổng số mìn đúng.
- Lần chạm đầu ở góc, cạnh và giữa bàn: không có mìn trong ô đó và các ô quanh nó.
- Vùng trống lan đúng, dừng ở ô số, không mở ô có cờ.
- Mở nhanh: đủ cờ đúng thì mở hết, cờ sai thì thua, thiếu cờ thì không làm gì.
- 1 000 bàn ngẫu nhiên: `deduce` không bao giờ kết luận sai.
- Mỗi mức 200 bàn Không cần đoán: chỉ làm theo gợi ý là thắng.
- Cùng hạt và cùng lần chạm đầu thì ra cùng bàn.
