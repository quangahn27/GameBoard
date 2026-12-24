# Luật cờ lật: đặc tả cho GameBoard

Cờ lật là trò chơi lật quân trên bàn 8×8. App dùng luật chuẩn quốc tế của thể loại này, với tên gọi và hình quân riêng của app.

## 1. Bàn cờ và thế ban đầu

- Bàn 8×8 ô. Quân đặt vào **ô**. Mỗi quân có hai mặt: đen và trắng.
- Tọa độ: cột `a..h` từ trái sang phải, hàng `1..8` từ trên xuống.
- Thế đầu: 4 quân ở giữa bàn, **d4 trắng, e4 đen, d5 đen, e5 trắng**.

```
     a b c d e f g h
  1  . . . . . . . .
  2  . . . . . . . .
  3  . . . . . . . .
  4  . . . ○ ● . . .
  5  . . . ● ○ . . .
  6  . . . . . . . .
  7  . . . . . . . .
  8  . . . . . . . .
```

- **Đen đi trước.** Ván đầu người chơi chọn cầm đen hay trắng. Các ván sau đổi màu, giống caro.

## 2. Cách đi

- Mỗi lượt đặt **1 quân** màu của mình vào một ô trống, sao cho **kẹp** được ít nhất một dãy quân đối phương.
- Kẹp: theo một trong 8 hướng (ngang, dọc, chéo) tính từ ô vừa đặt, có **một dãy liên tiếp từ 1 quân đối phương trở lên**, ngay sau dãy đó là **quân của mình**.
- Tất cả quân đối phương bị kẹp, **ở mọi hướng cùng lúc**, đều bị **lật** sang màu của mình.
- Chỉ lật những quân bị kẹp trực tiếp bởi quân vừa đặt. Quân vừa bị lật **không** gây lật tiếp (không có phản ứng dây chuyền).
- Không có ô nào đặt được thì **bỏ lượt** (bắt buộc). Có nước đi thì không được bỏ lượt.

## 3. Kết thúc ván

- Ván kết thúc khi **cả hai bên đều không đi được** (bàn kín, hoặc không còn ô nào kẹp được với cả hai bên).
- Đếm quân: bên nhiều quân hơn **thắng**, bằng nhau là **hòa**.
- Ô trống còn lại khi kết thúc sớm: không cộng cho ai (app giữ cách đếm đơn giản).

| Tình huống | Kết quả |
| --- | --- |
| Hai bên đều hết nước | Đếm quân |
| Một bên hết quân | Bên còn quân **thắng** (trường hợp riêng của dòng trên) |
| Xin thua / thỏa thuận hòa | Như các game khác |
| Hết giờ | Bên hết giờ **thua**, không có ngoại lệ |

## 4. Giao diện

- Bàn xanh gỗ hoặc nền gỗ của app, kẻ ô. Quân dùng `assets/pieces/co-lat/` (`black.svg`, `white.svg`).
- Chấm nhỏ ở các ô đặt được của bên đang đi. Chạm ô đó là đặt ngay (bàn 8×8 ô đủ lớn, không cần chạm 2 lần như caro 15×15).
- **Hoạt ảnh lật quân** (khoảng 250 ms, lật lần lượt từ quân gần nhất).
- Hiện số quân của mỗi bên cạnh tên.
- Khi bỏ lượt: hiện thông báo ngắn "Đen không có nước, bỏ lượt" ở dòng trạng thái, rồi tự chuyển lượt.
- Đi lại: với máy lùi về lượt của bạn (tính cả lượt bỏ), hai người lùi 1 nước.

## 5. AI

- Dùng **bitboard 64-bit** (hai số `BigInt` hoặc 4 số 32-bit vì Hermes; chọn cách nhanh hơn khi đo). Tính nước đi và lật quân bằng phép dịch bit 8 hướng.
- Alpha-beta sâu dần, bảng chuyển vị để sắp nước.
- Hàm đánh giá (giữa ván):
  - **Góc** (a1, h1, a8, h8): rất có giá trị.
  - Ô kề góc (ô X, ô C) khi góc còn trống: bị trừ điểm.
  - **Độ cơ động**: số nước đi được của mình − đối phương.
  - Quân ổn định (không thể bị lật lại) ở mép bàn.
- **Tàn cuộc:** còn ≤ 12 ô trống thì tìm hết đến cuối ván, đánh giá bằng chênh lệch số quân.
- Độ khó: Dễ sâu 1 và chỉ đếm quân. Trung bình sâu 4. Khó không giới hạn, 1,5 giây, tìm hết ở tàn cuộc.

## 6. Kiểm thử

- Thế đầu: đen có đúng 4 nước (d3, c4, f5, e6).
- Lật nhiều hướng cùng lúc. Không lật khi dãy kết thúc bằng ô trống hoặc mép bàn.
- Bỏ lượt bắt buộc. Kết thúc ván khi cả hai cùng hết nước.
- Perft từ thế đầu (tính cả nước bỏ lượt): độ sâu 1..6 = **4, 12, 56, 244, 1 396, 8 200**.
- Tổng số quân sau mỗi nước tăng đúng 1.
