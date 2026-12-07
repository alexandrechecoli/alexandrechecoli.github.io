"""tikzcmp.py pdf nav medidas.txt pasta_tikz [limite]  (PO I, aula 1.0)

Posição das figuras compiladas à parte (tikz2svg.py: img/tikz/NOME.svg <- ferramentas/tikz/NOME.pdf) no HTML x PDF.
No PDF da aula essas figuras não são imagens (o desenho está direto na página), então a posição é achada pelos textos:
cada palavra da figura (só letras e números) é procurada na página, e o deslocamento mais votado (página - figura) é
a posição do canto da figura. Imprime dx, dy (HTML - PDF) em pt por figura e página.
"""
import re, sys, os, collections
import pymupdf

pdf, nav, med, tdir = sys.argv[1:5]
lim = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
fp = re.findall(r'\\beamer@framepages\s*\{(\d+)\}\{(\d+)\}', open(nav, encoding='latin-1').read())
pages = []
for k, (a, b) in enumerate(fp, 1):
    for p in range(int(a), int(b) + 1): pages.append((p, '%d.%d' % (k, p - int(a) + 1)))
step_page = {fs: p for p, fs in pages}
d = pymupdf.open(pdf)
ok = re.compile(r'^[A-Za-z0-9]+$')
_fw = {}
def figwords(nome):
    if nome not in _fw:
        f = os.path.join(tdir, nome + '.pdf')
        _fw[nome] = [(w[0], w[1], w[4]) for w in pymupdf.open(f)[0].get_text('words') if ok.match(w[4])] \
            if os.path.isfile(f) else []
    return _fw[nome]

cur = None
for ln in open(med, encoding='utf-8'):
    m = re.match(r'### (\S+)', ln)
    if m: cur = step_page.get(m.group(1)); continue
    m = re.match(r'F ([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+) img/tikz/(\S+)\.svg', ln)
    if not m or cur is None: continue
    x0, y0 = float(m.group(1)), float(m.group(2)); nome = m.group(5)
    fw = figwords(nome)
    if not fw: print('p%3d %-12s sem texto na figura' % (cur, nome)); continue
    pw = collections.defaultdict(list)
    for w in d[cur - 1].get_text('words'): pw[w[4]].append((w[0], w[1]))
    votos = collections.Counter()
    for fx, fy, t in fw:
        for px, py in pw.get(t, []):
            votos[(round(px - fx, 1), round(py - fy, 1))] += 1
    if not votos: print('p%3d %-12s não achada no PDF' % (cur, nome)); continue
    (ox, oy), n = votos.most_common(1)[0]
    dx, dy = x0 - ox, y0 - oy
    if abs(dx) >= lim or abs(dy) >= lim:
        print('p%3d %-12s dx=%+.2f dy=%+.2f  (PDF %.2f, %.2f; %d/%d palavras)' % (cur, nome, dx, dy, ox, oy, n, len(fw)))
