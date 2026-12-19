"""Shared helpers for the Neo Rome test tools: build the page, open it headless, move the camera, wait for real frames."""
import os, subprocess, json, atexit
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'test-out')
CITIES = {'show': 'showcaseCity3'}  # the one built-in city: the showcase city on the bend

# Browser slots. A browser with the showcase city takes memory in the software renderer: about 5 GB when it builds
# an area (spot, views --fast) or builds without drawing (check), 7 to 8 GB when it walks the whole city (views,
# streets, walk_server). The machine is divided into slots of 6 GB. A tool takes slots when it opens a browser and holds them until it ends: one for open_page(area=True), every
# slot otherwise, so a tool that is not marked as building an area gets the machine to itself as before. Slot 0 is
# the file the older single lock used, so a clone with the old tools still takes part. Separate clones of the repo on
# one machine share the slots.
#   NEO_ROME_BROWSERS=N   use N slots instead of one per 6 GB of memory (1 brings back one browser at a time)
import fcntl, time as _time

def _slot_count():
    if os.environ.get('NEO_ROME_BROWSERS'): return max(1, int(os.environ['NEO_ROME_BROWSERS']))
    try: kb = int(next(l for l in open('/proc/meminfo') if l.startswith('MemTotal')).split()[1])
    except Exception: return 1
    return max(1, int(kb / 1048576 / 6))

SLOTS = _slot_count()
_held = {}   # slot number -> open lock file

def _slot_file(i): return '/tmp/neo_rome_browser.lock' + ('' if i == 0 else f'.{i}')

def _try(i):
    f = open(_slot_file(i), 'w')
    try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); _held[i] = f; return True
    except BlockingIOError: f.close(); return False

def take_slot(wait=True):
    """Take one more free slot (any one). Returns its number, or None when wait=False and none is free."""
    said = False
    while True:
        for i in range(SLOTS):
            if i not in _held and _try(i): return i
        if not wait: return None
        if not said: print(f'waiting for a free browser slot ({SLOTS} on this machine) ...', flush=True); said = True
        _time.sleep(2)

def take_all_slots():
    """Before building a whole city: hold every slot. Lets go of its own first and then takes them in order, so two
    tools that both want everything queue instead of each holding half."""
    if len(_held) == SLOTS: return
    for f in _held.values(): f.close()
    _held.clear(); said = False
    for i in range(SLOTS):
        f = open(_slot_file(i), 'w')
        try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            if not said: print('waiting for the other browsers to finish (a whole city needs the machine to itself) ...', flush=True); said = True
            fcntl.flock(f, fcntl.LOCK_EX)
        _held[i] = f

def build_page():
    """Run the build, then write test-out/page-<pid>.html that loads three.js from node_modules instead of the CDN."""
    subprocess.run(['node', os.path.join(ROOT, 'tools/build.mjs')], check=True, stdout=subprocess.DEVNULL)
    os.makedirs(OUT, exist_ok=True)
    html = open(os.path.join(ROOT, 'dist/index.html')).read()
    three = os.path.join(ROOT, 'node_modules/three/build/three.min.js')
    html = html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'file://' + three)
    html = html.replace('<link href="https://fonts.googleapis.com', '<link data-off="https://fonts.googleapis.com')
    # a page of its own for each run, so tools running side by side never read one another's half-written page
    p = os.path.join(OUT, f'page-{os.getpid()}.html'); open(p, 'w').write(html); atexit.register(lambda: os.path.exists(p) and os.remove(p)); return p

async def open_page(pw, width=960, height=600, gfx='low', ui=False, area=False):
    """area=True: this browser builds only an area of the city (W3.testRegion), and one browser slot is enough."""
    if not area: take_all_slots()
    elif not _held: take_slot()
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
    if not region: take_all_slots()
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
