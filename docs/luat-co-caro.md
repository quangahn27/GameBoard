# Luật cờ caro (X O): đặc tả cho GameBoard

Caro không có một bộ luật chuẩn chung như cờ vua hay cờ tướng. Luật dưới đây là bộ luật đã chốt riêng cho app.

## 1. Hai chế độ

| | Caro 15×15 | X O 3×3 |
| --- | --- | --- |
| Bàn cờ | 15×15 ô | 3×3 ô |
| Số quân liên tiếp để thắng (K) | 5 | 3 |
| Luật chặn hai đầu | **Có** (mục 3) | Không áp dụng |
| Dãy dài hơn K quân | Tính thắng | Không thể xảy ra |
| Hòa | Kín bàn mà chưa ai thắng | Kín bàn mà chưa ai thắng |

Cả hai chế độ dùng chung một bộ code. Chỉ khác nhau ở 3 tham số: `size` (kích thước bàn), `winLength` (số quân để thắng) và `blockedEndsRule` (có áp dụng luật chặn hai đầu hay không).

## 2. Cách chơi

- Quân cờ đặt vào **ô**, không đặt lên giao điểm như cờ tướng.
- **X luôn đi trước**, O đi sau. Mỗi lượt đặt đúng 1 quân vào 1 ô trống bất kỳ. Quân đã đặt thì không di chuyển và không bị ăn.
- **Đổi bên đi trước sau mỗi ván:**
  - Ván đầu tiên: người chơi chọn cầm X hoặc O. Mặc định người chơi (hoặc người chơi 1) cầm X.
  - Các ván tiếp theo trong cùng phiên chơi: hai bên đổi X và O cho nhau. Như vậy lượt đi trước luân phiên giữa hai bên.
- Không áp dụng luật Renju (cấm bên đi trước tạo thế 3-3, 4-4, hoặc dãy dài quá 5).

## 3. Điều kiện thắng

Sau mỗi nước đi, chỉ cần xét các dãy **đi qua quân vừa đặt**, theo 4 hướng: ngang, dọc, chéo xuôi, chéo ngược. Với mỗi hướng:

1. Đếm **dãy liên tiếp dài nhất** gồm các quân cùng màu đi qua quân vừa đặt. Gọi độ dài dãy là `n`.
2. Nếu `n < K` thì hướng này không thắng.
3. Nếu `n ≥ K`, xét **2 ô nằm ngay sát hai đầu dãy**:
   - Một đầu **bị chặn** khi ô sát đầu đó nằm trong bàn và đang có **quân của đối phương**.
   - **Mép bàn không tính là bị chặn.** Ô trống cũng không tính là bị chặn.
   - Luật chặn hai đầu đang bật **và cả hai đầu đều bị chặn**: hướng này **không** thắng.
   - Các trường hợp còn lại: **thắng**.
4. Chỉ cần một trong 4 hướng thắng là ván kết thúc. Giao diện tô sáng dãy thắng.

Ví dụ ở chế độ 15×15 (`|` là mép bàn, `.` là ô trống):

| Dãy | Kết quả | Lý do |
| --- | --- | --- |
| `. X X X X X .` | Thắng | Không bị chặn đầu nào |
| `O X X X X X .` | Thắng | Chỉ bị chặn một đầu |
| `O X X X X X O` | **Không** thắng | Bị chặn cả hai đầu |
| `\|X X X X X O` | Thắng | Mép bàn không tính là chặn |
| `O X X X X X X .` | Thắng | Dãy 6 quân vẫn tính thắng |
| `O X X X X X X O` | **Không** thắng | Dãy 6 quân nhưng bị chặn cả hai đầu |
| `X X X X . X` | Chưa thắng | Có ô trống chen giữa, dãy liên tiếp chỉ có 4 quân |

Một dãy đủ 5 quân nhưng bị chặn cả hai đầu thì không bao giờ thắng được nữa, vì không thể kéo dài thêm. Ván cờ vẫn tiếp tục bình thường.

