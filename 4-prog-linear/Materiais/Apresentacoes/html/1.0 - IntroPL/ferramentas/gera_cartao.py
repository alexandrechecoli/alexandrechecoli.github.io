"""Gera cartao_perfurado.tex (pasta da aula): cartão IBM de 80 colunas em TikZ, com um texto perfurado no código
Hollerith (IBM 029) e impresso na borda de cima, como nos cartões reais.
Uso: python gera_cartao.py [texto]     (padrão: a FO do modelo da dieta)

Medidas do cartão real (polegadas): 7 3/8 x 3 1/4; 1ª coluna a 0.251 da borda esquerda, passo 0.087;
linha 12 a 0.25 da borda de cima, passo 0.25 (linhas 12, 11, 0, 1, ..., 9); furo de 0.055 x 0.125."""
import io, os, sys

TEXTO = sys.argv[1] if len(sys.argv) > 1 else 'MIN Z = 5.5X1 + 24X2 + 11X3 + 25X4'

# código IBM 029: linhas perfuradas de cada caractere (12, 11, 0..9)
COD = {' ': []}
for k, c in enumerate('0123456789'):
    COD[c] = [k]
for k, c in enumerate('ABCDEFGHI'):
    COD[c] = [12, k + 1]
for k, c in enumerate('JKLMNOPQR'):
    COD[c] = [11, k + 1]
for k, c in enumerate('STUVWXYZ'):
    COD[c] = [0, k + 2]
COD.update({'.': [12, 8, 3], '+': [12, 8, 6], '=': [8, 6], '-': [11], '*': [11, 8, 4], '(': [12, 8, 5],
            ')': [11, 8, 5], ',': [0, 8, 3], '/': [0, 1], ':': [8, 2]})
assert len(TEXTO) <= 80 and all(c in COD for c in TEXTO), 'caractere fora do código'

ORDEM = [12, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]          # de cima para baixo
def yrow(r):  return -(0.25 + 0.25 * ORDEM.index(r))
def xcol(c):  return 0.251 + 0.087 * (c - 1)               # c = 1..80

L = []
L.append('% Gerado por html/ferramentas/gera_cartao.py; não editar à mão.')
L.append('%% Cartão IBM de 80 colunas com o texto "%s" perfurado (código IBM 029).' % TEXTO)
L.append('% \\cartaoPerfurado{escala}: escala 1 = tamanho real (7 3/8 x 3 1/4 polegadas).')
L.append('\\definecolor{cartaoFundo}{RGB}{246,238,212}')
L.append('\\definecolor{cartaoBorda}{RGB}{190,172,128}')
L.append('\\definecolor{cartaoDigito}{RGB}{150,122,92}')
L.append('\\definecolor{cartaoFuro}{RGB}{62,62,62}')
L.append('\\newcommand{\\cartaoPerfurado}[1]{\\begin{tikzpicture}[x=#1in, y=#1in]')
L.append('\t\\filldraw[fill=cartaoFundo, draw=cartaoBorda, line width=0.4pt, rounded corners=0.6pt]')
L.append('\t\t(0.42,0) -- (7.375,0) -- (7.375,-3.25) -- (0,-3.25) -- (0,-0.24) -- cycle;')
furos = {c: COD[ch] for c, ch in enumerate(TEXTO, start=1)}
# dígitos impressos (linhas 0 a 9), menos onde há furo
dig = []
for r in range(10):
    for c in range(1, 81):
        if r in furos.get(c, []):
            continue
        dig.append('%.3f/%.3f/%d' % (xcol(c), yrow(r), r))
L.append('\t\\foreach \\x/\\y/\\d in {%s}' % ','.join(dig))
L.append('\t\t\\node[text=cartaoDigito, font=\\tiny, scale=#1*0.92, inner sep=0pt] at (\\x,\\y) {\\d};')
# furos
rets = []
for c, rs in sorted(furos.items()):
    for r in rs:
        x, y = xcol(c), yrow(r)
        rets.append('(%.4f,%.4f) rectangle (%.4f,%.4f)' % (x - 0.0275, y + 0.0625, x + 0.0275, y - 0.0625))
L.append('\t\\fill[cartaoFuro] %s;' % ' '.join(rets))
# texto impresso na borda de cima, um caractere por coluna
txt = []
for c, ch in enumerate(TEXTO, start=1):
    if ch != ' ':
        txt.append('\t\\node[font=\\ttfamily\\tiny, scale=#1*1.25, inner sep=0pt] at (%.3f,-0.105) {%s};'
                   % (xcol(c), ch))
L.extend(txt)
L.append('\\end{tikzpicture}}')

AULA = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
out = os.path.join(AULA, 'cartao_perfurado.tex')
io.open(out, 'w', encoding='utf-8', newline='\r\n').write('\n'.join(L) + '\n')
print(out, len(dig), 'dígitos,', len(rets), 'furos')
