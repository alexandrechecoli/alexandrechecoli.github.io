"""Aula 1.0 (PO I): as tabelas `tctabularx` (\\input{tab1..tab4}) a partir do PDF compilado.

O conversor não trata o `tctabularx` (tcolorbox + tabularx com o tipo de coluna `S` do cellspace, que
desalinha as células, e a tabularx que transborda a caixa à direita). Em vez de imitar essas regras, este
script copia a geometria exata do PDF: fundos, réguas e borda viram um SVG em coordenadas do slide (pt) e o
texto vira <text> de verdade (uma palavra por <tspan>, no x e na linha de base do PDF). O passo em que cada
palavra aparece (\\onslide<n->) é deduzido comparando as páginas do frame.

Uso (da pasta html):
    python ferramentas/tabelas_aula10.py CAMINHO/IntroPL.pdf CAMINHO/IntroPL.nav index.html

Substitui no index.html o parágrafo cru "\\tcbsetwidth=0.85\\linewidth \\inputtabN" (saída do conversor)
ou uma tabela gerada antes (<svg class="pdftab" data-tab="N">), então pode ser rodado de novo.
"""
import re, sys, unicodedata
import pymupdf as fitz

PDF, NAV, HTML = sys.argv[1:4]
# frame (numeração do PDF) de cada tabela
FRAMES = {1: 15, 2: 22, 3: 67, 4: 68}

nav = open(NAV, encoding='utf-8').read()
pages = {}
for k, m in enumerate(re.finditer(r'framepages \{(\d+)\}\{(\d+)\}', nav), 1):
    pages[k] = (int(m.group(1)), int(m.group(2)))

doc = fitz.open(PDF)
ACC = {'´': '\u0301', '`': '\u0300', '˜': '\u0303', 'ˆ': '\u0302', '^': '\u0302', '¨': '\u0308', '¸': '\u0327'}
FONTS = {  # fonte do PDF -> (família, peso, estilo)
    'CMSS10': ('LM Sans', 400), 'CMSSBX10': ('LM Sans', 700), 'CMEX10': ('KaTeX_Size1', 400),
    'CMSY10': ('KaTeX_Main', 400), 'CMR10': ('KaTeX_Main', 400),
}

def col(c):
    return '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in c)

def table_box(page):
    """retângulo da tcolorbox: o maior preenchimento azul (0,0,255)."""
    best = None
    for d in page.get_drawings():
        if d.get('fill') and col(d['fill']) == '#0000ff':
            r = d['rect']
            if best is None or r.get_area() > best.get_area(): best = r
    return best

def words(page, box):
    """palavras dentro da caixa: [(texto, x, y, fonte, tamanho, cor)] com acentos OT1 recompostos."""
    out = []
    raw = page.get_text('rawdict', clip=box + (-2, -2, 6, 2))
    for b in raw['blocks']:
        for ln in b.get('lines', []):
            for sp in ln['spans']:
                font = sp['font'].split('+')[-1]
                cur = None
                for ch in sp['chars']:
                    c = ch['c']
                    if c == ' ':
                        if cur: out.append(cur); cur = None
                        continue
                    if cur is None:
                        cur = [c, ch['origin'][0], ch['origin'][1], font, sp['size'], sp['color']]
                    else:
                        cur[0] += c
                if cur: out.append(cur)
    res = []
    for w in out:
        t = w[0]
        # acento OT1 vem antes da letra: "Restri¸c˜oes" -> "Restrições"
        s, i = '', 0
        while i < len(t):
            if t[i] in ACC and i + 1 < len(t):
                s += unicodedata.normalize('NFC', t[i + 1] + ACC[t[i]]); i += 2
            else:
                s += t[i]; i += 1
        res.append((s, round(w[1], 2), round(w[2], 2), w[3], round(w[4], 2), w[5]))
    return res

def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

def path_d(d):
    # trechos encadeados formam um subcaminho só (senão o contorno arredondado não é preenchido)
    out, last = [], None
    def mv(p):
        return '' if last is not None and abs(last.x - p.x) < 0.01 and abs(last.y - p.y) < 0.01 else 'M%.2f %.2f' % (p.x, p.y)
    for it in d['items']:
        if it[0] == 'l':
            out.append(mv(it[1]) + 'L%.2f %.2f' % (it[2].x, it[2].y)); last = it[2]; continue
        elif it[0] == 'c':
            out.append(mv(it[1]) + 'C%.2f %.2f %.2f %.2f %.2f %.2f' % (it[2].x, it[2].y,
                                                                      it[3].x, it[3].y, it[4].x, it[4].y)); last = it[4]; continue
        last = None
        if it[0] == 're':
            r = it[1]; out.append('M%.2f %.2fH%.2fV%.2fH%.2fZ' % (r.x0, r.y0, r.x1, r.y1, r.x0))
        elif it[0] == 'qu':
            q = it[1]
            out.append('M%.2f %.2fL%.2f %.2fL%.2f %.2fL%.2f %.2fZ' % (q.ul.x, q.ul.y, q.ur.x, q.ur.y,
                                                                    q.lr.x, q.lr.y, q.ll.x, q.ll.y))
    # caminhos fechados com várias partes: junta os trechos contínuos (o "M" repetido não muda o preenchimento
    # de um contorno convexo, mas deixa o arquivo maior; mantém simples)
    return ''.join(out)

