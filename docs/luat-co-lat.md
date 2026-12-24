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

- Bàn nền gỗ của app (cùng màu bàn cờ tướng, cờ gánh), kẻ ô, 4 chấm sao. Quân dùng `assets/pieces/co-lat/` (`black.svg`, `white.svg`).
- Chấm nhỏ ở các ô đặt được của bên đang đi. Chạm ô đó là đặt ngay (bàn 8×8 ô đủ lớn, không cần chạm 2 lần như caro 15×15).
- **Hoạt ảnh lật quân**: mỗi quân lật trong 250 ms, quân xa hơn 1 ô bắt đầu chậm hơn 70 ms (lật lần lượt từ quân gần nhất). Máy chờ hoạt ảnh xong rồi mới đi.
- Hiện số quân của mỗi bên cạnh tên.
- Khi bỏ lượt: lượt tự quay lại bên vừa đi, dòng phụ của trạng thái hiện "Trắng không có nước, bỏ lượt" (tên theo người chơi: Bạn / Máy / Người 1 / Người 2).
- Đi lại: với máy lùi về lượt của bạn (tính cả lượt bỏ), hai người lùi 1 nước. Danh sách nước chỉ gồm các ô đã đặt, lượt bỏ gắn với nước đặt ngay trước nó, nên đi lại một nước là bỏ luôn lượt bỏ đi kèm.

## 5. AI

- Bàn lưu bằng mảng 10×10 có viền (100 ô, viền là giá trị riêng), đi tới đâu lật tới đó và lùi lại được (make / unmake). Đơn giản và đủ nhanh: trên máy tính khoảng 450 000 thế cờ mỗi giây (bitboard nhanh hơn nhưng Hermes không có số nguyên 64 bit).
- Alpha-beta sâu dần, bảng chuyển vị để sắp nước.
- Hàm đánh giá (giữa ván):
  - **Góc** (a1, h1, a8, h8): rất có giá trị.
  - Ô kề góc (ô X, ô C) khi góc còn trống: bị trừ điểm.
  - **Độ cơ động**: số nước đi được của mình − đối phương.
  - Quân ổn định (không thể bị lật lại) ở mép bàn.
- **Tàn cuộc:** tìm sâu dần tới tối đa số ô trống còn lại; đủ sâu thì mọi nhánh đều tới cuối ván, kết quả là chênh lệch số quân chính xác (đo trên máy tính: còn 12–13 ô trống thì tìm hết trong 0,1–0,5 giây; 14 ô trống cần 2,6–11 giây nên trong 1,5 giây chưa tìm hết, máy dùng kết quả độ sâu lớn nhất đã xong; trên điện thoại ít hơn).
- Độ khó: Dễ sâu 1, chỉ đếm quân, nhiễu nhỏ. Trung bình sâu 4. Khó không giới hạn, 1,5 giây, tìm hết ở tàn cuộc. Đo trên máy tính: Khó thắng Trung bình 6/6 ván, Trung bình thắng Dễ 6/6 ván.

## 6. Kiểm thử

- Thế đầu: đen có đúng 4 nước (d3, c4, f5, e6).
- Lật nhiều hướng cùng lúc. Không lật khi dãy kết thúc bằng ô trống hoặc mép bàn.
- Bỏ lượt bắt buộc. Kết thúc ván khi cả hai cùng hết nước.
- Perft từ thế đầu (tính cả nước bỏ lượt): độ sâu 1..7 = **4, 12, 56, 244, 1 396, 8 200, 55 092**.
- Tàn cuộc (8 ô trống): điểm AI tìm được khớp với tìm vét cạn.
- Tổng số quân sau mỗi nước tăng đúng 1.
