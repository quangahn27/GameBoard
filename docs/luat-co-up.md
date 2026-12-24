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
- Quân úp vẫn **tính là quân** khi xét chiếu: nó chiếu được Tướng theo cách đi ở bảng trên, làm ngòi cho Pháo, cản chân Mã, cản mắt Tượng, che mặt Tướng.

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

## 6. Kết thúc ván

Giống cờ tướng: chiếu bí hoặc bí nước là thua, luật lặp nước và chiếu mãi giữ nguyên, hết giờ thì thua.

Ngoại lệ hết giờ: xử hòa khi đối phương **không còn quân tấn công nào** (Xe, Mã, Pháo, Tốt), **tính cả quân úp có thể là quân tấn công** (quân úp của đối phương chưa lật vẫn tính là có thể tấn công).

## 7. Giao diện

- Dùng lại bàn cờ tướng và bộ quân trong `assets/pieces/xiangqi/` cho quân đã lật.
- Quân úp dùng `assets/pieces/co-up/rBack.svg` (viền đỏ) và `bBack.svg` (viền đen), mặt lưng không có chữ.
- Lật quân có hoạt ảnh lật (khoảng 300 ms).
- Khay quân bị ăn của mỗi bên hiện ở cạnh bàn.
- Ký hiệu nước đi giống cờ tướng. Nếu nước đó lật quân thì thêm tên quân lật ra, ví dụ "Đỏ Úp X1+1 → Pháo".

## 8. AI

- Dùng lại engine cờ tướng, thêm loại quân "úp" (cách đi theo vị trí như mục 2).
- **Máy không được biết quân úp là gì**, kể cả quân của chính nó. Engine chỉ nhận thông tin công khai: vị trí quân úp và **túi quân chưa lật** của mỗi bên (bao nhiêu Xe, Mã... chưa lộ).
- Giá trị của quân úp = giá trị trung bình của túi quân chưa lật bên đó.
- Khi tìm nước, nước lật quân được chấm theo giá trị trung bình (không thử từng khả năng). Tìm kiếm dừng ở nút lật quân rồi đánh giá theo kỳ vọng, nên độ sâu thực tế nông hơn cờ tướng. Như vậy là chấp nhận được.
- Độ khó giống cờ tướng (Dễ / Trung bình / Khó: 0,3 / 0,8 / 1,5 giây).

## 9. Kiểm thử

- Quân úp đi đúng luật theo vị trí (đủ 6 loại vị trí, cả hai bên).
- Lật đúng quân theo hạt ngẫu nhiên. Đi lại rồi đi lại cùng nước thì lật ra cùng quân.
- Sĩ lật ra ngoài cung đi được khắp bàn. Tượng đã lật qua được sông.
- Quân úp chiếu Tướng, làm ngòi Pháo, cản chân Mã.
- Máy không đọc được quân úp: chạy AI với hai hạt ngẫu nhiên khác nhau ở cùng một thế công khai thì máy chọn cùng một nước (khi không có nhiễu).
- Perft nhỏ ở thế đầu (độ sâu 1–2) với số nút tính tay.
