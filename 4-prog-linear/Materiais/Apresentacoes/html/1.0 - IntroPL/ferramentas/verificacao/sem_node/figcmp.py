"""figcmp.py pdf nav medidas.txt [limite] -> figuras do HTML x posição exata no PDF (casadas pela largura)"""
import pymupdf, re, sys
pdf, nav, med = sys.argv[1:4]; lim = float(sys.argv[4]) if len(sys.argv) > 4 else 0.6

def mul(a, b):
    return [a[0]*b[0] + a[1]*b[2], a[0]*b[1] + a[1]*b[3], a[2]*b[0] + a[3]*b[2], a[2]*b[1] + a[3]*b[3],
            a[4]*b[0] + a[5]*b[2] + b[4], a[4]*b[1] + a[5]*b[3] + b[5]]

def figs(d, pg):
    p = d[pg - 1]; H = p.rect.height; xo = {}
    for x in p.get_xobjects(): xo[x[1]] = pymupdf.Rect(x[3])
    for x in p.get_images(full=True): xo[x[7]] = pymupdf.Rect(0, 0, 1, 1)
    src = b''.join(d.xref_stream(c) for c in p.get_contents()).decode('latin-1')
    toks = re.findall(r'/[^\s/\[\]()<>]+|-?\d*\.?\d+|[A-Za-z*\'"]+|\[|\]|\(.*?(?<!\\)\)', src)
    st, ctm, stack, out = [], [1, 0, 0, 1, 0, 0], [], []
    for t in toks:
        if t == 'q': stack.append(ctm[:])
        elif t == 'Q': ctm = stack.pop() if stack else ctm
        elif t == 'cm': ctm = mul([float(v) for v in st[-6:]], ctm)
        elif t == 'Do' and st and st[-1][1:] in xo:
            bb = xo[st[-1][1:]]
            pts = [(x*ctm[0] + y*ctm[2] + ctm[4], H - (x*ctm[1] + y*ctm[3] + ctm[5])) for x, y in
                   [(bb.x0, bb.y0), (bb.x1, bb.y0), (bb.x0, bb.y1), (bb.x1, bb.y1)]]
            xs = [a for a, b in pts]; ys = [b for a, b in pts]
            if min(xs) > -5 and max(xs) < 460 and min(ys) > -5 and max(ys) < 260 and max(xs) - min(xs) > 20:
                out.append((min(xs), min(ys), max(xs), max(ys)))
        if t in ('q', 'Q', 'cm', 'Do') or re.fullmatch(r'[A-Za-z*\'"]+', t): st = []
        else: st.append(t)
    return out

fp = re.findall(r'\\beamer@framepages\s*\{(\d+)\}\{(\d+)\}', open(nav, encoding='latin-1').read())
page_of = {}
for k, (a, b) in enumerate(fp, 1):
    for p in range(int(a), int(b) + 1): page_of['%d.%d' % (k, p - int(a) + 1)] = p
HF = {}; cur = None
for line in open(med, encoding='utf-8'):
    if line.startswith('### '): cur = page_of.get(line[4:].strip()); HF.setdefault(cur, []); continue
    if line.startswith('F ') and cur:
        p = line.split(' ', 5); HF[cur].append(tuple(map(float, p[1:5])) + (p[5].strip(),))
d = pymupdf.open(pdf); bad = 0
for pg in range(1, len(d) + 1):
    P = figs(d, pg); Hh = [f for f in HF.get(pg, []) if 'ornamento' not in f[4]]
    msgs = []
    for f in Hh:
        w = f[2] - f[0]
        c = [q for q in P if abs((q[2] - q[0]) - w) < 1.0]
        if not c: msgs.append('sem par no PDF: %s (w=%.1f)' % (f[4], w)); continue
        q = min(c, key=lambda q: abs(q[0] - f[0]) + abs(q[1] - f[1]))
        dx, dy = f[0] - q[0], f[1] - q[1]
        if abs(dx) > lim or abs(dy) > lim: msgs.append('%s dx=%+.2f dy=%+.2f' % (f[4], dx, dy))
    if len(P) > len(Hh): msgs.append('PDF tem %d figuras, HTML %d' % (len(P), len(Hh)))
    if msgs: bad += 1; print('p%3d  ' % pg + ' | '.join(msgs))
print('páginas com figuras fora:', bad)
