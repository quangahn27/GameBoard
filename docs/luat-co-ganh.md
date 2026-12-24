# Luật cờ gánh: đặc tả cho GameBoard

Cờ gánh là trò chơi dân gian Việt Nam, không có quân nào bị loại khỏi bàn: quân bị "gánh" hoặc bị "vây" thì đổi màu, thành quân của bên kia. Luật dưới đây là bộ luật phổ biến nhất. Các điểm có nhiều cách chơi ghi ở mục 7.

## 1. Bàn cờ

```
y=4   B───B───B───B───B
      │ ╲ │ ╱ │ ╲ │ ╱ │
y=3   B───┼───┼───┼───B
      │ ╱ │ ╲ │ ╱ │ ╲ │
y=2   B───┼───┼───┼───A
      │ ╲ │ ╱ │ ╲ │ ╱ │
y=1   A───┼───┼───┼───A
      │ ╱ │ ╲ │ ╱ │ ╲ │
y=0   A───A───A───A───A
     x=0  1   2   3   4
```

- 25 giao điểm (5×5). Quân đặt trên **giao điểm**.
- Đường đi: mọi đường ngang và dọc, cộng các đường chéo đi qua những điểm có `(x + y)` **chẵn**. Từ điểm `(x+y)` chẵn đi được 8 hướng, từ điểm lẻ chỉ đi được 4 hướng (ngang, dọc).
- A ở dưới, B ở trên.

## 2. Thế ban đầu

- Mỗi bên 8 quân, xếp kín vòng ngoài của bàn. Mỗi bên chiếm nửa vòng của mình:
  - **A:** cả hàng `y = 0` (5 quân), `(0,1)`, `(4,1)`, `(4,2)`.
  - **B:** cả hàng `y = 4` (5 quân), `(0,3)`, `(4,3)`, `(0,2)`.
- 9 điểm ở giữa để trống.
- Bên đi trước chọn ở màn hình thiết lập, đổi sau mỗi ván.

## 3. Cách đi

- Mỗi lượt đi **1 quân**, **1 bước** theo một đường kẻ, tới giao điểm **trống** kề bên.
- Không nhảy qua quân, không ăn quân theo kiểu cờ tướng.
- Không có nước đi nào thì bị xử như mục 4.2 (bị vây).

## 4. Đổi màu quân

Sau mỗi nước đi, xét theo thứ tự:

### 4.1. Gánh

- Quân vừa đi tới điểm `P`. Xét từng **đường thẳng đi qua `P`** (tối đa 4: ngang, dọc, 2 chéo nếu `P` có chéo).
- Nếu hai điểm kề `P` ở **hai phía đối diện** trên đường đó đều là quân đối phương, thì **cả hai quân đó đổi sang màu của bên vừa đi**.
- Một nước có thể gánh nhiều đường cùng lúc, tối đa 6 quân: quân vừa đi tới từ một điểm kề, điểm đó giờ trống, nên nhiều nhất 3 trong 4 đường có đủ hai quân đối phương. (Vây thì một nước có thể đổi màu nhiều hơn.)
- Chỉ quân **chủ động đi vào** mới gánh. Đi vào giữa hai quân đối phương thì mình gánh họ, mình không bị kẹp.

### 4.2. Vây (chẹt)

- Sau khi xử lý gánh: nếu **đối phương không còn nước đi nào** thì **toàn bộ quân của đối phương đổi sang màu bên vừa đi**. Ván kết thúc.

## 5. Kết thúc ván

| Tình huống | Kết quả |
| --- | --- |
| Đối phương hết quân (tất cả 16 quân cùng một màu) | Bên còn quân **thắng** |
| Vây (mục 4.2) | Bên vây **thắng** |
| Cùng thế cờ lặp lại 3 lần (cùng vị trí, cùng bên đi) | **Hòa** |
| 60 nước liên tiếp (mỗi bên 30) không có quân đổi màu | **Hòa** |
| Xin thua / thỏa thuận hòa | Như các game khác |
| Hết giờ | Bên hết giờ **thua**, không có ngoại lệ |

- Hai luật hòa cuối là app tự thêm, để ván không kéo dài mãi.

## 6. Giao diện