def build(n):
    f = FRAMES[n]; p0, p1 = pages[f]
    last = doc[p1 - 1]
    box = table_box(last)
    area = box + (-3, -3, 8, 3)
    shapes = []
    for d in last.get_drawings():
        r = d['rect']
        # réguas têm largura ou altura zero: Rect.intersects() dá falso para retângulos vazios
        if r.x1 < area.x0 or r.x0 > area.x1 or r.y1 < area.y0 or r.y0 > area.y1 or r.width > 450: continue
        if r.y0 > 240: continue  # rodapé
        dd = path_d(d)
        if d.get('fill') is not None and d['type'] in ('f', 'fs'):
            shapes.append('<path d="%s" fill="%s"/>' % (dd, col(d['fill'])))
        if d.get('color') is not None and d['type'] in ('s', 'fs'):
            shapes.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.3f"/>' % (
                dd, col(d['color']), d.get('width') or 1))
    # palavras e o passo em que aparecem
    seen = [set((w[0], w[1], w[2]) for w in words(doc[p - 1], box)) for p in range(p0, p1 + 1)]
    texts = []
    for w in words(last, box):
        step = next(k for k, s in enumerate(seen, 1) if (w[0], w[1], w[2]) in s)
        fam, wt = FONTS.get(w[3], ('LM Sans', 400))
        if w[3] not in FONTS: print('  fonte desconhecida:', w[3], w[0])
        a = ' data-on="%d-"' % step if step > 1 else ''
        cor = '' if w[5] == 0 else ' fill="#%06x"' % w[5]
        t, y = w[0], w[2]
        if w[3] == 'CMEX10' and t == 'P':
            # somatório do cmex10 (fica todo abaixo da linha de base, 1 em); no KaTeX_Size1: 0.75 em acima, 0.25 abaixo
            t, y = '∑', y + 0.75 * w[4]
        texts.append((step, w[2], '<text x="%.2f" y="%.2f" font-family="%s" font-weight="%d" font-size="%.2f"%s%s>%s</text>'
                      % (w[1], y, fam, wt, w[4], cor, a, esc(t))))
    texts.sort(key=lambda t: (t[0], t[1]))
    y0, y1 = box.y0 - 1, box.y1 + 1
    svg = ('<svg class="pdftab" data-tab="%d" viewBox="0 %.2f 453.543 %.2f" style="top:%.2fpt;height:%.2fpt">\n%s\n%s\n</svg>'
           % (n, y0, y1 - y0, y0, y1 - y0, '\n'.join(shapes), '\n'.join(t[2] for t in texts)))
    print('tab%d: frame %d, páginas %d-%d, caixa %s, %d formas, %d palavras' % (n, f, p0, p1, box, len(shapes), len(texts)))
    return svg, box

html = open(HTML, encoding='utf-8').read()
for n in FRAMES:
    svg, box = build(n)
    # espaço reservado no fluxo (para o texto e a figura do frame da bibliografia ficarem no lugar)
    # o SVG fica como filho direto da <section> (coordenadas do slide), logo antes do </section>
    hold = '<div class="pdftab-hold" data-tab="%d" style="height:%.2fpt"></div>' % (n, box.height)
    html = re.sub(r'<svg class="pdftab" data-tab="%d".*?</svg>\n' % n, '', html, flags=re.S)
    m = re.search(r'<div class="pdftab-hold" data-tab="%d"[^>]*></div>' % n, html)
    if m:
        html = html[:m.start()] + hold + html[m.end():]
        pos = m.start()
    else:
        raw = re.compile(r'(<p[^>]*>[^<]*?)\s*\\tcbsetwidth=0\.85\\linewidth \\inputtab%d</p>' % n)
        m = raw.search(html)
        if not m: sys.exit('marcador da tab%d não encontrado' % n)
        before = m.group(1)
        rep = (before + '</p>\n' if re.sub(r'<p[^>]*>', '', before).strip() else '') + hold
        html = html[:m.start()] + rep + html[m.end():]
        pos = m.start()
    end = html.index('</section>', pos)
    html = html[:end] + svg + '\n' + html[end:]
open(HTML, 'w', encoding='utf-8').write(html)
