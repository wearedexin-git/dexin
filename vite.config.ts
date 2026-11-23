import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { renderPage } from './src/classico/render';

// Vista standard: scrive il testo già dentro classico.html (al build e in sviluppo),
// così Google e chi non ha JavaScript leggono la pagina completa.
function prerenderClassico(): Plugin {
  return {
    name: 'prerender-classico',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('classico.html')) return html;
        return html.replace('<div id="app"></div>', () => `<div id="app">${renderPage()}</div>`);
      },
    },
  };
}

// Due pagine: il sito 3D (index) e la vecchia versione con i video (video), tenuta come archivio
// base: il sito è pubblicato su GitHub Pages in https://wearedexin-git.github.io/dexin/
export default defineConfig({
  base: '/dexin/',
  plugins: [prerenderClassico()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        video: resolve(__dirname, 'video.html'),
        classico: resolve(__dirname, 'classico.html'),
      },
    },
  },
});