- Bàn vẽ bằng code, giao điểm và đường kẻ giống cờ tướng (nền gỗ). Quân dùng `assets/pieces/co-ganh/` (`a.svg` màu đỏ, `b.svg` màu xanh).
- Chạm quân để chọn, hiện chấm ở các điểm đi được, chạm đích để đi. Giống cờ tướng.
- **Hoạt ảnh đổi màu:** quân bị gánh hoặc bị vây lật đổi màu (khoảng 250 ms).
- Đánh dấu nước vừa đi. Điểm đi tới mà sẽ gánh được quân thì chấm có viền đậm hơn.
- Hiện số quân của mỗi bên cạnh tên.
- Đi lại: với máy lùi về lượt của bạn, hai người lùi 1 nước (khôi phục cả các quân đã đổi màu).

## 7. Các điểm đã chốt

| Điểm | Đã chốt | Cách khác (không dùng) |
| --- | --- | --- |
| **Luật "mở" (bẫy)** | **Không áp dụng** | Nếu nước vừa đi để trống một điểm mà đối phương đi vào đó gánh được, thì đối phương **bắt buộc** phải đi vào điểm đó (nếu có nhiều chỗ thì chọn một). Nhiều nơi chơi luật này, nó tạo ra các thế bẫy. |
| Vây | Chỉ khi đối phương **không còn nước nào** | Vây theo **từng nhóm**: nhóm quân đối phương liền nhau không còn nước đi thì đổi màu cả nhóm, ván vẫn tiếp tục |
| Luật hòa | Lặp 3 lần, 60 nước không đổi màu | Không có hòa |

## 8. AI

- Bàn nhỏ (25 điểm, tối đa khoảng 30 nước mỗi lượt), dùng **alpha-beta** sâu dần, xếp các nước gánh lên trước, có bảng chuyển vị (Zobrist) để sắp nước như cờ vua.
- Cuối mỗi nhánh tìm thêm các nước gánh (tối đa 6 nước), để không đánh giá giữa lúc hai bên đang gánh qua lại.
- Hàm đánh giá: chênh lệch số quân × 100 + chênh lệch số nước đi được (độ cơ động) × 5 − số quân của mình đối phương có thể gánh ngay ở lượt sau (lấy nước gánh được nhiều nhất) × 30.
- Lặp thế cờ trong lúc tìm thì tính là hòa. Quân đổi màu rồi có thể đổi lại, nên thế cờ lặp được qua cả nước gánh: AI so với mọi thế đã gặp trong ván và trên đường tìm, không dừng ở lần đổi màu gần nhất như cờ vua.
- Độ khó: Dễ sâu 1, nhiễu lớn. Trung bình sâu 3. Khó không giới hạn độ sâu, 1,5 giây (trên máy tính đạt khoảng 9 nước).

## 9. Kiểm thử

- Đường đi: điểm chẵn có 8 hướng, điểm lẻ có 4 hướng, điểm ở góc và ở mép đúng số hướng.
- Gánh 1 đường, gánh 2 đường cùng lúc, gánh chéo (chỉ ở điểm chẵn), không gánh khi chỉ có 1 quân đối phương kề bên.
- Đi vào giữa hai quân đối phương: không bị kẹp.
- Vây: đối phương hết nước thì đổi hết màu và kết thúc ván.
- Tổng quân luôn là 16 sau mọi nước đi trong 1 000 ván ngẫu nhiên (400 nước đầu mỗi ván); đi lại khôi phục đúng thế cờ.
- Ván đi ngẫu nhiên luôn kết thúc. Đi ngẫu nhiên thì quân đổi màu qua lại liên tục nên ván rất dài (trung vị khoảng 1 250 nước); ván giữa người hoặc máy ngắn hơn nhiều.
- Lặp 3 lần và 60 nước không đổi màu thì hòa.
- Vòng lặp qua nước gánh (A gánh, B gánh lại): bên đang hơn quân không chọn nước gánh lại thành hòa lặp 3 lần.
- Thế dựng tay còn quân mà không đi được thì thua vì bị vây (ván thật không gặp).
- AI gánh hết quân / vây khi có thể; AI Khó thắng AI Dễ.
