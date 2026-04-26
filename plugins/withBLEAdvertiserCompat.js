/**
 * withMeshSdkCompat.js  (formerly withBLEAdvertiserCompat.js)
 *
 * @offline-protocol/mesh-sdk sets `ios: null` in react-native.config.js, which
 * disables React Native auto-linking for iOS.  The podspec lives at:
 *   node_modules/@offline-protocol/mesh-sdk/ios/MeshSdk.podspec
 *
 * This plugin manually injects the `pod` line into the generated Podfile so that
 * `pod install` picks it up after `expo prebuild --clean`.
 *
 * Android auto-links normally — no fix needed there.
 */
const { withDangerousMod } = require('@expo/config-plugins');
const path = require('path');
const fs = require('fs');

/** @type {import('@expo/config-plugins').ConfigPlugin} */
module.exports = function withMeshSdkCompat(config) {
  // ── iOS: inject missing pod ──────────────────────────────────────────────
  config = withDangerousMod(config, [
    'ios',
    (mod) => {
      const podfilePath = path.join(mod.modRequest.platformProjectRoot, 'Podfile');
      let podfile = fs.readFileSync(podfilePath, 'utf8');
      const podLine =
        "  pod 'MeshSdk', :path => '../node_modules/@offline-protocol/mesh-sdk/ios'";
      if (!podfile.includes('MeshSdk')) {
        // Insert after `use_expo_modules!` which is always inside the target block.
        podfile = podfile.replace(
          /([ \t]+use_expo_modules!)/,
          `$1\n${podLine}`,
        );
        fs.writeFileSync(podfilePath, podfile);
      }
      return mod;
    },
  ]);

  return config;
};
