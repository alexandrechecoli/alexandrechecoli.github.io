import sys, re
import pymupdf
pdf, nav = sys.argv[1], sys.argv[2]
d = pymupdf.open(pdf)
fp = re.findall(r'\\beamer@framepages\s*\{(\d+)\}\{(\d+)\}', open(nav, encoding='latin-1').read())
fr = {}
for k, (a, b) in enumerate(fp, 1):
    for q in range(int(a), int(b) + 1): fr[q] = k
for pg in map(int, sys.argv[3:]):
    p = d[pg - 1]; ls = []
    for b in p.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            sp = l['spans']; y = sp[0]['origin'][1]
            if 40 < y < 240: ls.append((round(y, 2), round(l['bbox'][0], 1), ''.join(s['text'] for s in sp)[:26]))
    ls.sort()
    rects = [(round(dr['rect'].y0, 2), round(dr['rect'].y1, 2)) for dr in p.get_drawings()
             if dr['rect'].width > 100 and dr['rect'].height > 10 and dr['rect'].y1 < 242]
    print('p', pg, 'f', fr.get(pg), 'caixas', sorted(set(rects))[:4])
    for x in ls: print('    %7.2f @%6.1f %s' % x)
