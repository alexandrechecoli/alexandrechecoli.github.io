r"""Desenhos da força bruta (70!, frames 44-49 da aula 1.0): UMA descrição, duas saídas.
Uso (da pasta da aula):  python html/ferramentas/forcabruta_cenas.py
  -> forcabruta_cenas.tex (pasta da aula, \input no preâmbulo do IntroPL.tex: \cenaFB{1..4} e \reguaFB)
  -> html/js/anim/dados/forcabruta_cenas.js

Cada desenho é uma lista de itens (retângulo, círculo, caminho, texto, recorte, grupo), em pt, com y para baixo.
  - tikz(itens)  -> código TikZ ([x=1pt, y=-1pt]) para o .tex/PDF
  - json         -> js/anim/dados/forcabruta_cenas.js, que o forcabruta.js desenha e anima no HTML
Assim o fim de cada animação do HTML é o mesmo desenho do PDF.

Item: dict com 't' (rect, circle, path, text, clip, endclip, grp, endgrp) e as chaves da forma, mais
  fill, stroke, sw (largura do traço), op (opacidade), tag (para a animação), on (1 ou 2: só nesse passo),
  js (True: só no HTML, para a animação; o PDF não desenha).
"""
import math, json

# ---------- números ----------
T_S = 13.8e9 * 365.25 * 86400          # idade do universo (s) = 4.355e17
N70 = math.factorial(70)
CASOS = [dict(comp=1, taxa=1e6), dict(comp=1, taxa=1e9),
         dict(comp=5.10e14 / 1e-8, taxa=1e9),               # superfície 5.10e14 m², computadores de 0.1 mm
         dict(comp=1e40 * 1.083e21 / 1e-12, taxa=1e9)]      # 10^40 Terras de 1.083e21 m³
for c in CASOS:
    c['total'] = c['comp'] * c['taxa'] * T_S
    c['frac'] = c['total'] / N70
    c['log'] = math.log10(c['total'])


def sci(x):
    """'4.4 × 10^23' (ponto decimal, como no slide)"""
    e = math.floor(math.log10(abs(x)))
    m = x / 10 ** e
    if round(m, 1) >= 10:
        m /= 10; e += 1
    return '%.1f × 10^%s' % (m, ('−%d' % -e) if e < 0 else e)


# ---------- cores ----------
LINE, MAR, TERRA, TERRAB, COMP = '5b7a99', 'a9cbe8', 'b5d9a8', '7fae74', '6d84a0'
CAIXA, PAPEL, CONSOLE, LUZ, AMBAR, VERDE, CINZA = 'e3eaf2', 'f6f9fc', '4a5d73', '6e8197', 'f0b429', '8fd18a', 'c9d3dc'
RAIO, FITA, BLUE, RED, TXT, BRANCO = '9fb2c6', '7a5a2a', '0061a5', 'b8140b', '445566', 'ffffff'   # RED = BrickRed


class Tr:
    """transformação (translação + escala) aplicada direto nas coordenadas"""
    def __init__(self, tx=0, ty=0, s=1): self.tx, self.ty, self.s = tx, ty, s
    def p(self, x, y): return (round(self.tx + self.s * x, 3), round(self.ty + self.s * y, 3))
    def l(self, v): return round(self.s * v, 3)


def rect(L, T, x, y, w, h, **k):
    x0, y0 = T.p(x, y)
    d = dict(t='rect', x=x0, y=y0, w=T.l(w), h=T.l(h), **k)
    if 'rx' in k: d['rx'] = T.l(k['rx'])
    if 'sw' in k: d['sw'] = T.l(k['sw'])
    L.append(d); return d


def circle(L, T, cx, cy, r, **k):
    x, y = T.p(cx, cy)
    d = dict(t='circle', cx=x, cy=y, r=T.l(r), **k)
    if 'sw' in k: d['sw'] = T.l(k['sw'])
    L.append(d); return d


