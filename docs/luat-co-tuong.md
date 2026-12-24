# Luật cờ tướng: đặc tả cho GameBoard

Nguồn:
- Wikipedia tiếng Việt, bài "Cờ tướng".
- zigavn.com/cotuong/luat-co-tuong: bản tóm tắt Luật Cờ tướng 2025 của Liên đoàn Cờ Việt Nam, trong đó có Điều 23 "Mười điểm chính" về lặp nước.

Phần luật cờ tướng sẽ **tự viết**, không dùng thư viện, nên tài liệu này phải đủ chi tiết để cài đặt trực tiếp. Riêng luật lặp nước (mục 7), app dùng bản đơn giản hóa có ghi rõ.

## 1. Bàn cờ và tọa độ

- Bàn có 9 đường dọc và 10 đường ngang, tạo thành 90 giao điểm. Quân cờ đặt trên **giao điểm**, không đặt trong ô.
- Tọa độ dùng trong code:
  - `x = 0..8`: từ trái sang phải khi nhìn từ phía Đỏ.
  - `y = 0..9`: Đỏ ở dưới, `y = 0` là hàng đáy của Đỏ.
- **Sông** nằm giữa `y = 4` và `y = 5`. Nửa bàn của Đỏ là `y ≤ 4`, nửa bàn của Đen là `y ≥ 5`.
- **Cung (cửu cung)** gồm `x ∈ {3, 4, 5}`. Cung Đỏ ở `y ∈ {0, 1, 2}`, cung Đen ở `y ∈ {7, 8, 9}`. Mỗi cung có 2 đường chéo vẽ bên trong.

## 2. Thế ban đầu

```
x:     0  1  2  3  4  5  6  7  8
y=9    X  M  T  S  Tg S  T  M  X     ← Đen
y=8    .  .  .  .  .  .  .  .  .
y=7    .  P  .  .  .  .  .  P  .
y=6    B  .  B  .  B  .  B  .  B
y=5    .  .  .  .  .  .  .  .  .
       ─────────── sông ───────────
y=4    .  .  .  .  .  .  .  .  .
y=3    B  .  B  .  B  .  B  .  B
y=2    .  P  .  .  .  .  .  P  .
y=1    .  .  .  .  .  .  .  .  .
y=0    X  M  T  S  Tg S  T  M  X     ← Đỏ (đi trước)
```

Ký hiệu: Tg = Tướng, S = Sĩ, T = Tượng, X = Xe, P = Pháo, M = Mã, B = Tốt (Binh).

- Mỗi bên có 16 quân: 1 Tướng, 2 Sĩ, 2 Tượng, 2 Xe, 2 Pháo, 2 Mã, 5 Tốt.
- **Đỏ đi trước.** Một số nơi gọi bên Đỏ là "Trắng".
- FEN chuẩn: chữ hoa là quân Đỏ, các hàng ghi từ `y = 9` xuống `y = 0`. Ký hiệu quân: r = Xe, n = Mã, b = Tượng, a = Sĩ, k = Tướng, c = Pháo, p = Tốt.
  ```
  rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1
  ```

## 3. Cách đi của từng quân

Quy tắc chung: quân đi vào giao điểm có quân đối phương là ăn quân đó, và không được đi vào giao điểm có quân mình. Riêng Pháo có cách ăn khác với cách đi.

Trong bảng dưới, "tiến" của Đỏ là `+y`, của Đen là `−y`.

| Quân | Cách đi | Ràng buộc |
| --- | --- | --- |
| **Tướng** | 1 bước ngang hoặc dọc | Chỉ đi trong cung. Không được lộ mặt (mục 4). |
| **Sĩ** | 1 bước chéo | Chỉ đi trong cung. Có 5 điểm hợp lệ: (3,0), (5,0), (4,1), (3,2), (5,2) với Đỏ; với Đen lấy đối xứng qua giữa bàn (`y → 9−y`). |
| **Tượng** | Đúng 2 bước chéo: `(x±2, y±2)` | Không được qua sông. **Cản mắt Tượng:** điểm giữa `(x±1, y±1)` phải trống. Có 7 điểm hợp lệ với Đỏ: (2,0), (6,0), (0,2), (4,2), (8,2), (2,4), (6,4). |
| **Xe** | Trượt ngang hoặc dọc không giới hạn | Dừng trước quân mình. Được ăn quân đối phương đầu tiên gặp trên đường. |
| **Pháo** | Khi **không ăn**: trượt như Xe, chỉ qua giao điểm trống, không nhảy qua quân nào | Khi **ăn**: trên cùng đường thẳng phải có **đúng 1 quân** đứng giữa (gọi là ngòi, quân của bên nào cũng được). Quân đầu tiên gặp phía sau ngòi, nếu là quân đối phương, thì bị ăn. |
| **Mã** | 1 bước thẳng rồi 1 bước chéo (hình chữ nhật 1×2) | **Cản chân Mã:** điểm kề Mã theo hướng bước thẳng phải trống (xem bảng bên dưới). |
| **Tốt** | 1 bước | Chưa qua sông: chỉ được tiến. Đã qua sông (Đỏ `y ≥ 5`, Đen `y ≤ 4`): được tiến hoặc đi ngang. **Không bao giờ đi lùi.** Tốt đến hàng cuối (tốt lụt) chỉ còn đi ngang được. Cờ tướng không có phong cấp. |

