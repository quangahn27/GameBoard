# Luật cờ đam: đặc tả cho GameBoard

Cờ đam có nhiều biến thể theo từng nước. App dùng **luật quốc tế** (theo Liên đoàn Cờ đam Quốc tế FMJD) với **hai chế độ chọn ở màn hình thiết lập** (đã chốt), giống caro 15×15 / 3×3:

| | Quốc tế 10×10 | 8×8 |
| --- | --- | --- |
| Bàn | 10×10, 50 ô tối | 8×8, 32 ô tối |
| Quân mỗi bên | 20 (4 hàng) | 12 (3 hàng) |
| Luật đi, ăn, phong | Như nhau (mục 3) | Như nhau (mục 3) |

Hai chế độ dùng chung một engine, chỉ khác tham số `size` và số hàng quân. Phần dưới viết cho 10×10; với 8×8 thì thay kích thước tương ứng.

## 1. Bàn cờ

- Bàn 10×10 ô, xen kẽ ô sáng và ô tối. **Chỉ dùng 50 ô tối**. Ô góc dưới bên trái của mỗi người chơi là ô tối.
- Tọa độ trong code: `(x, y)` với `x, y = 0..9`, Trắng ở dưới (`y = 0` là hàng đáy của Trắng). Ô góc `(0,0)` là ô tối, nên ô tối là các ô có `(x + y)` **chẵn**.
- Ký hiệu chuẩn FMJD đánh số ô tối từ 1 đến 50 (8×8: 1 đến 32), bắt đầu từ góc trên bên trái nhìn từ phía Trắng. App dùng ký hiệu này ở dòng trạng thái để ghi nước vừa đi (ví dụ "Trắng 32-28", "Đen 19x30": dấu `x` là nước ăn) và trong test. Khi có hai nước ăn cùng ô đi và ô đến (khác quân bị ăn) thì ghi đủ các ô đáp, ví dụ "26x37x48x30", như ký hiệu PDN.

## 2. Thế ban đầu

- Mỗi bên 20 quân, đặt trên các ô tối của **4 hàng gần mình nhất** (8×8: 12 quân trên 3 hàng). 2 hàng giữa để trống.
- **Trắng đi trước.** Ván đầu người chơi chọn màu, các ván sau đổi màu.

## 3. Cách đi

### 3.1. Quân thường

- Đi **1 ô chéo về phía trước**, vào ô trống.
- **Ăn:** nhảy qua 1 quân đối phương nằm kề theo đường chéo, đáp xuống ô trống ngay phía sau. Quân thường ăn được **cả về phía trước lẫn phía sau**.

### 3.2. Vua (quân đã phong)

- **Vua bay:** đi chéo bao nhiêu ô cũng được, theo cả 4 hướng, miễn là đường đi trống.
- **Ăn:** trên một đường chéo, nếu có **đúng 1 quân đối phương** và các ô giữa Vua với quân đó đều trống, thì Vua nhảy qua và đáp xuống **bất kỳ ô trống nào** phía sau quân đó (trước khi gặp quân tiếp theo hoặc mép bàn).

### 3.3. Ăn liên tiếp

- Ăn xong mà từ ô đáp còn ăn được tiếp thì **phải ăn tiếp** trong cùng nước đi.
- Quân bị ăn chỉ được **nhấc khỏi bàn sau khi xong cả chuỗi**. Trong lúc ăn chuỗi, **không được nhảy qua cùng một quân hai lần** (luật "Thổ Nhĩ Kỳ"), nhưng được đi qua lại ô trống nhiều lần.

### 3.4. Bắt buộc ăn và ăn nhiều nhất

- Có thể ăn thì **bắt buộc phải ăn**.
- Có nhiều cách ăn thì **bắt buộc chọn cách ăn được nhiều quân nhất**. Vua và quân thường tính như nhau (ăn 2 quân thường bắt buộc hơn ăn 1 Vua).
- Nhiều cách cùng ăn được nhiều nhất thì được chọn tùy ý.

### 3.5. Phong Vua

- Quân thường **kết thúc nước đi** ở hàng cuối phía đối phương thì phong thành Vua.
- Nếu trong chuỗi ăn chỉ **đi qua** hàng cuối rồi phải ăn tiếp ra khỏi hàng đó thì **không** được phong.

## 4. Kết thúc ván

| Tình huống | Kết quả |
| --- | --- |
| Đối phương hết quân | **Thắng** |
| Đến lượt mà không có nước đi nào (bị chặn hết) | Bên đó **thua** |
| Cùng thế cờ lặp lại 3 lần (cùng bên đi) | **Hòa** |
| Thứ tự xét | Hết nước đi (thua) xét **trước** các luật hòa: nước làm đối phương hết nước đúng lúc chạm giới hạn hòa vẫn là thắng. AI tìm nước cũng xét theo thứ tự này. |
| 25 nước liên tiếp của mỗi bên chỉ đi Vua, không ăn quân, không đi quân thường | **Hòa** |
| Tàn cuộc: 3 Vua (hoặc 2 Vua + 1 quân, 1 Vua + 2 quân) đấu 1 Vua: sau 16 nước mỗi bên chưa thắng | **Hòa** |
| Tàn cuộc: 2 Vua, 1 Vua + 1 quân, hoặc 1 Vua đấu 1 Vua: sau 5 nước mỗi bên chưa thắng | **Hòa** |
| Xin thua / thỏa thuận hòa | Như các game khác |
| Hết giờ | Bên hết giờ **thua**, không có ngoại lệ (xem mục 8) |

