// Config plugin: app chỉ có một bảng màu tối (constants/theme.ts), nên theme native cũng luôn tối, không theo
// chế độ sáng / tối của máy. Thanh trạng thái và thanh điều hướng trong suốt, chữ / biểu tượng màu sáng, và
// không phủ lớp tương phản sáng lên thanh điều hướng 3 nút (nền tối của app hiện ra phía sau).
// Chạy mỗi lần `expo prebuild`, nên android/ sinh lại (--clean) vẫn giữ cấu hình.
const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

const ITEMS = {
  'android:windowLightStatusBar': 'false',
  'android:windowLightNavigationBar': 'false',
  'android:enforceNavigationBarContrast': 'false',
  'android:enforceStatusBarContrast': 'false',
};

module.exports = function withDarkSystemBars(config) {
  return withAndroidStyles(config, (cfg) => {
    const style = AndroidConfig.Styles.getAppThemeGroup();
    let xml = cfg.modResults;
    const theme = xml.resources.style.find((s) => s.$.name === style.name);
    if (theme) theme.$.parent = 'Theme.AppCompat.NoActionBar';
    for (const [name, value] of Object.entries(ITEMS)) {
      xml = AndroidConfig.Styles.assignStylesValue(xml, {
        add: true,
        parent: style,
        name,
        value,
        ...(name.startsWith('android:enforce') ? { targetApi: '29' } : {}),
      });
    }
    cfg.modResults = xml;
    return cfg;
  });
};
