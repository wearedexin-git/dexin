import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Due pagine: il sito 3D (index) e la vecchia versione con i video (video), tenuta come archivio
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        video: resolve(__dirname, 'video.html'),
      },
    },
  },
});
