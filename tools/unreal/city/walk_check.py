"""Neo Rome in Unreal: every street against the web game's own floor. Run by make_city.py --steps walk, in the editor.

walk.json (exporter.js) holds a point each 3 m on the middle and both pavements of every street, with the height the
web game walks at. Here a line is dropped on each one and a body-sized ball is put just over it. Faults:
  gap      no floor within 3 m under the point
  high/low the floor lies more than 60 cm off (paving is up to 40 cm over the web game's own walking height)
  wall     something stands where the web game lets you through
  back     the floor faces down: a body stops on it but Unreal does not let it land
See-through meshes (SM_*_fx*) are left out: the editor's traces hit them although the player walks through them.
Neighbouring faults of one kind on one street are one entry in walk_faults.json, longest first; walk_summary.txt counts
metres by district and by road type."""
import collections
import json
import os
import re

import unreal

OFF = 0.6
SIDE = {-1: 'left pavement', 0: 'middle', 1: 'right pavement', 9: 'down in the cut'}


def check():
    out = os.environ['NR_OUT']
    only = os.environ.get('NR_ONLY')
    with open(os.path.join(out, 'walk.json'), encoding='utf-8') as f:
        W = json.load(f)
    unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).load_level('/Game/NeoRome/Maps/NeoRome')
    world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    L, V = unreal.SystemLibrary, unreal.Vector
    chan, none = unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, unreal.DrawDebugTrace.NONE
    fx = [a for a in unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors() if re.match(r'SM_.*_fx\d+$', a.get_actor_label())]
    names = {d['id']: d['name'] for d in W['districts']}
    total, bad = collections.Counter(), collections.Counter()
    runs, open_run, off = [], {}, []
    for path, side, dist, x, z, y, inwall in W['points']:
        kind, where = W['paths'][path]['kind'], names.get(dist, '-')
        hit = L.line_trace_single(world, V(x * 100, z * 100, y * 100 + 110), V(x * 100, z * 100, y * 100 - 300), chan, True, fx, none, True)
        fault, dy = None, None
        if hit is None:
            fault = 'gap'
        else:
            t = hit.to_tuple()
            dy = t[4].z / 100 - y  # location of the hit
            if t[1]:               # began inside something
                fault = None if inwall else 'wall'
            elif abs(dy) > OFF:
                fault = 'high' if dy > 0 else 'low'
            elif not inwall:
                b = L.sphere_trace_single(world, V(x * 100, z * 100, y * 100 + 150), V(x * 100, z * 100, y * 100 + 75), 25.0, chan, True, fx, none, True)
                fault = 'wall' if b is not None else None
            if fault is None and not inwall:
                b = L.sphere_trace_single(world, V(x * 100, z * 100, y * 100 + 75), V(x * 100, z * 100, y * 100 - 50), 20.0, chan, True, fx, none, True)
                fault = 'back' if b is not None and b.to_tuple()[7].z < 0 else None  # the triangle's own normal
            if dy is not None:
                off.append(abs(dy))
        for key in (('district', where), ('road', kind), ('all', 'all')):
            total[key] += 1
            if fault:
                bad[key + (fault,)] += 1
        k = (path, side)
        r = open_run.get(k)
        if fault and r and r['fault'] == fault:
            r['points'] += 1
            r['to'] = [x, z, y]
            if dy is not None and abs(dy) > abs(r['off'] or 0):
                r['off'] = round(dy, 2)
        elif fault:
            r = open_run[k] = {'fault': fault, 'road': kind, 'path': path, 'side': SIDE[side], 'district': where, 'points': 1,
                               'from': [x, z, y], 'to': [x, z, y], 'off': None if dy is None else round(dy, 2)}
            runs.append(r)
        else:
            open_run.pop(k, None)
    runs.sort(key=lambda r: -r['points'])
    with open(os.path.join(out, 'walk_faults.json'), 'w', encoding='utf-8') as f:
        json.dump(runs, f, indent=0)
    off.sort()
    lines = ['%d points, half within %.3f m, 99 %% within %.3f m, %d stretches with a fault' % (
        total[('all', 'all')], off[len(off) // 2] if off else -1, off[int(len(off) * 0.99)] if off else -1, len(runs))]
    for g in ('all', 'district', 'road'):
        for key, n in sorted(total.items(), key=lambda q: -q[1]):
            if key[0] == g:
                lines.append('%-9s %-20s %7d points  ' % (key[0], key[1], n) + '  '.join('%s %.2f %%' % (f, 100 * bad[key + (f,)] / n) for f in ('gap', 'low', 'high', 'wall', 'back')))
    with open(os.path.join(out, 'walk_summary.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
    for x in lines:
        unreal.log('[NR] ' + x)
    unreal.log('[NR] stage walk ok' + (' (only %s)' % only if only else ''))


check()
