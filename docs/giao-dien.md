# Giao diện và cấu trúc mã

## 1. Phong cách

Kiểu "phòng chơi" tối, tham khảo các app cờ phổ biến (Chess.com, Lichess, app cờ tướng):

- Một bảng màu tối cố định (`THEME` trong `constants/theme.ts`), không đổi theo chế độ sáng / tối của máy. Nền than ấm `#161412`, thẻ `#221E1A`.
- Màu chính vàng đồng `#E8A93A`: nút chính, mục đang chọn, bên đang tới lượt. Màu nhấn đỏ son `#D9483B`: logo.
- Mỗi game có ảnh bìa riêng (`components/games/GameArt.tsx`): nền chuyển hai màu của game (`tint` trong `components/games/index.tsx`), lưới bàn cờ mờ và biểu tượng game. Ảnh bìa dùng ở thẻ game, thẻ "Chơi nhanh" và đầu màn hình thiết lập.
- Bàn cờ giữ chất liệu gỗ (`WoodPanel`, `BoardFrame`).
- Mọi màu, khoảng cách, bo góc và cỡ chữ lấy từ `constants/theme.ts` (`SPACE`, `RADIUS`, `FONT`, `TOUCH`, `cardShadow`). Component lấy màu qua `useTheme()`. Không viết số trực tiếp trong component, trừ chữ trắng đè lên ảnh bìa.
- Vùng chạm tối thiểu là 48dp (`TOUCH`). Riêng ô bàn cờ và hàng 9 phím số của Sudoku hẹp hơn vì phải vừa bề ngang.
- Chữ đè lên ảnh bìa phải có lớp tối lót dưới (`scrim` của `GameArt`) để đủ tương phản 4.5:1 ở mọi màu bìa.
- Hỏi lại người chơi bằng `showDialog` (`store/dialogStore.ts`), không dùng `Alert` của hệ điều hành. Hành động làm mất ván dùng `kind: 'destructive'` (nút nền đỏ).
- Hoạt ảnh trang trí bỏ qua khi máy bật "Xóa ảnh động" (`reduceMotion()` trong `hooks/useReduceMotion.ts`; `useFlipAnim` đã tự xét).
- Bố cục phải chịu được cỡ chữ hệ thống tới 2 lần và màn hình 360×640dp. Nội dung cuộn rộng tối đa `CONTENT_MAX`, để máy bảng không kéo giãn.
- Hình quân vẽ bằng `SvgXml` phải có `key` theo loại quân. Không có thì ô vừa đổi quân dùng lại hình cũ và nét bị dính màu cũ (Hậu trắng ăn Mã đen từng hiện thành Hậu đen).
- Skill `ui-ux-pro-max` (`.claude/skills/`) dùng để soát lỗi giao diện. Bảng màu và phong cách theo tài liệu này, không theo gợi ý của skill.

## 2. Màn hình

| Đường dẫn | File | Nội dung |
| --- | --- | --- |
| `/` | `app/index.tsx` → `components/home/HomeScreen` | Logo và tên app; nút mở thống kê; thẻ "Chơi nhanh" (game vừa chơi, mặc định cờ vua, với thiết lập đang chọn: "Chơi ngay" vào thẳng ván, "Thiết lập" mở màn thiết lập); thẻ "Thử thách hôm nay" (hai đề của ngày, chuỗi ngày); ba nhóm game Cờ quốc tế, Trò chơi dân gian, Giải đố, mỗi nhóm là lưới ô có ảnh bìa, mỗi hàng 2 hoặc 3 ô và không hàng nào hở (`libs/gridRows.ts`). Game giải đố còn ván dở có nhãn "Đang dở". Game vừa chơi là game giải đố còn ván dở thì nút chính là "Chơi tiếp". |
| `/[game]` | `app/[game]/index.tsx` → `components/setup/SetupScreen` | Ảnh bìa game, rồi một bảng thiết lập: kiểu bàn (`modes`, nếu có), lựa chọn riêng của game (`choices`, ví dụ cờ lật: cách đặt quân, hiện / ẩn chấm), đối thủ, độ khó và quân cầm ván đầu (khi chơi với máy), bấm giờ (các nút: Tắt, các mức có sẵn, Tùy chỉnh). Luật chơi thu gọn, bấm để mở. Nút "Bắt đầu" ghim ở đáy. Game một người không có đối thủ, quân cầm, bấm giờ mà có kỷ lục và công tắc rung; còn ván dở thì hai nút "Chơi tiếp" / "Ván mới". |
| `/[game]/play` | `app/[game]/play.tsx` → `components/games/<id>/*Play` | Màn hình chơi. Game hai bên dựng bằng `PlayLayout`: không vuốt để thoát, thoát ván phải qua nút quay lại, và app hỏi lại nếu ván đang chơi dở. Game một người dựng bằng `SoloLayout`: thoát không hỏi, vì ván đã được lưu. Thêm `?daily=1` thì chơi đề thử thách hôm nay (Sudoku, dò mìn). |
| `/stats` | `app/stats.tsx` → `components/stats/StatsScreen` | Thống kê: chuỗi ngày thử thách, số liệu từng mức của mỗi game giải đố (docs/giai-do.md mục 2.2). Game chưa có ván nào thì có nút vào chơi. |