def path(L, T, segs, **k):
    """segs: [('M', x, y), ('L', x, y), ('C', x1, y1, x2, y2, x, y), ('Z',)] em coordenadas locais"""
    out = []
    for s in segs:
        if s[0] == 'Z':
            out.append(['Z'])
        else:
            pts = [T.p(s[i], s[i + 1]) for i in range(1, len(s), 2)]
            out.append([s[0]] + [c for p in pts for c in p])
    d = dict(t='path', d=out, **k)
    if 'sw' in k: d['sw'] = T.l(k['sw'])
    L.append(d); return d


def text(L, T, x, y, s, anchor='start', size=8, fill=TXT, **k):
    x0, y0 = T.p(x, y)
    d = dict(t='text', x=x0, y=y0, s=s, anchor=anchor, size=size, fill=fill, **k)
    L.append(d); return d


def arco(cx, cy, r, a0, a1):
    """arco (ângulos em rad, y para baixo) como uma curva cúbica (para arcos de até ~90 graus)"""
    k = 4 / 3 * math.tan((a1 - a0) / 4) * r
    p0 = (cx + r * math.cos(a0), cy + r * math.sin(a0)); p1 = (cx + r * math.cos(a1), cy + r * math.sin(a1))
    c0 = (p0[0] - k * math.sin(a0), p0[1] + k * math.cos(a0)); c1 = (p1[0] + k * math.sin(a1), p1[1] - k * math.cos(a1))
    return ('C', c0[0], c0[1], c1[0], c1[1], p1[0], p1[1])


# continentes (caminhos com quadráticas relativas, raio de referência 45, centro na origem)
BLOBS = ['M-40,-22 q8,-14 24,-10 q10,4 6,14 q-6,9 -2,18 q2,10 -10,12 q-12,0 -14,-12 q-2,-10 -4,-22 z',
         'M2,-34 q12,-6 22,0 q6,8 -2,14 q-10,4 -16,-2 q-8,-6 -4,-12 z',
         'M10,-6 q14,-4 22,6 q6,12 -4,24 q-8,8 -14,0 q-6,-10 -4,-30 z',
         'M-6,26 q8,-4 12,4 q0,8 -8,8 q-6,-4 -4,-12 z']


def blob_segs(src):
    import re
    toks = re.findall(r'[Mqz]|-?\d+(?:\.\d+)?', src)
    segs, i, cur, ini = [], 0, (0, 0), (0, 0)
    while i < len(toks):
        c = toks[i]
        if c == 'M':
            cur = ini = (float(toks[i + 1]), float(toks[i + 2])); segs.append(('M',) + cur); i += 3
        elif c == 'q':
            qx, qy = cur[0] + float(toks[i + 1]), cur[1] + float(toks[i + 2])
            px, py = cur[0] + float(toks[i + 3]), cur[1] + float(toks[i + 4])
            segs.append(('C', cur[0] + 2 / 3 * (qx - cur[0]), cur[1] + 2 / 3 * (qy - cur[1]),
                         px + 2 / 3 * (qx - px), py + 2 / 3 * (qy - py), px, py))
            cur = (px, py); i += 5
        elif c == 'z':
            segs.append(('Z',)); cur = ini; i += 1
        else:
            raise ValueError(c)
    return segs


# ---------- desenhos ----------
LUZES_ON = {2: AMBAR, 6: VERDE, 8: AMBAR, 11: VERDE, 13: VERDE, 17: AMBAR, 19: VERDE, 22: AMBAR, 24: VERDE}


