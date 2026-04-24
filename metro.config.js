const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Disable watchman to avoid permission errors on macOS
config.watchman = false;

module.exports = withNativeWind(config, { input: './global.css' });