Các nước đi của Mã. Chân Mã phải trống thì 2 đích tương ứng mới đi được:

| Chân Mã (phải trống) | 2 điểm đích |
| --- | --- |
| `(x, y+1)` | `(x−1, y+2)`, `(x+1, y+2)` |
| `(x, y−1)` | `(x−1, y−2)`, `(x+1, y−2)` |
| `(x+1, y)` | `(x+2, y−1)`, `(x+2, y+1)` |
| `(x−1, y)` | `(x−2, y−1)`, `(x−2, y+1)` |

Lưu ý: Mã A ăn được Mã B **không có nghĩa** là B ăn lại được A, vì chân của hai con khác nhau.

## 4. Luật lộ mặt Tướng

Hai Tướng **không được** đứng trên cùng một đường dọc mà không có quân nào ở giữa. Nước đi nào tạo ra tình huống đó là **nước đi không hợp lệ**. Điều này áp dụng cho mọi quân, không riêng Tướng: ví dụ quân đang che giữa hai Tướng thì không được rời khỏi đường dọc đó.

Cách cài đặt: coi như Tướng "tấn công" dọc theo đường dọc giống một quân Xe, nhưng chỉ nhắm vào Tướng đối phương.

## 5. Chiếu và nước đi hợp lệ

- Tướng **bị chiếu** khi có quân đối phương có thể ăn Tướng ở nước kế tiếp.
- Một nước là **hợp lệ** khi nó đúng cách đi của quân, và sau khi đi xong thì Tướng mình không bị chiếu và hai Tướng không lộ mặt.
- Cách cài đặt: sinh nước giả hợp lệ, đi thử, kiểm tra `isInCheck(bên vừa đi)`, rồi hoàn tác.

Thuật toán kiểm tra xem điểm `G` (vị trí Tướng) có bị bên `S` tấn công không:

| Nguồn tấn công | Cách kiểm tra |
| --- | --- |
| Xe | Quét 4 hướng từ G. Quân **đầu tiên** gặp là Xe của S thì G bị tấn công. |
| Pháo | Quét 4 hướng từ G. Bỏ qua quân đầu tiên (ngòi). Quân **thứ hai** gặp là Pháo của S thì G bị tấn công. |
| Mã | Xét 8 vị trí H có thể nhảy tới G. **Chân Mã tính từ H**, tức là điểm kề H theo hướng bước thẳng. Khi tính ngược từ G, chân Mã chính là **điểm chéo kề G về phía H**, không phải điểm thẳng kề G. Đây là lỗi rất hay gặp khi viết code. |
| Tốt | Có Tốt của S đứng ở vị trí mà 1 bước "tiến" của Tốt đó tới được G. Nếu Tốt đó đã qua sông thì xét thêm bước ngang. |
| Lộ mặt | Tướng của S đứng cùng cột x với G và không có quân nào ở giữa. |
| Sĩ, Tượng | Không bao giờ tấn công được Tướng đối phương, vì không ra khỏi được nửa bàn của mình. Có thể bỏ qua khi kiểm tra chiếu. |

## 6. Kết thúc ván

| Tình huống | Kết quả |
| --- | --- |
| Bên đến lượt **không còn nước hợp lệ**, dù đang bị chiếu (chiếu hết) hay không bị chiếu (bí nước) | Bên đó **thua**. **Khác cờ vua:** pat trong cờ vua là hòa. |
| Xin thua | Bên xin thua **thua** |
| Chiếu mãi (mục 7) | Bên chiếu mãi **thua** |
| Lặp nước, trường hợp khác (mục 7) | **Hòa** |
| Cả hai bên đều không còn quân tấn công (Xe, Mã, Pháo, Tốt) | **Hòa** ngay |
| 50 nước mỗi bên liên tiếp không có ăn quân | **Hòa**. Luật gốc chỉ xử hòa khi có người yêu cầu và trọng tài xác nhận; **app tự động xử hòa ở 100 ply.** |
| Thỏa thuận hòa | **Hòa**, cách làm giống cờ vua |
| Hết giờ (chỉ khi bật bấm giờ) | Xem [dong-ho.md](dong-ho.md) |

