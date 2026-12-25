# Giao diện và cấu trúc mã

## 1. Phong cách

Kiểu "phòng chơi" tối, tham khảo các app cờ phổ biến (Chess.com, Lichess, app cờ tướng):

- Một bảng màu tối cố định (`THEME` trong `constants/theme.ts`), không đổi theo chế độ sáng / tối của máy. Nền than ấm `#161412`, thẻ `#221E1A`.
- Màu chính vàng đồng `#E8A93A`: nút chính, mục đang chọn, bên đang tới lượt. Màu nhấn đỏ son `#D9483B`: logo.
- Mỗi game có ảnh bìa riêng (`components/games/GameArt.tsx`): nền chuyển hai màu của game (`tint` trong `components/games/index.tsx`), lưới bàn cờ mờ và biểu tượng game. Ảnh bìa dùng ở thẻ game, thẻ "Chơi nhanh" và đầu màn hình thiết lập.
- Bàn cờ giữ chất liệu gỗ (`WoodPanel`, `BoardFrame`).
- Mọi màu, khoảng cách, bo góc và cỡ chữ lấy từ `constants/theme.ts` (`SPACE`, `RADIUS`, `FONT`, `TOUCH`, `cardShadow`). Component lấy màu qua `useTheme()`. Không viết số trực tiếp trong component, trừ chữ trắng đè lên ảnh bìa.
- Vùng chạm tối thiểu là 48dp (`TOUCH`).

## 2. Màn hình

| Đường dẫn | File | Nội dung |
| --- | --- | --- |
| `/` | `app/index.tsx` → `components/home/HomeScreen` | Logo và tên app; thẻ "Chơi nhanh" (game vừa chơi, mặc định cờ vua, với thiết lập đang chọn: "Chơi ngay" vào thẳng ván, "Thiết lập" mở màn thiết lập); hai nhóm game Cờ quốc tế, Trò chơi dân gian, mỗi nhóm là lưới thẻ 2 cột có ảnh bìa. |
| `/[game]` | `app/[game]/index.tsx` → `components/setup/SetupScreen` | Ảnh bìa game, rồi một bảng thiết lập: kiểu bàn (`modes`, nếu có), lựa chọn riêng của game (`choices`, ví dụ cờ lật: cách đặt quân, hiện / ẩn chấm), đối thủ, độ khó và quân cầm ván đầu (khi chơi với máy), bấm giờ (một hàng nút: Tắt, các mức có sẵn, Tùy chỉnh). Luật chơi thu gọn, bấm để mở. Nút "Bắt đầu" ghim ở đáy. |
| `/[game]/play` | `app/[game]/play.tsx` → `components/games/<id>/*Play` | Màn hình chơi, dựng bằng `PlayLayout`. Không vuốt để thoát: thoát ván phải qua nút quay lại, và app hỏi lại nếu ván đang chơi dở. |

Màn hình chơi (`components/match/PlayLayout.tsx`), từ trên xuống:

1. Thanh tiêu đề: nút quay lại, tên game, dòng phụ (đối thủ, số ván hòa) và nút tạm dừng (chỉ khi bấm giờ).
2. Thanh đối thủ (`PlayerBar`): biểu tượng quân, tên, "Tới lượt" / "Đang nghĩ…", số ván thắng, đồng hồ.
3. Dòng trạng thái (`StatusPill`). Khi ván kết thúc, dòng này đổi sang nền màu chính. Bên dưới là dòng phụ.
4. Bàn cờ trong khung gỗ, tự co theo chỗ trống. Khi tạm dừng, bàn được che lại.
5. Thanh của bạn (Người 1).
6. Hàng nút có biểu tượng: Đi lại, Gợi ý, Hòa, Xin thua. Khi ván kết thúc, hàng này còn Đi lại và Ván tiếp.

## 3. Cấu trúc thư mục

Cấu trúc theo app thật (theone_app): expo-router, alias `@/`, zustand. App không có server, nên không có `libs/api` và không lưu gì xuống máy.

```
app/                      Định tuyến (expo-router): _layout, index, [game]/index, [game]/play
components/
  ui/                     Component cơ bản: Button, Chip, Header, Icon, Screen, Segmented, WoodPanel
  home/                   Màn hình chính: HomeScreen, HomeHeader, QuickPlay, GameSection, GameCard
  setup/                  Thiết lập ván: SetupScreen, Field, ClockSetting, NumberField, RulesPanel
  match/                  Phần chung màn hình chơi: PlayLayout, PlayerBar, ClockFace, StatusPill,
                          BoardFrame, CountIcon, HintArrow
  games/<id>/             Bàn cờ (*Board), màn hình chơi (*Play), hình quân (pieceSvgs)
  games/index.tsx         id → biểu tượng, màu ảnh bìa và màn hình chơi
  games/GameArt.tsx       Ảnh bìa game
constants/
  theme.ts                Bảng màu (THEME), SPACE, RADIUS, FONT
  games.ts                Danh mục game (dữ liệu thuần): tên, nhóm, mặc định, lựa chọn, luật tóm tắt
hooks/                    useMatch (logic chung của ván), useTheme, useBackHandler, useFlipAnim
libs/
  engines/<id>/           Luật và AI từng game (thuần TypeScript, chạy được trong worklet và Node)
  match/                  clock.ts, session.ts: logic thuần của đồng hồ và phiên chơi
  aiWorker.ts             Chạy AI ở luồng riêng
store/settingsStore.ts    Thiết lập đang chọn của từng game và game vừa chơi, chỉ giữ trong bộ nhớ
types/index.ts            GameId, GameInfo, GameSettings, PlayProps
```

Quy ước:

- **File trong `libs/` dùng import tương đối có đuôi `.ts`, không dùng `@/`.** Test chạy các file này trực tiếp bằng Node (`node --experimental-strip-types`), và file worklet được kiểm bởi `tests/worklet-order.test.ts`.
- **Phần giao diện dùng `@/`.**
- **Thêm một game:**
  1. Viết engine trong `libs/engines/<id>/`.
  2. Viết `*Board` và `*Play` trong `components/games/<id>/`.
  3. Thêm một mục vào `constants/games.ts` và một mục vào `components/games/index.tsx` (biểu tượng, hai màu ảnh bìa, màn hình chơi).

  Màn hình thiết lập và menu tự có game mới.
