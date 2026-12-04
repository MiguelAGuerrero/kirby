import sys, math, itertools, collections, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import pandas as pd
from nhanes_map import cats_for
from cats import CATS
import os
N = os.environ.get('NHANES_DIR', '.') + '/'
fcd = pd.concat([pd.read_sas(N+'DRXFCD_J.xpt', encoding='latin1'), pd.read_sas(N+'DRXFCD_I.xpt', encoding='latin1')]).drop_duplicates('DRXFDCD')
code2cats = {int(c): cats_for(c, d) for c, d in zip(fcd.DRXFDCD, fcd.DRXFCLD)}
BREAKFAST = {1, 5, 10}; MAIN = {2, 3, 4, 11, 12, 14}
rows = []
for cyc, demo in (('J', 'DEMO_J'), ('I', 'DEMO_I')):
    dm = pd.read_sas(N+demo+'.xpt')[['SEQN', 'RIDAGEYR']]
    adults = set(dm.SEQN[dm.RIDAGEYR >= 18])
    for day in (1, 2):
        d = pd.read_sas(N+f'DR{day}IFF_{cyc}.xpt')
        p = f'DR{day}'
        d = d[d[p+'DRSTZ'] == 1]               # reliable, complete recall
        d = d[d.SEQN.isin(adults)]
        for seqn, occ, t, code in zip(d.SEQN, d[p+'_030Z'], d[p+'_020'], d[p+'IFDCD']):
            if pd.isna(occ) or pd.isna(code): continue
            occ = int(occ)
            kind = 'breakfast' if occ in BREAKFAST else 'main' if occ in MAIN else None
            if not kind: continue
            rows.append((f'{cyc}{day}-{int(seqn)}-{occ}-{int(t) if not pd.isna(t) else -1}', kind, int(code)))
meals = collections.defaultdict(set); kindof = {}; persons = set()
for key, kind, code in rows:
    kindof[key] = kind
    meals[key] |= code2cats.get(code, set())
    persons.add(key.split('-')[0] + key.split('-')[1])
def stats(keys):
    n = len(keys); c1 = collections.Counter(); c2 = collections.Counter()
    for k in keys:
        s = sorted(meals[k]); c1.update(s); c2.update(itertools.combinations(s, 2))
    return n, c1, c2
out = {}
for scope in ('all', 'breakfast', 'main'):
    keys = [k for k in meals if scope == 'all' or kindof[k] == scope]
    n, c1, c2 = stats(keys)
    out[scope] = {'n': n, 'single': dict(c1), 'pair': {f'{a}|{b}': v for (a, b), v in c2.items()}}
out['adult_recall_days'] = len(persons)
json.dump(out, open('nhanes_counts.json', 'w'))
print('meals', {s: out[s]['n'] for s in ('all', 'breakfast', 'main')}, 'person-days', len(persons))
print('category meal counts (all):')
for c in CATS: print(f"  {c:20s} {out['all']['single'].get(c,0):6d}  breakfast share {out['breakfast']['single'].get(c,0)/max(1,out['all']['single'].get(c,0)):.2f}")
