import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // 5173 belongs to the clients app — the backend's payment callback redirects
    // to it by fixed URL, so it cannot move. Both apps must be runnable at once.
    port: 5174,
    strictPort: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
  },
});
