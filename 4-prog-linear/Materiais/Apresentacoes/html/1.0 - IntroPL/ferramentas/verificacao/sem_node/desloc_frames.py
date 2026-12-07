"""desloc_frames.py todas.txt figs.txt arquivo.nav [espalhamento_max]  (PO I, aula 1.0)

Junta, por frame, o dy (HTML - PDF) de todas as linhas casadas (saída de `TODAS=1 linhas.py`) e das figuras
(saída de `figcmp.py`) em todos os passos. Frame com desvio UNIFORME (max - min <= espalhamento_max, padrão
0.8 pt) e mediana acima de 0.3 pt -> sugere `.frame.fN .fc { transform: translateY(-mediana) }`.
Os demais (espaçamento interno diferente) são listados para ajuste à mão.
"""
import re, sys, statistics

todas, figs, nav = sys.argv[1:4]
lim = float(sys.argv[4]) if len(sys.argv) > 4 else 0.8
fp = re.findall(r'\\beamer@framepages\s*\{(\d+)\}\{(\d+)\}', open(nav, encoding='latin-1').read())
frame_of = {}
for k, (a, b) in enumerate(fp, 1):
    for p in range(int(a), int(b) + 1): frame_of[p] = k

dys = {}
pg = None
for l in open(todas, encoding='utf-8'):
    m = re.match(r'p\s*(\d+)\s+max', l)
    if m: pg = int(m.group(1)); continue
    m = re.match(r'\s+dy=([+-][\d.]+) dx=([+-][\d.]+)', l)
    if m and pg:
        # títulos de bloco centrados casam com dx grande: o dy vale do mesmo jeito
        dys.setdefault(frame_of[pg], []).append(float(m.group(1)))
for l in open(figs, encoding='utf-8'):
    m = re.match(r'p\s*(\d+)\s+(.*)', l)
    if not m: continue
    for d in re.findall(r'dy=([+-][\d.]+)', m.group(2)):
        dys.setdefault(frame_of[int(m.group(1))], []).append(float(d))

uni, rest = [], []
for f in sorted(dys):
    v = dys[f]
    md = statistics.median(v); sp = max(v) - min(v)
    if abs(md) <= 0.3 and sp <= lim: continue
    (uni if sp <= lim else rest).append((f, md, sp, min(v), max(v), len(v)))
print('/* deslocamento uniforme (mediana; espalhamento <= %.1f pt) */' % lim)
for f, md, sp, a, b, n in uni:
    print('.frame.f%d .fc { transform: translateY(%.2fpt); }   /* %d medidas, %.2f..%.2f */' % (f, -md, n, a, b))
print('\n/* NÃO uniformes (ajustar à mão): frame, mediana, espalhamento, min, max, n */')
for f, md, sp, a, b, n in rest:
    print('f%d  med %+.2f  esp %.2f  [%+.2f, %+.2f]  n=%d' % (f, md, sp, a, b, n))
