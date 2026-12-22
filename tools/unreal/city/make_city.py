"""Neo Rome in Unreal: make or refresh the whole project on the PC, one step after the other (Windows, plain Python).

  python make_city.py --work <folder> --from <project>        everything, the whole city
  python make_city.py --work <folder> --only base,ground,tile_12    a part of it
  python make_city.py --work <folder> --steps level           one step again (setup, export, fbx, textures, ..., level, walk)
  python make_city.py --work <folder> --tour stops.json       play it without hands at some spots (see play_helpers.py)

<folder> gets out (the export), ue (the FBX files), project (the Unreal project), logs and marks. --from is a project
with Unreal's third-person template in it: its character, input and settings are copied, it is only read.
Needs Node with `npm install` done, Chrome, Blender (or the bpy package) and Unreal 5.9 (UE=<UnrealEditor-Cmd.exe>)."""
import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
UE = os.environ.get('UE') or os.path.expandvars(r'%USERPROFILE%\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor-Cmd.exe')
BUILD = ['textures', 'materials', 'lift', 'meshes', 'collision', 'level']
STEPS = ['setup', 'export', 'fbx'] + BUILD + ['walk']
TEMPLATE = ['Characters', 'Input', 'LevelPrototyping', 'ThirdPerson']


def blender():
    found = [os.environ.get('BLENDER'), shutil.which('blender')] + sorted(glob.glob(r'C:\Program Files\Blender Foundation\Blender*\blender.exe'), reverse=True)
    return next((b for b in found if b and os.path.exists(b)), None)


NAMES = {'mega': 'The megastructure', 'mast': 'The mast', 'sanct': 'Sanctuary on the hill', 'emperor': 'The emperor', 'amph': 'The amphitheatre',
         'thermae': 'The baths', 'mhall': 'The market hall', 'mhallS': 'The south market hall', 'hcol': 'The great column', 'colossus': 'The colossus',
         'harbour': 'The harbour', 'rotunda': 'The rotunda', 'basilica': 'The basilica', 'census': 'The census hall', 'canal': 'The canal'}


