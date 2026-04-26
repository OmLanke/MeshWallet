/**
 * Expo Config Plugin: withBLEAdvertiserCompat
 *
 * Android: react-native-ble-advertiser v0.0.17 hardcodes `buildToolsVersion "28.0.3"` and
 * `compileSdkVersion 28` in its android/build.gradle. Modern EAS build environments
 * only ship build tools 33–35, so build tools 28.0.3 is not available and the Gradle
 * build fails. This plugin overrides both settings to 35 for all library subprojects
 * during `expo prebuild`.
 *
 * iOS: react-native-ble-advertiser does NOT ship a podspec at the package root and its
 * react-native.config.js lists no iOS platform entry, so React Native auto-linking
 * never adds it to the Podfile. The podspec lives at
 *   node_modules/react-native-ble-advertiser/ios/react-native-ble-advertiser.podspec
 * This plugin manually injects the `pod` line so `pod install` picks it up.
 */
const { withProjectBuildGradle, withDangerousMod } = require('@expo/config-plugins');
const path = require('path');
const fs = require('fs');

const SUBPROJECTS_PATCH = `
// Patch applied by plugins/withBLEAdvertiserCompat.js
// react-native-ble-advertiser hardcodes compileSdkVersion 28 (old syntax, rejected
// by AGP 8.x) and buildToolsVersion "28.0.3" (not installed on EAS).
// Override all library subprojects using the modern AGP 8.x DSL.
subprojects {
  afterEvaluate {
    if (it.plugins.hasPlugin('com.android.library') || it.plugins.hasPlugin('com.android.application')) {
      it.android {
        compileSdk 36
      }
    }
  }
}
`;

/** @type {import('@expo/config-plugins').ConfigPlugin} */
module.exports = function withBLEAdvertiserCompat(config) {
  // ── Android: fix compileSdk / buildTools version mismatch ───────────────
  config = withProjectBuildGradle(config, (mod) => {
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

  // ── iOS: inject missing pod (podspec lives in ios/ subdir, not at root) ──
  config = withDangerousMod(config, [
    'ios',
    (mod) => {
        const podfilePath = path.join(mod.modRequest.platformProjectRoot, 'Podfile');
        let podfile = fs.readFileSync(podfilePath, 'utf8');
        const podLine =
          "  pod 'react-native-ble-advertiser', :path => '../node_modules/react-native-ble-advertiser/ios'";
        if (!podfile.includes('react-native-ble-advertiser')) {
          // Insert just before `use_native_modules!` so it lands inside the target block.
          podfile = podfile.replace(
            /(\s+use_native_modules!)/,
            `\n${podLine}\n$1`,
          );
          fs.writeFileSync(podfilePath, podfile);
        }
        return mod;
      },
    ],
  );

  return config;
};
