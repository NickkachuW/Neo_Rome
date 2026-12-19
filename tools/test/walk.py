"""Send a walk to the walker (tools/test/walk_server.py) and wait for it.

  python3 tools/test/walk.py <who> '[["hour",10],["goto",700,900],["face",760,940],["shot","01"],["walk",60],["shot","02"]]'
  python3 tools/test/walk.py --full <who> '...'     the whole view with shadows (slower); the default is a draft
  python3 tools/test/walk.py wait <job>             wait again for a walk that was still queued

Steps: goto x z [y] (with y: fly at that height) | pos x z y yaw pitch hour (a position copied from the game) | face x z |
yaw radians | turn degrees | pitch radians | walk metres and walkto x z (on foot, with the game's collision) | hour h |
shot name. Riding: catch kind(train|tram|boat|ferry|metro) [line] [x z r] | ride seconds | rlook yaw pitch | sit | alight.
Put a whole walk in one call. Pictures go to test-out/walk/<who>/<name>.jpg."""
import sys, json, urllib.request
a = sys.argv[1:]; full = '--full' in a; a = [q for q in a if q != '--full']; B = 'http://127.0.0.1:7701/'
o = urllib.request.build_opener(urllib.request.ProxyHandler({}))
if a[0] == 'wait': job = a[1]
else:
    r = json.load(o.open(urllib.request.Request(B, json.dumps({'who': a[0], 'steps': json.loads(a[1]), 'full': full}).encode()), timeout=60)); job = r['job']; print('job', job, 'walks ahead:', r['queue'], flush=True)
d = json.load(o.open(B + job, timeout=580))
if d.get('pending'): print('STILL QUEUED, run: python3 tools/test/walk.py wait', job)
elif 'error' in d: print(d)
else:
    print('took', d['took'], 's; page errors:', d['errs'])
    for c, r in d['steps']: print(c, json.dumps(r))
