"""Tabuleiro de hexágonos da WW2 (aula 1.0, frames 32–33): mosaico da foto de ../img/WW2_1.pdf.

uso (da pasta html):  python ferramentas/ww2_mapa.py ../img/WW2_1.pdf js/anim/dados/ww2mapa.js
Gera Anim.figData.ww2mapa = { R, hexes: [[cx, cy, cinza, terreno, extra], ...] } em unidades da figura (488.4 × 304.4).
  - extra = 1: hexágono FORA da foto (colunas q = -7…-1 e depois da última), para o tabuleiro expandido ocupar o slide
    inteiro; o cinza é um ruído determinístico e o terreno segue a mesma regra (a costa continua a reta);
  - grade de hexágonos "flat-top" de raio R = 14, colunas a cada 1.5 R, linhas a cada √3 R (colunas ímpares deslocadas);
  - cinza = média da foto num disco de 0.85 R em volta do centro (o mosaico que substitui a foto);
  - terreno: m (mar) acima da linha da costa y = 112 + 0.12 x; p (praia) numa faixa logo abaixo, onde a foto é clara;
    f (floresta) onde a terra é escura (cinza < 80); t (terra) no resto.
"""
import sys, json, math, io
import numpy as np
from PIL import Image
try:
    import pymupdf as fitz
except ImportError:
    import fitz

src, dst = sys.argv[1], sys.argv[2]
z = 3
pm = fitz.open(src)[0].get_pixmap(matrix=fitz.Matrix(z, z))
A = np.asarray(Image.open(io.BytesIO(pm.tobytes('png'))).convert('L')).astype(float)
W, H, R = 488.4, 304.4, 14
dx, dy = 1.5 * R, math.sqrt(3) * R


def terreno(cx, cy, g):
    yc = 112 + 0.12 * cx
    if cy < yc - 6:
        return 'm'
    if cy < yc + 22:
        return 'p' if g > 150 or cy > yc + 4 else 'm'
    return 'f' if g < 80 else 't'


QMIN, XMAX = -7, W + 150
out, q = [], QMIN
while q * dx - R < XMAX:
    r = 0
    while True:
        cx, cy = q * dx, r * dy + (dy / 2 if q % 2 else 0)
        if cy - dy / 2 > H:
            break
        extra = cx < -R / 2 or cx > W + R / 2
        if extra:
            n = math.sin(q * 12.9898 + r * 78.233) * 43758.5453; n = n - math.floor(n)      # ruído em [0, 1)
            g = 120 + 80 * n
            t = terreno(cx, cy, 200)
            if t == 't' and n < 0.13: t = 'f'
            out.append([round(cx, 2), round(cy, 2), round(g), t, 1])
        else:
            y0, y1 = int(max(0, cy - R) * z), int(min(H, cy + R) * z)
            x0, x1 = int(max(0, cx - R) * z), int(min(W, cx + R) * z)
            ys, xs = np.mgrid[y0:y1, x0:x1]
            m = ((xs / z - cx) ** 2 + (ys / z - cy) ** 2) < (0.85 * R) ** 2
            g = float(A[ys[m], xs[m]].mean()) if m.any() else 255.0
            out.append([round(cx, 2), round(cy, 2), round(g), terreno(cx, cy, g), 0])
        r += 1
    q += 1
with open(dst, 'w', encoding='utf-8') as f:
    f.write('/* Gerado por ferramentas/ww2_mapa.py a partir de %s */\n' % src.replace('\\', '/').split('/')[-1])
    f.write('(window.Anim.figData = window.Anim.figData || {})["ww2mapa"] = ')
    json.dump({'R': R, 'hexes': out}, f, separators=(',', ':'))
    f.write(';\n')
print(len(out), 'hexágonos')
