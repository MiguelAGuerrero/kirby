import json, math, itertools, sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from cats import CATS
NH = json.load(open('nhanes_counts.json')); AH = json.load(open('ahn_counts.json'))
SCALE = 0.30          # NPMI of 0.30 or more -> weight 1 (about the 95th percentile of judgeable pairs)
SHRINK = 10           # credibility: weight *= m / (m + SHRINK), m = max(observed, expected)
COOKING = {"aromatics", "olive-oil", "vegetable-oil", "butter"}   # cooked into dishes: blend with recipe data
def stat(d, a, b):
    a, b = sorted((a, b)); N = d['n']; na = d['single'].get(a, 0); nb = d['single'].get(b, 0)
    nab = d['pair'].get(f'{a}|{b}', 0)
    if not na or not nb: return None
    E = na * nb / N
    if E < 5 and nab < 10: return None                      # too rare to judge either way
    pab = (nab + 0.5) / N
    npmi = math.log(pab / (na / N * nb / N)) / -math.log(pab)
    m = max(nab, E)
    w = max(-1, min(1, npmi / SCALE)) * m / (m + SHRINK)
    return {'npmi': npmi, 'n': nab, 'E': E, 'w': w}
r05 = lambda x: round(round(x * 20) / 20, 2) + 0.0
out = []
for a, b in itertools.combinations(CATS, 2):
    if 'salt' in (a, b) or 'whey' in (a, b): continue
    nh = {s: stat(NH[s], a, b) for s in ('all', 'breakfast', 'main')}
    ah = stat(AH, a, b)
    e = None
    if nh['all']:
        w = nh['all']['w']; src = 'nhanes-wweia'
        if (a in COOKING or b in COOKING) and ah:
            w = (w + ah['w']) / 2; src = 'nhanes-wweia+ahn2011'
        e = {'a': a, 'b': b, 'weight': r05(w), 'source': src, 'n': nh['all']['n'], 'exp': round(nh['all']['E'])}
        for s in ('breakfast', 'main'):
            if nh[s]: e[s] = r05(nh[s]['w'])
        if ah: e['recipe'] = r05(ah['w'])
    elif ah:
        e = {'a': a, 'b': b, 'weight': r05(0.5 * ah['w']), 'source': 'ahn2011', 'n': ah['n'], 'exp': round(ah['E'])}
    if e: out.append(e)
json.dump(out, open('pairs_auto.json', 'w'), indent=0)
keep = [e for e in out if abs(e['weight']) >= 0.15 or abs(e.get('breakfast', 0)) >= 0.3 or abs(e.get('main', 0)) >= 0.3]
print(len(out), 'scored;', len(keep), 'kept')
import collections; print(collections.Counter(e['source'] for e in keep))
print(collections.Counter((e['weight'] > 0) for e in keep))
