# Luật cờ lật: đặc tả cho GameBoard

Cờ lật là trò chơi lật quân. App dùng luật chuẩn quốc tế của thể loại này, với tên gọi và hình quân riêng của app. Màn hình thiết lập có ba lựa chọn riêng của cờ lật:

| Thiết lập | Lựa chọn (mặc định ghi trước) | Lưu ở |
| --- | --- | --- |
| Bàn cờ | **8×8**, 10×10, 12×12 | `mode` |
| Cách đặt quân | **Luật chuẩn** (mục 2.1), Đặt tự do (mục 2.2) | `variant` |
| Ô đặt được | **Hiện chấm**, Ẩn chấm (mục 4) | `showMoves` |

Mọi cỡ bàn và cả hai cách đặt quân dùng chung một engine, chỉ khác tham số `size` và `free` (`LatConfig`).

## 1. Bàn cờ và thế ban đầu

- Bàn 8×8, 10×10 hoặc 12×12 ô. Quân đặt vào **ô**. Mỗi quân có hai mặt: đen và trắng.
- Tọa độ: cột `a..h` (10×10: tới `j`, 12×12: tới `l`) từ trái sang phải, hàng `1..8` (tới 10, 12) từ trên xuống.
- Thế đầu: 4 quân ở giữa bàn. Bàn 8×8: **d4 trắng, e4 đen, d5 đen, e5 trắng**. Bàn lớn hơn cũng xếp như vậy ở 4 ô chính giữa.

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

### 2.1. Luật chuẩn

- Mỗi lượt đặt **1 quân** màu của mình vào một ô trống, sao cho **kẹp** được ít nhất một dãy quân đối phương.
- Kẹp: theo một trong 8 hướng (ngang, dọc, chéo) tính từ ô vừa đặt, có **một dãy liên tiếp từ 1 quân đối phương trở lên**, ngay sau dãy đó là **quân của mình**.
- Tất cả quân đối phương bị kẹp, **ở mọi hướng cùng lúc**, đều bị **lật** sang màu của mình.
- Chỉ lật những quân bị kẹp trực tiếp bởi quân vừa đặt. Quân vừa bị lật **không** gây lật tiếp (không có phản ứng dây chuyền).
- Không có ô nào đặt được thì **bỏ lượt** (bắt buộc). Có nước đi thì không được bỏ lượt.

### 2.2. Đặt tự do (luật riêng của app)

Dành cho người muốn tự chọn ô đặt mà không bị buộc phải kẹp quân.

- Mỗi lượt đặt **1 quân** vào **một ô trống bất kỳ nằm cạnh** (ngang, dọc hoặc chéo) một quân đã có trên bàn, quân màu nào cũng được.
- Kẹp được quân đối phương thì lật như luật chuẩn. Không kẹp được thì **chỉ thêm một quân**, không lật gì.
- **Không có bỏ lượt:** còn ô trống thì luôn có ô nằm cạnh một quân, nên bên nào cũng đặt được, kể cả khi trên bàn không còn quân nào của mình.

Ví dụ thế đầu bàn 8×8, Đen đi: luật chuẩn chỉ có 4 ô (d3, c4, f5, e6). Đặt tự do có cả 12 ô quanh 4 quân; 8 ô còn lại (c3, e3, f3, f4, c5, c6, d6, f6) chỉ thêm quân.

## 3. Kết thúc ván

- Luật chuẩn: ván kết thúc khi **cả hai bên đều không đi được** (bàn kín, hoặc không còn ô nào kẹp được với cả hai bên).
- Đặt tự do: ván chỉ kết thúc khi **kín bàn**.
- Đếm quân: bên nhiều quân hơn **thắng**, bằng nhau là **hòa**.
- Ô trống còn lại khi kết thúc sớm: không cộng cho ai (app giữ cách đếm đơn giản).

| Tình huống | Kết quả |
| --- | --- |
| Hai bên đều hết nước | Đếm quân |
| Một bên hết quân | Luật chuẩn: bên còn quân **thắng** (trường hợp riêng của dòng trên). Đặt tự do: vẫn đi tiếp |
| Xin thua / thỏa thuận hòa | Như các game khác |
| Hết giờ | Bên hết giờ **thua**, không có ngoại lệ |

## 4. Giao diện

- Bàn nền gỗ của app (cùng màu bàn cờ tướng, cờ gánh), kẻ ô, 4 chấm sao. Quân dùng `assets/pieces/co-lat/` (`black.svg`, `white.svg`).
- **Hiện chấm:** chấm nhỏ ở các ô đặt được của bên đang đi. Đặt tự do thì chia hai loại: **chấm** là ô lật được quân, **vòng nhỏ** là ô chỉ thêm quân. **Ẩn chấm:** không đánh dấu gì, người chơi tự tìm ô.
- Bàn 8×8 và 10×10: chạm ô là đặt ngay. Bàn 12×12 ô nhỏ (khoảng 30dp trên điện thoại rộng 411dp), dễ chạm nhầm, nên chạm 2 lần như caro 15×15: lần 1 tô ô và hiện quân mờ, lần 2 vào cùng ô mới đặt.
- **Chạm ô không đặt được** (dù hiện hay ẩn chấm): tô đỏ ô đó và ghi lý do ở dòng phụ dưới trạng thái, tới khi chạm ô khác hoặc có nước đi:
  - "Ô này đã có quân";
  - luật chuẩn: "Ô này không kẹp được quân trắng nào" (hoặc "quân đen", theo màu đối phương);
  - đặt tự do: "Ô này không nằm cạnh quân nào".
