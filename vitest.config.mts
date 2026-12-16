import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
    env: {
      NEXT_PUBLIC_API_URL: 'http://api.test/api/v1',
      NEXT_PUBLIC_SOCKET_URL: 'http://api.test',
      NEXT_PUBLIC_APP_NAME: 'Ascend Talent Admin',
      NEXT_PUBLIC_IDLE_TIMEOUT_MIN: '30',
    },
  },
});
