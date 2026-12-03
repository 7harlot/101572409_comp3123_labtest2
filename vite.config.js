import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config for the weather app.
// `test` is read by Vitest so unit tests can render React components in a fake DOM.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './test/setup.js',
  },
});