Thứ tự kiểm tra sau mỗi nước:
1. Bên sắp đi không còn nước hợp lệ: bên đó thua.
2. Lặp nước: xử theo mục 7.
3. Không còn quân tấn công: hòa.
4. 100 ply không ăn quân: hòa.

## 7. Luật lặp nước

### 7.1. Luật đầy đủ (Điều 23, Luật Cờ tướng Việt Nam 2025, tóm tắt)

1. Chiếu mãi: bên chiếu **thua**.
2. Dọa chiếu hết mãi, một chiếu một dọa hết, một chiếu một bắt (nhất chiếu nhất cách): nếu hai bên không đổi nước thì **hòa**.
3. Một quân đuổi bắt mãi một quân: bên đuổi **thua**, trừ khi quân bị đuổi là Tốt chưa qua sông. Hai quân trở lên cùng đuổi một quân cũng thua.
4. Một quân lần lượt đuổi hai quân trở lên: **hòa**.
5. Hai lần bắt một quân rồi bắt lại: coi như đuổi mãi, phải đổi nước nếu không sẽ thua.
6. Đuổi quân có căn thật (quân bị đuổi có quân khác bảo vệ thật sự): hòa. Đuổi quân có căn giả: bên đuổi thua. Mã hoặc Pháo đuổi mãi Xe dù Xe có căn: bên đuổi vẫn thua.
7. Đuổi quân đang bị ghim: vẫn tính là đuổi mãi.
8. Đuổi kèm đòi đổi quân: vẫn tính là đuổi mãi.
9. Tướng hoặc Tốt đuổi mãi: **hòa**.
10. Chặn, hiến quân, đòi đổi quân lặp đi lặp lại: được phép; nếu không đổi nước thì **hòa**.

### 7.2. Bản đơn giản hóa cho app

Lý do đơn giản hóa: luật đuổi mãi (các điểm 3 đến 8) cần phân tích căn thật hay căn giả, quân bị ghim, đổi quân... Phần này rất phức tạp, và ngay cả nhiều app thương mại cũng làm không chuẩn. App chỉ xử lý **chiếu mãi**; các trường hợp lặp nước còn lại đều xử **hòa**.

Cách cài đặt:
- Mỗi nửa nước lưu một bản ghi `{ key, gaveCheck }`. Trong đó `key` là vị trí quân trên bàn kèm bên đến lượt, còn `gaveCheck` cho biết nước vừa đi có chiếu Tướng đối phương hay không.
- Khi `key` hiện tại xuất hiện **lần thứ 3**, xét đoạn lịch sử từ lần xuất hiện đầu tiên đến hiện tại:
  - Nếu **chỉ một bên** có mọi nước đi trong đoạn đều là nước chiếu, thì bên đó **thua** vì chiếu mãi.
  - Mọi trường hợp còn lại (cả hai bên cùng chiếu mãi, chiếu xen kẽ với không chiếu, không bên nào chiếu) đều xử **hòa**.
- AI phải tránh nước đi khiến nó thua vì chiếu mãi. Khi tìm kiếm, nước đó được tính như một nước thua.
- Có thể bổ sung luật đuổi mãi trong phiên bản sau.

## 8. Ký hiệu nước đi (hiển thị biên bản ván cờ)

App dùng ký hiệu phổ biến ở Việt Nam, ví dụ `P2-5`, `M8.7`.

- **Số cột:** mỗi bên đánh số cột từ 1 đến 9, **từ phải sang trái theo góc nhìn của mình**.
  - Đỏ: `cột = 9 − x`.
  - Đen: `cột = x + 1`.
- **Cấu trúc:** `<Quân><cột đang đứng><dấu><số>`.
  - Quân đi thẳng (Tg, X, P, B):
    - `.` là **tấn**: tiến N bước.
    - `/` là **thoái**: lùi N bước.
    - `-` là **bình**: đi ngang sang cột M.
  - Quân đi chéo (S, T, M): dấu `.` hoặc `/`, theo sau là **số cột đích**.
