"""linhas.py arquivo.pdf arquivo.nav medidas.txt [limite_pt] [paginas...]
Casa as linhas de texto do PDF com as do HTML (pelo texto, sem acentos) e dá dy/dx em pt; também as figuras.
Imprime, por página, max|dy| e as linhas sem par (quebras diferentes)."""
import pymupdf, re, sys, os, unicodedata, difflib
TODAS = os.environ.get('TODAS')

pdf, nav, med = sys.argv[1:4]
lim = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
only = set(int(x) for x in sys.argv[5:])

def norm(t):
    t = unicodedata.normalize('NFD', t)
    return re.sub(r'[^A-Za-z0-9]', '', t)

fp = re.findall(r'\\beamer@framepages\s*\{(\d+)\}\{(\d+)\}', open(nav, encoding='latin-1').read())
page_of = {}
for k, (a, b) in enumerate(fp, 1):
    for p in range(int(a), int(b) + 1): page_of['%d.%d' % (k, p - int(a) + 1)] = p

H = {}
cur = None
for line in open(med, encoding='utf-8'):
    line = line.rstrip('\n')
    if line.startswith('### '): cur = page_of.get(line[4:].strip()); H.setdefault(cur, {'L': [], 'F': []}); continue
    if cur is None: continue
    if line.startswith('L '):
        _, y, x, t = line.split(' ', 3); H[cur]['L'].append((float(y), float(x), t))
    elif line.startswith('F '):
        p = line.split(' ', 5); H[cur]['F'].append(tuple(map(float, p[1:5])) + (p[5],))

d = pymupdf.open(pdf)
tot_bad = 0
for pg in range(1, len(d) + 1):
    if only and pg not in only: continue
    page = d[pg - 1]
    spans = []
    for b in page.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                if not s['font'].startswith(('CM', 'MSBM', 'LM', 'Pifont', 'PZD')): continue
                y = s['origin'][1]
                if y < 40 or y > 247: continue
                # texto dentro de uma figura (rótulos do Ipe em CM): ignora
                xm = (s['bbox'][0] + s['bbox'][2]) / 2
                if any(f[0] - 2 < xm < f[2] + 2 and f[1] - 2 < y < f[3] + 2 for f in H.get(pg, {'F': []})['F']): continue
                spans.append((round(y, 1), s['bbox'][0], s['text']))
    # agrupa por linha de base (tolerância 1.2 pt: índices/expoentes de fórmula)
    spans.sort()
    lines = []
    for y, x, t in spans:
        if lines and abs(lines[-1][0] - y) < 1.2 and True: lines[-1][2].append((x, t))
        else: lines.append([y, x, [(x, t)]])
    P = []
    for y, x, parts in lines:
        parts.sort(); P.append((y, parts[0][0], ''.join(t for _, t in parts)))
    hl = sorted(H.get(pg, {'L': [], 'F': []})['L'])
    mg = []                          # junta trechos na mesma linha de base (células de tabela), como no PDF
    for y, x, t in hl:
        if mg and abs(mg[-1][0] - y) < 1.2: mg[-1][2].append((x, t))
        else: mg.append([y, x, [(x, t)]])
    hl = []
    for y, x, parts in mg:
        parts.sort(); hl.append((y, parts[0][0], ' '.join(t for _, t in parts)))
    Hn = [(y, x, norm(t), t) for y, x, t in hl if norm(t)]
    used = set(); res = []; miss = []
    for y, x, t in P:
        n = norm(t)
        if len(n) < 2: continue
        best = None
        for k, (hy, hx, hn, ht) in enumerate(Hn):
            if k in used: continue
            r = 1.0 if hn == n else difflib.SequenceMatcher(None, hn, n).ratio()
            if r < 0.85: continue
            sc = r - abs(hy - y) / 1000
            if best is None or sc > best[0]: best = (sc, k)
        if best is None: miss.append('%.1f "%s"' % (y, t[:40])); continue
        k = best[1]; used.add(k); hy, hx = Hn[k][0], Hn[k][1]
        res.append((hy - y, hx - x, y, t))
    extra = ['%.1f "%s"' % (Hn[k][0], Hn[k][3][:40]) for k in range(len(Hn)) if k not in used and len(Hn[k][2]) > 3]
    mx = max([abs(r[0]) for r in res] or [0])
    if mx > lim or miss or extra:
        tot_bad += 1
        worst = max(res, key=lambda r: abs(r[0])) if res else None
        print('p%3d  max|dy|=%.2f  %s' % (pg, mx, ('pior: y=%.1f dy=%+.2f "%s"' % (worst[2], worst[0], worst[3][:30])) if worst else ''))
        if TODAS:  # (PO I, aula 1.0) TODAS=1: dy de cada linha casada
            for r in sorted(res, key=lambda r: r[2]): print('      dy=%+.2f dx=%+.2f y=%.1f "%s"' % (r[0], r[1], r[2], r[3][:40]))
        for m in miss: print('      só no PDF:', m)
        for m in extra: print('      só no HTML:', m)
print('páginas com problema:', tot_bad)
