# Luật cờ vua: đặc tả cho GameBoard

Nguồn:
- Luật Cờ vua FIDE 2018, bản dịch tại vietnamchess.vn/news/lawofchess2018 (Điều 1 đến 9). Số điều trong ngoặc là số điều của FIDE.
- Wikipedia "Rules of chess".

App dự định dùng thư viện `chess.js` cho phần luật cờ vua. Tài liệu này là chuẩn để kiểm thử thư viện đó và để viết AI và giao diện.

## 1. Bàn cờ và thế ban đầu

- Bàn 8×8, cột a đến h, hàng 1 đến 8. Ô góc phải gần mỗi người chơi là ô trắng: h1 trắng, a1 đen.
- Trắng ở hàng 1 và 2, Đen ở hàng 7 và 8. Hậu đứng trên ô cùng màu với mình (Hậu trắng ở d1, Hậu đen ở d8). Vua ở e1 và e8.
- FEN ban đầu: `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`
- Trắng đi trước, hai bên đi luân phiên và không được bỏ lượt.

## 2. Cách đi của từng quân (Điều 3)

Quy tắc chung: không quân nào được đi vào ô có quân cùng màu. Đi vào ô có quân đối phương là ăn quân đó. Xe, Tượng và Hậu không được nhảy qua quân khác.

| Quân | Cách đi |
| --- | --- |
| Vua | 1 ô theo 8 hướng, hoặc nhập thành (mục 3) |
| Hậu | Trượt không giới hạn theo hàng, cột và đường chéo |
| Xe | Trượt không giới hạn theo hàng và cột |
| Tượng | Trượt không giới hạn theo đường chéo |
| Mã | Hình chữ L (2+1), được nhảy qua quân khác |
| Tốt | Tiến 1 ô nếu ô đó trống. Ở hàng xuất phát (hàng 2 với Trắng, hàng 7 với Đen) được tiến 2 ô nếu cả 2 ô đều trống. Ăn quân chéo 1 ô về phía trước. Không bao giờ đi lùi. |

## 3. Nhập thành (3.8.2)

Mất quyền nhập thành **vĩnh viễn** (3.8.2.1) khi:
- Vua đã đi: mất quyền cả hai cánh.
- Xe ở cánh đó đã đi: chỉ mất quyền cánh đó.
- Xe ở cánh đó bị ăn ngay tại ô gốc: mất quyền cánh đó. Đây là chi tiết khi cài đặt, vì không còn Xe để nhập thành.

Bị cấm **tạm thời** (3.8.2.2) khi:
- Ô Vua đang đứng, ô Vua đi qua hoặc ô Vua đến đang bị quân đối phương tấn công. Nói cách khác, không được nhập thành khi đang bị chiếu.
- Có bất kỳ quân nào đứng giữa Vua và Xe.

| | Vua | Xe | Các ô phải trống | Các ô không được bị tấn công |
| --- | --- | --- | --- | --- |
| Trắng, cánh Vua (O-O) | e1→g1 | h1→f1 | f1, g1 | e1, f1, g1 |
| Trắng, cánh Hậu (O-O-O) | e1→c1 | a1→d1 | b1, c1, d1 | e1, d1, c1 |
| Đen, cánh Vua | e8→g8 | h8→f8 | f8, g8 | e8, f8, g8 |
| Đen, cánh Hậu | e8→c8 | a8→d8 | b8, c8, d8 | e8, d8, c8 |

Ô b1 và b8 phải trống nhưng **được phép** bị tấn công, vì chỉ có Xe đi qua ô đó.

Giao diện: người chơi kéo Vua 2 ô về phía Xe, hoặc thả Vua lên ô của Xe, thì tính là nhập thành.

## 4. Bắt tốt qua đường (3.7.4)

- Tốt đối phương vừa tiến 2 ô từ hàng xuất phát và dừng ngay cạnh Tốt của mình trên cùng hàng (hàng 5 với Tốt trắng, hàng 4 với Tốt đen).
- **Chỉ ở ngay nước kế tiếp**, Tốt của mình được ăn chéo vào ô mà Tốt kia vừa đi qua. Tốt kia bị nhấc khỏi bàn.
- Bẫy khi cài đặt: nước bắt tốt qua đường đưa 2 quân rời khỏi cùng một hàng, nên có thể làm lộ Vua theo hàng ngang. Vì vậy phải kiểm tra hợp lệ bằng cách đi thử (mục 6).