- **Hai quân cùng loại trên cùng một cột:** thay số cột bằng `t` (quân đứng trước) hoặc `s` (quân đứng sau), ví dụ `Pt.1`. Với 3 Tốt trở lên trên cùng một cột thì dùng Bt, Btg, Bg, Bsg, Bs.
- **Viết tắt tên quân:** Tg (Tướng), S (Sĩ), T (Tượng), X (Xe), P (Pháo), M (Mã), B (Tốt).
- Ví dụ: `1. P2-5 M8.7` đọc là "Pháo 2 bình 5, Mã 8 tấn 7". Pháo đỏ ở `x = 7` sang `x = 4`; Mã đen ở `(7, 9)` nhảy tới `(6, 7)`.

## 9. Kiểm thử bộ sinh nước (perft)

Perft tính từ thế ban đầu. Đây là số tham chiếu được biết rộng rãi; engine của app cho kết quả khớp cả 4 độ sâu (test trong `tests/xiangqi.test.ts`).

| Độ sâu | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Số nút | 44 | 1 920 | 79 666 | 3 290 240 |

Ngoài perft cần có test riêng cho các trường hợp: cản mắt Tượng, cản chân Mã (cả chiều đi tới lẫn khi tính ngược lúc kiểm tra chiếu), Pháo ăn qua đúng 1 ngòi, Pháo không ăn khi có 0 hoặc 2 ngòi, lộ mặt Tướng, Tốt trước và sau khi qua sông, bí nước bị xử thua, chiếu mãi bị xử thua.

## 10. AI

- Luật và AI dùng chung một engine tự viết (`libs/engines/xiangqi/engine.ts`): bàn 90 ô, khóa Zobrist, kiểm bằng perft ở mục 9 và các test riêng trong `tests/xiangqi.test.ts`.
- Engine này cũng là engine của cờ úp: bật `Position.up` và thêm quân úp (bit `HIDDEN`). Xem [luat-co-up.md](luat-co-up.md) mục 8. Với cờ tướng thường, các nhánh cờ úp không chạy; perft và tốc độ (khoảng 1 triệu nút/giây trên máy tính) giữ nguyên.
- Giá trị quân: Xe 900, Pháo 450, Mã 400, Sĩ 200, Tượng 200, Tốt 100 (Tốt qua sông được cộng thêm khoảng 100, càng gần cung đối phương càng cao; Tốt xuống hàng cuối chỉ được cộng ít). Cộng điểm vị trí: Mã và Xe ưu tiên cột giữa, Pháo được cộng khi ở cột giữa và bị trừ khi vào tàn cuộc.
- Tìm kiếm: alpha-beta, sâu dần theo thời gian, quiescence, xếp nước ăn quân giá trị cao trước, killer và history, bị chiếu thì xét sâu thêm 1 nước. Lặp thế cờ trong lúc tìm: bên chiếu mãi tính là thua, còn lại tính là hòa; nhờ vậy máy tự tránh chiếu mãi.
- Độ khó:
  | Mức | Độ sâu | Thời gian tối đa | Nhiễu ngẫu nhiên |
  | --- | --- | --- | --- |
  | Dễ | 1 nước | 0,3 giây | ±150 điểm |
  | Trung bình | 3 nước | 0,8 giây | ±20 điểm |
  | Khó | không giới hạn | 1,5 giây | không |
- Nhận hòa: máy tìm nông để chấm thế cờ, đồng ý khi điểm của máy không quá +50 (nửa con Tốt).

## 11. Giao diện

- Chạm quân để chọn, các giao điểm đi được hiện chấm (giao điểm ăn quân hiện vòng tròn), chạm đích để đi.
- Tô sáng nước vừa đi, quân đang chọn, và Tướng đang bị chiếu (màu đỏ). Dưới dòng trạng thái hiện nước vừa đi theo ký hiệu ở mục 8, ví dụ "Nước vừa đi: Đỏ P2-5".
- Chơi với máy: bên của bạn nằm ở phía dưới bàn. Hai người: Đỏ ở dưới.
- Hai bên đổi màu quân sau mỗi ván, giống cờ caro và cờ vua. Đi lại: với máy thì lùi về lượt của bạn, hai người thì lùi 1 nửa nước.

## 12. Tên quân và chữ Hán

| Quân | Đỏ | Đen |
| --- | --- | --- |
| Tướng (Soái) | 帥 | 將 |
| Sĩ | 仕 | 士 |
| Tượng (Tịnh) | 相 | 象 |
| Xe (Xa) | 俥 | 車 |
| Pháo | 炮 | 砲 |
| Mã | 傌 | 馬 |
| Tốt (Binh) | 兵 | 卒 |

Giao diện có thể cho chọn kiểu quân: chữ Hán truyền thống hoặc chữ Việt.
