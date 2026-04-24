import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/__tests__/**/*.test.ts'],
    exclude: ['**/node_modules/**'],
    server: {
      deps: {
        // Prevent vitest from trying to parse React Native / Flow files
        external: ['react-native', 'expo-*', '@expo/*', 'react-native-*', '@react-native*'],
      },
    },
  },
  resolve: {
    alias: {
      '~/': path.resolve(__dirname, './'),
    },
  },
  ssr: {
    noExternal: ['@noble/secp256k1', '@noble/curves', '@noble/hashes', '@noble/ciphers'],
  },
});
