import { defineConfig } from 'vitest/config';

// Tests run in Node by default. A test file that needs a DOM starts with
//   // @vitest-environment jsdom
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    environment: 'node',
    // The jsdom toolbar tests take about 6 s on GitHub's runners, past Vitest's 5 s default.
    testTimeout: 20_000,
  },
});