def places(out, path):
    """The menu's Go to list: the game's saved views, then its landmarks seen from the south."""
    with open(os.path.join(out, 'meta.json'), encoding='utf-8') as f:
        meta = json.load(f)
    got = list(meta['views'])
    got += [{'n': NAMES[m['t']], 'x': m['x'], 'z': m['z'] + 70, 'y': m['y'] + 30, 'yaw': -1.5708, 'pitch': -0.2} for m in meta['marks'] if m['t'] in NAMES]
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(got, f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', required=True)
    ap.add_argument('--from', dest='src', default='')
    ap.add_argument('--steps', default='')
    ap.add_argument('--only', default='', help='chunks: base, ground, tile_N')
    ap.add_argument('--start', default='', help='where the player starts: "x z y yaw" as Copy position gives them')
    ap.add_argument('--tour', default='')
    a = ap.parse_args()
    work = os.path.abspath(a.work)
    d = {k: os.path.join(work, k) for k in ('out', 'ue', 'project', 'logs')}
    for p in d.values():
        os.makedirs(p, exist_ok=True)
    proj = os.path.join(d['project'], 'NeoRomeCity.uproject')
    env = dict(os.environ, NR_OUT=d['out'], NR_UE=d['ue'], NR_ONLY=a.only, NR_START=a.start)
    env.pop('NR_TOUR', None)

    def run(name, cmd, env=env, limit=7200):
        t = time.time()
        log = os.path.join(d['logs'], name + '.log')
        with open(log, 'w', encoding='utf-8', errors='replace') as f:
            code = subprocess.run(cmd, env=env, stdout=f, stderr=subprocess.STDOUT, timeout=limit).returncode
        text = open(log, encoding='utf-8', errors='replace').read()
        for line in [x for x in text.splitlines() if re.search(r'\[NR\]|\[city\]|Traceback|LogPython: Error|FAILED|GPU ?crash|DXGI_ERROR|Fatal error', x)][-12:]:
            print('   ', line[-220:])
        print('%s: exit %d, %.0f s' % (name, code, time.time() - t), flush=True)
        return code, text

    if a.tour:
        env['NR_TOUR'] = os.path.abspath(a.tour)
        editor = UE.replace('UnrealEditor-Cmd', 'UnrealEditor')
        code, _ = run('tour', [editor, proj, '-game', '-windowed', '-ResX=1600', '-ResY=900', '-nosplash', '-stdout', '-FullStdOutLogOutput'], limit=3600)
        sys.exit(code)

    for step in a.steps.split(',') if a.steps else STEPS:
        ok = True
        if step == 'setup':
            if not os.path.exists(proj):
                if not a.src:
                    sys.exit('--from <project> is needed the first time')
                for c in TEMPLATE:
                    shutil.copytree(os.path.join(a.src, 'Content', c), os.path.join(d['project'], 'Content', c), dirs_exist_ok=True)
                    for ext in ('__ExternalActors__', '__ExternalObjects__'):
                        x = os.path.join(a.src, 'Content', ext, c)
                        if os.path.isdir(x):
                            shutil.copytree(x, os.path.join(d['project'], 'Content', ext, c), dirs_exist_ok=True)
                shutil.copytree(os.path.join(a.src, 'Config'), os.path.join(d['project'], 'Config'), dirs_exist_ok=True)
                with open(os.path.join(d['project'], 'Config', 'DefaultEngine.ini'), 'a', encoding='utf-8') as f:
                    f.write('\n[/Script/Engine.RendererSettings]\nr.LumenScene.SurfaceCache.AtlasSize=6144\nr.Lumen.TraceMeshSDFs=0\n')
                shutil.copy(glob.glob(os.path.join(a.src, '*.uproject'))[0], proj)
            print('setup: ok')
        elif step == 'export':
            tiles = ','.join(c[5:] for c in a.only.split(',') if c.startswith('tile_'))
            code, _ = run('export', [sys.executable, os.path.join(HERE, 'export_city.py'), '--out', d['out']] + (['--tiles', tiles] if tiles else []))
            ok = code == 0
        elif step == 'fbx':
            b = blender()
            args = ['--in', d['out'], '--out', d['ue']] + (['--chunks', a.only] if a.only else [])
            code, text = run('fbx', ([b, '-b', '-P', os.path.join(HERE, 'to_fbx.py'), '--'] if b else [sys.executable, os.path.join(HERE, 'to_fbx.py')]) + args)
            ok = code == 0 and 'export done' in text
        elif step in BUILD + ['walk']:
            if step == 'level':  # a map that is the startup map cannot be replaced from inside the editor
                m = os.path.join(d['project'], 'Content', 'NeoRome', 'Maps', 'NeoRome.umap')
                if os.path.exists(m):
                    os.remove(m)
            py = os.path.join(d['project'], 'Content', 'Python')
            os.makedirs(py, exist_ok=True)
            shutil.copy(os.path.join(HERE, 'play_helpers.py'), os.path.join(py, 'init_unreal.py'))
            for f in ('nr_time.py', 'nr_menu.py'):
                shutil.copy(os.path.join(HERE, f), py)
            places(d['out'], os.path.join(py, 'places.json'))
            shutil.copy(os.path.join(d['out'], 'hours.json'), py)
            script = os.path.join(HERE, 'walk_check.py' if step == 'walk' else 'build_city.py').replace(os.sep, '/')
            # build steps start in an empty map (Unreal crashed remaking materials with the city open); the walk opens its own
            first = [] if step == 'walk' else ['/Engine/Maps/Entry']
            code, text = run(step, [UE, proj, *first, '-ExecutePythonScript=' + script, '-unattended', '-nosplash', '-nopause', '-stdout', '-FullStdOutLogOutput'],
                             dict(env, NR_STAGE=step))
            ok = '[NR] stage %s ok' % step in text and '[NR] FAILED' not in text
        else:
            sys.exit('no such step: ' + step)
        if not ok:
            sys.exit('%s FAILED, see %s' % (step, os.path.join(d['logs'], step + '.log')))
    with open(os.path.join(work, 'play.bat'), 'w') as f:
        f.write('@echo off\nrem Neo Rome: WASD walk, mouse look, Space jump, Tab menu, F fly, M mark, Alt+F4 quit\n'
                'start "" "%s" "%%~dp0project\\NeoRomeCity.uproject" -game -windowed -ResX=1920 -ResY=1080\n' % UE.replace('UnrealEditor-Cmd', 'UnrealEditor'))
    print('ok: play with', os.path.join(work, 'play.bat'))


main()