## 5. Phong cấp (3.7.5)

- Tốt đến hàng cuối **bắt buộc** phải đổi thành Hậu, Xe, Tượng hoặc Mã cùng màu. Được chọn bất kỳ quân nào trong 4 quân, kể cả khi quân đó chưa bị ăn.
- Quân mới có hiệu lực ngay, nên có thể chiếu ngay ở nước đó. Phong cấp có thể kết hợp với ăn quân.
- Giao diện: hiện bảng chọn 4 quân. AI xét cả 4 khả năng (thường chọn Hậu, đôi khi chọn Mã để chiếu).

## 6. Chiếu và nước đi hợp lệ (3.9)

- Vua **bị chiếu** khi có ít nhất một quân đối phương tấn công ô Vua đứng, **kể cả quân đang bị ghim**.
- Một nước là **hợp lệ** khi nó đúng cách đi của quân và sau khi đi xong, Vua mình không bị chiếu.
- Cách cài đặt: sinh nước giả hợp lệ (chỉ theo cách đi), đi thử, kiểm tra Vua mình có bị tấn công không, rồi hoàn tác.

## 7. Kết thúc ván

| Tình huống | Kết quả | Ghi chú |
| --- | --- | --- |
| Chiếu hết: bị chiếu và không còn nước hợp lệ | Bên bị chiếu hết **thua** | 5.1.1 |
| Hết nước đi (pat): **không** bị chiếu và không còn nước hợp lệ | **Hòa** | 5.2.1. Cờ tướng xử ngược lại. |
| Không đủ quân để chiếu hết | **Hòa** ngay | 5.2.2, xem bảng dưới |
| Lặp lại thế cờ 3 lần | **Hòa** | App tự động xử, xem mục 7.2 |
| 50 nước không ăn quân và không đi Tốt | **Hòa** | App tự động xử, xem mục 7.3 |
| Thỏa thuận hòa | **Hòa** | 5.2.3 |
| Xin thua | Bên xin thua **thua** | 5.1.2 |
| Hết giờ (chỉ khi bật bấm giờ) | Xem [dong-ho.md](dong-ho.md) | 6.9 |

### 7.1. Không đủ quân (thế chết): app tự động xử hòa

Luật FIDE (5.2.2) định nghĩa thế chết là "không bên nào có thể chiếu hết bằng bất kỳ chuỗi nước hợp lệ nào". App chỉ nhận diện các trường hợp phổ biến:
- Vua đấu Vua.
- Vua + Tượng đấu Vua.
- Vua + Mã đấu Vua.
- Trên bàn chỉ còn hai Vua và các Tượng, và tất cả Tượng đều đi cùng một màu ô.

Các thế chết khác (ví dụ Tốt khóa chặt nhau) không được nhận diện. Đây là đơn giản hóa chấp nhận được cho app giải trí.

### 7.2. Lặp lại thế cờ (9.2, 9.6.1)

- Hai thế cờ là **"cùng một thế"** khi cùng quân, cùng màu, đứng cùng ô, cùng bên đến lượt đi, cùng quyền nhập thành và cùng khả năng bắt tốt qua đường (9.2.2). Ô bắt tốt qua đường chỉ tính khi thật sự có nước bắt hợp lệ.
- Khóa so sánh là chuỗi FEN bỏ đi 2 trường đếm nước ở cuối.
- Luật FIDE: lặp 3 lần thì người chơi **được quyền xin hòa**; lặp 5 lần thì tự động hòa.
- **Quyết định cho app:** tự động xử hòa ngay ở lần lặp thứ 3, giống phần lớn app cờ. Lý do: khi 2 người chơi trên cùng một máy, nút "xin hòa" rất bất tiện.

### 7.3. Luật 50 nước (9.3, 9.6.2)

- Đếm số nửa nước (ply) kể từ lần ăn quân hoặc đi Tốt gần nhất. Ăn quân hoặc đi Tốt đưa bộ đếm về 0. Nhập thành và Vua đi **không** đưa về 0.
- 100 ply tương đương 50 nước mỗi bên. Luật FIDE: đạt 50 nước thì được xin hòa; đạt 75 nước thì tự động hòa.
- **Quyết định cho app:** tự động hòa khi đạt 100 ply. Nếu chính nước thứ 100 là chiếu hết thì tính chiếu hết.

