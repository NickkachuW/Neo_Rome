import asyncio, base64, json, sys
from playwright.async_api import async_playwright
scripts, glob, size = sys.argv[1].split(','), sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '512x512'
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.set_content('<html><body></body></html>')
        for s in ['draw.js', 'myth.js'] + scripts: await pg.add_script_tag(path=s)
        res = await pg.evaluate('''([glob, size]) => { const [W, H] = size.split('x').map(Number); const out = {}; const seed = k => { let s = 0; for (const ch of k) s = s * 31 + ch.charCodeAt(0); return s; };
          for (const [k, p] of Object.entries(window[glob])) { const c = document.createElement('canvas'); c.width = p.w || W; c.height = p.h || H; const g = c.getContext('2d');
            try { p.draw(g, rng(seed(k))); } catch (e) { out[k] = { err: k + ' ' + e.stack }; continue; } out[k] = { url: c.toDataURL(), name: p.name, note: p.note || '' }; } return out; }''', [glob, size])
        meta = {}
        for k, v in res.items():
            if 'err' in v: print(v['err'][:500]); continue
            open(f'{k}.png', 'wb').write(base64.b64decode(v['url'].split(',')[1])); meta[k] = {'name': v['name'], 'note': v['note']}
        json.dump(meta, open(f'meta_{glob}.json', 'w'), indent=1); print(len(meta), errs[:5]); await b.close()
asyncio.run(main())