Màn hình chơi của game hai bên (`components/match/PlayLayout.tsx`), từ trên xuống:

1. Thanh tiêu đề: nút quay lại, tên game, dòng phụ (đối thủ và mức của máy, số ván hòa nếu có) và nút tạm dừng (chỉ khi bấm giờ).
2. Thanh đối thủ (`PlayerBar`): biểu tượng quân, tên, "Tới lượt" / "Đang nghĩ…", số ván thắng (kèm hình cúp), đồng hồ.
3. Dòng trạng thái (`StatusPill`). Khi ván kết thúc, dòng này đổi sang nền màu chính. Bên dưới là dòng phụ.
4. Bàn cờ trong khung gỗ, tự co theo chỗ trống. Khi tạm dừng, bàn được che lại.
5. Thanh của bạn (Người 1).
6. Hàng nút có biểu tượng: Đi lại, Gợi ý, Hòa, Xin thua. Khi ván kết thúc, hàng này còn Đi lại và Ván tiếp.

Màn hình chơi của game một người (`components/solo/SoloLayout.tsx`): thanh tiêu đề, hàng thông số (điểm hoặc thời gian, kỷ lục), dòng ghi chú (Sudoku dành sẵn chỗ hai dòng để bàn không xê dịch khi hiện gợi ý dài), bàn trong khung gỗ, hàng phím số nếu có (`pad`), hàng nút. 2048 thắng hoặc hết ván thì hiện lớp phủ trên bàn (`BoardCover`); dò mìn và Sudoku thì ghi kết quả ở dòng ghi chú để còn xem lại bàn. Tạm dừng thì che bàn (`PauseCover`).

## 3. Cấu trúc thư mục

Cấu trúc theo app thật (theone_app): expo-router, alias `@/`, zustand. App không có server, nên không có `libs/api`. Chỉ game giải đố lưu ván dở và kỷ lục xuống máy ([giai-do.md](giai-do.md)); các game cờ không lưu gì.

```
app/                      Định tuyến (expo-router): _layout, index, [game]/index, [game]/play
components/
  ui/                     Component cơ bản: Button, Chip, DialogHost, Header, Icon, Pause, Screen,
                          Segmented, ToggleRow, WoodPanel
  home/                   Màn hình chính: HomeScreen, HomeHeader, QuickPlay, GameSection, GameCard
  setup/                  Thiết lập ván: SetupScreen, Field, ClockSetting, NumberField, RulesPanel
  match/                  Phần chung màn hình chơi: PlayLayout, PlayerBar, ClockFace, StatusPill,
                          BoardFrame, CountIcon, HintArrow
  solo/                   Phần chung màn hình chơi game một người: SoloLayout, BoardCover
  stats/                  Màn hình thống kê
  games/<id>/             Bàn cờ (*Board), màn hình chơi (*Play), hình quân (pieceSvgs)
  games/index.tsx         id → biểu tượng, màu ảnh bìa và màn hình chơi
  games/GameArt.tsx       Ảnh bìa game
constants/
  theme.ts                Bảng màu (THEME), SPACE, RADIUS, FONT
  games.ts                Danh mục game (dữ liệu thuần): tên, nhóm, mặc định, lựa chọn, luật tóm tắt
hooks/                    useMatch (logic chung của ván hai bên), useSoloInfo (ván dở, kỷ lục),
                          useDaily (thử thách hôm nay), useSoloClock (đồng hồ đếm lên), useTheme, useBackHandler, useFlipAnim,
                          useReduceMotion
libs/
  engines/<id>/           Luật và AI từng game (thuần TypeScript, chạy được trong worklet và Node)
  match/                  clock.ts, session.ts: logic thuần của đồng hồ và phiên chơi
  storage/                Lưu ván dở và kết quả của game giải đố (expo-sqlite)
  rng.ts, format.ts       Bộ sinh ngẫu nhiên có hạt; định dạng số, thời gian
  daily.ts                Đề theo ngày và chuỗi ngày
  gridRows.ts             Xếp lưới game ở trang chủ
  aiWorker.ts             Chạy AI ở luồng riêng
store/settingsStore.ts    Thiết lập đang chọn của từng game và game vừa chơi, chỉ giữ trong bộ nhớ
store/dialogStore.ts      Hộp thoại đang mở (showDialog)
store/prefsStore.ts       Bật / tắt rung của game giải đố, nhớ cả khi tắt app
types/index.ts            GameId, GameInfo, GameSettings, PlayProps
```

Quy ước:

- **File trong `libs/` dùng import tương đối có đuôi `.ts`, không dùng `@/`.** Test chạy các file này trực tiếp bằng Node (`node --experimental-strip-types`), và file worklet được kiểm bởi `tests/worklet-order.test.ts`.
- **Phần giao diện dùng `@/`.**
- **Thêm một game:**
  1. Viết engine trong `libs/engines/<id>/`.
  2. Viết `*Board` và `*Play` trong `components/games/<id>/`.
  3. Thêm một mục vào `constants/games.ts` (`kind: 'match'` hoặc `'solo'`) và một mục vào `components/games/index.tsx` (biểu tượng, hai màu ảnh bìa, màn hình chơi).

  Màn hình thiết lập và menu tự có game mới.
