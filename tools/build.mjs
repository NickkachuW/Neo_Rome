// Joins the source files back into the single page that gets published: dist/index.html
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'),
  src = join(root, 'src');
const rd = p => readFileSync(join(src, p), 'utf8');
const order = rd('js/ORDER').split('\n').filter(Boolean);
const main = order.map(f => rd('js/' + f)).join('\n');
const html = rd('shell.html')
  .replace('/*@style*/', () => rd('style.css'))
  .replace('/*@vendor*/', () => rd('vendor/three-addons.js'))
  .replace('/*@main*/', () => main);
mkdirSync(join(root, 'dist'), { recursive: true });
// written beside and renamed into place, so a test tool building at the same moment never reads half a page
const tmp = join(root, `dist/.index.${process.pid}.html`);
writeFileSync(tmp, html);
renameSync(tmp, join(root, 'dist/index.html'));
console.log('dist/index.html', html.length, 'bytes,', order.length, 'source files');
