import asyncio, base64, json, os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.set_content('<html><body></body></html>')
        await pg.add_script_tag(path='draw.js')
        res = await pg.evaluate('''() => { const out = {}; for (const [k, p] of Object.entries(PROPOSALS)) {
          const c = document.createElement('canvas'); c.width = p.w || 512; c.height = p.h || 512; const g = c.getContext('2d');
          let s = 0; for (const ch of k) s = s * 31 + ch.charCodeAt(0);
          try { p.draw(g, rng(s)); } catch (e) { out[k] = { err: String(e) }; continue; }
          out[k] = { url: c.toDataURL(), name: p.name, group: p.group, note: p.note }; } return out; }''')
        meta = {}
        for k, v in res.items():
            if 'err' in v: print(k, v['err']); continue
            open(f'{k}.png', 'wb').write(base64.b64decode(v['url'].split(',')[1])); meta[k] = {x: v[x] for x in ('name', 'group', 'note')}
        json.dump(meta, open('meta.json', 'w'), indent=1); print(len(meta), errs); await b.close()
asyncio.run(main())