def computador(L, T, tag='pc'):
    """computador dos anos 1950: duas unidades de fita (bobinas) e o console de luzes; 128 x 82 em volta de (0,0)"""
    L.append(dict(t='grp', tag=tag))
    rect(L, T, -64, 38, 128, 4, rx=1, fill=CINZA, stroke=LINE, sw=0.8)
    for x0 in (-42, 42):
        rect(L, T, x0 - 19, -38, 38, 76, rx=2, fill=CAIXA, stroke=LINE, sw=1)
        rect(L, T, x0 - 14, -33, 28, 42, rx=1.5, fill=PAPEL, stroke=LINE, sw=0.7)
        for y0 in (-22, -3):
            circle(L, T, x0, y0, 8, fill=BRANCO, stroke=LINE, sw=0.9)
            cx, cy = T.p(x0, y0)
            L.append(dict(t='grp', tag='bobina', cx=cx, cy=cy, dir=1 if x0 < 0 else -1))
            circle(L, T, x0, y0, 4.2, fill=RAIO)
            for i in range(3):
                a = i * 2 * math.pi / 3
                path(L, T, [('M', x0, y0), ('L', x0 + 6.5 * math.cos(a - 0.35), y0 + 6.5 * math.sin(a - 0.35)),
                            arco(x0, y0, 6.5, a - 0.35, a + 0.35), ('Z',)], fill=BRANCO)
            circle(L, T, x0, y0, 1.4, fill=LINE)
            L.append(dict(t='endgrp'))
        path(L, T, [('M', x0 - 8, -22), ('L', x0 - 8, -3)], stroke=FITA, sw=0.6)
        for i in range(3):
            rect(L, T, x0 - 12 + 9 * i, 18, 6, 2.2, rx=0.6, fill=CINZA)
    rect(L, T, -20, -38, 40, 76, rx=2, fill=CAIXA, stroke=LINE, sw=1)
    rect(L, T, -16, -33, 32, 34, rx=1.5, fill=CONSOLE)
    for r in range(5):
        for c in range(5):
            circle(L, T, -11.2 + 5.6 * c, -27.4 + 5.6 * r, 1.7, fill=LUZES_ON.get(5 * r + c, LUZ), tag='luz')
    for i in range(6):
        rect(L, T, -14 + 5 * i, 8, 2.4, 6, rx=0.8, fill=CINZA, stroke=LINE, sw=0.4)
    rect(L, T, -14, 22, 28, 3, rx=1, fill=CINZA)
    L.append(dict(t='endgrp'))


def selo(L, T, tag='selo'):
    L.append(dict(t='grp', tag=tag))
    circle(L, T, 0, 0, 14, fill=BRANCO, stroke=RED, sw=1.3)
    text(L, T, 0, 2.7, '×1000', 'middle', 7.5 * T.s, fill=RED)
    L.append(dict(t='endgrp'))


def terra(L, T, r, quad=True, tag='terra', sw=1):
    """a Terra em volta de (0,0): oceano, continentes, a cobertura de computadores (quadradinhos) e o contorno"""
    L.append(dict(t='grp', tag=tag))
    circle(L, T, 0, 0, r, fill=MAR)
    cx, cy = T.p(0, 0)
    L.append(dict(t='clip', cx=cx, cy=cy, r=T.l(r)))
    k = r / 45
    for b in BLOBS:
        path(L, Tr(T.tx, T.ty, T.s * k), blob_segs(b), fill=TERRA, stroke=TERRAB, sw=0.6 / k)
    if quad:
        q, n = 5, 0
        x = -r
        while x < r:
            y = -r
            while y < r:
                xc, yc = x + q / 2, y + q / 2
                if xc * xc + yc * yc <= (r + q) ** 2:
                    n += 1
                    ordem = (x + r) / (2 * r) * 0.8 + ((n * 37) % 23) / 23 * 0.2   # varredura da esquerda, com ruído fixo
                    rect(L, T, x, y, q, q, fill=COMP, stroke=BRANCO, sw=0.5, op=0.62, tag='quad', ordem=round(ordem, 3))
                y += q
            x += q
    L.append(dict(t='endclip'))
    circle(L, T, 0, 0, r, stroke=LINE, sw=sw)
    L.append(dict(t='endgrp'))


def terra_peq(L, T, r, sw=0.45):
    """Terra pequena (as outras): oceano, continentes, véu dos computadores"""
    circle(L, T, 0, 0, r, fill=MAR)
    k = r / 45
    for b in BLOBS:
        path(L, Tr(T.tx, T.ty, T.s * k), blob_segs(b), fill=TERRA)
    circle(L, T, 0, 0, r, fill=COMP, op=0.35, stroke=LINE, sw=sw)


# ---------- as cenas dos 4 casos (200 x 175 pt) ----------
W, H = 200, 175
CX, CY = 100, 56          # centro da cena
GRADE = 15                # caso 4: passo da grade de Terras
RP = 6.9                  # caso 4: raio das Terras pequenas


