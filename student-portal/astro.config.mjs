export default {
  devToolbar: { enabled: false },
  vite: {
    cacheDir: process.env.NODE_ENV === 'production'
      ? 'node_modules/.vite-portal-build'
      : 'node_modules/.vite-portal-dev',
    optimizeDeps: { include: ['pdf-lib'] },
  },
}
