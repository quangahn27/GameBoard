# Build GameBoard

Quy trình build lấy theo dự án mediusa-app, gồm các bước: `expo prebuild` để sinh thư mục `android/`, ký app bằng `signingConfigs.release`, rồi chạy `./gradlew assembleRelease`. GameBoard khác mediusa-app ở 3 điểm:

- Cấu hình ký được chèn vào bằng plugin `plugins/withReleaseSigning.js`. Vì vậy thư mục `android/` có thể sinh lại bất cứ lúc nào mà không mất cấu hình ký.
- Keystore và mật khẩu nằm trong thư mục `credentials/`. Thư mục này **không** đưa lên git.
- APK chỉ build cho kiến trúc `arm64-v8a`. Kiến trúc này chạy được cả trên máy ảo trên Mac chip M lẫn trên điện thoại thật đời mới, và giúp APK nhẹ hơn nhiều.

## Phiên bản

| | |
| --- | --- |
| Expo SDK | 58 (React Native 0.88.2, React 19.3) |
| Android | compileSdk 37, targetSdk 36, minSdk 24, NDK 27.1.12297006 |
| Công cụ | Node ≥ 22.13, Java 17, yarn |
| Package | `vn.gameboard` |

Thêm thư viện thì luôn dùng `npx expo install <tên-thư-viện>`, để phiên bản cài vào khớp với SDK.

## Lệnh thường dùng

| Lệnh | Việc làm |
| --- | --- |
| `yarn android` | Build bản debug và chạy trên máy ảo (Android Studio, máy ảo "Medium_Phone"). Cần mở máy ảo trước. |
| `yarn start` | Chỉ chạy Metro, dùng khi bản debug đã được cài sẵn. |
| `yarn native:android` | Sinh lại thư mục `android/` từ `app.json` và các plugin (có `--clean`). Chạy lệnh này sau khi sửa `app.json`, thêm plugin, hoặc thêm thư viện có mã native. |
| `yarn apk` | Build APK release đã ký, ra file `android/app/build/outputs/apk/release/app-release.apk`. |
| `yarn apk:install` | Cài APK release lên máy ảo đang chạy. Cũng có thể kéo thả file APK vào cửa sổ máy ảo. |
| `yarn typecheck` | Kiểm tra lỗi kiểu TypeScript. |
| `yarn test` | Chạy test luật và AI (thư mục `tests/`), bằng `node:test` có sẵn trong Node. |

## Ký app (keystore)

- File keystore: `credentials/gameboard-release.keystore`, kiểu PKCS12, alias `gameboard`.
- Thông tin ký nằm trong `credentials/keystore.properties`, gồm `storeFile`, `storePassword`, `keyAlias`, `keyPassword`.
- **Phải sao lưu thư mục `credentials/`.** Nếu mất keystore, bản APK mới sẽ không cài đè được lên app cũ. Khi đó buộc phải gỡ app cũ, và ván cờ đã lưu sẽ mất.
- Nếu thiếu `keystore.properties`, bản release vẫn build được nhưng sẽ ký bằng khóa debug, và Gradle in ra cảnh báo `WARNING`.

## Lên version

Sửa trong `app.json`:
- `expo.version`, ví dụ `1.0.0` lên `1.1.0`. Đây là tên phiên bản hiển thị.
- `expo.android.versionCode`: tăng thêm 1 mỗi lần build bản mới. Bản có versionCode thấp hơn thì không cài đè được lên bản đã cài.

Sau đó chạy `yarn native:android` rồi `yarn apk`.
