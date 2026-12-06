import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // relative paths so the build works under andrewmacheret.com/projects/i5/
  base: './',
  build: {
    rollupOptions: {
      // The log page is its own page at /projects/i5/log
      input: { main: 'index.html', log: 'log/index.html' },
    },
  },
  test: {
    include: ['test/**/*.test.{ts,tsx}'],
  },
});
