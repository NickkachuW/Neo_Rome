"""The walker: one loaded city that takes walks from any number of agents, one after the other.

  python3 tools/test/walk_server.py [port 7701]      start it once, in the background; "up" when ready (about 80 s)
  python3 tools/test/walk.py ...                     send it walks

Drawing is what takes the time here (no graphics card). "draft" builds only what stands near you and leaves out the
shadows: about three times as fast, for finding faults; the far city is plain blocks, so use "full" for skylines."""
import asyncio, sys, json, time, os
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, enter_walk, ROOT, OUT
from playwright.async_api import async_playwright
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import threading


async def main(port):
    pw = await async_playwright().start(); b, pg, errs = await open_page(pw, 1120, 700, 'high')
    await load_city(pg, build_page(), 'show'); await enter_walk(pg, True); await pg.add_script_tag(path=os.path.join(ROOT, 'tools/test/walk_page.js'))
    lock, jobs, loop, waiting = asyncio.Lock(), {}, asyncio.get_running_loop(), [0]
    async def run(d):
        out = []; waiting[0] += 1
        async with lock:
            waiting[0] -= 1; t0 = time.time(); await pg.evaluate("m => WALK[m]()", 'full' if d.get('full') else 'draft')
            for c, *a in d['steps']:
                try:
                    if c == 'shot':
                        p = os.path.join(OUT, 'walk', d['who'], f'{a[0]}.jpg'); os.makedirs(os.path.dirname(p), exist_ok=True)
                        await pg.evaluate('() => WALK.draw()'); await pg.locator('#world-view').screenshot(path=p, type='jpeg', quality=86, timeout=180000); r = {'file': p}
                    elif c in ('draw', 'state'): raise ValueError('unknown step ' + c)
                    else: r = await pg.evaluate('([c, a]) => WALK[c](...a)', [c, a]) or {}
                    r.update(await pg.evaluate('() => WALK.state()'))
                except Exception as e: r = {'error': str(e)[:300]}
                out.append([c, r])
            return {'took': round(time.time() - t0, 1), 'steps': out, 'errs': errs[-2:]}
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def reply(self, o): b = json.dumps(o).encode(); self.send_response(200); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        def do_POST(self):
            d = json.loads(self.rfile.read(int(self.headers['Content-Length']))); j = f"{d['who']}-{len(jobs) + 1}"; n = waiting[0]
            jobs[j] = asyncio.run_coroutine_threadsafe(run(d), loop); self.reply({'job': j, 'queue': n})
        def do_GET(self):
            j = jobs.get(self.path.strip('/'))
            if not j: return self.reply({'error': 'no such walk'})
            try: self.reply(j.result(540))
            except TimeoutError: self.reply({'pending': True})
    threading.Thread(target=ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever, daemon=True).start(); print('up', flush=True); await asyncio.Event().wait()

asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 7701))
