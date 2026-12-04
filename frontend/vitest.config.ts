import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      include: ['src/lib/**/*.{ts,tsx}', 'src/store/**/*.ts'],
      exclude: ['**/*.test.*'],
      thresholds: {
        // Línea base actual; subir gradualmente con nuevas pruebas.
        lines: 6,
        statements: 6,
        functions: 6,
        branches: 3,
      },
    },
  },
});
