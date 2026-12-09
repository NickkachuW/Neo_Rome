import asyncio, base64, io
from PIL import Image
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.set_content('<html><body></body></html>')
        for s in ['draw.js', 'myth.js', 'trades.js', 'anim.js']: await pg.add_script_tag(path=s)
        urls = await pg.evaluate('''() => { const out = []; const c = document.createElement('canvas'); c.width = 1048; c.height = 256; const g = c.getContext('2d');
          for (let f = 0; f < 72; f++) { const t = f / 12; g.fillStyle = '#f4efe6'; g.fillRect(0, 0, 1048, 256); ANIM.newsScreen(g, t, rng(1)); g.save(); g.translate(536, 0); ANIM.adScreen(g, t, rng(2)); g.restore(); out.push(c.toDataURL()); } return out; }''')
        print(errs)
        fr = [Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB') for u in urls]
        pal = fr[0].quantize(colors=255, method=Image.Quantize.MEDIANCUT)
        q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in fr]
        q[0].save('/home/claude/work/screens_animated.gif', save_all=True, append_images=q[1:], duration=83, loop=0, optimize=True)
        await b.close()
asyncio.run(main())
