import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ['**/.playwright-mcp/**', '**/dist/**'],
    },
  },
});