def cena(k):
    """k = 0..3"""
    c = CASOS[k]
    L = []
    L.append(dict(t='grp', tag='cena'))
    if k <= 1:
        computador(L, Tr(CX, 62, 1.0))
        if k == 1:
            L.append(dict(t='grp', tag='vel'))
            for x, y in ((8, 40), (2, 60), (8, 80)):
                path(L, Tr(), [('M', x, y), ('L', x + 16, y)], stroke=LINE, sw=1.2, cap='round')
            L.append(dict(t='endgrp'))
            selo(L, Tr(178, 18, 1))
    elif k == 2:
        terra(L, Tr(CX, CY, 1), 46)
    else:
        L.append(dict(t='grp', tag='terras', cx=CX, cy=CY))
        for j in range(-3, 3):
            for i in range(-6, 7):
                terra_peq(L, Tr(CX + GRADE * i, CY + GRADE * j, 1), RP)
        L.append(dict(t='endgrp'))
        L.append(dict(t='grp', tag='rot40'))
        rect(L, Tr(), 46, 96, 108, 14, rx=2, fill=BRANCO, stroke=LINE, sw=0.6)
        text(L, Tr(), CX, 106, '10^40 Terras (aqui, só algumas)', 'middle', 8, fill=TXT)
        L.append(dict(t='endgrp'))
        # só no HTML: a Terra grande do começo da animação (coberta e com o gomo cortado)
        L.append(dict(t='grp', tag='terraGrande', js=True, cx=CX, cy=CY, r=46))
        terra(L, Tr(CX, CY, 1), 46, tag='terraG')
        L.append(dict(t='endgrp'))
    L.append(dict(t='endgrp'))
    # linha do tempo
    TL = 124
    path(L, Tr(), [('M', 16, TL), ('L', 184, TL)], stroke=LINE, sw=1.2)
    path(L, Tr(), [('M', 184, TL - 4), ('L', 184, TL + 4)], stroke=LINE, sw=1)
    path(L, Tr(), [('M', 16, TL), ('L', 184, TL)], stroke=BLUE, sw=2.2, cap='round', on=2, tag='prog')
    # big bang: núcleo âmbar com dois anéis cada vez mais claros (o universo se expandindo); no HTML os anéis se
    # abrem a partir do núcleo quando o relógio começa a correr
    circle(L, Tr(), 16, TL, 8.5, stroke=AMBAR, sw=0.8, op=0.4, tag='anel')
    circle(L, Tr(), 16, TL, 6, stroke=AMBAR, sw=0.9, op=0.75, tag='anel')
    circle(L, Tr(), 16, TL, 3.4, fill=AMBAR, stroke='c98a00', sw=0.4)
    text(L, Tr(), 16, 136, 'big bang', 'middle')
    text(L, Tr(), 184, 136, 'hoje', 'middle')
    circle(L, Tr(), 16, TL, 3, fill=BLUE, on=1, tag='dot')
    circle(L, Tr(), 184, TL, 3, fill=BLUE, on=2, tag='dot')
    # barra: verificadas / 70!
    text(L, Tr(), 16, 150, 'alocações verificadas', 'start')
    text(L, Tr(), 184, 150, '0', 'end', fill=BLUE, on=1, tag='ver')
    text(L, Tr(), 184, 150, sci(c['total']), 'end', fill=BLUE, on=2, tag='ver', valor=c['total'])
    rect(L, Tr(), 16, 154, 168, 9, rx=1.5, fill=BRANCO, stroke=LINE, sw=0.6)
    if c['frac'] > 1e-3:
        rect(L, Tr(), 16, 154, round(168 * c['frac'], 3), 9, fill=BLUE, op=0.8, on=2, tag='fill')
    text(L, Tr(), 16, 172, '0%', 'start')
    text(L, Tr(), 184, 172, '100% = 70!', 'end')
    pct = ('%d%%' % round(100 * c['frac'])) if c['frac'] > 1e-3 else sci(100 * c['frac']) + ' %'
    text(L, Tr(), 100, 172, pct, 'middle', fill=RED, on=2, tag='pct')
    return L


# ---------- régua do resumo (390 x 92 pt) ----------
RW, RH = 390, 92
X0, X100, EIXO = 12, 362, 64


