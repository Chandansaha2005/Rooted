import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localFontDir = path.resolve(__dirname, 'font');

/**
 * Dev-only middleware serving user-supplied local GATUR Black files
 * from `font/` WITHOUT copying, importing, or bundling them into `dist/`.
 * Public builds fall back cleanly to bundled open-source Archivo Black (OFL).
 */
function localDevGaturFontPlugin(): Plugin {
  const mimeTypes: Record<string, string> = {
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
  };

  return {
    name: 'rooted-local-dev-gatur-font',
    apply: 'serve',
    transformIndexHtml() {
      const hasWoff2 = fs.existsSync(path.join(localFontDir, 'Gatur-Black.woff2'));
      const hasWoff = fs.existsSync(path.join(localFontDir, 'Gatur-Black.woff'));
      if (!hasWoff2 && !hasWoff) return [];

      const sources = [
        hasWoff2 ? `url("/__local-fonts/Gatur-Black.woff2") format("woff2")` : null,
        hasWoff ? `url("/__local-fonts/Gatur-Black.woff") format("woff")` : null,
      ]
        .filter(Boolean)
        .join(', ');

      return [
        {
          tag: 'style',
          attrs: { 'data-local-dev-font': 'gatur-black' },
          children: `@font-face { font-family: "GATUR Black"; src: ${sources}; font-weight: 900; font-style: normal; font-display: swap; }`,
          injectTo: 'head',
        },
      ];
    },
    configureServer(server) {
      server.middlewares.use('/__local-fonts', (req, res) => {
        const cleanUrl = (req.url ?? '').split('?')[0];
        const filename = path.basename(cleanUrl);
        if (!/^Gatur-Black\.woff2?$/i.test(filename)) {
          res.statusCode = 404;
          res.end();
          return;
        }
        const filePath = path.join(localFontDir, filename);
        if (!fs.existsSync(filePath)) {
          res.statusCode = 404;
          res.end();
          return;
        }
        const ext = path.extname(filename).toLowerCase();
        res.setHeader('Content-Type', mimeTypes[ext] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(filePath).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localDevGaturFontPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('@react-three')) {
            return 'three';
          }
          if (
            id.includes('node_modules/dexie') ||
            id.includes('node_modules/zod') ||
            id.includes('node_modules/zustand')
          ) {
            return 'data';
          }
          return undefined;
        },
      },
    },
  },
});
