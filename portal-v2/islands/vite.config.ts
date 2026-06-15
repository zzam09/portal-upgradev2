import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: path.resolve(import.meta.dirname, '../public/islands'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        'notification-badge': path.resolve(import.meta.dirname, 'src/entries/notification-badge.tsx'),
        'notifications-feed': path.resolve(import.meta.dirname, 'src/entries/notifications-feed.tsx'),
      },
      output: {
        format: 'es',
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name].js',
        assetFileNames: '[name].[ext]',
      },
    },
  },
});
