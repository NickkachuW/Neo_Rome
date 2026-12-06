// Formats all source with prettier. Some files in src/js/07-buildings are pieces of one function (buildBuildings),
// so they cannot be formatted alone: the files are joined with marker comments, formatted as one script, and split again.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'),
  js = join(root, 'src/js');
const order = readFileSync(join(js, 'ORDER'), 'utf8').split('\n').filter(Boolean);
const joined = order.map(f => '//@@file ' + f + '\n' + readFileSync(join(js, f), 'utf8')).join('\n');
const opts = { ...(await prettier.resolveConfig(join(root, 'package.json'))), parser: 'babel' };
const out = (await prettier.format(joined, opts)).split('\n');
const files = {};
let cur = null;
for (const l of out) {
  const m = l.trim().match(/^\/\/@@file (.+)$/);
  if (m) {
    cur = m[1];
    files[cur] = [];
  } else if (cur) files[cur].push(l);
}
if (Object.keys(files).join() !== order.join()) throw new Error('file markers moved during formatting');
let changed = 0;
for (const f of order) {
  const t = files[f].join('\n').replace(/\n+$/, '') + '\n';
  if (t !== readFileSync(join(js, f), 'utf8')) {
    writeFileSync(join(js, f), t);
    changed++;
  }
}
await (async () => {
  for (const f of ['tools/build.mjs', 'tools/format.mjs']) {
    const p = join(root, f),
      s = readFileSync(p, 'utf8'),
      t = await prettier.format(s, { ...opts, filepath: p });
    if (t !== s) writeFileSync(p, t);
  }
})();
console.log('formatted', order.length, 'files,', changed, 'changed');
