# Luật cờ úp: đặc tả cho GameBoard

Cờ úp (cờ tướng úp) là biến thể của cờ tướng. Mọi luật cờ tướng trong [luat-co-tuong.md](luat-co-tuong.md) đều giữ nguyên (lộ mặt Tướng, chiếu, bí nước, lặp nước...), **trừ** các điểm ghi dưới đây.

## 1. Thế ban đầu

- Hai **Tướng** đặt ngửa ở vị trí cũ: Đỏ `(4,0)`, Đen `(4,9)`.
- 15 quân còn lại của mỗi bên (2 Sĩ, 2 Tượng, 2 Xe, 2 Pháo, 2 Mã, 5 Tốt) được **xáo trộn** rồi đặt **úp** vào 15 vị trí xuất phát còn lại của bên đó.
- Không ai biết quân úp là quân gì, kể cả chủ của nó.
- Đỏ đi trước.

## 2. Quân úp đi như thế nào

- Quân úp đi theo **luật của quân đứng ở vị trí xuất phát đó trong cờ tướng thường**:

| Quân úp đứng ở | Đi như |
| --- | --- |
| `(0,0)`, `(8,0)` | Xe |
| `(1,0)`, `(7,0)` | Mã (có cản chân) |
| `(2,0)`, `(6,0)` | Tượng (có cản mắt, không qua sông) |
| `(3,0)`, `(5,0)` | Sĩ (trong cung) |
| `(1,2)`, `(7,2)` | Pháo |
| `(0,3)`, `(2,3)`, `(4,3)`, `(6,3)`, `(8,3)` | Tốt chưa qua sông (chỉ tiến 1 bước) |

  Với Đen thì lấy đối xứng `y → 9 − y`.
- Quân úp chỉ đứng ở đúng vị trí xuất phát. Đi xong một nước là nó **lật ngửa**, nên không bao giờ có quân úp đứng ở chỗ khác.
- Quân úp vẫn **tính là quân** khi xét chiếu: nó tấn công theo cách đi ở bảng trên, làm ngòi cho Pháo, cản chân Mã, cản mắt Tượng, che mặt Tướng.
- Quân úp đứng yên thì không bao giờ chiếu được Tướng đối phương: nó chỉ đứng ở vị trí xuất phát, không tới được cung bên kia. Nhưng nó có thể **lật ra rồi chiếu ngay**. Ví dụ Tốt úp giữa `(4,3)` tiến lên `(4,4)` và lật ra Pháo: Pháo chiếu Tướng Đen, ngòi là Tốt úp `(4,6)` của Đen.

## 3. Lật quân

- Quân úp **đi nước đầu tiên** thì lật ngửa ngay tại điểm đến (kể cả khi nước đó ăn quân). Từ nước sau, nó đi theo **luật của chính nó**.
- **Sĩ và Tượng đã lật** được đi khắp bàn: Sĩ không bị giới hạn trong cung, Tượng được qua sông. Cách đi vẫn giữ (Sĩ 1 bước chéo, Tượng 2 bước chéo có cản mắt). Đây là luật cờ úp phổ biến, vì Sĩ và Tượng có thể lật ra ở ngoài cung hoặc bên kia sông.
- **Tốt đã lật:** tính "qua sông" theo vị trí hiện tại như cờ tướng thường. Tốt lật ra ở hàng đáy của mình vẫn chỉ được tiến.
- Tướng không bao giờ úp. Tướng vẫn phải ở trong cung.

## 4. Ăn quân úp

- Ăn được quân úp của đối phương như quân thường. Quân bị ăn **lật ngửa cho cả hai bên cùng xem** và hiện ở khay quân bị ăn.
- (Luật ngoài đời: chỉ người ăn được xem. App chơi chung một máy nên lật cho cả hai xem.)

## 5. Ngẫu nhiên và đi lại

- Thứ tự xáo trộn chốt **ngay từ đầu ván** (dùng một hạt ngẫu nhiên lưu trong state của ván). Như vậy bấm Đi lại rồi đi lại nước đó thì vẫn lật ra đúng quân cũ, không lợi dụng Đi lại để "quay số" được.
- Mỗi ván mới xáo trộn lại.
- Đi lại vẫn cho người chơi **biết trước** quân úp: lật thử (hoặc ăn thử quân úp của đối phương), xem quân lật ra rồi bấm Đi lại. Đã chốt giữ nguyên (không chặn Đi lại qua nước lật quân), vì Đi lại là tính năng tập chơi, giống như ở cờ tướng đi lại cũng cho biết trước nước máy sẽ đáp. Máy thì không bao giờ biết quân úp.

## 6. Kết thúc ván

