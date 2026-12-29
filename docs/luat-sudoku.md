# Luật Sudoku: đặc tả cho GameBoard

Game giải đố 1 người. Luật cơ bản theo [Wikipedia](https://vi.wikipedia.org/wiki/Sudoku); cách báo sai, gợi ý và độ khó là của app. Phần dùng chung với 2048 và dò mìn (đồng hồ, kỷ lục, chơi tiếp, lưu dữ liệu) ở [giai-do.md](giai-do.md).

| Thiết lập | Lựa chọn (mặc định ghi trước) | Lưu ở |
| --- | --- | --- |
| Độ khó | **Dễ**, Vừa, Khó (mục 2) | `difficulty` |
| Báo sai | **Chỉ báo số trùng**, Báo sai ngay (mục 4) | `variant` |

## 1. Luật

- Bàn 9×9, chia thành 9 khối 3×3. Một số ô có số từ đầu.
- Điền số 1 đến 9 vào ô trống sao cho mỗi **hàng**, mỗi **cột** và mỗi **khối** có đủ 9 số, không số nào lặp lại.
- Mỗi đề có **đúng một lời giải**, và luôn giải được bằng suy luận, **không cần đoán**.
- **Thắng** khi cả 81 ô khớp lời giải, xét sau mỗi lần điền số. Ghi chú không ảnh hưởng. Thắng rồi thì khóa bàn, không Đi lại.
- **Không có thua:** điền sai thì sửa lại.

Từ dùng trong tài liệu này:

| Từ | Nghĩa |
| --- | --- |
| Đơn vị | Một hàng, một cột hoặc một khối. Có 27 đơn vị |
| Ô cùng nhóm | Ô chung ít nhất một đơn vị. Mỗi ô có 20 ô cùng nhóm |
| Ô cho sẵn | Ô có số từ đầu: không sửa, không xóa, không ghi chú |
| Ứng viên | Số còn có thể điền vào ô: chưa có ở ô cùng nhóm nào và chưa bị suy luận loại |
| Ghi chú | Số nhỏ do người chơi tự ghi trong ô. Bộ giải và gợi ý không dùng tới |

## 2. Độ khó

Độ khó tính theo **kỹ thuật cần dùng**, không chỉ theo số ô cho sẵn.

| Mức | Số ô cho sẵn | Kỹ thuật cần dùng |
| --- | --- | --- |
| Dễ | 38–42 | Chỉ cần kỹ thuật 1 và 2 |
| Vừa | 31–33 | Như Dễ, nhưng ít ô cho sẵn hơn nên phải tìm lâu hơn |
| Khó | 25–31 | Giải được bằng kỹ thuật 1 đến 5, và **không** giải được nếu chỉ dùng 1 và 2 |

Bộ giải thử các kỹ thuật theo thứ tự này, từ dễ đến khó:

| # | Kỹ thuật | Điều kiện | Kết luận |
| --- | --- | --- | --- |
| 1 | Số chỉ còn một chỗ | Trong một đơn vị, chỉ một ô có ứng viên N | Điền N vào ô đó |
| 2 | Ô chỉ còn một số | Ô chỉ có một ứng viên | Điền số đó |
| 3a | Khóa ứng viên (khối) | Trong một khối, ứng viên N chỉ nằm trên một hàng hoặc một cột | Loại N khỏi phần còn lại của hàng hoặc cột đó |
| 3b | Khóa ứng viên (hàng, cột) | Trong một hàng hoặc cột, ứng viên N chỉ nằm trong một khối | Loại N khỏi phần còn lại của khối đó |
| 4 | Cặp số lộ | Hai ô cùng đơn vị có đúng hai ứng viên giống nhau | Loại hai số đó khỏi các ô khác của đơn vị |
| 5 | Cặp số ẩn | Trong một đơn vị, hai số chỉ nằm ở cùng hai ô | Loại các ứng viên khác khỏi hai ô đó |

- Kỹ thuật 1 xét khối trước, rồi mới tới hàng và cột, vì khối dễ nhìn hơn.
- Đề cần kỹ thuật ngoài bảng thì bỏ.

## 3. Tạo đề

App tự tạo đề, không cần kho đề và không cần mạng:

1. Tạo một bàn đầy đủ ngẫu nhiên.
2. Chọn số ô cho sẵn cần đạt: Dễ và Vừa chọn ngẫu nhiên trong khoảng của mức, Khó là 25.
3. Bỏ dần từng cặp ô đối xứng qua tâm (ô giữa không có cặp nên bỏ riêng), theo thứ tự ngẫu nhiên. Bỏ mà đề có hơn một lời giải thì trả lại. Dừng khi đạt số ô cần, hoặc đã thử hết các cặp.
4. Số ô nằm ngoài khoảng của mức, hoặc bộ giải chấm không đúng mức, thì làm lại từ bước 1, dùng tiếp dãy ngẫu nhiên của cùng hạt.

- Phải chọn số ô trước ở bước 2. Nếu chỉ dừng khi vừa vào khoảng thì mức Dễ luôn ra 41 hoặc 42 ô, không bao giờ ra 38–40.
- Thử tối đa 500 lần để app không bao giờ bị treo. Chạm giới hạn thì dùng đề cuối cùng giải được bằng suy luận, dù dễ hơn mức đã chọn.
- Dùng bộ sinh ngẫu nhiên có hạt của app (`libs/rng.ts`): cùng hạt thì ra cùng đề trên mọi máy.

Đo trên máy tính, 300 đề mỗi mức:

| Mức | Số lần thử (trung bình / nhiều nhất) | Thời gian (trung bình / lâu nhất) |
| --- | --- | --- |
| Dễ | 1,1 / 3 | 0,2 / 1 ms |
| Vừa | 1,4 / 5 | 0,5 / 2 ms |
| Khó | 11,9 / 62 | 14 / 90 ms |

Tạo đề ở luồng riêng (`runInBackground`). Quá 0,15 giây mà chưa xong thì che bàn, hiện "Đang tạo đề…". Trên máy ảo Android, 5 lần mở ván Khó đều có đề trong vòng 0,2 giây, trước khi màn hình trượt vào xong. Chưa đo trên điện thoại thật; máy yếu có thể thấy lớp che này.

## 4. Báo số sai và kỷ lục

- **Số trùng** trong cùng hàng, cột hoặc khối luôn được tô đỏ, ở cả hai lựa chọn. Tô mọi ô đang trùng, kể cả ô cho sẵn.
- **Chỉ báo số trùng:** số chưa trùng nhưng khác lời giải thì app không nói gì.
- **Báo sai ngay:** số khác lời giải tô đỏ ngay khi điền.
- Ô sai tô đỏ kín, nên khi được chọn thì có thêm viền vàng.
- Kiểu báo sai chọn ở màn thiết lập, trong ván không đổi được.
- **Kín bàn mà còn sai:** hiện "Còn N ô sai" và nút "Xem ô sai". Lúc này trên bàn luôn có ít nhất một chỗ trùng, vì đề chỉ có một lời giải. Nút này cho biết đúng ô nào sai trong các ô trùng. Ô nào sửa thì hết đánh dấu.

**Kỷ lục** là thời gian thắng nhanh nhất, tính riêng cho từng độ khó. Ván **không được tính** khi có một trong các điều sau:

- Chơi kiểu Báo sai ngay, vì có thể thử lần lượt từng số.
- Đã bấm Gợi ý.
- Đã bấm Xem ô sai.

Ván đã mất quyền tính kỷ lục thì giữ nguyên như vậy, kể cả sau khi Đi lại, hoặc thoát ra rồi chơi tiếp. Chỉ dùng Đi lại thì vẫn được tính.

## 5. Thao tác

Chạm ô để chọn, rồi chạm số ở hàng phím 1–9 bên dưới. Hàng nút: Đi lại, Xóa, Ghi chú, Gợi ý.

| Tình huống | Kết quả |
| --- | --- |
| Chạm một ô bất kỳ, kể cả ô cho sẵn | Chọn ô: tô sáng hàng, cột, khối của nó và mọi ô có cùng số |
| Bấm số khi chưa chọn ô, hoặc đang chọn ô cho sẵn | Không làm gì |
| Bấm số vào ô trống | Điền số, xóa ghi chú của ô đó |
| Bấm số khác vào ô đã điền | Thay số cũ |
| Bấm lại đúng số trong ô | Xóa số |
| Bật Ghi chú, bấm số vào ô trống | Thêm số nhỏ, bấm lần nữa thì bỏ |
| Bật Ghi chú, bấm số vào ô đã điền | Không làm gì |
| Bấm Xóa | Xóa số, hoặc toàn bộ ghi chú của ô. Ô cho sẵn thì không làm gì |

### 5.1. Ghi chú

- Điền số thật thì xóa số đó khỏi ghi chú của 20 ô cùng nhóm, **kể cả khi điền sai**. Nếu chỉ xóa khi điền đúng thì app vô tình báo cho người chơi biết số đó sai.
- Xóa số không tự khôi phục ghi chú. Chỉ Đi lại mới khôi phục.

### 5.2. Đi lại

- Không giới hạn. Một lần Đi lại hoàn tác trọn một thao tác, gồm cả các ghi chú bị xóa tự động, và chọn lại ô vừa đổi.
- Thao tác không có tác dụng thì không tính là một bước.
- Thoát ra rồi chơi tiếp vẫn Đi lại được các bước cũ.
- Ván chưa điền gì (hoặc đã Đi lại về đúng đề ban đầu) và chưa dùng trợ giúp thì không lưu thành ván dở.

### 5.3. Phím số

- Mỗi phím ghi số lượng còn thiếu = max(0, 9 − số lần xuất hiện trên bàn), tính cả số điền sai.
- Còn thiếu 0 thì phím mờ đi nhưng vẫn bấm được, để xóa hoặc thay số.

Màn hình rộng 411dp: mỗi ô khoảng 41dp, phím số rộng khoảng 41dp và cao tối thiểu 48dp.

## 6. Gợi ý

Mỗi lần bấm, app xét theo thứ tự:

1. **Có ô đang điền sai:** chỉ ô đó, "Ô này đang sai". Có nhiều ô sai thì ưu tiên ô đang chọn.
2. **Có ô điền được ngay** bằng kỹ thuật 1 hoặc 2: tô sáng ô và nói lý do.
3. **Phải loại trừ trước** (chỉ có ở mức Khó): app tự chạy các bước loại trừ (kỹ thuật 3 đến 5) tới khi điền được một số, rồi hiện lần lượt từng bước và kết thúc ở ô cần điền. Có nhiều bước thì ghi "Bước 1/2" kèm nút "Tiếp".

Lý do được nói bằng chữ và chỉ ra trên bàn:

| Kỹ thuật | Ví dụ lời gợi ý | Trên bàn |
| --- | --- | --- |
| 1 | "Trong khối này, số 5 chỉ còn một chỗ" | Khoanh các số 5 ở hàng và cột đi qua khối, vì chúng chặn những ô trống khác |
| 2 | "Ô này chỉ còn điền được số 7" | Tô sáng hàng, cột, khối của ô |
| 3 | "Trong khối này, số 5 chỉ nằm ở hàng 4, nên các ô khác của hàng 4 không thể là 5" | Khoanh các ô làm căn cứ, gạch số 5 ở các ô bị loại (số màu đen, khung và nét gạch đỏ) |
| 4, 5 | "Hai ô khoanh chỉ có thể là 2 và 7, nên các ô khác của hàng không thể là 2 hoặc 7" | Như trên |

- **Bỏ bước thừa:** chỉ giữ những bước loại trừ cần cho ô cuối. Đo 300 đề Khó, mỗi đề có khoảng 1–2 lần phải loại trừ trước. Hiện nguyên chuỗi thì trung bình 2,9 bước, dài nhất 16. Bỏ bước thừa thì còn 1,3 bước, dài nhất 7, và 79% số lần chỉ có 1 bước.
- Mỗi lần bấm đều tính lại từ các số trên bàn, không lấy từ ghi chú và không lưu ứng viên đã loại. Bấm lại thì ra đúng gợi ý cũ, không bị kẹt.
- App không tự điền, giống gợi ý ở các game cờ. Người chơi điền, xóa hoặc Đi lại thì gợi ý tắt.

## 7. Engine

Thư mục `libs/engines/sudoku/`:

| Tệp | Nội dung |
| --- | --- |
| `logic.ts` | `countSolutions(cells)` đếm lời giải, dừng khi thấy 2; `gradeOf(cells)` chấm mức; `nextStep(cells)` trả về chuỗi bước kèm căn cứ ở mục 6. Hai hàm sau dùng chung các kỹ thuật ở mục 2 |
| `generate.ts` | `generate(difficulty, seed)` tạo đề theo mục 3 |
| `game.ts` | Ván đang chơi: thao tác ở mục 5, số trùng, ô sai, gợi ý bằng chữ, đọc lại ván đã lưu |

- `logic.ts`, `generate.ts` và `libs/rng.ts` chạy ở luồng riêng, nên hàm phải khai báo trước khi dùng (`tests/worklet-order.test.ts` kiểm tra).
- Ứng viên của mỗi ô lưu bằng số nguyên 9 bit.
- Lịch sử Đi lại chỉ chứa số và ghi chú đã đổi. Việc mất quyền tính kỷ lục lưu riêng, nên Đi lại không xóa được.

## 8. Kiểm thử

### 8.1. Tạo đề và suy luận

- 200 đề mỗi mức: đúng một lời giải, đúng bậc, số ô cho sẵn nằm trong khoảng. Mức Dễ ra đủ các số ô từ 38 đến 42.
- Đề Khó không giải được chỉ bằng kỹ thuật 1 và 2.
- Từng kỹ thuật: thế mẫu, ứng viên bị loại đúng.
- Bộ suy luận không bao giờ loại nhầm số của lời giải.
- Cùng hạt ra cùng đề.

### 8.2. Gợi ý

- Bấm liên tục từ đầu ván và làm theo: luôn giải xong, ở cả 3 mức.
- Chuỗi loại trừ: bỏ đi bất kỳ bước nào thì không còn điền được ô cuối.
- Có ô sai thì chỉ ô sai trước. Ghi chú sai không ảnh hưởng tới gợi ý.

### 8.3. Thao tác

- Từng dòng trong bảng ở mục 5.
- Đi lại sau khi điền số: ghi chú ở các ô cùng nhóm được khôi phục. Đi lại hết thì về đúng đề ban đầu.
- Thao tác không có tác dụng thì không thêm bước Đi lại.
- Một số xuất hiện hơn 9 lần: phím hiện 0.
- Mất quyền tính kỷ lục: vẫn mất sau khi Đi lại hết, và sau khi lưu rồi mở lại.
