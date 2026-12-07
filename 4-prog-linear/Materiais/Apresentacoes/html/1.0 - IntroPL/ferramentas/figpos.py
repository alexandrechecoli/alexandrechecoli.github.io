"""figpos.py arquivo.pdf pag1 pag2 ... -> caixa (pt, origem no topo) de cada XObject desenhado (figuras do \\includegraphics)
e linhas de texto (linha de base) da página."""
import pymupdf, re, sys

def mul(a, b):
    return [a[0]*b[0] + a[1]*b[2], a[0]*b[1] + a[1]*b[3], a[2]*b[0] + a[3]*b[2], a[2]*b[1] + a[3]*b[3],
            a[4]*b[0] + a[5]*b[2] + b[4], a[4]*b[1] + a[5]*b[3] + b[5]]

d = pymupdf.open(sys.argv[1])
for pg in map(int, sys.argv[2:]):
    p = d[pg - 1]; H = p.rect.height
    xo = {}
    for x in p.get_xobjects():          # (xref, name, invoker, bbox)
        xo[x[1]] = (x[0], pymupdf.Rect(x[3]))
    for x in p.get_images(full=True):
        xo[x[7]] = (x[0], pymupdf.Rect(0, 0, 1, 1))
    src = b''.join(d.xref_stream(c) for c in p.get_contents()).decode('latin-1')
    toks = re.findall(r'/[^\s/\[\]()<>]+|-?\d*\.?\d+|[A-Za-z*\'"]+|\[|\]|\(.*?(?<!\\)\)', src)
    st, ctm, stack = [], [1, 0, 0, 1, 0, 0], []
    print('== pagina', pg)
    for t in toks:
        if t == 'q': stack.append(ctm[:])
        elif t == 'Q': ctm = stack.pop() if stack else ctm
        elif t == 'cm':
            m = [float(v) for v in st[-6:]]; ctm = mul(m, ctm)
        elif t == 'Do':
            nm = st[-1][1:]
            if nm in xo:
                xref, bb = xo[nm]
                pts = [(bb.x0, bb.y0), (bb.x1, bb.y0), (bb.x0, bb.y1), (bb.x1, bb.y1)]
                tp = [(x*ctm[0] + y*ctm[2] + ctm[4], x*ctm[1] + y*ctm[3] + ctm[5]) for x, y in pts]
                xs = [a for a, b in tp]; ys = [H - b for a, b in tp]
                print('  fig %-8s x=%.2f..%.2f  y=%.2f..%.2f  (w=%.2f h=%.2f)' % (nm, min(xs), max(xs), min(ys), max(ys), max(xs)-min(xs), max(ys)-min(ys)))
        if t in ('q', 'Q', 'cm', 'Do') or re.fullmatch(r'[A-Za-z*\'"]+', t): st = []
        else: st.append(t)
    for b in p.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            s = l['spans']
            if s[0]['font'].startswith('CM') and 40 < s[0]['origin'][1] < 245:
                print('  txt y=%.2f x=%.2f %s' % (s[0]['origin'][1], s[0]['bbox'][0], ''.join(x['text'] for x in s)[:40]))
