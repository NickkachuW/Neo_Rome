import asyncio, base64, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.set_content('<html><body></body></html>'); await pg.add_script_tag(path='draw.js'); await pg.add_script_tag(path='myth.js'); await pg.add_script_tag(path='fix.js')
        res = await pg.evaluate('''() => { const out = {}; const seed = k => { let s = 0; for (const ch of k) s = s * 31 + ch.charCodeAt(0); return s; };
          for (const [k, p] of Object.entries(MYTHS)) { const c = document.createElement('canvas'); c.width = 512; c.height = 400; const g = c.getContext('2d'); const r = rng(seed(k));
            try { frameFresco(g, r, p.field, p.frame, () => p.draw(g, r)); } catch (e) { out[k] = { err: k + ' ' + e.stack }; continue; } out[k] = { url: c.toDataURL(), name: p.name, old: !!p.old }; }
          for (const [k, p] of Object.entries(GRAF)) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
            try { p.draw(g, rng(seed(k))); } catch (e) { out[k] = { err: k + ' ' + e.stack }; continue; } out[k] = { url: c.toDataURL(), name: p.name, old: !!p.old }; }
          return out; }''')
        meta = {}
        for k, v in res.items():
            if 'err' in v: print(v['err'][:400]); continue
            open(f'{k}.png', 'wb').write(base64.b64decode(v['url'].split(',')[1])); meta[k] = {'name': v['name'], 'old': v['old']}
        json.dump(meta, open('meta2.json', 'w'), indent=1); print(len(meta), errs[:5]); await b.close()
asyncio.run(main())
