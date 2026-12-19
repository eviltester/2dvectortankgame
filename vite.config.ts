import { defineConfig } from 'vite-plus';

export default defineConfig({
  // The same build can run at the site root or in a GitHub Pages project directory.
  base: './',
  build: {
    license: { fileName: 'third-party-licenses.md' },
  },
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
