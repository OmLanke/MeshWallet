/**
 * Expo Config Plugin: withBLEAdvertiserCompat
 *
 * react-native-ble-advertiser v0.0.17 hardcodes `buildToolsVersion "28.0.3"` and
 * `compileSdkVersion 28` in its android/build.gradle. Modern EAS build environments
 * only ship build tools 33–35, so build tools 28.0.3 is not available and the Gradle
 * build fails. This plugin overrides both settings to 35 for all library subprojects
 * during `expo prebuild`.
 */
const { withProjectBuildGradle } = require('@expo/config-plugins');

const SUBPROJECTS_PATCH = `
// Patch applied by plugins/withBLEAdvertiserCompat.js
// react-native-ble-advertiser hardcodes compileSdkVersion 28 and buildToolsVersion
// "28.0.3", which are not available in EAS build environments. Override all library
// subprojects to use SDK 35 so the build succeeds.
subprojects {
  afterEvaluate {
    if (it.plugins.hasPlugin('com.android.library') || it.plugins.hasPlugin('com.android.application')) {
      it.android {
        compileSdkVersion 35
        buildToolsVersion "35.0.0"
      }
    }
  }
}
`;

/** @type {import('@expo/config-plugins').ConfigPlugin} */
module.exports = function withBLEAdvertiserCompat(config) {
  return withProjectBuildGradle(config, (mod) => {
    if (mod.modResults.language === 'groovy') {
      const contents = mod.modResults.contents;
      // Idempotent: only inject once
      if (!contents.includes('withBLEAdvertiserCompat')) {
        // Insert before the final apply plugin lines so the override is evaluated
        // after all library build.gradle files have been processed.
        mod.modResults.contents = contents.replace(
          /^apply plugin: "expo-root-project"/m,
          SUBPROJECTS_PATCH + 'apply plugin: "expo-root-project"'
        );
      }
    }
    return mod;
  });
};
