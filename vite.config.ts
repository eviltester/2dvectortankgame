import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    ignorePatterns: ['dist/**', 'node_modules/**'],
    rules: {
      'no-console': ['warn', { allow: ['error', 'warn'] }],
    },
  },
  fmt: {
    ignorePatterns: ['dist/**', 'node_modules/**'],
    singleQuote: true,
    semi: true,
  },
  test: {
    include: ['src/__tests__/**/*.test.js'],
    coverage: {
      reporter: ['text', 'html'],
    },
  },
});
