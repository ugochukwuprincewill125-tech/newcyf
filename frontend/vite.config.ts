import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    // Allow shared dev tunnels (VS Code devtunnels, ngrok, cloudflare, localtunnel).
    allowedHosts: ['.devtunnels.ms', '.ngrok-free.app', '.ngrok-free.dev', '.trycloudflare.com', '.loca.lt'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