- Đếm nước tàn cuộc: bắt đầu từ lúc lực lượng hai bên thành một trong các thế trên; lực lượng thay đổi (ăn quân, phong Vua) thì đếm lại từ đầu. Dòng trạng thái hiện số nước còn lại.
- Hai cỡ bàn dùng chung các luật hòa này.

## 5. Giao diện

- Bàn 10×10, ô tối màu gỗ đậm, ô sáng gỗ nhạt. Quân dùng `assets/pieces/co-dam/`: `wM.svg`, `bM.svg` (quân thường trắng, đen), `wK.svg`, `bK.svg` (Vua có vương miện).
- Chạm quân để chọn, chấm ở ô đến (vòng tròn nếu là nước ăn). Nếu đang bắt buộc ăn thì **chỉ chọn được các quân ăn được nhiều nhất**, các quân khác mờ đi, dòng trạng thái ghi "Bắt buộc ăn" kèm số quân ăn được.
- **Ăn chuỗi:** chạm lần lượt từng ô đáp. Mỗi lần chạm, quân nhảy tới ô đó, quân bị nhảy qua mờ đi (chưa nhấc ra). Khi chỉ còn một đường đi hợp lệ thì tự đi hết. Xong chuỗi thì nhấc hết quân bị ăn.
- Đánh dấu nước vừa đi (cả đường nhảy). Gợi ý vẽ mũi tên theo từng chặng của đường ăn.
- Logic chạm chọn đường ăn nằm ở `libs/engines/codam/selection.ts` (hàm thuần, có test).
- Đi lại: với máy lùi về lượt của bạn, hai người lùi 1 nước (cả chuỗi ăn là 1 nước).

## 6. AI

- Sinh nước đi theo mục 3, có tính bắt buộc ăn nhiều nhất. Mỗi nước ăn chuỗi là một nước.
- Alpha-beta sâu dần, quiescence (xét tiếp khi còn bắt buộc ăn), bảng chuyển vị để sắp nước.
- Hàm đánh giá: quân thường 100, Vua 300; cộng điểm khi quân tiến gần hàng phong (tăng theo bình phương số hàng đã tiến), giữ hàng cuối của mình khi còn nhiều quân, đứng ở các cột giữa.
- Lặp thế cờ trong lúc tìm thì tính là hòa; các luật hòa ở mục 4 cũng được xét trong lúc tìm.
- Độ khó: Dễ sâu 2 với nhiễu lớn. Trung bình sâu 4. Khó không giới hạn, 1,5 giây (trên máy tính đạt khoảng 10 nước ở bàn 10×10). Đo trên máy tính: Khó thắng Trung bình 4/4 ván, Trung bình thắng Dễ 4/4 ván.

## 7. Kiểm thử

- Quân thường đi tiến, ăn tiến và ăn lùi. Vua bay và đáp được ở mọi ô sau quân bị ăn.
- Bắt buộc ăn, bắt buộc ăn nhiều nhất (thế có 2 cách: 1 quân và 3 quân).
- Không nhảy qua cùng một quân 2 lần. Quân bị ăn vẫn chặn đường trong lúc ăn chuỗi.
- Đi qua hàng cuối trong lúc ăn chuỗi thì không phong. Dừng ở hàng cuối thì phong.
- Hết nước đi là thua. Các luật hòa ở mục 4.
- Perft từ thế đầu 10×10: độ sâu 1..6 = **9, 81, 658, 4 265, 27 117, 167 140**, khớp số liệu đã công bố cho luật quốc tế.
- Perft 8×8: độ sâu 1..6 = **7, 49, 302, 1 469, 7 473, 37 628**. Không tìm được số liệu công bố cho luật quốc tế trên bàn 8×8; đây là số do chính engine tính (cùng code với bàn 10×10), giữ làm mốc chống hồi quy. Checkers kiểu Anh cho 7 361 ở độ sâu 5 vì quân thường không được ăn lùi.
- Chạm chọn đường ăn: chạm từng ô đáp, chỉ còn một đường thì tự đi hết.
- AI tìm được nước thí 1 quân để ăn lại 2 quân; AI Khó thắng AI Dễ.

## 8. Các điểm đã chốt

| Điểm | Đã chốt | Cách khác (không dùng) |
| --- | --- | --- |
| **Kích thước bàn** | **Cho chọn cả hai**: 10×10 (20 quân) và 8×8 (12 quân), cùng luật | Chỉ một loại bàn |
| Hết giờ | Thua, không ngoại lệ | Xử hòa khi đối phương không còn khả năng thắng |