## 4. Kết thúc ván

| Tình huống | Kết quả |
| --- | --- |
| Có dãy thắng (mục 3) | Bên vừa đi **thắng** |
| Bàn kín mà không ai thắng | **Hòa** |
| Xin thua | Bên xin thua **thua** |
| Thỏa thuận hòa | **Hòa**, cách làm giống cờ vua |
| Hết giờ (chỉ khi bật bấm giờ) | Bên hết giờ **thua** (xem [dong-ho.md](dong-ho.md)) |

## 5. Giao diện

- Đánh dấu nước vừa đi. Khi ván kết thúc thì tô sáng dãy thắng.
- Ở bàn 15×15, mỗi ô trên điện thoại chỉ khoảng 23–25 dp, nên dễ bấm nhầm. Sẽ thử trên máy ảo trước, rồi mới quyết định có cần chế độ "chạm lần một để đặt thử, chạm lần hai để xác nhận" hay không.
- Có nút đi lại (undo) giống các game khác. Ở chế độ chơi với máy, bấm đi lại sẽ lùi 2 nước: nước của máy và nước của mình.

## 6. AI

- **3×3:** tìm kiếm minimax hết toàn bộ cây nước đi. Ở mức Khó, máy chơi hoàn hảo và không bao giờ thua. Ở mức Dễ và Trung bình, máy thỉnh thoảng chọn nước ngẫu nhiên.
- **15×15:**
  - Chỉ xét các ô trống cách những quân đã có trên bàn tối đa 2 ô.
  - Chấm điểm từng ô theo các thế mà nước đi đó tạo ra trên 4 hướng: 5 quân, 4 mở, 4 bị chặn một đầu, 3 mở, 3 bị chặn, 2... cộng thêm điểm cho thế kép (hai đường bốn, bốn + ba mở, hai đường ba mở). Điểm của ô = điểm tấn công + 0,85 × điểm phòng thủ (điểm nếu đối phương đặt vào đó). Hàm chấm điểm **tuân theo luật chặn hai đầu**: dãy bị chặn cả hai đầu thì không có giá trị.
  - Thứ tự ưu tiên của máy: nếu đi một nước là thắng thì đi ngay. Nếu đối phương sắp thắng thì chặn. Còn lại thì theo độ khó:
    - **Dễ:** chọn ngẫu nhiên trong 4 nước điểm cao nhất (coi nhẹ phòng thủ), và có 25% khả năng bỏ sót nước chặn.
    - **Trung bình:** chọn nước điểm cao nhất.
    - **Khó:** tìm chuỗi đánh bốn liên tục dẫn tới thắng (VCF) và đi theo nếu có. Nếu không có thì xét 10 nước điểm cao nhất, bỏ các nước để đối phương có chuỗi VCF, ưu tiên nước không để đối phương có thế kép. Khi tìm VCF, đối phương được phòng thủ bằng cả cách chặn ở đầu dãy (để dãy bị chặn hai đầu), không chỉ đặt vào ô thắng.
  - Tự đấu 20 ván (đổi bên mỗi ván): Khó thắng Trung bình 7, thua 4, hòa 9. Trung bình thắng Dễ 9/10. Thời gian nghĩ tối đa khoảng 0,2 giây mỗi nước trên máy tính.

## 7. Kiểm thử

- Viết test cho tất cả ví dụ ở mục 3, theo cả 4 hướng, ở giữa bàn, sát mép bàn và ở góc bàn.
- 3×3: kiểm tra đủ 8 đường thắng (3 hàng ngang, 3 cột dọc, 2 đường chéo), và trường hợp kín bàn thì hòa.
- 3×3: tổng số ván có thể xảy ra (mỗi ván kết thúc khi có người thắng hoặc kín bàn) là **255 168**. Đây là phép thử tương tự perft ở cờ vua.
- 3×3: minimax từ bàn trống phải ra kết quả **hòa**, vì đây là kết quả đã biết của tic-tac-toe khi hai bên đều chơi hoàn hảo.
