module.exports = function (api) {
  api.cache(true);
  let plugins = [];

  // react-native-reanimated/plugin removed — not using Reanimated

  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind', worklets: false, reanimated: false }], 'nativewind/babel'],

    plugins,
  };
};
