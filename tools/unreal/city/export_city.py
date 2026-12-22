"""Export the whole showcase city for Unreal, tile by tile: runs exporter.js in the built game in a headless Chrome.

  python tools/unreal/city/export_city.py --out <folder>                   the whole city (about 1.5 GB)
  python tools/unreal/city/export_city.py --out <folder> --tiles 12,13     the base, the ground and these tiles

Needs `npm install` and Chrome (CHROME=<path> if it is not found); no Python packages. Then to_fbx.py, build_city.py."""
import argparse, json, os, queue, re, shutil, subprocess, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
CHROMES = [os.environ.get('CHROME'), shutil.which('google-chrome'), r'C:\Program Files\Google\Chrome\Application\chrome.exe',
           r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe', os.path.expandvars(r'%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe'),
           r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe']
HEAD = """<script>
try { localStorage.setItem('neo-rome-gfx', 'low'); } catch (e) {}  // nothing is drawn
window.nrSay = o => fetch('/say', { method: 'POST', body: JSON.stringify(o) });
addEventListener('error', e => nrSay({ error: e.message + ' ' + e.filename + ':' + e.lineno }));
addEventListener('unhandledrejection', e => nrSay({ error: String(e.reason && e.reason.stack || e.reason) }));
</script>"""
RUN = """<script src="/exporter.js"></script>
<script>
setTimeout(async () => {
  replaceCity(showcaseCity3, '');
  await NRX.run(%s);
  await nrSay(NRX.error ? { error: NRX.error, done: true } : { done: true });
}, 500);
</script>"""


def handler(html, out, said):
    class H(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def log_message(self, *a): pass

        def reply(self, code, body=b'', kind='text/plain'):
            self.send_response(code); self.send_header('content-type', kind + '; charset=utf-8')
            self.send_header('content-length', str(len(body))); self.end_headers(); self.wfile.write(body)

        def do_GET(self):
            js = {'/three.js': os.path.join(ROOT, 'node_modules/three/build/three.min.js'), '/exporter.js': os.path.join(HERE, 'exporter.js')}
            if self.path == '/': return self.reply(200, html, 'text/html')
            if self.path in js: return self.reply(200, open(js[self.path], 'rb').read(), 'text/javascript')
            self.reply(404)

        def do_POST(self):
            left = int(self.headers['content-length'])
            if self.path == '/say':
                said.put(json.loads(self.rfile.read(left))); return self.reply(200)
            name = unquote(self.path[len('/save/'):])
            if not self.path.startswith('/save/') or not re.fullmatch(r'[A-Za-z0-9_-]+\.[a-z]+', name):
                self.close_connection = True; return self.reply(400)
            with open(os.path.join(out, name), 'wb') as f:
                while left:
                    b = self.rfile.read(min(left, 1 << 20)); f.write(b); left -= len(b)
            self.reply(200, b'ok')
    return H


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); ap.add_argument('--tiles', default='')
    a = ap.parse_args(); out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True); T = time.time()
    exe = next((c for c in CHROMES if c and os.path.exists(c)), None)
    if not exe: sys.exit('Chrome not found: set CHROME')
    subprocess.run(['node', os.path.join(ROOT, 'tools/build.mjs')], check=True, stdout=subprocess.DEVNULL)
    html = open(os.path.join(ROOT, 'dist/index.html'), encoding='utf-8').read()
    html = re.sub(r'<script src="https://cdnjs[^"]*three[^"]*"></script>', lambda m: HEAD + '<script src="/three.js"></script>', html)
    html = html.replace('<link href="https://fonts.googleapis.com', '<link data-off="https://fonts.googleapis.com')
    html += RUN % json.dumps({'tiles': [int(t) for t in a.tiles.split(',')]} if a.tiles else {})
    ThreadingHTTPServer.request_queue_size = 64
    said = queue.Queue(); srv = ThreadingHTTPServer(('127.0.0.1', 0), handler(html.encode(), out, said))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    prof = tempfile.mkdtemp(prefix='nr-export-')
    args = ['--headless=new', '--user-data-dir=' + prof, '--no-first-run', '--window-size=640,400', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']
    if sys.platform != 'win32': args += ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    p = subprocess.Popen([exe, *args, f'http://127.0.0.1:{srv.server_port}/'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    errs, done = [], False
    try:
        while not done:
            try: m = said.get(timeout=5)
            except queue.Empty:
                if p.poll() is not None: errs.append('Chrome closed early'); break
                if time.time() - T > 3600: errs.append('no end after an hour'); break
                continue
            if 'say' in m: print(f'{time.time() - T:5.0f} s', m['say'], flush=True)
            if 'error' in m: errs.append(m['error']); print('ERROR', m['error'], flush=True)
            done = m.get('done', False)
    finally:
        p.terminate(); p.wait(20); shutil.rmtree(prof, ignore_errors=True)
    print('FAILED' if errs else 'ok', f'{time.time() - T:.0f} s'); sys.exit(1 if errs else 0)


main()
