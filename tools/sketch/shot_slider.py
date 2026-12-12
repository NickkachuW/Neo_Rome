"""Screenshots of the editor's shade panel for zoning item 20: as it is, and with band stops mocked onto the live page."""
import asyncio, sys, os
sys.path.insert(0, '/home/claude/neo_rome_src/tools/test')
from common import build_page, open_page, OUT
from playwright.async_api import async_playwright

MOCK = """([stops, names]) => { const f = document.getElementById('row-floors'); const old = document.getElementById('band-mock'); if (old) old.remove();
  const inp = document.getElementById('in-floors'), lo = +inp.min, hi = +inp.max, w = inp.getBoundingClientRect().width;
  const box = document.createElement('div'); box.id = 'band-mock'; box.style.cssText = 'position:relative;height:34px;margin-top:2px;width:' + w + 'px';
  const edges = [lo - 0.5].concat(stops.map(s => s + 0.5)).concat([hi + 0.5]), pos = v => 8 + (w - 16) * (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo);
  for (let i = 0; i < names.length; i++) { const a = pos(edges[i]), b = pos(edges[i + 1]);
    const seg = document.createElement('div'); seg.style.cssText = 'position:absolute;top:0;height:6px;border-radius:3px;background:' + ['#b9b2a6', '#857e72', '#5a544b'][i % 3] + ';left:' + (a + 1) + 'px;width:' + (b - a - 2) + 'px';
    const t = document.createElement('div'); t.textContent = names[i]; t.style.cssText = 'position:absolute;top:10px;font-size:12px;white-space:nowrap;left:' + ((a + b) / 2) + 'px;transform:translateX(-50%)';
    box.appendChild(seg); box.appendChild(t); }
  f.appendChild(box); }"""

async def main():
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 1200, 800, 'low', True)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        await pg.click('[data-tool=zone]')
        for name, key, stops, names in [('Villas', 'villas', [2, 4], ['Estates', 'Porticoes', 'Palazzi']), ('Stepped insulae', 'stepped', [14], ['Terraces', 'Tall terraces'])]:
            await pg.click(f'#zone-list >> text={name}')
            await pg.evaluate("() => { const o = document.getElementById('band-mock'); if (o) o.remove(); }")
            await pg.locator('#row-floors').screenshot(path=os.path.join(OUT, f'slider_{key}_now.png'))
            if key == 'stepped': await pg.evaluate("() => { const i = document.getElementById('in-floors'); i.max = 20; i.value = 12; }")
            await pg.evaluate(MOCK, [stops, names])
            await pg.locator('#row-floors').screenshot(path=os.path.join(OUT, f'slider_{key}_mock.png'))
        await b.close(); print('errors:', errs[:5] if errs else 'none')
asyncio.run(main())
