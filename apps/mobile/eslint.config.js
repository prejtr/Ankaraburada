const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  // eslint-plugin-react'ın otomatik sürüm algılaması ESLint 10 ile uyumsuz; sürümü açıkça veriyoruz.
  { settings: { react: { version: '19.3' } } },
  { ignores: ['dist/*', '.expo/*'] },
]);
