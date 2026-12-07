# desvio vertical/horizontal por faixa: para cada bloco de conteúdo do PDF (faixas separadas por linhas em branco),
# acha o deslocamento (dy, dx) da captura do HTML que melhor coincide. Saída em pt.
import sys, os
import numpy as np
from PIL import Image
ref, hs = sys.argv[1], sys.argv[2]; pages = sys.argv[3:]
K = 192 / 72.0
def load(f): return 1 - np.asarray(Image.open(f).convert('L'), float) / 255
for pg in pages:
    r = load('%s/p-%03d.png' % (ref, int(pg))); h = load('%s/h-%03d.png' % (hs, int(pg)))
    H = min(r.shape[0], h.shape[0]) - 40; W = min(r.shape[1], h.shape[1])
    r = r[:H, :W]; h = h[:H, :W]
    rows = r.sum(1) > 0.5
    bands, y = [], 110          # ignora o título (até ~41 pt)
    while y < H:
        if rows[y]:
            y0 = y
            while y < H and (rows[y:y + 8].any()): y += 1
            if y - y0 > 4: bands.append((y0, y))
        y += 1
    out = []
    for y0, y1 in bands:
        a = r[y0:y1]; best = None
        for dy in range(-30, 31):
            if y0 + dy < 0 or y1 + dy > H: continue
            b = h[y0 + dy:y1 + dy]
            for dx in range(-12, 13, 1):
                bb = np.roll(b, -dx, axis=1)
                s = (a * bb).sum() / (np.sqrt((a * a).sum() * (bb * bb).sum()) + 1e-9)
                if best is None or s > best[0]: best = (s, dy, dx)
        out.append('y=%.0f..%.0f dy=%+.1f dx=%+.1f (%.2f)' % (y0 / K, y1 / K, best[1] / K, best[2] / K, best[0]))
    print(pg, ' | '.join(out))
