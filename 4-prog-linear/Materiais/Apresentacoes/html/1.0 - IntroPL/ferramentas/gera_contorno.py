"""Extrai o contorno dos EUA de img/USA.svg (desenho do professor no Inkscape) e grava como caminho TikZ,
nas coordenadas do SVG (mm, y para baixo). Uso: python gera_contorno.py USA.svg saida.tex"""
import io, re, sys

s = io.open(sys.argv[1], encoding='utf-8').read()
d = re.search(r'<path[^>]* d="([^"]{3000,})"', s).group(1)
tok = re.findall(r'[mlhvzMLHVZ]|-?[\d.]+(?:e-?\d+)?', d)
pts, x, y, cmd, i = [], 0.0, 0.0, None, 0
while i < len(tok):
    t = tok[i]
    if t.isalpha():
        cmd = t
        i += 1
        if cmd in 'zZ':
            continue
    if cmd in 'mlML':
        a, b = float(tok[i]), float(tok[i + 1])
        i += 2
        if cmd.islower():
            x += a; y += b
        else:
            x, y = a, b
        cmd = {'m': 'l', 'M': 'L'}.get(cmd, cmd)
    elif cmd in 'hH':
        a = float(tok[i]); i += 1
        x = x + a if cmd == 'h' else a
    elif cmd in 'vV':
        a = float(tok[i]); i += 1
        y = y + a if cmd == 'v' else a
    pts.append((x, y))

linhas, linha = [], []
for px, py in pts:
    linha.append('(%.2f,%.2f)' % (px, py))
    if len(linha) == 8:
        linhas.append(' -- '.join(linha)); linha = []
if linha:
    linhas.append(' -- '.join(linha))
out = '% Contorno dos EUA (de img/USA.svg, coordenadas do SVG em mm; usar com y negativo)\n'
out += '\\newcommand{\\contornoEUA}[1]{\\path[#1] ' + '\n  -- '.join(linhas) + ' -- cycle;}\n'
io.open(sys.argv[2], 'w', encoding='utf-8').write(out)
print(len(pts), 'pontos')
