# Giao diện và cấu trúc mã

## 1. Phong cách

- Sáng, hiện đại: nền kem nhạt `#F6F4F1`, thẻ trắng bo góc 16, bóng đổ nhẹ.
- Một màu chính là đỏ son `#B3312A`. Màu này dùng cho nút chính, mục đang chọn và bên đang tới lượt.
- Bàn cờ và biểu tượng game giữ chất liệu gỗ (`WoodPanel`, `BoardFrame`).
- Bản tối theo cài đặt hệ thống (`hooks/useTheme.ts`).
- Mọi màu, khoảng cách, bo góc và cỡ chữ lấy từ `constants/theme.ts` (`SPACE`, `RADIUS`, `FONT`, `TOUCH`, `cardShadow`). Không viết số trực tiếp trong component.
- Vùng chạm tối thiểu là 48dp (`TOUCH`).

## 2. Màn hình

| Đường dẫn | File | Nội dung |
| --- | --- | --- |
| `/` | `app/index.tsx` → `components/home/HomeScreen` | Tên app và hai nhóm game: Cờ quốc tế, Trò chơi dân gian. Mỗi nhóm là lưới thẻ 2 cột. |
| `/[game]` | `app/[game]/index.tsx` → `components/setup/SetupScreen` | Thiết lập ván gồm các thẻ: kiểu bàn (nếu có), đối thủ, máy (độ khó, quân cầm ván đầu), bấm giờ, luật chơi. Nút "Bắt đầu" ghim ở đáy. |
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
  ui/                     Component cơ bản: Button, Card, Chip, Header, Icon, Screen, Segmented, WoodPanel
  home/                   Màn hình chính: HomeScreen, HomeHeader, GameSection, GameCard
  setup/                  Thiết lập ván: SetupScreen, OpponentPicker, ClockSetting, NumberField
  match/                  Phần chung màn hình chơi: PlayLayout, PlayerBar, ClockFace, StatusPill,
                          BoardFrame, CountIcon, HintArrow
  games/<id>/             Bàn cờ (*Board), màn hình chơi (*Play), hình quân (pieceSvgs)
  games/index.tsx         id → biểu tượng và màn hình chơi
constants/
  theme.ts                Màu sáng/tối, SPACE, RADIUS, FONT
  games.ts                Danh mục game (dữ liệu thuần): tên, nhóm, mặc định, lựa chọn, luật tóm tắt
hooks/                    useMatch (logic chung của ván), useTheme, useBackHandler, useFlipAnim
libs/
  engines/<id>/           Luật và AI từng game (thuần TypeScript, chạy được trong worklet và Node)
  match/                  clock.ts, session.ts: logic thuần của đồng hồ và phiên chơi
  aiWorker.ts             Chạy AI ở luồng riêng
store/settingsStore.ts    Thiết lập đang chọn của từng game, chỉ giữ trong bộ nhớ
types/index.ts            GameId, GameInfo, GameSettings, PlayProps
```

Quy ước:

- **File trong `libs/` dùng import tương đối có đuôi `.ts`, không dùng `@/`.** Test chạy các file này trực tiếp bằng Node (`node --experimental-strip-types`), và file worklet được kiểm bởi `tests/worklet-order.test.ts`.
- **Phần giao diện dùng `@/`.**
- **Thêm một game:**
  1. Viết engine trong `libs/engines/<id>/`.
  2. Viết `*Board` và `*Play` trong `components/games/<id>/`.
  3. Thêm một mục vào `constants/games.ts` và một mục vào `components/games/index.tsx`.

  Màn hình thiết lập và menu tự có game mới.
