# Luật Ô ăn quan: đặc tả cho GameBoard

Ô ăn quan có nhiều luật địa phương. Dưới đây là bộ luật phổ biến nhất, chốt riêng cho app. Các điểm có nhiều cách chơi được ghi rõ ở mục 8.

## 1. Bàn chơi

```
        ┌────┬────┬────┬────┬────┐
  ╭─────┤ 11 │ 10 │  9 │  8 │  7 ├─────╮
  │  Q0 ├────┼────┼────┼────┼────┤ Q6  │
  ╰─────┤  1 │  2 │  3 │  4 │  5 ├─────╯
        └────┴────┴────┴────┴────┘
                 ↑ Người chơi A
```

- 10 **ô dân** xếp thành 2 hàng, mỗi hàng 5 ô. Hai đầu là 2 **ô quan** hình bán nguyệt.
- Tọa độ trong code: mảng vòng 12 ô theo **ngược chiều kim đồng hồ** khi nhìn từ phía A: `0` = quan trái, `1..5` = hàng của A (trái sang phải), `6` = quan phải, `7..11` = hàng của B (phải sang trái).
- A sở hữu ô `1..5`, B sở hữu ô `7..11`. Ô quan không thuộc về ai.

## 2. Thế ban đầu

- Mỗi ô dân có **5 dân** (sỏi nhỏ). Tổng cộng 50 dân.
- Mỗi ô quan có **1 quan** (viên lớn), không có dân.
- Giá trị khi tính điểm: **quan = 10 điểm, dân = 1 điểm**. Tổng điểm trên bàn là 70.
- Bên đi trước chọn ở màn hình thiết lập. Đổi bên đi trước sau mỗi ván, giống các game khác.

## 3. Một lượt đi

1. Chọn một **ô dân của mình còn quân**. Không được bốc ô quan.
2. Chọn **hướng rải**: sang trái hoặc sang phải (tức là thuận hay ngược chiều kim đồng hồ).
3. Bốc **toàn bộ** quân trong ô đó, rải lần lượt mỗi ô 1 viên theo hướng đã chọn, kể cả ô quan và ô của đối phương. Khi rải chỉ rải dân, quan không bao giờ bị bốc lên.
4. Rải hết viên cuối cùng, xét **ô kế tiếp** (gọi là ô `n`) theo cùng hướng:
   - **Ô `n` là ô dân và còn quân:** bốc hết ô `n`, rải tiếp như bước 3.
   - **Ô `n` là ô quan** (dù trống hay còn quân): **hết lượt**.
   - **Ô `n` trống:** xét ô sau nó (ô `n+1`):
     - Ô `n+1` có quân (dân hoặc quan): **ăn** hết quân trong ô `n+1`. Sau đó nếu ô `n+2` trống và ô `n+3` có quân thì ăn tiếp ô `n+3`, cứ thế (**ăn dây**). Gặp hai ô có quân liền nhau, hoặc hai ô trống liền nhau, thì dừng.
     - Ô `n+1` cũng trống: **hết lượt**.
5. Quân ăn được để vào kho riêng của người chơi, không quay lại bàn.

## 4. Hết dân phải rải lại

- Đầu lượt của một bên mà **5 ô dân của bên đó đều trống**, thì bên đó phải lấy **5 dân trong kho** của mình, rải vào mỗi ô 1 viên rồi mới đi tiếp.
- Kho có ít hơn 5 dân (quan không dùng để rải): **vay** đối phương cho đủ 5. Khi kết thúc ván, số dân đã vay bị trừ vào điểm của bên vay và trả lại (cộng) cho bên cho vay, nên tổng điểm hai bên không đổi.
- Cả hai bên đều không đủ để rải hoặc cho vay: ván kết thúc ngay (mục 5). Quân còn trong ô quan lúc đó không tính cho ai.

## 5. Kết thúc ván và tính điểm

- Ván kết thúc khi **cả hai ô quan đều đã bị ăn hết** (trống cả quan lẫn dân), theo câu "hết quan tàn dân, thu quân kéo về".
- Khi đó, dân còn trên hàng của bên nào thì cộng vào kho của bên đó.
- Điểm = 10 × số quan + số dân trong kho − số dân đã vay + số dân đã cho vay.
- Điểm cao hơn thì **thắng**, bằng nhau thì **hòa**.

| Tình huống | Kết quả |
| --- | --- |
| Hết hai quan, tính điểm | Bên nhiều điểm hơn **thắng**, bằng điểm **hòa** |
| Không bên nào rải lại được (mục 4) | Thu quân, tính điểm như trên |
| Ván dài 200 nước (mục 6) | Thu quân, tính điểm như trên. Quân còn trong ô quan (kể cả quan chưa bị ăn) không tính cho ai, giống trường hợp không bên nào đủ dân để rải lại |
| Xin thua | Bên xin thua **thua** |
| Thỏa thuận hòa | **Hòa** |
| Hết giờ | Bên hết giờ **thua**, không có ngoại lệ |

## 6. Giới hạn chống lặp vô hạn