def xr(e): return round(X0 + (X100 - X0) * e / 100, 3)


def regua():
    L = []
    path(L, Tr(), [('M', X0, EIXO), ('L', X100 + 4, EIXO)], stroke=LINE, sw=0.8)
    for e in range(0, 101, 10):
        path(L, Tr(), [('M', xr(e), EIXO), ('L', xr(e), EIXO + (4 if e % 50 else 5.5))], stroke=LINE, sw=0.6)
        text(L, Tr(), xr(e), EIXO + 14, '10^%d' % e, 'middle', 7, fill='778899')
    path(L, Tr(), [('M', X0, EIXO), ('L', xr(CASOS[3]['log']), EIXO)], stroke=BLUE, sw=2.2, cap='round',
         op=0.8, tag='trilha')
    xf = xr(math.log10(N70))
    path(L, Tr(), [('M', xf, EIXO), ('L', xf, 18)], stroke=RED, sw=0.8)
    path(L, Tr(), [('M', xf, 18), ('L', xf + 10, 21.5), ('L', xf, 25), ('Z',)], fill=RED)
    text(L, Tr(), xf + 3, 36, '70!', 'start', 9, fill=RED)
    pos = [70, 128, xr(CASOS[2]['log']), 330]
    for k, c in enumerate(CASOS):
        L.append(dict(t='grp', tag='m%d' % (k + 1), x=xr(c['log'])))
        xa, xi = xr(c['log']), pos[k]
        path(L, Tr(), [('M', xa, EIXO), ('L', xi, 56)], stroke=LINE, sw=0.6)
        circle(L, Tr(), xa, EIXO, 2, fill=BLUE)
        if k <= 1:
            computador(L, Tr(xi, 45, 0.25), tag='mini')
            if k == 1:
                selo(L, Tr(xi + 17, 33, 0.5), tag='mselo')
        elif k == 2:
            terra(L, Tr(xi, 43.5, 1), 12.5, quad=False, tag='mini', sw=0.6)
            circle(L, Tr(), xi, 43.5, 12.5, fill=COMP, op=0.55)
        else:
            for dx, dy in ((-7.5, 5), (7.5, 5), (0, -7.5)):
                terra_peq(L, Tr(xi + dx, 43.5 + dy, 1), 7.5)
        text(L, Tr(), xi, 22, sci(c['total']), 'middle', 8, fill=BLUE)
        L.append(dict(t='endgrp'))
    return L


# ---------- saída TikZ ----------
CORES = {}


def cor(h):
    nome = 'fb' + h
    CORES[h] = nome
    return nome


def tex_txt(s):
    import re
    s = s.replace(' × ', '\\,$\\times$\\,').replace('×', '$\\times$').replace('%', '\\%')
    s = re.sub(r'10\^(−?)(\d+)', lambda m: '10\\textsuperscript{%s%s}' % ('$-$' if m.group(1) else '', m.group(2)), s)
    return s


