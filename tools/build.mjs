// Joins the source files back into the single page that gets published: dist/index.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
writeFileSync(join(root, 'dist/index.html'), html);
console.log('dist/index.html', html.length, 'bytes,', order.length, 'source files');