Giống cờ tướng: chiếu bí hoặc bí nước là thua, luật lặp nước và chiếu mãi giữ nguyên, hết giờ thì thua.

Khác cờ tướng ở luật "hết quân tấn công" (tự động hòa, và ngoại lệ hết giờ): ở cờ úp **mọi quân trừ Tướng đều tính là quân tấn công**:
- Sĩ, Tượng đã lật đi khắp bàn nên chiếu bí được. Ví dụ Tướng + 2 Sĩ đã lật chiếu bí được Tướng trơ trọi.
- Quân úp lật ra quân nào thì cũng thành quân đi tự do, kể cả khi lật ra Sĩ hoặc Tượng.

Vì vậy chỉ tự động hòa khi cả hai bên chỉ còn Tướng; hết giờ thì xử hòa khi đối phương chỉ còn Tướng.

## 7. Giao diện

- Dùng lại bàn cờ tướng và bộ quân trong `assets/pieces/xiangqi/` cho quân đã lật.
- Quân úp dùng `assets/pieces/co-up/rBack.svg` (viền đỏ) và `bBack.svg` (viền đen). Trên mặt lưng ghi mờ tên quân ở vị trí xuất phát (Xe, Mã, Tượng, Sĩ, Pháo, Tốt), tức là cách quân úp đó đi. Tên này không cho biết quân thật.
- Lật quân có hoạt ảnh lật (khoảng 300 ms).
- Khay quân bị ăn của mỗi bên hiện ở cạnh bàn.
- Ký hiệu nước đi giống cờ tướng (dấu `.` `/` `-` như [luat-co-tuong.md](luat-co-tuong.md) mục 8). Quân úp ghi theo quân ở vị trí xuất phát, thêm "Úp" và tên quân lật ra, ví dụ "Đỏ Úp X1.1 → Pháo". Ăn quân úp thì thêm tên quân bị ăn: "Đen Úp P8.7 → Pháo, ăn Sĩ".

Cách làm trong app:

- Dùng chung `XiangqiBoard` với cờ tướng. Quân có bit `HIDDEN` vẽ bằng mặt lưng. Prop `flip` chạy hoạt ảnh lật 300 ms ở ô đến: thu bề ngang về 0 với mặt lưng, rồi mở ra mặt quân.
- Hai khay quân bị ăn nằm trên và dưới bàn, trong khung gỗ. Khay của mỗi bên nằm phía bên đó, chứa quân bên đó đã ăn, xếp Xe, Pháo, Mã, Tượng, Sĩ, Tốt.
- Đầu ván, dòng phụ nhắc "Quân úp đi như quân cờ tướng ở vị trí đó".
- Chọn một quân thì dòng phụ giải thích quân đó:
  - Quân úp có nước đi: "Quân úp ở vị trí Mã: đi như Mã, 2 nước". Quân đã lật: "Pháo: 9 nước đi".
  - Không có nước nào, kể cả nước chưa xét chiếu: "… chưa có đường đi".
  - Có nước nhưng đều không hợp lệ, khi đang bị chiếu: "Đang bị chiếu: … không đỡ được chiếu".
  - Có nước nhưng đều không hợp lệ, khi không bị chiếu: "… bị ghim: đi thì Tướng bị chiếu" (gồm cả lộ mặt Tướng).
- Máy chờ 350 ms sau nước của người chơi, để hoạt ảnh lật xong rồi mới đi.

## 8. AI

- Dùng lại engine cờ tướng ([libs/engines/xiangqi/engine.ts](../libs/engines/xiangqi/engine.ts)), bật `Position.up`:
  - Quân úp = màu | `HIDDEN` (16) | loại quân ở vị trí xuất phát. Vì vậy bộ sinh nước và hàm kiểm tra chiếu dùng được nguyên cho quân úp.
  - Sĩ, Tượng đã lật thì đi khắp bàn và chiếu được Tướng.
  - Nước đi mang thêm loại quân lật ra (bit 14–16) và loại thật của quân úp bị ăn (bit 17–19).
  - Cách xáo (`dealFromSeed`) chỉ nằm ở luồng giao diện. `revealMove` ghi loại quân lật vào nước đi ngay lúc đi.
- **Máy không được biết quân úp là gì**, kể cả quân của chính nó. Luồng AI chỉ nhận danh sách nước đã đi, kèm các quân đã lật (thông tin công khai), rồi dựng lại thế bằng `positionFromMoves(moves, true)`. Từ đó nó biết vị trí quân úp và **túi quân chưa lật** của mỗi bên (bao nhiêu Xe, Mã... chưa lộ).
- Giá trị của quân úp = giá trị trung bình của túi quân chưa lật bên đó.
- Khi tìm nước, máy không thử từng khả năng lật ra:
  - Quân úp máy cho đi trong lúc tìm thành quân "chưa rõ" (loại 0). Quân này đứng yên, chỉ chắn đường và bị ăn.
  - Giá trị quân chưa rõ = giá trị trung bình của túi, cộng điểm vị trí trung bình theo túi (đánh giá theo kỳ vọng).
