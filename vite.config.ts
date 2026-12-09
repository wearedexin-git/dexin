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

// Pagine: il sito 3D (index) e la vista standard (classico)
// base: il sito è pubblicato su GitHub Pages in https://wearedexin-git.github.io/dexin/
export default defineConfig({
  base: '/dexin/',
  plugins: [prerenderClassico()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        classico: resolve(__dirname, 'classico.html'),
      },
    },
  },
});