- **Hoạt ảnh lật quân**: mỗi quân lật trong 250 ms, quân xa hơn 1 ô bắt đầu chậm hơn 70 ms (lật lần lượt từ quân gần nhất). Máy chờ hoạt ảnh xong rồi mới đi.
- Hiện số quân của mỗi bên cạnh tên.
- Đặt tự do: tiêu đề màn hình chơi là "Cờ lật · Đặt tự do". Nước không lật quân nào thì dòng phụ hiện "Máy vừa đặt quân, không lật quân nào".
- Khi bỏ lượt: lượt tự quay lại bên vừa đi, dòng phụ của trạng thái hiện "Trắng không có nước, bỏ lượt" (tên theo người chơi: Bạn / Máy / Người 1 / Người 2).
- Đi lại: với máy lùi về lượt của bạn (tính cả lượt bỏ), hai người lùi 1 nước. Danh sách nước chỉ gồm các ô đã đặt, lượt bỏ gắn với nước đặt ngay trước nó, nên đi lại một nước là bỏ luôn lượt bỏ đi kèm.

## 5. AI

- Bàn lưu bằng mảng 14×14 có viền (đủ cho bàn 12×12, viền là giá trị riêng), dùng chung cho mọi cỡ bàn nên mã ô không phụ thuộc cỡ bàn. Đi tới đâu lật tới đó và lùi lại được (make / unmake). Đơn giản và đủ nhanh: trên máy tính khoảng 600 000 thế cờ mỗi giây ở bàn 8×8, 300 000 ở bàn 12×12 (bitboard nhanh hơn nhưng Hermes không có số nguyên 64 bit).
- Alpha-beta sâu dần, bảng chuyển vị để sắp nước.
- Hàm đánh giá (giữa ván), dùng chung cho mọi cỡ bàn và cả hai cách đặt quân. Giá trị vị trí của một ô tính theo khoảng cách tới hai mép gần nhất:
  - **Góc** (bàn 8×8: a1, h1, a8, h8): rất có giá trị.
  - Ô kề góc (ô X, ô C) khi góc còn trống: bị trừ điểm.
  - **Độ cơ động**: số ô lật được quân của mình − đối phương (luật chuẩn thì đó cũng là số nước đi được).
  - Quân ổn định (không thể bị lật lại) ở mép bàn.
- **Tàn cuộc:** tìm sâu dần tới tối đa số ô trống còn lại; đủ sâu thì mọi nhánh đều tới cuối ván, kết quả là chênh lệch số quân chính xác (đo trên máy tính: còn 12–13 ô trống thì tìm hết trong 0,1–0,5 giây; 14 ô trống cần 2,6–11 giây nên trong 1,5 giây chưa tìm hết, máy dùng kết quả độ sâu lớn nhất đã xong; trên điện thoại ít hơn).
- Độ khó: Dễ sâu 1, chỉ đếm quân, nhiễu nhỏ. Vừa sâu 4. Khó không giới hạn, 1,5 giây, tìm hết ở tàn cuộc.
- **Đặt tự do:** mỗi lượt có gấp vài lần số nước, Khó không nghĩ sâu bằng luật chuẩn được. Nếu để Vừa sâu 4 thì hai mức mạnh ngang nhau, nên Vừa chỉ sâu 2.
- Đo trên máy tính với thời gian nghĩ rút ngắn 20–40 lần, để gần với tốc độ điện thoại (gộp cả 3 cỡ bàn):

| | Vừa đấu Dễ | Khó đấu Vừa |
| --- | --- | --- |
| Luật chuẩn | thắng 422/424 ván | thắng 45, hòa 1, thua 8 |
| Đặt tự do | thắng mọi ván | thắng khoảng 70% |

## 6. Kiểm thử

- Thế đầu: đen có đúng 4 nước (d3, c4, f5, e6).
- Lật nhiều hướng cùng lúc. Không lật khi dãy kết thúc bằng ô trống hoặc mép bàn.
- Bỏ lượt bắt buộc. Kết thúc ván khi cả hai cùng hết nước.
- Perft từ thế đầu (tính cả nước bỏ lượt): độ sâu 1..7 = **4, 12, 56, 244, 1 396, 8 200, 55 092**.
- Tàn cuộc (8 ô trống): điểm AI tìm được khớp với tìm vét cạn.
- Tổng số quân sau mỗi nước tăng đúng 1.
- Cả 3 cỡ bàn × 2 cách đặt quân (`tests/colat-variants.test.ts`): ván ngẫu nhiên khớp với cách tính thẳng theo luật (ô đặt được, quân bị lật), đi lại và dựng lại đúng thế cờ, tàn cuộc khớp vét cạn, Vừa thắng Dễ.
- Bàn 10×10 và 12×12: perft độ sâu 1..5 giống bàn 8×8 (mép bàn chưa ảnh hưởng).
- Đặt tự do: thế đầu đặt được đúng 12 ô, không bao giờ bỏ lượt, ván dài đúng `size × size − 4` nước.
- Lý do không đặt được: đã có quân, không kẹp được quân nào, không cạnh quân nào.
