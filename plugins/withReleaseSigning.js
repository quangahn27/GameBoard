// Config plugin: ký bản release bằng keystore trong credentials/.
// Chạy mỗi lần `expo prebuild`, nên android/ sinh lại (--clean) vẫn giữ cấu hình ký.
// Thông tin ký đọc từ credentials/keystore.properties (không đưa lên git).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// gameboard-release-signing';

const RELEASE_SIGNING = `
        release { ${MARKER}
            def releaseProps = rootProject.file('../credentials/keystore.properties')
            if (releaseProps.exists()) {
                def props = new Properties()
                releaseProps.withInputStream { props.load(it) }
                storeFile rootProject.file('../credentials/' + props['storeFile'])
                storePassword props['storePassword']
                keyAlias props['keyAlias']
                keyPassword props['keyPassword']
            }
        }`;

const DEBUG_BLOCK_END = `            keyPassword 'android'
        }`;

const RELEASE_USES_DEBUG = /(signed-apk-android\.\n\s*)signingConfig signingConfigs\.debug/;

const RELEASE_USES_RELEASE = `$1if (rootProject.file('../credentials/keystore.properties').exists()) {
                signingConfig signingConfigs.release
            } else {
                println("WARNING: credentials/keystore.properties not found, release build is signed with the DEBUG key")
                signingConfig signingConfigs.debug
            }`;

function applySigning(gradle) {
  if (gradle.includes(MARKER)) return gradle;
  if (!gradle.includes(DEBUG_BLOCK_END) || !RELEASE_USES_DEBUG.test(gradle)) {
    throw new Error('withReleaseSigning: build.gradle template changed, update plugins/withReleaseSigning.js');
  }
  return gradle
    .replace(DEBUG_BLOCK_END, DEBUG_BLOCK_END + RELEASE_SIGNING)
    .replace(RELEASE_USES_DEBUG, RELEASE_USES_RELEASE);
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = applySigning(cfg.modResults.contents);
    return cfg;
  });
};