### 7.4. Thỏa thuận hòa và xin thua

- Chế độ 2 người: một bên bấm "Đề nghị hòa", bên kia bấm đồng ý hoặc từ chối.
- Chế độ chơi với máy: máy đồng ý khi điểm đánh giá thế cờ gần cân bằng hoặc khi máy đang bất lợi.
- Chỉ cho đề nghị hòa sau khi mỗi bên đã đi ít nhất 1 nước (5.2.3).

## 8. Thứ tự kiểm tra sau mỗi nước

1. Bên sắp đi không còn nước hợp lệ: đang bị chiếu thì là chiếu hết (thua), không bị chiếu thì là pat (hòa).
2. Không đủ quân: hòa.
3. Thế cờ lặp lại lần thứ 3: hòa.
4. Bộ đếm 50 nước đạt 100 ply: hòa.

Hết giờ được kiểm tra độc lập bởi đồng hồ. Nước đi kết thúc ván trước khi đồng hồ về 0 thì kết quả đó được giữ nguyên.

## 9. Kiểm thử bộ sinh nước (perft)

Perft là số thế cờ đạt được sau N nửa nước, tính từ thế ban đầu:

| Độ sâu | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Số nút | 20 | 400 | 8 902 | 197 281 |

## 10. AI

- Luật và trạng thái ván dùng `chess.js` (`libs/engines/chess/rules.ts`). Riêng AI dùng bộ sinh nước riêng, bàn 0x88 (`libs/engines/chess/search.ts`), vì `chess.js` quá chậm cho tìm kiếm (khoảng 15 nghìn nút/giây so với vài triệu). Bộ sinh nước này được kiểm bằng perft trên 5 thế cờ chuẩn và đối chiếu từng nước với `chess.js` ở hơn 3 000 thế cờ ngẫu nhiên.
- Giá trị quân: Tốt 100, Mã 300, Tượng 320, Xe 500, Hậu 900 (centipawn), cộng điểm theo vị trí đứng của quân. Vua có bảng điểm riêng cho tàn cuộc.
- Tìm kiếm: alpha-beta, sâu dần theo thời gian, tìm tiếp các nước ăn quân ở cuối (quiescence), xếp nước theo ăn quân giá trị cao trước, nước "killer" và lịch sử. Bị chiếu thì xét sâu thêm 1 nước. Thế cờ lặp lại hoặc đủ 100 ply theo luật 50 nước tính là hòa.
- Độ khó:
  | Mức | Độ sâu | Thời gian tối đa | Nhiễu ngẫu nhiên |
  | --- | --- | --- | --- |
  | Dễ | 1 nước | 0,3 giây | ±150 centipawn |
  | Trung bình | 3 nước | 0,8 giây | ±20 centipawn |
  | Khó | không giới hạn | 1,5 giây | không |
- Phong cấp: AI xét cả 4 quân.
- Nhận hòa: máy tìm nông để chấm thế cờ, đồng ý khi điểm của máy không quá +50 centipawn.
- Tự đấu: Khó thắng Trung bình 6/6 ván (mỗi nước Khó chỉ nghĩ 0,3 giây), Khó thắng Dễ ở cả hai màu.

## 11. Giao diện

- Chạm quân để chọn, các ô đi được hiện chấm (ô ăn quân hiện vòng tròn), chạm ô đích để đi. Nhập thành: chạm Vua rồi chạm ô đích của Vua hoặc chạm Xe.
- Tô sáng nước vừa đi, ô đang chọn, và Vua đang bị chiếu (màu đỏ).
- Chơi với máy: bên của bạn nằm ở phía dưới bàn. Hai người: Trắng ở dưới.
- Hai bên đổi màu quân sau mỗi ván, giống cờ caro.

## 12. Thuật ngữ cho giao diện

Vua, Hậu, Xe, Tượng, Mã, Tốt · chiếu · chiếu hết · hết nước đi (pat) · nhập thành · bắt tốt qua đường · phong cấp · hòa · đề nghị hòa · xin thua · lặp lại thế cờ · luật 50 nước · hết giờ
