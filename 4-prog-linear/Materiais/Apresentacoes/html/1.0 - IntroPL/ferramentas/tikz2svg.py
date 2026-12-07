"""tikz2svg.py aula.tex pasta_html -- cada tikzpicture da aula vira figura (PO I, aula 2.0).

O conversor (tex2html.py) não reproduz TikZ. Este script compila cada `tikzpicture` do documento (na ordem em que
aparecem, fora do preâmbulo) à parte, com o PRÓPRIO preâmbulo da aula, na classe `standalone` em modo beamer: fontes,
cores e macros são as mesmas do PDF, e a caixa é a do desenho (a mesma que ele ocupa no frame). Cada passo (overlay) do
desenho é uma página: o desenho k gera `tikz/tikz-k.pdf` (um passo) ou `tikz/tikz-k-1.pdf`, `tikz-k-2.pdf`, ...
(vários). As figuras ficam em `<pasta_html>/ferramentas/tikz/`, e o tex2html.py troca o k-ésimo tikzpicture por elas
(`\\includegraphics`, com `\\only<n>` quando há passos). Rodar ANTES do tex2html.py, sempre que um desenho mudar.
"""
import os, re, subprocess, sys, shutil
import pymupdf

tex, out = sys.argv[1], sys.argv[2]
s = open(tex, encoding='utf-8').read()
k = s.index('\\begin{document}')
pre, body = s[:k], s[k:]
m = re.search(r'^[ \t]*\\documentclass\[([^\]]*)\]\{beamer\}', pre, re.M)   # a linha de verdade (não a comentada)
opts = m.group(1)
xc = re.search(r'xcolor\s*=\s*\{([^}]*)\}', opts)          # xcolor={...}: as chaves atrapalham as opções do standalone
opts = re.sub(r'xcolor\s*=\s*\{[^}]*\}\s*,?', '', opts).strip(' ,')
pre = pre.replace(m.group(0), ('\\PassOptionsToPackage{%s}{xcolor}\n' % xc.group(1) if xc else '')
                  + '\\documentclass[beamer,border=0pt,%s]{standalone}' % opts
                  # (PO I, aula 1.0) \input{...} e figuras relativos à pasta do .tex (a compilação é em tikz/_tmp)
                  + '\n\\makeatletter\\def\\input@path{{%s/}}\\makeatother'
                  % os.path.dirname(os.path.abspath(tex)).replace('\\', '/'))
pre = re.sub(r'\\AtBeginSection\[\]\{', r'\\AtBeginSection[]{\\iffalse', pre)   # sem capas de seção
pre = re.sub(r'(\\AtBeginSection\[\]\{\\iffalse.*?\n)\}', r'\1\\fi}', pre, count=1, flags=re.S)

body = re.sub(r'(?<!\\)%[^\n]*', '', body)        # sem comentários, como no tex2html.py (a mesma contagem k)
pics, i = [], 0
while True:
    a = body.find('\\begin{tikzpicture}', i)
    if a < 0:
        break
    b = body.index('\\end{tikzpicture}', a) + len('\\end{tikzpicture}')
    pics.append(('tikz-%d' % (len(pics) + 1), body[a:b])); i = b
# (PO I, aula 1.0) figuras feitas por macros do preâmbulo (figmacros.py): uma figura por chamada diferente
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import figmacros
    _vistos = set()
    for _a, _b, _nome, _txt in figmacros.achar(body):
        if _nome not in _vistos:
            _vistos.add(_nome); pics.append((_nome, _txt))
    EXTRAS = list(getattr(figmacros, 'EXTRAS', []))     # figuras só das animações (convertidas para SVG aqui)
    pics.extend(EXTRAS)
except ImportError:
    EXTRAS = []
    pass

dst = os.path.join(out, 'ferramentas', 'tikz')
os.makedirs(dst, exist_ok=True)
for f in os.listdir(dst):
    f = os.path.join(dst, f)
    shutil.rmtree(f) if os.path.isdir(f) else os.remove(f)
tmp = os.path.join(dst, '_tmp')
os.makedirs(tmp, exist_ok=True)
# o standalone em modo beamer não recorta a página: a caixa do desenho (largura, altura, profundidade) e a posição
# dela na página (\pdfsavepos, gravada no log na hora de montar a página) dão o retângulo a recortar
MARCA = ('\\setbox0\\hbox{%%\n%s}%%\n'
         '\\edef\\tzw{\\noexpand\\write-1{TIKZPOS \\noexpand\\the\\noexpand\\pdflastxpos\\space'
         '\\noexpand\\the\\noexpand\\pdflastypos\\space\\the\\wd0\\space\\the\\ht0\\space\\the\\dp0}}%%\n'
         '\\leavevmode\\pdfsavepos\\tzw\\box0\n')


# geometria do desenho (para as animações sobre a figura): a caixa do TikZ e a origem e os vetores unitários (1,0,0),
# (0,1,0), (0,0,1) no sistema da tela do TikZ; caminhos [overlay] não mexem na caixa
SONDA = ('\\path[overlay] (current bounding box.south west);\\pgfgetlastxy{\\tza}{\\tzb}'
         '\\path[overlay] (current bounding box.north east);\\pgfgetlastxy{\\tzc}{\\tzd}'
         '\\path[overlay] (0,0,0);\\pgfgetlastxy{\\tze}{\\tzf}'
         '\\path[overlay] (1,0,0);\\pgfgetlastxy{\\tzg}{\\tzh}'
         '\\path[overlay] (0,1,0);\\pgfgetlastxy{\\tzi}{\\tzj}'
         '\\path[overlay] (0,0,1);\\pgfgetlastxy{\\tzk}{\\tzl}'
         '\\immediate\\write-1{TIKZBB \\tza\\space\\tzb\\space\\tzc\\space\\tzd\\space\\tze\\space\\tzf\\space'
         '\\tzg\\space\\tzh\\space\\tzi\\space\\tzj\\space\\tzk\\space\\tzl}\n')


