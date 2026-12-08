"""Scoreboard of the audit rounds: per round the reviewers' verdicts, and after a verify step the judges' verdicts
(audit/<round>/verify_*.json: [{id, result: fixed|better|unchanged|worse|cannot-tell, now: ok|odd|wrong, note}]).
  python3 tools/city2/audit_score.py r0 r1"""
import os, sys, json, glob
from collections import Counter
HERE = os.path.dirname(os.path.abspath(__file__))
for r in sys.argv[1:] or ['r0', 'r1']:
    A = os.path.join(HERE, 'audit', r)
    F = [x for f in sorted(glob.glob(os.path.join(A, 'findings_*.json'))) for x in json.load(open(f)) if not x['id'].startswith('bg-')]
    c = Counter(x.get('verdict') for x in F)
    print(f"{r}: {len(F)} spots  wrong {c['wrong']}  odd {c['odd']}  ok {c['ok']}  inconclusive {c['inconclusive']}")
    lab = Counter((x.get('label') or '?') for x in F if x.get('verdict') in ('wrong', 'odd'))
    print('   by label:', ', '.join(f'{k} {v}' for k, v in lab.most_common()))
    V = [x for f in sorted(glob.glob(os.path.join(A, 'verify_*.json'))) for x in json.load(open(f))]
    if V:
        res = Counter(x.get('result') for x in V); now = Counter(x.get('now') for x in V)
        byid = {x['id']: x for x in V}
        after = Counter(byid[x['id']]['now'] if x['id'] in byid and byid[x['id']].get('now') else x.get('verdict') for x in F)
        print('   verify:', ', '.join(f'{k} {v}' for k, v in res.most_common()))
        print(f"   after the fixes: wrong {after['wrong']}  odd {after['odd']}  ok {after['ok']}  inconclusive {after['inconclusive']}")
