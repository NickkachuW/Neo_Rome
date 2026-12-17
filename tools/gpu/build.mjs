// node tools/gpu/build.mjs: dist/neo-rome-camera.html, the game with the walker in it as one file to open from disk (tools/gpu/client.js)
import { readFileSync as read, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
execFileSync('node', ['tools/build.mjs']);
const three = read('node_modules/three/build/three.min.js', 'utf8'),
  tag = /<script[^>]*src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js"[^>]*><\/script>/;
let html = read('dist/index.html', 'utf8');
if (!tag.test(html)) throw new Error('three.js tag not found in dist/index.html');
html = html.replace(tag, () => `<script>${three}</script>`);
const i = html.lastIndexOf('</body>'),
  own = `<script>${read('tools/test/walk_page.js', 'utf8')}</script><script>${read('tools/gpu/client.js', 'utf8')}</script>`;
html = i < 0 ? html + own : html.slice(0, i) + own + html.slice(i);
writeFileSync('dist/neo-rome-camera.html', html);
console.log('dist/neo-rome-camera.html', Math.round(html.length / 1024), 'KB');
