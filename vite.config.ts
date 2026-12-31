import { createHash } from 'node:crypto';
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

function offlineShell(): Plugin {
  return {
    name: 'rooted-offline',
    apply: 'build',
    writeBundle(options, bundle) {
      if (!options.dir) return;
      const files = ['/', '/manifest.webmanifest', '/rooted.svg', ...Object.keys(bundle)
        .filter(name => /\.(js|css|webp)$|-latin-\d+-normal-.*\.woff2$/.test(name))
        .map(name => '/' + name)];
      const worker = fs.readFileSync(path.join(__dirname, 'src/offline.js'), 'utf8');
      const hash = createHash('sha256').update(worker);
      for (const name of files) hash.update(fs.readFileSync(path.join(options.dir, name === '/' ? 'index.html' : name)));
      fs.writeFileSync(path.join(options.dir, 'sw.js'), worker
        .replace('__ROOTED_FILES__', JSON.stringify(files))
        .replace('__ROOTED_VERSION__', JSON.stringify(hash.digest('hex').slice(0, 16))));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localDevGaturFontPlugin(), offlineShell()],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three';
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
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
