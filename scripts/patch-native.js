/**
 * patch-native.js
 *
 * Runs as an npm postinstall script to patch third-party native modules
 * before expo prebuild and Gradle run. Committed patches survive across
 * `npm install` runs on both local machines and EAS build workers.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const patches = [
  {
    // react-native-ble-advertiser@0.0.17 hardcodes:
    //   compileSdkVersion 28 (AGP 8.x requires compileSdk, no "Version" suffix)
    //   buildToolsVersion "28.0.3" (not installed on EAS; AGP 8.x ignores it anyway)
    //   targetSdkVersion 28  (below the minimum for current Play Store requirements)
    //   minSdkVersion 21     (below the project minimum of 24)
    file: path.join(ROOT, 'node_modules', 'react-native-ble-advertiser', 'android', 'build.gradle'),
    transform: (src) =>
      src
        // AGP 8.x: compileSdkVersion → compileSdk (no suffix)
        .replace(/compileSdkVersion\s+\d+/g, 'compileSdk 36')
        // buildToolsVersion is bundled with AGP 8.x — remove the stale hardcode
        .replace(/\s*buildToolsVersion\s+"[^"]+"/g, '')
        // targetSdkVersion → targetSdk
        .replace(/targetSdkVersion\s+\d+/g, 'targetSdk 35')  // keep 35, only compileSdk needs 36
        // minSdkVersion → minSdk; raise to project minimum
        .replace(/minSdkVersion\s+\d+/g, 'minSdk 24'),
  },
];

let patchedCount = 0;

for (const { file, transform } of patches) {
  if (!fs.existsSync(file)) {
    console.log(`[patch-native] SKIP (not found): ${path.relative(ROOT, file)}`);
    continue;
  }

  const original = fs.readFileSync(file, 'utf8');
  const patched = transform(original);

  if (patched === original) {
    console.log(`[patch-native] already up-to-date: ${path.relative(ROOT, file)}`);
  } else {
    fs.writeFileSync(file, patched, 'utf8');
    console.log(`[patch-native] patched: ${path.relative(ROOT, file)}`);
    patchedCount++;
  }
}

if (patchedCount > 0) {
  console.log(`[patch-native] ${patchedCount} file(s) patched.`);
}
