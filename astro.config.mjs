import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APP } from './app.config.mjs';

// To serve from a different address (for example a test copy in a subfolder), set SITE_URL and BASE_PATH.
const base = process.env.BASE_PATH ?? '';

/** Fills in the service worker's list of files to keep for offline use. Photographs are cached as they are viewed. */
const offline = {
  name: 'offline',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir), files = readdirSync(root, { recursive: true }).map((f) => f.replaceAll('\\', '/'));
      const keep = files.filter((f) => /\.(html|css|js|webmanifest)$/.test(f) && f !== 'sw.js' || /-latin-(wdth|wght|standard)-normal.*\.woff2$/.test(f) || /^(icons\/icon-192\.png|favicon\.svg|bma_fund_qr\.png)$/.test(f));
      const hash = createHash('sha256');
      keep.forEach((f) => hash.update(f).update(readFileSync(root + f)));
      const urls = keep.map((f) => `${base}/${f.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')}`);
      const sw = readFileSync(new URL('./src/offline/sw.js', import.meta.url), 'utf8').replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 10))).replace("'__FILES__'", JSON.stringify(urls)).replace("'__BASE__'", JSON.stringify(base));
      writeFileSync(root + 'sw.js', sw);
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || 'https://mccpas.github.io',
  base,
  build: { format: 'file' },
  // The minifier folds animation-timeline into the animation shorthand, which browsers reject.
  vite: { build: { cssMinify: false, target: 'es2019' } },
  integrations: [sitemap(), ...(APP ? [offline] : [])],
});
