// Fails if any internal link, image or anchor in the built site points nowhere.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_PATH ?? '';
const files = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));
const bad = [];
const resolve = (path) => [path, `${path}.html`, join(path, 'index.html')]
  .map((p) => join('dist', p)).find((p) => existsSync(p) && statSync(p).isFile());

for (const file of files) {
  const html = readFileSync(join('dist', file), 'utf8');
  for (const [, , value] of html.matchAll(/\b(href|src|srcset)="([^"]+)"/g)) {
    for (const ref of value.split(',').map((s) => s.trim().split(' ')[0])) {
      if (!ref.startsWith(`${base}/`)) continue;
      const [path, anchor] = ref.slice(base.length + 1).split('#');
      const target = resolve(decodeURI(path.split('?')[0]));
      if (!target) bad.push(`${file}: ${ref}`);
      else if (anchor && !readFileSync(target, 'utf8').includes(`id="${anchor}"`)) bad.push(`${file}: missing #${anchor}`);
    }
  }
}
console.log(bad.length ? bad.join('\n') : `${files.length} pages, all internal links resolve`);
process.exit(bad.length ? 1 : 0);
