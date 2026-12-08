import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local dev replaces the Nginx gateway: /api/* is proxied to the services.
// The "/api/auth" prefix is stripped, so /api/auth/health -> http://localhost:4001/health
const proxyTo = (port) => ({
  target: `http://localhost:${port}`,
  changeOrigin: true,
  rewrite: (path) => path.replace(/^\/api\/[^/]+/, ''),
});

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': proxyTo(4001),
      '/api/restaurants': proxyTo(4002),
      '/api/menus': proxyTo(4003),
      // SSE: no timeout, and the stream is passed through unbuffered.
      '/api/events': {
        ...proxyTo(4004),
        rewrite: (path) => path.replace(/^\/api\/events/, '/events'), // /api/events/REST001 -> /events/REST001
        timeout: 0,
        proxyTimeout: 0,
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes) => {
            proxyRes.headers['cache-control'] = 'no-cache';
            proxyRes.headers['x-accel-buffering'] = 'no';
          });
        },
      },
    },
  },
});