def geometria(log):
    """por página: caixa e vetores em bp, com a origem da figura no canto de cima à esquerda (y para baixo)"""
    out = []
    for m in re.finditer(r'TIKZBB((?:\s*-?[\d.]+pt){12})', log.replace('\n', '')):   # o log quebra em 79 colunas
        v = [float(x) * 72 / 72.27 for x in re.findall(r'(-?[\d.]+)pt', m.group(1))]
        x0, y0, x1, y1, ox, oy = v[:6]
        img = lambda x, y: [round(x - x0, 3), round(y1 - y, 3)]
        o = img(ox, oy)
        vec = lambda x, y: [round(x - ox, 3), round(-(y - oy), 3)]
        out.append({'w': round(x1 - x0, 3), 'h': round(y1 - y0, 3), 'o': o,
                    'ex': vec(v[6], v[7]), 'ey': vec(v[8], v[9]), 'ez': vec(v[10], v[11])})
    return out


GEO = {}


def caixas(log):
    """[(x0, y0, x1, y1) em pt do PDF, origem no topo] na ordem das páginas"""
    out = []
    for m in re.finditer(r'TIKZPOS (\d+) (\d+) ([\d.]+)pt\s*([\d.]+)pt\s*([\d.]+)pt', log):
        x, y = int(m.group(1)) / 65536.0, int(m.group(2)) / 65536.0          # sp -> pt (TeX), origem embaixo
        w, h, dp = float(m.group(3)), float(m.group(4)), float(m.group(5))
        out.append((x, y + h, x + w, y - dp))
    return out


for nome, pic in pics:
    if pic.endswith('\\end{tikzpicture}'):
        j = pic.rindex('\\end{tikzpicture}')
        pic = pic[:j] + SONDA + pic[j:]
    doc = pre + '\\begin{document}\n\\begin{standaloneframe}\n' + MARCA % pic + '\\end{standaloneframe}\n\\end{document}\n'
    open(os.path.join(tmp, 't.tex'), 'w', encoding='utf-8').write(doc)
    for _ in range(2):
        r = subprocess.run(['pdflatex', '-interaction=nonstopmode', 't.tex'], cwd=tmp, capture_output=True, text=True,
                           encoding='latin-1')
    if r.returncode or not os.path.isfile(os.path.join(tmp, 't.pdf')):
        sys.exit('erro ao compilar a figura %s (veja %s)' % (nome, os.path.join(tmp, 't.log')))
    d = pymupdf.open(os.path.join(tmp, 't.pdf'))
    log = open(os.path.join(tmp, 't.log'), encoding='latin-1').read()
    cx = caixas(log)
    g = geometria(log)
    GEO[nome] = g[-len(d):] if g else []
    assert len(cx) == len(d), (nome, len(cx), len(d))
    names = [nome + '.pdf'] if len(d) == 1 else ['%s-%d.pdf' % (nome, p + 1) for p in range(len(d))]
    for p, nm in enumerate(names):
        H = d[p].rect.height
        k = 72 / 72.27                                                         # pt (TeX) -> bp (PDF)
        x0, yt, x1, yb = cx[p]
        r = pymupdf.Rect(x0 * k, H - yt * k, x1 * k, H - yb * k)
        # (PO I, aula 1.0) desenho que passa da própria caixa (ex.: a legenda do mapa): o recorte ganha a folga
        # figmacros.FOLGA[prefixo] = (esq, cima, dir, baixo) em pt; o ajustes da aula compensa na margem da <img>
        for _pref, _f in getattr(sys.modules.get('figmacros'), 'FOLGA', {}).items():
            if nome.startswith(_pref):
                r = pymupdf.Rect(r.x0 - _f[0], r.y0 - _f[1], r.x1 + _f[2], r.y1 + _f[3])
        e = pymupdf.open(); q = e.new_page(width=r.width, height=r.height)
        q.show_pdf_page(q.rect, d, p, clip=r)
        e.save(os.path.join(dst, nm)); e.close()
    print('%s: %d passo(s), %.2f x %.2f pt' % (nome, len(d), r.width, r.height))
    d.close()
shutil.rmtree(tmp)
# figuras auxiliares (figmacros.EXTRAS): o tex2html.py só converte as usadas no .tex; estas vão para SVG aqui
for nome, _t in EXTRAS:
    os.makedirs(os.path.join(out, 'img', 'tikz'), exist_ok=True)
    subprocess.run(['pdftocairo', '-svg', '-noshrink', '-nocenter', os.path.join(dst, nome + '.pdf'),
                    os.path.join(out, 'img', 'tikz', nome + '.svg')], check=True, capture_output=True)
# geometria para as animações (js/anim/tikzgeo.js): window.TIKZGEO['tikz-k'][passo-1] = {w, h, o, ex, ey, ez} em pt da
# figura (origem no canto de cima à esquerda, y para baixo): ponto (a,b,c) = o + a*ex + b*ey + c*ez
import json
js = os.path.join(out, 'js', 'anim', 'tikzgeo.js')
open(js, 'w', encoding='utf-8').write('/* gerado por ferramentas/tikz2svg.py: geometria dos desenhos TikZ */\nwindow.TIKZGEO = '
                                      + json.dumps(GEO, separators=(',', ':')) + ';\n')
print('geometria:', js)
