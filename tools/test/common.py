"""Shared helpers for the Neo Rome test tools: build the page, open it headless, move the camera, wait for real frames."""
import os, subprocess, json
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'test-out')
CITIES = {'show': 'showcaseCity', 'show2': 'showcaseCity2'}  # the built-in cities: the showcase city (zoning wave 4) and the same with street plan v5

# Only one browser fits on this machine at a time (software rendering, over 1 GB for a large city). Every test tool
# imports this file, so each takes this lock for as long as it runs and the others wait their turn, also across
# separate clones of the repo (several agents working side by side).
import fcntl
_BROWSER_LOCK = open('/tmp/neo_rome_browser.lock', 'w')
fcntl.flock(_BROWSER_LOCK, fcntl.LOCK_EX)

def build_page():
    """Run the build, then write test-out/page.html that loads three.js from node_modules instead of the CDN."""
    subprocess.run(['node', os.path.join(ROOT, 'tools/build.mjs')], check=True, stdout=subprocess.DEVNULL)
    os.makedirs(OUT, exist_ok=True)
    html = open(os.path.join(ROOT, 'dist/index.html')).read()
    three = os.path.join(ROOT, 'node_modules/three/build/three.min.js')
    html = html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'file://' + three)
    html = html.replace('<link href="https://fonts.googleapis.com', '<link data-off="https://fonts.googleapis.com')
    p = os.path.join(OUT, 'page.html'); open(p, 'w').write(html); return p

async def open_page(pw, width=960, height=600, gfx='low', ui=False):
    b = await pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),
                                 args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    ctx = await b.new_context(viewport={'width': width, 'height': height})
    # graphics level is read from localStorage at start, so set it before the page runs
    await ctx.add_init_script(f"try {{ localStorage.setItem('neo-rome-gfx', '{gfx}'); }} catch (e) {{}}")
    if not ui:   # hide the walk panels so they don't cover the view
        await ctx.add_init_script("document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#pos-panel, .hud { display: none !important; }'; document.head.appendChild(s); });")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    return b, pg, errs

async def load_city(pg, page, city, region=None):
    await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
    if region: await pg.evaluate(f'() => {{ W3.testRegion = {json.dumps(region)}; }}')
    await pg.evaluate(f"() => replaceCity({CITIES[city]}, '')")

async def enter_walk(pg, movers=False):
    await pg.evaluate('() => { W3.tileSync = true; }')
    # clicked from inside the page: a large city keeps the page busy longer than a Playwright click waits
    await pg.evaluate("() => document.getElementById('view-walk').click()")
    await pg.wait_for_function('() => W3.builtVersion === cityVersion', timeout=900000, polling=1000)
    # trains, trams and craft are somewhere else on every run; hidden unless asked for, so runs compare cleanly
    if not movers: await pg.evaluate('() => { if (W3.moving) W3.moving.visible = false; }')

async def goto_view(pg, x, z, y, yaw, pitch, t):
    await pg.evaluate(f'() => {{ S.sun={t}; setSun({t}); syncSun(); const P = W3.player; P.x={x}; P.z={z}; P.y={y}; P.flying=true; P.vy=0; P.yaw={yaw}; P.pitch={pitch}; }}')
    await draw_now(pg)

async def draw_now(pg):
    # Stop the game's own animation loop and draw exactly two frames ourselves: every frame costs seconds in the
    # software renderer, and a capture taken this way is never a stale one.
    await pg.evaluate('() => { for (let i = 0; i < 2; i++) { W3.running = true; frame(performance.now() + i * 16); W3.running = false; } }')
    await pg.evaluate('() => new Promise(r => requestAnimationFrame(() => r()))')

def parse_pos(s):
    """'x z y yaw pitch time' as copied from the game (Copy position)."""
    v = [float(a) for a in s.replace(',', ' ').split()]
    if len(v) == 5: v.append(12.0)
    return v[:6]

async def capture(pg, path, ui=False):
    """Screenshot of the 3D view only (no top bar), or the whole window with ui=True."""
    if ui: await pg.screenshot(path=path, timeout=180000)
    else: await pg.locator('#world-view').screenshot(path=path, timeout=180000)