- Một lượt rải **luôn tự dừng**: hướng rải cố định cả lượt, nên nếu không rải qua ô quan thì mỗi lần bốc đều đẩy quân về một phía (tổng vị trí các viên tăng dần), không lặp lại được; còn mỗi lần rải qua ô quan thì để lại ở đó một viên vĩnh viễn trong lượt, mà số quân có hạn. Đo thử (leo đồi trên thế 50 dân) được nhiều nhất 33 lần bốc trong một lượt.
- Engine vẫn giữ giới hạn **100 lần bốc mỗi lượt** làm chốt an toàn (thực tế không chạm tới). Chạm giới hạn thì hết lượt, quân để nguyên trên bàn.
- Giới hạn này gần như không bao giờ gặp trong ván thật, chỉ để engine không treo.
- **Ván dài 200 nước** (mỗi bên 100) mà chưa kết thúc thì thu quân, tính điểm như khi hết quan. Luật này app tự thêm: một bên đã thua chắc có thể vay dân rải lại mãi, hoặc ô quan cứ được rải thêm dân nên không bao giờ "hết quan", làm ván không có hồi kết.

## 7. Giao diện

- Bàn vẽ bằng code (khung gỗ, 10 ô vuông, 2 ô bán nguyệt). Dân và quan vẽ theo mẫu `assets/pieces/o-an-quan/` (`dan.svg`, `quan.svg`). Mỗi ô vẽ tối đa 12 viên dân và luôn hiện số đếm ở góc ô.
- Chạm ô dân của mình → ô được chọn, dải kho phía hàng đó đổi thành **2 nút mũi tên** ◀ ▶ → chạm mũi tên để rải theo hướng đó. Chạm lại ô đang chọn để bỏ chọn, chạm ô khác để đổi lựa chọn.
- **Hoạt ảnh rải quân:** đi từng bước, ô đang rải tới được tô sáng, kèm số quân còn trên tay. Mỗi bước tối đa 140 ms, cả nước tối đa khoảng 2 giây (nước dài thì chạy nhanh hơn). Chạm bàn để bỏ qua hoạt ảnh. Ô bị ăn tô màu của bên ăn. Trong lúc chạy hoạt ảnh (chưa ai đi tiếp được): máy chưa nghĩ, **đồng hồ của cả hai bên đứng yên**, các nút Gợi ý / Hòa / Xin thua bị khóa (Đi lại vẫn được, khi đang chạy nước của máy thì đi lại luôn), và nước cuối ván chạy xong hoạt ảnh mới báo kết quả.
- **Dải kho mỗi bên:** "quan + dân (+ số dân cho vay) (− số dân nợ) = điểm", tính theo đúng khung hoạt ảnh đang hiện (khoản vay chỉ hiện từ lúc rải lại).
- Kho của mỗi bên hiện ở cạnh hàng của bên đó: số quan, số dân, tổng điểm.
- Hai người chơi: B ngồi đối diện. Kho và chữ của B xoay 180°.
- Đi lại: với máy thì lùi về lượt của bạn, hai người thì lùi 1 lượt (lùi cả việc rải lại ở mục 4 nếu có).

## 8. Các điểm đã chốt

| Điểm | Đã chốt | Cách khác (không dùng) |
| --- | --- | --- |
| Giá trị quan | 10 dân | 5 dân |
| **Quan non** | **Không áp dụng**: ô quan có quân là ăn được ngay | Ô quan chỉ có quan mà dưới 5 dân thì chưa được ăn (rải tới đó coi như ô có quân, hết lượt) |
| Quan có bị rải đè dân | Có, rải qua ô quan bình thường | Bỏ qua ô quan khi rải |
| Hết dân mà không đủ để rải | Vay đối phương | Bên đó thua luôn |

## 9. AI

- Mỗi lượt có tối đa 10 nước (5 ô × 2 hướng), cây trò chơi nhỏ, nên dùng **alpha-beta** sâu dần theo thời gian, giống các game khác.
- Hàm đánh giá: chênh lệch điểm trong kho (quan × 10 + dân) + một phần nhỏ số dân còn trên hàng mình (giữ quân để không phải vay) − phạt nếu sắp phải rải lại (hàng của một bên hết dân thì tới lượt bên đó phải lấy 5 dân trong kho ra rải; bên tới lượt luôn đã rải lại trước khi đi, nên phạt bên vừa đi, tức cộng điểm cho bên tới lượt).
- Độ khó:
  | Mức | Độ sâu | Thời gian tối đa | Nhiễu |
  | --- | --- | --- | --- |
  | Dễ | 1 lượt | 0,3 giây | chọn ngẫu nhiên trong 3 nước tốt nhất |
  | Trung bình | 3 lượt | 0,8 giây | nhỏ |
  | Khó | không giới hạn | 1,5 giây | không |
- Nhận hòa: đồng ý khi máy không hơn quá 3 điểm.

## 10. Kiểm thử

- Rải đúng: ô cuối rơi vào quan thì hết lượt, ô kế tiếp có dân thì bốc tiếp.
- Ăn một ô, ăn dây 2 và 3 ô, ăn ô quan (có và không có dân kèm theo).
- Dừng khi gặp hai ô trống liền nhau.
- Rải vòng qua cả bàn (ô có trên 11 quân).
- Hết dân phải rải lại, vay, và trừ điểm vay khi kết thúc.
- Kết thúc ván khi hết hai quan, thu dân còn lại đúng bên.
- Tổng quân luôn bảo toàn: dân trên bàn + dân trong hai kho = 50, quan trên bàn + quan trong hai kho = 2, sau mọi nước đi trong 1 000 ván ngẫu nhiên.
- Khung hoạt ảnh ghi số nợ đúng lúc (trước khi vay chưa nợ).
- Ván đã xong: phân tích, đánh giá không lỗi; máy không chọn nước.
- Giới hạn 100 lần bốc không test được vì không thể chạm tới (mục 6).