- Sau nước lật quân, máy chỉ xét thêm **1 nước đáp trả** rồi các nước ăn quân, thay vì dừng hẳn ở nút lật:
  - Dừng hẳn thì máy không thấy đối phương dọa chiếu bí ngay. Ví dụ: đã thấy máy bị hai Pháo chiếu bí ở cột giữa vì nước lật trông "an toàn".
  - Xét sâu hẳn thì quân chưa rõ đứng yên quá lâu, nên máy ngại lật quân.
  - Đo ở mức Khó, 60 ms mỗi nước, 48 ván, mỗi cách xáo chơi 2 ván đổi bên:
    - Thêm 1 nước thắng bản dừng hẳn 30,5/48.
    - Thêm 2 nước so với thêm 1 nước: 24,5/48, ngang nhau.
- Độ sâu đạt được:
  - Thế đầu: hầu hết là nước lật nên cây rất nhỏ, mức Khó xong 32 lớp chỉ với khoảng 16 nghìn nút.
  - Giữa ván (sau 30 nước), trên máy tính: 6 lớp ở 0,3 giây, 7 lớp ở 1,5 giây.
- Độ khó giống cờ tướng (Dễ / Trung bình / Khó: 0,3 / 0,8 / 1,5 giây).
- Hết giờ và tự động hòa vì hết quân tấn công (`hasAttackers`): ở cờ úp mọi quân trừ Tướng đều tính (mục 6).
- Đánh giá tàn cuộc (ít quân lớn): quân úp, kể cả quân úp ở ô Tốt, tính là quân lớn vì có thể lật ra Xe, Mã, Pháo, Sĩ, Tượng.

## 9. Kiểm thử

[tests/coup.test.ts](../tests/coup.test.ts), 16 test:

- Quân úp đi đúng luật theo vị trí (đủ 6 loại vị trí, cả hai bên).
- Lật đúng quân theo hạt ngẫu nhiên. Đi lại rồi đi lại cùng nước thì lật ra cùng quân; túi quân, khóa Zobrist được khôi phục.
- Quân đã lật đi theo luật của chính nó. Sĩ lật ra ngoài cung đi được khắp bàn. Tượng đã lật qua được sông, vẫn bị cản mắt. Sĩ, Tượng đã lật chiếu được Tướng.
- Quân úp lật ra Pháo chiếu Tướng, ngòi là quân úp của đối phương. Đen chỉ còn đúng 6 nước chặn.
- Quân úp cản chân Mã, chắn đường Xe (bị ghim thì không được đi).
- Máy không đọc được quân úp: hai cách xáo khác nhau ở các quân chưa lật, cùng các nước đã đi, thì thế công khai giống hệt, máy chọn cùng một nước với cùng điểm.
- Perft ở thế đầu:
  - Máy chưa biết quân lật ra: độ sâu 1 = 44, độ sâu 2 = 1 926. Tính tay: 1 920 như cờ tướng, cộng 3 nước của Đen sau mỗi nước Pháo úp ăn Mã úp. Quân lật ra chưa rõ không chiếu được, nên Tượng `(2,9)`/`(6,9)` (2 nước) và Sĩ `(3,9)`/`(5,9)` lên `(4,8)` không còn bị cấm như khi đó là Pháo.
  - Xáo giống hệt cờ tướng (quân lật ra đúng quân ở vị trí đó): 44, 1 920, 79 666, đúng bằng cờ tướng. Đã thử tới độ sâu 4 = 3 290 240.
  - Đổi chỗ Pháo `(7,2)` với Tốt `(0,3)`: 1 923.
- Ký hiệu "Úp X1.1 → Pháo", cột của Đen.
- Hết quân tấn công: quân úp và Sĩ đã lật đều tính; chỉ hai Tướng trơ trọi mới hòa. Tướng + 2 Sĩ đã lật chiếu bí được Tướng trơ trọi (AI tìm ra nước chiếu bí).
- 200 ván ngẫu nhiên: túi quân luôn khớp số quân úp trên bàn, quân úp chỉ đứng ở vị trí xuất phát, đi lại khôi phục đúng.
- AI tìm 3 lớp không nhiễu thắng mức Dễ (6 ván, tìm theo độ sâu nên không phụ thuộc tốc độ máy).
- Bộ test cờ tướng vẫn chạy trên engine chung (perft tới độ sâu 4) để bảo đảm thêm cờ úp không làm sai cờ tướng.