def tikz(L, w, h):
    o = ['\\begin{tikzpicture}[x=1pt, y=-1pt]', '\\useasboundingbox (0,0) rectangle (%g,%g);' % (w, h)]
    for d in L:
        if d.get('js'):
            o.append('%JS'); continue
        t = d['t']
        if t == 'grp':
            o.append('%%<%s>' % d.get('tag', '')); continue
        if t == 'endgrp':
            o.append('%</>'); continue
        if t == 'clip':
            o.append('\\begin{scope}\\clip (%g,%g) circle[radius=%gpt];' % (d['cx'], d['cy'], d['r'])); continue
        if t == 'endclip':
            o.append('\\end{scope}'); continue
        opts = []
        if t != 'text':
            if d.get('fill'): opts.append('fill=' + cor(d['fill']))
            if d.get('stroke'): opts.append('draw=' + cor(d['stroke'])); opts.append('line width=%gpt' % d.get('sw', 0.4))
            if d.get('op') is not None: opts.append('opacity=%g' % d['op'])
            if d.get('cap') == 'round': opts.append('line cap=round')
            if d.get('rx'): opts.append('rounded corners=%gpt' % d['rx'])
        if t == 'rect':
            s = '\\path[%s] (%g,%g) rectangle (%g,%g);' % (','.join(opts), d['x'], d['y'], d['x'] + d['w'], d['y'] + d['h'])
        elif t == 'circle':
            s = '\\path[%s] (%g,%g) circle[radius=%gpt];' % (','.join(opts), d['cx'], d['cy'], d['r'])
        elif t == 'path':
            ps = []
            for seg in d['d']:
                if seg[0] == 'M': ps.append('(%g,%g)' % tuple(seg[1:]))
                elif seg[0] == 'L': ps.append('-- (%g,%g)' % tuple(seg[1:]))
                elif seg[0] == 'C': ps.append('.. controls (%g,%g) and (%g,%g) .. (%g,%g)' % tuple(seg[1:]))
                else: ps.append('-- cycle')
            s = '\\path[%s] %s;' % (','.join(opts), ' '.join(ps))
        elif t == 'text':
            anc = {'start': 'base west', 'middle': 'base', 'end': 'base east'}[d['anchor']]
            s = ('\\node[anchor=%s, inner sep=0pt, text=%s, font=\\fontsize{%g}{%g}\\selectfont] at (%g,%g) {%s};'
                 % (anc, cor(d['fill']), d['size'], d['size'] * 1.2, d['x'], d['y'], tex_txt(d['s'])))
        if d.get('on'):
            s = '\\only<%d>{%s}' % (d['on'], s)
        o.append(s)
    # tira os blocos só do HTML (entre %JS e o fim do grupo dele)
    out, pulo, prof = [], False, 0
    for linha in o:
        if linha == '%JS':
            pulo, prof = True, 0; continue
        if pulo:
            if linha == '%</>':
                if prof == 0: pulo = False
                else: prof -= 1
            elif linha.startswith('%<'): prof += 1
            continue
        if not linha.startswith('%'):
            out.append(linha)
    out.append('\\end{tikzpicture}')
    return '\n'.join(out)


def bloco_tex():
    """bloco do preâmbulo: cores + \\cenaFB{1..4} + \\reguaFB"""
    cenas = [tikz(cena(k), W, H) for k in range(4)]
    reg = tikz(regua(), RW, RH)
    o = ['% ---------- Força bruta (70!): cenas dos 4 casos e a régua do resumo ----------',
         '% gerado por html/ferramentas/forcabruta_cenas.py (o mesmo desenho vai para o HTML: html/js/anim/dados/forcabruta_cenas.js)']
    for h, nome in sorted(CORES.items(), key=lambda x: x[1]):
        o.append('\\definecolor{%s}{HTML}{%s}' % (nome, h.upper()))
    for k, c in enumerate(cenas):
        o.append('\\newcommand{\\fbCena%s}{%%\n%s}' % ('ABCD'[k], c))
    o.append('\\newcommand{\\cenaFB}[1]{\\ifcase#1\\or\\fbCenaA\\or\\fbCenaB\\or\\fbCenaC\\or\\fbCenaD\\fi}')
    o.append('\\newcommand{\\reguaFB}{%%\n%s}' % reg)
    return '\n'.join(o) + '\n'


def bloco_js():
    dados = {'cenas': [cena(k) for k in range(4)], 'regua': regua(), 'W': W, 'H': H, 'RW': RW, 'RH': RH,
             'casos': [{'total': c['total'], 'frac': c['frac'], 'log': c['log']} for c in CASOS],
             'grade': GRADE, 'rp': RP, 'cx': CX, 'cy': CY}
    return ('/* gerado por html/ferramentas/forcabruta_cenas.py: os desenhos da força bruta (70!), os mesmos do PDF */\n'
            'window.FB_CENAS = ' + json.dumps(dados, ensure_ascii=False, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    import io as _io
    _io.open('forcabruta_cenas.tex', 'w', encoding='utf-8', newline=chr(13)+chr(10)).write(bloco_tex())
    _io.open('html/js/anim/dados/forcabruta_cenas.js', 'w', encoding='utf-8', newline=chr(10)).write(bloco_js())
    print('ok forcabruta_cenas.tex + html/js/anim/dados/forcabruta_cenas.js')
