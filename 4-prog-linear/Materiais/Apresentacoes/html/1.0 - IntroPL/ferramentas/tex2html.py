"""Converte uma apresentação Beamer (.tex) no modelo de slides HTML (ver ../contexto.md).

Uso:
    python tex2html.py apresentacao.tex pasta_saida [--modelo PASTA_HTML_MODELO] [--forcar]

- pasta_saida recebe index.html, as figuras convertidas (img/) e uma cópia do
  "motor" do modelo (css/, js/, lib/, fonts/, ferramentas/, contexto.md).
- --modelo: pasta html que serve de modelo (padrão: a pasta acima desta).
- Por segurança, NÃO sobrescreve um index.html existente (ele pode ter animações
  feitas à mão). Use --forcar para sobrescrever.

Requisitos: Python 3 com PyMuPDF (pip install pymupdf) e pdftocairo no PATH
(vem com o MiKTeX/TeX Live ou com o Poppler).
"""
import re, json, sys, os, shutil, subprocess, argparse, html as H

try:
    import pymupdf as fitz
except ImportError:
    try:
        import fitz
    except ImportError:
        sys.exit('Instale o PyMuPDF:  python -m pip install pymupdf')

ap = argparse.ArgumentParser()
ap.add_argument('tex'); ap.add_argument('saida')
ap.add_argument('--modelo', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap.add_argument('--forcar', action='store_true')
args = ap.parse_args()

SRC = os.path.abspath(args.tex); TEXDIR = os.path.dirname(SRC)
OUTDIR = os.path.abspath(args.saida); MODELO = os.path.abspath(args.modelo)
OUT = os.path.join(OUTDIR, 'index.html')
if os.path.exists(OUT) and not args.forcar:
    sys.exit('%s já existe (pode conter animações feitas à mão). Use --forcar para sobrescrever.' % OUT)
os.makedirs(OUTDIR, exist_ok=True)
tex = open(SRC, encoding='utf-8').read()

TEXTWIDTH = 403.7          # \textwidth do Beamer 16:9 com margens 30pt / 20pt (em pt PDF)
SVG_MAX = 1.0e6            # SVG maior que isso vira PNG (ex.: superfícies do pgfplots)
warnings = []
counters = {'eq': 0, 'alg': 0}

# ---------- preâmbulo ----------
def strip_comments(s):
    return re.sub(r'(?<!\\)%[^\n]*', '', s)

pre, body = tex.split('\\begin{document}', 1)
body = body.split('\\end{document}', 1)[0]
# código de lstlisting é verbatim: guarda antes de tirar os comentários (% pode fazer parte do código)
LISTINGS = []
def _keep_lst(m):
    LISTINGS.append((m.group(1) or '', m.group(2)))
    return '\\begin{lstlisting}@@LST%d@@\\end{lstlisting}' % (len(LISTINGS) - 1)
body = re.sub(r'\\begin\{lstlisting\}(\[[^\]\n]*\])?(.*?)\\end\{lstlisting\}', _keep_lst, body, flags=re.S)
pre = strip_comments(pre); body = strip_comments(body)

# (PO I, aula 1.2) legendas numeradas: \label depois de \caption dentro de table/figure -> número (tabelas e figuras
# têm contadores separados, como no LaTeX). Calculado antes da conversão porque o \ref pode vir antes do \label.
LABELS, CAP_ENV, CAP_COUNT = {}, [], {'table': 0, 'figure': 0}
def _labels(src):
    env, cnt, last = [], {'table': 0, 'figure': 0}, None
    for m in re.finditer(r'\\begin\{(table|figure)\*?\}|\\end\{(table|figure)\*?\}|\\caption\b|\\label\{([^}]*)\}', src):
        if m.group(1): env.append(m.group(1)); last = None
        elif m.group(2):
            if env: env.pop()
            last = None
        elif m.group(0).startswith('\\caption'):
            k = env[-1] if env else 'figure'; cnt[k] += 1; last = cnt[k]
        elif last is not None: LABELS[m.group(3).strip()] = last
_labels(body)
# pacote comment: \includecomment{x} -> ambiente transparente; \excludecomment{x} -> some
for nm in re.findall(r'\\excludecomment\{([^}]*)\}', pre):
    body = re.sub(r'\\begin\{%s\}.*?\\end\{%s\}' % (re.escape(nm), re.escape(nm)), '', body, flags=re.S)
for nm in re.findall(r'\\includecomment\{([^}]*)\}', pre):
    body = re.sub(r'\\(begin|end)\{%s\}' % re.escape(nm), '', body)

# \semitransp{\item ...} (aula 10: \newcommand{\semitransp}[2][15]{\textcolor{fg!#1}{#2}}): o \item fica dentro
# das chaves, o que quebraria a divisão da lista -> vira \item \semitransp{...} (o rótulo do Beamer usa a cor
# própria do "enumerate item", então só o texto fica claro)
def _semitransp_items(s):
    out, i = [], 0
    for m in re.finditer(r'\\semitransp\s*\{\s*\\item\b', s):
        if m.start() < i: continue
        a = s.index('{', m.start()); d = 0
        for j in range(a, len(s)):
            if s[j] == '{' and s[j - 1] != '\\': d += 1
            elif s[j] == '}' and s[j - 1] != '\\':
                d -= 1
                if d == 0: break
        inner = s[a + 1:j].lstrip()[len('\\item'):]
        out.append(s[i:m.start()]); out.append('\\item \\semitransp{%s}' % inner); i = j + 1
    out.append(s[i:]); return ''.join(out)
body = _semitransp_items(body)

# \onslide<2->{\item ...} (aula 2): o \item fica dentro das chaves e quebraria a divisão da lista -> \item<2-> ...
# (no Beamer os dois escondem o item inteiro, rótulo incluído)
def _overlay_items(s):
    out, i = [], 0
    for m in re.finditer(r'\\(?:onslide|uncover|visible)\s*<([^>]*)>\s*\{\s*\\item\b', s):
        if m.start() < i: continue
        a = s.index('{', m.start()); d = 0
        for j in range(a, len(s)):
            if s[j] == '{' and s[j - 1] != '\\': d += 1
            elif s[j] == '}' and s[j - 1] != '\\':
                d -= 1
                if d == 0: break
        inner = s[a + 1:j].lstrip()[len('\\item'):]
        out.append(s[i:m.start()]); out.append('\\item<%s> %s' % (m.group(1), inner.strip())); i = j + 1
    out.append(s[i:]); return ''.join(out)
body = _overlay_items(body)
# \justify (ragged2e) = \justifying
body = re.sub(r'\\justify(?![a-zA-Z])', r'\\justifying', body)

# (PO I, aula 2.0) \[ ... \] = equation* (amsmath); o (?<!\\) deixa de fora o \\[2pt] (quebra de linha com espaço)
body = re.sub(r'(?<!\\)\\\[(.*?)(?<!\\)\\\]', lambda m: '\\begin{equation*}' + m.group(1) + '\\end{equation*}', body,
              flags=re.S)

# (PO I, aula 2.0) tikzpicture -> figura compilada à parte por ferramentas/tikz2svg.py (rodar antes): o k-ésimo
# desenho vira \includegraphics{@tikz/tikz-k}; com passos, \includegraphics<n>{@tikz/tikz-k-n} (uma figura por passo)
TIKZDIR = os.path.join(OUTDIR, 'ferramentas', 'tikz')
def _tikz(s):
    out, i, n = [], 0, 0
    while True:
        a = s.find('\\begin{tikzpicture}', i)
        if a < 0: break
        b = s.index('\\end{tikzpicture}', a) + len('\\end{tikzpicture}')
        n += 1
        if os.path.isfile(os.path.join(TIKZDIR, 'tikz-%d.pdf' % n)):
            rep = '\\includegraphics{@tikz/tikz-%d}' % n
        else:
            parts, k = [], 1
            while os.path.isfile(os.path.join(TIKZDIR, 'tikz-%d-%d.pdf' % (n, k))):
                parts.append('\\includegraphics<%d>{@tikz/tikz-%d-%d}' % (k, n, k)); k += 1
            rep = ''.join(parts)
            if not parts:
                warnings.append('tikzpicture %d sem figura: rode ferramentas/tikz2svg.py antes' % n); rep = s[a:b]
        out.append(s[i:a]); out.append(rep); i = b
    out.append(s[i:]); return ''.join(out)
body = _tikz(body)
# (PO I, aula 1.0) \medskip/\smallskip/\bigskip no começo de um parágrafo (modo vertical: depois de linha em branco,
# talvez com um \justifying no meio) é espaço vertical (6/3/12 pt); no meio do texto continua ignorado
body = re.sub(r'(\n[ \t]*\n(?:[ \t]*\\justifying[ \t]*\n)?[ \t]*)\\(med|small|big)skip(?![a-zA-Z])',
              lambda m: m.group(1) + '\\vspace{%dpt}' % {'small': 3, 'med': 6, 'big': 12}[m.group(2)], body)
# (PO I, aula 1.0) {\centering ... \par} (grupo que termina o parágrafo dentro dele): ambiente ctrgrp. Figuras sozinhas
# ({\centering \includegraphics...\par}) ficam como estavam (o parágrafo de figuras já é centralizado)
def _ctrgrp(s):
    out, i = [], 0
    while True:
        a = s.find('{\\centering', i)
        if a < 0: break
        d, j = 0, a
        while j < len(s):
            if s[j] == '\\': j += 2; continue
            if s[j] == '{': d += 1
            elif s[j] == '}':
                d -= 1
                if d == 0: break
            j += 1
        inner = s[a + len('{\\centering'):j]
        if re.search(r'\\par\s*$', inner) and not re.fullmatch(r'\s*\\includegraphics\s*(\[[^\]]*\])?\s*\{[^}]*\}\s*\\par\s*', inner):
            out.append(s[i:a]); out.append('\\begin{ctrgrp}%s\\end{ctrgrp}' % re.sub(r'\\par\s*$', '', inner)); i = j + 1
        else:
            out.append(s[i:a + 1]); i = a + 1
    out.append(s[i:]); return ''.join(out)
body = _ctrgrp(body)
# (PO I, aula 1.0) \column{w} (forma de comando) = \begin{column}{w} ... até o próximo \column ou \end{columns}
def _column_cmd(m):
    partes = re.split(r'\\column\s*(\{[^{}]*\})', m.group(2))
    out = partes[0]
    for k in range(1, len(partes), 2):
        out += '\\begin{column}%s%s\\end{column}\n' % (partes[k], partes[k + 1])
    return m.group(1) + out + m.group(3)
body = re.sub(r'(\\begin\{columns\}(?:\[[^\]]*\])?)(.*?)(\\end\{columns\})',
              lambda m: _column_cmd(m) if re.search(r'\\column\s*\{', m.group(2)) else m.group(0), body, flags=re.S)
# (PO I, aula 1.0) figuras feitas por macros do preâmbulo (ferramentas/figmacros.py, compiladas pelo tikz2svg.py)
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import figmacros
    _fm = figmacros.achar(body)
    for _a, _b, _nome, _txt in reversed(_fm):
        _k, _parts = 1, []
        while os.path.isfile(os.path.join(TIKZDIR, '%s-%d.pdf' % (_nome, _k))):   # figura com passos
            _parts.append('\\includegraphics<%d>{@tikz/%s-%d}' % (_k, _nome, _k)); _k += 1
        if os.path.isfile(os.path.join(TIKZDIR, _nome + '.pdf')):
            body = body[:_a] + '\\includegraphics{@tikz/%s}' % _nome + body[_b:]
        elif _parts:
            body = body[:_a] + ''.join(_parts) + body[_b:]
        else:
            warnings.append('figura %s sem PDF: rode ferramentas/tikz2svg.py antes' % _nome)
except ImportError:
    pass

def meta(cmd):
    m = re.search(r'\\' + cmd + r'\s*(\[([^\]]*)\])?\s*\{', pre)
    if not m: return '', ''
    i = m.end() - 1; d = 0
    for j in range(i, len(pre)):
        if pre[j] == '{': d += 1
        elif pre[j] == '}':
            d -= 1
            if d == 0:
                full = pre[i + 1:j]
                return (m.group(2) or full).strip(), full.strip()
    return '', ''

# cores: \definecolor + algumas cores dvipsnames comuns
COLORS = {'black': '#000000', 'white': '#ffffff', 'red': '#ff0000', 'green': '#00ff00', 'blue': '#0000ff',
          'cyan': '#00ffff', 'magenta': '#ff00ff', 'yellow': '#ffff00', 'orange': '#ff8000', 'gray': '#808080',
          'BrickRed': '#b6321d', 'ForestGreen': '#009b55', 'RoyalBlue': '#0071bc', 'Orange': '#f58137',
          'Maroon': '#af3235', 'NavyBlue': '#006eb8', 'OliveGreen': '#3c8031', 'Purple': '#99479b',
          'Gray': '#949698', 'Green': '#00a64f', 'Blue': '#2d2f92', 'Red': '#ed1b23', 'Black': '#000000',
          'Cyan': '#00aeef', 'Magenta': '#ec008c', 'Yellow': '#fff200', 'Plum': '#92268f', 'Sepia': '#671800'}
# xcolor={...,svgnames}: carregado depois de dvipsnames, redefine os nomes em comum
if re.search(r'\\documentclass\[[^\]]*svgnames', strip_comments(tex)):
    COLORS.update({'Orange': '#ffa500', 'Blue': '#0000ff', 'Green': '#008000', 'Gray': '#808080', 'Red': '#ff0000',
                   'Cyan': '#00ffff', 'Magenta': '#ff00ff', 'Yellow': '#ffff00', 'Purple': '#800080', 'Maroon': '#800000',
                   'NavyBlue': '#000080', 'RoyalBlue': '#4169e1', 'ForestGreen': '#228b22', 'Plum': '#dda0dd'})
def color_hex(spec):
    """'Gray!5', 'MyBlue', 'blue!60' -> #rrggbb (mistura com branco, como o xcolor)"""
    parts = spec.strip().split('!')
    c = COLORS.get(parts[0], '#000000')
    if len(parts) >= 2 and parts[1].strip():
        t = float(parts[1]) / 100; o = COLORS.get(parts[2], '#ffffff') if len(parts) > 2 else '#ffffff'
        a = [int(c[k:k + 2], 16) for k in (1, 3, 5)]; b = [int(o[k:k + 2], 16) for k in (1, 3, 5)]
        c = '#%02x%02x%02x' % tuple(round(x * t + y * (1 - t)) for x, y in zip(a, b))
    return c
def color_model(model, val):
    """\\cellcolor[HTML]{9AFF99} etc. (PO I, aula 2.0): com modelo, o valor é a cor; sem modelo, um nome (color_hex)"""
    if not model: return color_hex(val)
    v = val.strip()
    if model == 'HTML': return '#' + v.lower()
    if model == 'RGB': return '#%02x%02x%02x' % tuple(int(float(x)) for x in v.split(','))
    if model == 'rgb': return '#%02x%02x%02x' % tuple(round(float(x) * 255) for x in v.split(','))
    if model == 'gray': return '#%02x%02x%02x' % ((round(float(v) * 255),) * 3)
    return color_hex(val)
for m in re.finditer(r'\\definecolor\{(\w+)\}\{(\w+)\}\{([^}]*)\}', pre):
    name, model, val = m.groups()
    try:
        if model == 'RGB':
            r, g, b = [int(float(v)) for v in val.split(',')]
        elif model == 'rgb':
            r, g, b = [round(float(v) * 255) for v in val.split(',')]
        elif model == 'HTML':
            COLORS[name] = '#' + val.strip().lower(); continue
        elif model == 'cmyk':
            c, mm, y, k = [float(v) for v in val.split(',')]
            r, g, b = [round(255 * (1 - x) * (1 - k)) for x in (c, mm, y)]
        else: continue
        COLORS[name] = '#%02x%02x%02x' % (r, g, b)
    except ValueError:
        pass
used_colors = {}
def color_class(name):
    base = name.split('!')[0]
    if base not in COLORS:
        warnings.append('cor desconhecida (use \\definecolor ou acrescente em COLORS): ' + name)
        return 'c-' + re.sub(r'\W', '', base.lower())
    cls = 'c-' + re.sub(r'\W', '', base.lower())
    used_colors[cls] = COLORS[base]
    return cls

# ---------- figuras ----------
sizes = {}
def raster_dpi(src, pm):
    """resolução que o pdfTeX usa para PNG/JPG (PO I, aula 1.0): a gravada no arquivo (PNG pHYs, JFIF em
    pol. ou cm); sem ela, 72 dpi (1 px = 1 bp). O PyMuPDF devolve 96 quando não há resolução no arquivo, o que
    deixava essas figuras com 3/4 do tamanho."""
    try:
        from PIL import Image
        im = Image.open(src)
        if im.format == 'JPEG':
            u, d = im.info.get('jfif_unit'), im.info.get('jfif_density')
            if d and u == 1: return float(d[0])
            if d and u == 2: return float(d[0]) * 2.54
            return 72.0
        if im.info.get('dpi'): return float(im.info['dpi'][0]) or 72.0
        return 72.0
    except Exception:
        return pm.xres or 72

def find_figure(f):
    cands = []
    gpm = re.search(r'\\graphicspath\{((?:\{[^{}]*\})*)\}', pre)
    paths = [''] + (re.findall(r'\{([^{}]*)\}', gpm.group(1)) if gpm else [])
    for gp in paths:
        for ext in ['', '.pdf', '.png', '.jpg', '.jpeg']:
            cands.append(os.path.join(TEXDIR, gp, f + ext))
    for c in cands:
        if os.path.isfile(c): return c
    return None

def figure(f):
    """converte a figura (uma vez) e devolve (url relativa, largura natural em pt)"""
    if f in sizes: return sizes[f]
    if f.startswith('@tikz/'):   # (PO I, aula 2.0) desenho TikZ compilado à parte (tikz2svg.py) -> img/tikz/
        src = os.path.join(TIKZDIR, f[6:] + '.pdf')
        src = src if os.path.isfile(src) else None
    else:
        src = find_figure(f)
    if not src:
        warnings.append('figura não encontrada: ' + f); sizes[f] = ('img/' + f, 100.0); return sizes[f]
    if f.startswith('@tikz/'):
        rel = 'tikz/' + f[6:] + '.pdf'
    else:
        rel = os.path.relpath(src, TEXDIR).replace('\\', '/')
        rel = rel[4:] if rel.startswith('img/') else rel
    stem, ext = os.path.splitext(rel)
    os.makedirs(os.path.join(OUTDIR, 'img', os.path.dirname(stem)), exist_ok=True)
    if ext.lower() == '.pdf':
        r = fitz.open(src)[0].rect   # CropBox, como o \includegraphics
        out_svg = os.path.join(OUTDIR, 'img', stem + '.svg')
        subprocess.run(['pdftocairo', '-svg', '-noshrink', '-nocenter', src, out_svg], check=True, capture_output=True)
        if os.path.getsize(out_svg) > SVG_MAX:
            os.remove(out_svg)
            subprocess.run(['pdftocairo', '-png', '-r', '300', '-cropbox', '-singlefile', src, os.path.join(OUTDIR, 'img', stem)],
                           check=True, capture_output=True)
            url = 'img/' + stem + '.png'
        else:
            url = 'img/' + stem + '.svg'
        sizes[f] = (url, r.width)
    else:
        dst = os.path.join(OUTDIR, 'img', rel); shutil.copyfile(src, dst)
        pm = fitz.Pixmap(src); dpi = raster_dpi(src, pm)
        sizes[f] = ('img/' + rel, pm.width * 72.0 / dpi)
    return sizes[f]

# ---------- utilidades de parsing ----------
def group(s, i):
    """s[i] == '{' -> (conteúdo, índice após '}')"""
    assert s[i] == '{', (s[i:i + 40])
    d = 0
    for j in range(i, len(s)):
        c = s[j]
        if c == '{' and s[j - 1] != '\\': d += 1
        elif c == '}' and s[j - 1] != '\\':
            d -= 1
            if d == 0: return s[i + 1:j], j + 1
    raise ValueError('grupo sem fim: ' + s[i:i + 60])

def bracket(s, i, o='[', c=']'):
    assert s[i] == o
    d = 0
    for j in range(i, len(s)):
        if s[j] == o: d += 1
        elif s[j] == c:
            d -= 1
            if d == 0: return s[i + 1:j], j + 1
    raise ValueError('colchete sem fim')

def skipws(s, i):
    while i < len(s) and s[i] in ' \t\n': i += 1
    return i

def env_end(s, i, name):
    """i aponta após \\begin{name}; retorna (corpo, índice após \\end{name})"""
    d = 1
    pat = re.compile(r'\\(begin|end)\{' + re.escape(name) + r'\}')
    for m in pat.finditer(s, i):
        d += 1 if m.group(1) == 'begin' else -1
        if d == 0: return s[i:m.start()], m.end()
    raise ValueError('ambiente sem fim: ' + name)

def fixmath(m):
    # no Beamer (texto sans + matemática serif), \text{} dentro de fórmulas usa a fonte sans
    m = m.replace('\\text{', '\\textsf{')
    # \textbf{} dentro de fórmula também é fonte de texto: cmssbx10 (sans negrito), não o negrito serifado (aula 3)
    m = re.sub(r'\\textbf\{([^{}]*)\}', r'\\textsf{\\textbf{\1}}', m)
    m = re.sub(r'\\color\{(\w+)\}', lambda x: '\\color{' + COLORS.get(x.group(1), x.group(1)) + '}', m)
    # (PO I, aula 1.3) matrizes (\left[\begin{array}...): no TeX as linhas ficam a \baselineskip (13.55pt); no KaTeX a
    # 1.2em (13.09pt) -> \arraystretch 1.035 (menos no array dos cases, trocados acima, que têm o deles)
    m = re.sub(r'(?<!\\kern-0\.4em)\\begin\{array\}', r'{\\def\\arraystretch{1.035}\\begin{array}', m)
    m = re.sub(r'\\end\{array\}(?!\\kern-0\.5em)', r'\\end{array}}', m)
    # (PO I, aula 1.3) \onslide<n->{...} dentro de fórmula: \htmlData do KaTeX (trust no slides.js) -> span com
    # data-on, que o slides.js trata como os outros overlays (invisível, ocupando espaço, como no Beamer)
    #    O grupo do \onslide é um átomo comum no TeX (a relação no começo dele não tem espaço antes): chaves extras
    while True:
        mm = re.search(r'\\(?:onslide|uncover|visible)\s*<([^>]*)>\s*(?=\{)', m)
        if not mm: break
        arg, j = group(m, mm.end())
        m = m[:mm.start()] + '\\htmlData{on=%s}{{%s}}' % (mm.group(1), arg) + m[j:]
    # cases do amsmath: \left\lbrace + array{@{}l@{\quad}l@{}} com \arraystretch 1.2 -> linhas de 1.2\baselineskip
    # (16.26pt). O cases do KaTeX tem 1.2 x 1.2em fixo (15.7pt) e ignora \arraystretch; o array respeita (KaTeX
    # usa 1.2em por linha: 1.242 x 1.2em = 16.26pt), mas não aceita @{}: \kern tira o \arraycolsep das pontas (aula 9)
    m = re.sub(r'\\begin\{cases\}', r'\\left\\{{\\def\\arraystretch{1.242}\\kern-0.4em\\begin{array}{ll}', m)
    m = re.sub(r'\\end\{cases\}', r'\\end{array}\\kern-0.5em}\\right.', m)
    # \_ do OT1 (aula 4): \kern.06em \vbox{\hrule width.3em} -> régua de 0.4pt sobre a linha de base (o "_" do KaTeX
    # é um caractere mais largo e mais baixo)
    m = m.replace('\\_', '\\kern0.06em\\rule{0.3em}{0.4pt}')
    return H.escape(m, quote=False)

def has_top_justifying(body):
    depth = 0
    for m in re.finditer(r'\\(begin|end)\{[^}]*\}|\\justifying', body):
        t = m.group(0)
        if t.startswith('\\begin'): depth += 1
        elif t.startswith('\\end'): depth -= 1
        elif depth == 0: return True
    return False

def overlay_wrap(spec, nodes, attr='data-on'):
    real = [k for k in nodes if not (k[0] == 'p' or (k[0] == 'i' and not k[1].strip()))]
    # termina em fórmula em destaque? (depois dela o TeX continua o parágrafo; ver vert() em conv)
    ends_eq = bool(real) and real[-1][0] == 'b' and len(real[-1]) > 2 and real[-1][2]
    tag = lambda h: re.sub(r'^<(\w+)', lambda m: '<%s %s="%s"' % (m.group(1), attr, spec), h, count=1)
    if len(real) == 1 and real[0][0] == 'b':
        return ('b', tag(real[0][1]), ends_eq)
    if any(k[0] == 'b' for k in nodes):
        # o atributo vai em cada bloco (sem <div> em volta): as regras de espaçamento do css entre irmãos
        # (".tcb + ol", ".block + p"...) continuam valendo (aula 9; antes era um div.ov-block)
        return ('b', '\n'.join(tag(h) for h in blocks_list(nodes)), ends_eq)
    return ('i', '<span %s="%s">%s</span>' % (attr, spec, inline(nodes)))

# ---------- conversão ----------
# nós: ('i', html) inline | ('b', html) bloco | ('p',) quebra de parágrafo
INLINE_TAGS = {'textbf': 'b', 'textit': 'i', 'emph': 'i', 'textsl': 'i', 'underline': 'u', 'texttt': 'code'}
IGNORE = {'justifying', 'centering', 'vfill', 'par', 'noindent', 'small', 'large', 'Large', 'LARGE', 'footnotesize',
          'scriptsize', 'tiny', 'normalsize', 'raggedright', 'medskip', 'smallskip', 'bigskip', 'newline', 'hfill', 'quad', 'qquad',
          'center'}  # \center solto (ex.: título de block) -- o título do bloco já é centralizado

DISPLAY_ENVS = ('equation*', 'equation', 'displaymath', 'align*', 'align', 'gather*', 'gather', 'alignat*', 'alignat')
FOOTNOTES = []   # notas de rodapé do frame atual: (número, html)
counters['fn'] = 0

def mark_par(html):
    # fórmula em destaque que abre um parágrafo (linha em branco antes, ou depois de uma caixa): o TeX começa
    # um parágrafo vazio, compõe essa linha vazia e usa as colas "short" (aula 9) -> classe "par"
    return html.replace('<div class="eq', '<div class="eq par', 1)

SIZES = ('small', 'footnotesize', 'scriptsize')   # aula 2 (antes ficavam em IGNORE)

def conv(s, vm=True, grp=False):
    """vm: o texto começa em modo vertical (início de frame/caixa ou depois de \\par)
    grp: s é o conteúdo de um grupo {...} (o parágrafo continua/termina fora dele)"""
    out = []
    i, n = 0, len(s)
    buf = []
    quote_open = [False]
    def flush():
        if buf:
            out.append(('i', ''.join(buf))); buf.clear()
    def vert():
        # True se o TeX estaria em modo vertical aqui (nada de texto desde o último \par ou bloco)
        if ''.join(buf).strip(): return False
        for k in reversed(out):
            if k[0] == 'i' and not k[1].strip(): continue
            # grupo \only<..>{} anterior: nos outros passos ele não existe -> transparente (aula 9, slide 23)
            if k[0] == 'b' and re.match(r'<\w+[^>]*\bdata-only=', k[1]): continue
            if k[0] == 'p': return True
            if k[0] == 'b': return not (len(k) > 2 and k[2])   # depois de fórmula o parágrafo continua
            return False
        return vm
    while i < n:
        c = s[i]
        if c == '\\':
            if s.startswith('\\begin{', i):
                name, j = group(s, i + 6)
                body, k = env_end(s, j, name)
                v = vert()
                html = env(name, body)
                if name in DISPLAY_ENVS and v: html = mark_par(html)
                flush(); out.append(('b', html, name in DISPLAY_ENVS)); i = k; continue
            if s.startswith('\\footnote{', i):  # marca no texto; o texto vai para o pé do frame (.footnotes)
                arg, i = group(s, i + 9)
                counters['fn'] += 1
                FOOTNOTES.append((counters['fn'], inline(conv(arg))))
                buf.append('<sup class="fnm">%d</sup>' % counters['fn']); continue
            if s.startswith('\\\\', i):
                buf.append('<br>'); i += 2; continue
            m = re.match(r'\\([A-Za-z]+|.)', s[i:])
            cmd = m.group(1); i += len(m.group(0))
            if cmd in INLINE_TAGS:
                i = skipws(s, i); arg, i = group(s, i)
                tag = INLINE_TAGS[cmd]
                buf.append('<%s>%s</%s>' % (tag, inline(conv(arg)), tag)); continue
            if cmd == 'text':
                i = skipws(s, i); arg, i = group(s, i); buf.append(inline(conv(arg))); continue
            if cmd == 'textsc':
                i = skipws(s, i); arg, i = group(s, i)
                buf.append('<span style="font-variant:small-caps">%s</span>' % inline(conv(arg))); continue
            if cmd == 'textcolor':
                name, i = group(s, i); i = skipws(s, i); arg, i = group(s, i)
                buf.append('<span class="%s">%s</span>' % (color_class(name), inline(conv(arg)))); continue
            if cmd == 'semitransp':  # \textcolor{fg!15}{...} (aula 10)
                i = skipws(s, i)
                if i < n and s[i] == '[': _, i = bracket(s, i); i = skipws(s, i)
                arg, i = group(s, i)
                buf.append('<span class="c-semitransp">%s</span>' % inline(conv(arg))); continue
            if cmd == 'alert':
                i = skipws(s, i); arg, i = group(s, i)
                buf.append('<span class="c-alert">%s</span>' % inline(conv(arg))); continue
            if cmd in ('href',):
                u, i = group(s, i); i = skipws(s, i); arg, i = group(s, i)
                buf.append('<a href="%s">%s</a>' % (H.escape(u), inline(conv(arg)))); continue
            if cmd == 'url':
                u, i = group(s, i); buf.append('<a class="url" href="%s">%s</a>' % (H.escape(u), H.escape(u))); continue
            if cmd == 'color':
                name, i = group(s, i)
                rest = conv(s[i:], vert())
                flush()
                cls = color_class(name)
                if any(k[0] == 'b' for k in rest):
                    out.append(('b', '<div class="%s">%s</div>' % (cls, blocks(rest))))
                else:
                    txt = inline(rest)
                    if txt.strip(): out.append(('i', '<span class="%s">%s</span>' % (cls, txt)))
                return out
            if cmd in ('it', 'itshape', 'bf', 'bfseries'):
                # (aula 4) trocas de fonte antigas ({\it ...}, { \bf ...}): valem até o fim do grupo, como \color
                # (o espaço depois da palavra de controle é engolido pelo TeX)
                i += len(re.match(r'[ \t]*\n?[ \t]*', s[i:]).group(0))
                rest = conv(s[i:], vert(), grp)
                flush()
                tag = 'i' if cmd.startswith('it') else 'b'
                if any(k[0] == 'b' for k in rest):
                    warnings.append('\\%s com blocos dentro: só o texto corrido mudou de fonte' % cmd)
                    out.extend(rest); return out
                txt = inline(rest)
                if txt.strip(): out.append(('i', '<%s>%s</%s>' % (tag, txt, tag)))
                return out
            if cmd in SIZES and s[i:].strip().startswith('\\begin{'):
                # (PO I, aula 1.3) {\footnotesize \begin{enumerate}...}: a lista inteira na fonte menor (entrelinha e
                # espaços da lista no css: .szb.sz-footnotesize)
                rest = conv(s[i:], vert(), grp)
                flush()
                out.append(('b', '<div class="szb sz-%s">%s</div>' % (cmd, blocks(rest))))
                return out
            if cmd in ('dots', 'ldots'):  # (PO I, aula 1.0) reticências no texto (\textellipsis: cada ponto seguido
                buf.append('<span class="dots">...</span>'); continue          # de \fontdimen3 = 1/6 em; css .dots)
            if cmd == 'checkmark':  # (PO I, aula 1.3) \checkmark do amssymb (msam) -> o do KaTeX (AMS)
                buf.append('\\(\\checkmark\\)'); continue
            if cmd == 'circled':  # (PO I, aula 1.3) \circled{x}: nó circular do TikZ em volta do texto (css .circled)
                i = skipws(s, i); arg, i = group(s, i)
                buf.append('<span class="circled">%s</span>' % inline(conv(arg))); continue
            if cmd == 'tikzmark':  # (PO I, aula 1.3) marca do tikzmark: não desenha nada
                i = skipws(s, i); _a, i = group(s, i); continue
            if cmd == 'texorpdfstring':  # (PO I, aula 1.3) vale o 1º argumento
                i = skipws(s, i); arg, i = group(s, i); i = skipws(s, i); _a, i = group(s, i)
                buf.append(inline(conv(arg))); continue
            if cmd in SIZES and not s[i:].strip().startswith('\\begin{'):
                # \small, \footnotesize (aula 2): vale até o fim do grupo. Se o parágrafo termina dentro do grupo
                # (corpo de block/tcolorbox, ou \footnotesize{...} até o fim da caixa), a entrelinha também é a menor;
                # em {\footnotesize ...} o parágrafo termina fora e a entrelinha continua 13.55pt (classe sz-grp)
                rest = conv(s[i:], vert(), grp)
                flush()
                if any(k[0] == 'b' for k in rest):
                    warnings.append('\\%s com blocos dentro: só a fonte do texto corrido foi trocada' % cmd)
                    out.extend(rest); return out
                txt = inline(rest)
                if txt.strip(): out.append(('i', '<span class="sz sz-%s%s">%s</span>' % (cmd, ' sz-grp' if grp else '', txt.strip())))
                return out
            if cmd in ('onslide', 'uncover', 'visible', 'only'):
                spec = '1-'
                if i < n and s[i] == '<': spec, i = bracket(s, i, '<', '>')
                i = skipws(s, i)
                if i < n and s[i] == '{': arg, i = group(s, i)
                else: arg, i = s[i:], n
                v = vert()
                flush()
                inner = conv(arg, v)
                # \only<n>{texto} abrindo um parágrafo (aula 2, tcolorbox com \only<1>{...} \only<2>{...}): cada
                # alternativa vira um <p data-only> próprio -- num <p> só, o texbreak congelaria as linhas do 1º passo
                # e a alternativa do 2º nunca seria quebrada
                if cmd == 'only' and v and inner and all(k[0] in ('i', 'p') for k in inner) and inline(inner).strip():
                    out.append(('b', '<p data-only="%s">%s</p>' % (spec, inline(inner).strip()))); continue
                out.append(overlay_wrap(spec, inner, 'data-only' if cmd == 'only' else 'data-on')); continue
            if cmd == 'pause':
                warnings.append('\\pause não é convertido: use \\onslide<n->{...} (ou acrescente data-on à mão)'); continue
            if cmd == 'includegraphics':
                spec = None
                if s[i] == '<': spec, i = bracket(s, i, '<', '>')
                i = skipws(s, i)
                opts = ''
                if s[i] == '[': opts, i = bracket(s, i)
                i = skipws(s, i)
                f, i = group(s, i)
                url, nat = figure(f.strip())
                w = nat
                mm = re.search(r'scale\s*=\s*([\d.]+)', opts)
                if mm: w = nat * float(mm.group(1))
                mm = re.search(r'width\s*=\s*([\d.]*)\s*\\(textwidth|linewidth)', opts)
                if mm: w = float(mm.group(1) or 1) * TEXTWIDTH
                mm = re.search(r'width\s*=\s*([\d.]+)\s*(cm|mm|pt|in)', opts)
                if mm: w = float(mm.group(1)) * {'cm': 28.3465, 'mm': 2.83465, 'pt': 0.99626, 'in': 72}[mm.group(2)]
                attr = ' data-only="%s"' % spec if spec else ''
                mm = re.search(r'trim\s*=\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)', opts)
                if mm and re.search(r'\bclip\b', opts):
                    # (PO I, aula 1.0) trim = l b r t (bp) + clip: a figura inteira dentro de uma caixa recortada.
                    # A largura natural (e a escala) já é a da figura recortada: o \includegraphics escala a caixa
                    # recortada
                    l, b_, r_, t = [float(v) for v in mm.groups()]
                    src_ = os.path.join(TIKZDIR, f.strip()[6:] + '.pdf') if f.strip().startswith('@tikz/') \
                        else find_figure(f.strip())
                    R = fitz.open(src_)[0].rect
                    sc = float(re.search(r'scale\s*=\s*([\d.]+)', opts).group(1)) if 'scale' in opts else 1.0
                    W, Hh = R.width * sc, R.height * sc
                    buf.append('<span class="igc" style="width:%.2fpt;height:%.2fpt"%s><img class="ig" src="%s" '
                               'style="width:%.2fpt;height:%.2fpt;margin:%.2fpt 0 0 %.2fpt" alt=""></span>'
                               % ((R.width - l - r_) * sc, (R.height - b_ - t) * sc, attr, url, W, Hh, -t * sc, -l * sc))
                    continue
                buf.append('<img class="ig" src="%s" style="width:%.2fpt" alt=""%s>' % (url, w, attr))
                continue
            if cmd in IGNORE:
                continue
            if cmd == 'scalebox':  # \scalebox{f}{...}: escala visual (o espaço ocupado não muda; ok no fim do frame)
                f_, i = group(s, i); i = skipws(s, i); arg, i = group(s, i)
                if re.match(r'\s*\\begin\{tabular\}', arg) and re.search(r'\\end\{tabular\}\s*$', arg):
                    # (aula 3.1) tabela escalada num center: como no TeX, o espaço ocupado também escala
                    # (css zoom) e a tabela continua centrada
                    flush(); out.append(('b', '<div class="scalebox stab" style="zoom:%s">%s</div>'
                                         % (f_.strip(), blocks(conv(arg))))); continue
                flush(); out.append(('b', '<div class="scalebox" style="transform:scale(%s);transform-origin:0 0">%s</div>'
                                     % (f_.strip(), blocks(conv(arg))))); continue
            if cmd == 'caption':  # (PO I, aula 1.2) legenda numerada de table/figure: "Tabela n:" em MyBlue, \small, centralizada
                i = skipws(s, i)
                if i < n and s[i] == '[': _, i = bracket(s, i)
                i = skipws(s, i); arg, i = group(s, i)
                kind = CAP_ENV[-1] if CAP_ENV else 'figure'
                CAP_COUNT[kind] += 1
                flush(); out.append(('b', '<p class="caption %s"><span class="cap-name">%s&nbsp;%d:</span> %s</p>' % (
                    'cap-tab' if kind == 'table' else 'cap-fig', 'Tabela' if kind == 'table' else 'Figura',
                    CAP_COUNT[kind], inline(conv(arg)))))
                continue
            if cmd in ('ref', 'eqref'):  # (PO I, aula 1.2) número da legenda (ver LABELS, calculado antes da conversão)
                i = skipws(s, i); arg, i = group(s, i)
                num = LABELS.get(arg.strip())
                if num is None: warnings.append('\\ref sem \\label correspondente: ' + arg.strip()); num = '??'
                buf.append(str(num)); continue
            if cmd == 'centerline':  # \centerline{...}: linha própria, centralizada no \textwidth (aula 8)
                i = skipws(s, i); arg, i = group(s, i)
                flush(); out.append(('b', '<div class="cline">%s</div>' % ''.join(k[1] for k in conv(arg) if k[0] != 'p'))); continue
            if cmd == 'sectionline':  # \sectionline{cor}{n}{altura}: ornamento do pgfornament (aula 2) -> figura
                for _ in range(3):
                    i = skipws(s, i); _a, i = group(s, i)
                flush(); out.append(('b', '<div class="ornamento"><img src="img/ornamento.svg" alt=""></div>'))
                warnings.append('\\sectionline: recorte o ornamento do PDF compilado em img/ornamento.svg')
                continue
            if cmd in ('hspace', 'vspace', 'label', 'hspace*', 'vspace*'):
                i = skipws(s, i)
                if i < n and s[i] == '*': i += 1
                arg = ''
                if i < n and s[i] == '{': arg, i = group(s, i)
                # \vspace{x} entre blocos (modo vertical): espaço vertical (aula 9, slide 25: \vspace{0.3cm})
                mm = re.fullmatch(r'\s*(-?[\d.]+)\s*(cm|mm|pt|em|ex|in)\s*', arg)
                if cmd.startswith('vspace') and mm:
                    pt = float(mm.group(1)) * {'cm': 28.3465, 'mm': 2.83465, 'pt': 0.99626, 'in': 72, 'em': 10.91, 'ex': 4.84}[mm.group(2)]
                    # (PO I, aula 1.3) \vspace no meio do parágrafo (modo horizontal): o TeX põe o espaço depois da
                    # linha; em todos os casos desta aula o parágrafo termina ali (linha em branco ou ambiente)
                    if not vert(): flush(); out.append(('p',))
                    flush(); out.append(('b', '<div class="vsp" style="height:%.2fpt"></div>' % pt))
                continue
            if cmd == '_':
                # (aula 4) \_ do OT1 = \kern.06em \vbox{\hrule width.3em}: régua de 0.3em sobre a linha de base
                # (css .us; o "_" do LM Sans é mais largo e fica abaixo da linha)
                buf.append('<span class="us"></span>'); continue
            if cmd in ('%', '&', '#', '_', '{', '}', '$'):
                buf.append(H.escape(cmd)); continue
            if cmd == ' ':
                buf.append(' '); continue
            warnings.append('comando desconhecido (verifique o slide): \\' + cmd)
            buf.append(H.escape('\\' + cmd)); continue
        if c == '{':
            i0 = i
            arg, i = group(s, i)
            nodes = conv(arg, vert(), True)
            # (aula 4) espaço dentro do grupo encostado num espaço de fora: são dois espaços no TeX ("abaixo - { \bf
            # semi-guloso", "{\it necessariamente } a"); no HTML os dois virariam um -> o de dentro vira span.xsp
            if nodes and nodes[0][0] == 'i' and arg[:1].isspace() and i0 > 0 and s[i0 - 1] in ' \t\n':
                nodes[0] = ('i', '<span class="xsp"></span>' + re.sub(r'^((?:<[^/][^>]*>)*)\s+', r'\1', nodes[0][1]))
            if nodes and nodes[-1][0] == 'i' and arg[-1:].isspace() and i < n and s[i] in ' \t\n' and \
                    not re.match(r'[ \t]*\n[ \t]*\n', s[i:]):
                # espaço normal (ponto de quebra) + xsp, nessa ordem: o texbreak.js não põe cola entre um xsp e a
                # palavra seguinte (a cola é a do próprio xsp)
                nodes[-1] = ('i', re.sub(r'\s+((?:</[^>]+>)*)$', r'\1', nodes[-1][1]) + ' <span class="xsp"></span>')
                i += len(re.match(r'[ \t]*\n?[ \t]*', s[i:]).group(0))
            flush(); out.extend(nodes); continue
        if c == '$':
            if s.startswith('$$', i):
                j = s.index('$$', i + 2); v = vert(); flush()
                html = '<div class="eq">\\[%s\\]</div>' % fixmath(s[i + 2:j].strip())
                out.append(('b', mark_par(html) if v else html, True)); i = j + 2; continue
            j = i + 1
            while s[j] != '$' or s[j - 1] == '\\': j += 1
            buf.append('\\(' + fixmath(s[i + 1:j]) + '\\)'); i = j + 1; continue
        if c == '\n':
            m = re.match(r'\n[ \t]*\n\s*', s[i:])
            if m:
                flush(); out.append(('p',)); i += len(m.group(0)); continue
            buf.append(' '); i += 1; continue
        if c == '"':  # babel português: aspas viram aspas tipográficas
            # no PDF \u00e9 o caractere 34 do OT1 (\u201d), com sfcode 1000 (o '' tem 0): depois de "O". o espa\u00e7o volta a ter
            # fator 3000 (aula 9, slide 8) -> span.q34, que o texbreak.js n\u00e3o trata como transparente
            # (aula 3.1) abrindo ou fechando \u00e9 o mesmo caractere 34 -> sempre \u201d (PDF do frame 41: \u201dentre\u201d)
            buf.append('<span class="q q34">\u201d</span>')
            quote_open[0] = not quote_open[0]; i += 1
            # (aula 3.1) o " do babel é ativo e lê o caractere seguinte como argumento: o espaço depois dele some
            # (PDF do frame 41: "”entre”os", "”segmentos”completos")
            m_ = re.match(r'[ \t]*\n?[ \t]*(?!\n)', s[i:])
            if m_ and m_.group(0) and i + len(m_.group(0)) < len(s): i += len(m_.group(0))
            continue
        # aspas duplas do OT1 (cmss) medem 0.5em e n\u00e3o t\u00eam kerning com o ponto; as do LM Sans OTF medem 0.472em e o
        # navegador ainda aplica kerning ("\u201d." fica 1.5pt mais estreito) -> span.q (css: inline-block de 0.5em)
        if s.startswith("``", i): buf.append('<span class="q">\u201c</span>'); i += 2; continue
        if s.startswith("''", i): buf.append('<span class="q">\u201d</span>'); i += 2; continue
        if s.startswith('---', i): buf.append('\u2014'); i += 3; continue
        if s.startswith('--', i): buf.append('\u2013'); i += 2; continue
        if c == '~':
            buf.append('&nbsp;'); i += 1; continue
        buf.append(H.escape(c)); i += 1
    flush()
    return out

def inline(nodes):
    res = []
    for k in nodes:
        if k[0] == 'i': res.append(k[1])
        elif k[0] == 'p': res.append(' ')
        else:
            warnings.append('bloco dentro de texto corrido'); res.append(k[1])
    return re.sub(r'\s+', ' ', ''.join(res))

def blocks(nodes):
    return '\n'.join(blocks_list(nodes))

def blocks_list(nodes):
    res, para = [], []
    def flush():
        t = re.sub(r'\s+', ' ', ''.join(para)).strip()
        para.clear()
        if not t: return
        # só figuras (também dentro de \onslide<n>{\includegraphics...}, aula 2): parágrafo de imagens
        if re.fullmatch(r'((<img [^>]*>|<span data-on="[^"]*"><img [^>]*></span>|<span class="igc"[^>]*><img [^>]*></span>)\s*)+', t): res.append('<p class="imgs">%s</p>' % t); return
        # parágrafo inteiro num tamanho menor (aula 2): a classe vai para o <p> (fonte e, sem sz-grp, entrelinha)
        mm = re.fullmatch(r'<span class="sz (sz-\w+)( sz-grp)?">(.*)</span>', t, flags=re.S)
        if mm and '<span class="sz ' not in mm.group(3):
            res.append('<p class="%s%s">%s</p>' % (mm.group(1), mm.group(2) or '', mm.group(3))); return
        res.append('<p>%s</p>' % t)
    for k in nodes:
        if k[0] == 'i': para.append(k[1])
        elif k[0] == 'p': flush()
        else: flush(); res.append(k[1])
    flush()
    return res

def jclass(body, default_rag):
    if has_top_justifying(body): return ' jus'
    return ' rag' if default_rag else ''

def split_items(body):
    pos, depth = [], 0
    for m in re.finditer(r'\\(begin|end)\{[^}]*\}|\\item\b', body):
        t = m.group(0)
        if t.startswith('\\begin'): depth += 1
        elif t.startswith('\\end'): depth -= 1
        elif depth == 0: pos.append(m.start())
    pre_ = body[:pos[0]] if pos else body
    return pre_, [body[a + 5:b] for a, b in zip(pos, pos[1:] + [len(body)])]

ALG_KW = {'While': 'while', 'For': 'for', 'ForAll': 'for all', 'If': 'if', 'ElsIf': 'else if', 'Else': 'else',
          'EndWhile': 'end while', 'EndFor': 'end for', 'EndIf': 'end if', 'Repeat': 'repeat', 'Until': 'until',
          'Return': 'return', 'Require': 'Require:', 'Ensure': 'Ensure:', 'Function': 'function', 'EndFunction': 'end function',
          'Procedure': 'procedure', 'EndProcedure': 'end procedure'}
def algorithmic(body):
    """algpseudocode -> linhas com recuo (classes l1, l2, l3...)"""
    toks = list(re.finditer(r'\\(State|Statex|While|EndWhile|For|ForAll|EndFor|If|ElsIf|Else|EndIf|Repeat|Until|Return|Require|Ensure|Function|EndFunction|Procedure|EndProcedure)\b', body))
    lines, level = [], 1
    for k, m in enumerate(toks):
        cmd = m.group(1); end = toks[k + 1].start() if k + 1 < len(toks) else len(body)
        rest = body[m.end():end].strip()
        cond = ''
        if cmd in ('While', 'For', 'ForAll', 'If', 'ElsIf', 'Until') and rest.startswith('{'):
            c, j = group(rest, 0); cond = inline(conv(c)); rest = rest[j:].strip()
            # espaço no início do argumento ("\Until{ Criterio}") soma-se ao "\ " da macro: dois espaços no PDF
            if c[:1].isspace() and cond.strip(): cond = '<span class="sp"></span>' + cond.strip()
            # (aula 4) espaço no fim do argumento ("\If{$f(s_c) < f(s_b) $ }") + o "\ " antes do then/do: dois espaços
            if c[-1:].isspace() and cond.strip(): cond = cond.rstrip() + '<span class="sp"></span>'
        if cmd in ('Function', 'Procedure') and rest.startswith('{'):
            nm, j = group(rest, 0); rest = rest[j:].strip()
            ar = ''
            if rest.startswith('{'): ar, j = group(rest, 0); rest = rest[j:].strip()
            cond = '<span style="font-variant:small-caps">%s</span>(%s)' % (inline(conv(nm)), inline(conv(ar)))
        cmt = ''
        mc = re.search(r'\\Comment\s*\{', rest)
        if mc:  # \Comment{x} -> triângulo + texto alinhados à direita (css .alg-cmt)
            c, j = group(rest, mc.end() - 1)
            cmt = '<div class="alg-cmt">\\(\\triangleright\\) %s</div>' % inline(conv(c)).strip()
            rest = (rest[:mc.start()] + rest[j:]).strip()
        if rest.startswith('{') and cmd in ('State', 'Statex', 'Return'):
            c, j = group(rest, 0); rest = c + rest[j:]
        txt = inline(conv(rest)).strip() + cmt
        if cmd in ('EndWhile', 'EndFor', 'EndIf', 'Until', 'EndFunction', 'EndProcedure', 'ElsIf', 'Else'): level = max(1, level - 1)
        if cmd in ('State', 'Statex'): html_ = txt
        elif cmd in ('While', 'For', 'ForAll'): html_ = '<b>%s</b> %s <b>do</b> %s' % (ALG_KW[cmd], cond, txt)
        elif cmd in ('If', 'ElsIf'): html_ = '<b>%s</b> %s <b>then</b> %s' % (ALG_KW[cmd], cond, txt)
        elif cmd == 'Until': html_ = '<b>until</b> %s %s' % (cond, txt)
        else: html_ = '<b>%s</b> %s %s' % (ALG_KW[cmd], cond, txt)
        lines.append('<div class="l%d">%s</div>' % (level, html_.strip()))
        if cmd in ('While', 'For', 'ForAll', 'If', 'ElsIf', 'Else', 'Repeat', 'Function', 'Procedure'): level += 1
    return '\n'.join(lines)

# ---------- lstlisting (pacote listings) ----------
# Medido no PDF da aula Lab3: colunas fixas ([c]fixed) de largura 0.6 em da fonte cmtt (= 1.2 x o avanço de um
# caractere); cada "palavra" (letras/dígitos, ou sequência de outros símbolos) ocupa n colunas e o listings
# distribui a sobra em n+1 espaços iguais (\hss) -> em CSS: letter-spacing g e padding-left g, g = n(cw-adv)/(n+1).
# Linhas a cada \baselineskip da fonte, linha de base a 0.7 dele (strut). O Beamer tira o recuo das linhas
# de frames [fragile] (por isso o PDF mostra o código sem indentação).
PT = 0.99626                       # 1 pt TeX em pt PDF
LST_SIZES = {'tiny': (6, 7), 'scriptsize': (8, 9.5), 'footnotesize': (9, 11), 'small': (10, 12),
             'normalsize': (10.95, 13.6), 'large': (12, 14)}   # classe 11pt
lst_fonts = {}

def split_keys(s):
    parts, d, cur = [], 0, ''
    for ch in s:
        if ch == '{': d += 1
        elif ch == '}': d -= 1
        if ch == ',' and d == 0: parts.append(cur); cur = ''
        else: cur += ch
    parts.append(cur)
    return [p.strip() for p in parts if p.strip()]

def lst_options(opts):
    styles = {}
    for m in re.finditer(r'\\lstdefinestyle\s*\{([^}]*)\}\s*\{', pre):
        styles[m.group(1).strip()] = group(pre, m.end() - 1)[0]
    out = {}
    def apply(s):
        for p in split_keys(s):
            if '=' not in p: continue
            k, v = [x.strip() for x in p.split('=', 1)]
            if k == 'style' and v.strip('{}') in styles: apply(styles[v.strip('{}')])
            else: out[k] = v
    for m in re.finditer(r'\\lstset\s*\{', pre): apply(group(pre, m.end() - 1)[0])
    apply(opts.strip()[1:-1] if opts.strip().startswith('[') else opts)
    return out

def lst_language(lang):
    """palavras-chave, comentários de linha e delimitadores de string da definição do listings"""
    lang = lang.strip().strip('{}')
    m = re.match(r'(?:\[([^\]]*)\])?\s*(.+)', lang); dialect, nm = (m.group(1) or '').strip(), m.group(2).strip()
    txt = ''
    for f in ('lstlang1.sty', 'lstlang2.sty', 'lstlang3.sty'):
        try:
            p = subprocess.run(['kpsewhich', f], capture_output=True, text=True).stdout.strip()
            if p: txt += open(p, encoding='latin-1').read()
        except OSError:
            pass
    if not txt:
        warnings.append('lstlisting: kpsewhich/lstlang*.sty não encontrados -- código sem destaque de palavras-chave')
    pat = r'\\lst@definelanguage\s*' + (r'\[' + re.escape(dialect) + r'\]' if dialect else r'(?:\[[^\]]*\])?') + r'\s*\{' + re.escape(nm) + r'\}'
    m = re.search(pat, txt, flags=re.I)
    if not m:
        if txt: warnings.append('lstlisting: linguagem não encontrada no listings: ' + lang)
        return set(), True, [], []
    end = txt.find('\\lst@definelanguage', m.end()); d = re.sub(r'%[^\n]*\n\s*', '', txt[m.end():end if end > 0 else None])
    kws = set()
    for mm in re.finditer(r'(?:more)?(?:keywords|ndkeywords)\s*=\s*(?:\[\d\])?\s*\{', d):
        kws.update(w.strip() for w in group(d, mm.end() - 1)[0].split(',') if w.strip())
    sens = not re.search(r'sensitive\s*=\s*f', d)
    if not sens: kws = {w.lower() for w in kws}
    lcom = re.findall(r'(?:more)?comment\s*=\s*\[l\]\s*\{([^}]*)\}', d)
    lcom = [c.replace('\\', '') for c in lcom]
    strs = re.findall(r'(?:more)?string\s*=\s*\[\w\]\s*\{?([^},]*)\}?', d)
    return kws, sens, lcom, [s.replace('\\', '') for s in strs if s]

def lst_font(size):
    """copia a fonte Latin Modern Mono do tamanho certo e devolve (família CSS, avanço em em)"""
    ds = 8 if size < 8.5 else 9 if size < 9.5 else 10 if size < 11 else 12
    fam = 'LM Mono %d' % ds
    if fam not in lst_fonts:
        fn = 'lmmono%d-regular.otf' % ds
        try: p = subprocess.run(['kpsewhich', fn], capture_output=True, text=True).stdout.strip()
        except OSError: p = ''
        if p:
            os.makedirs(os.path.join(OUTDIR, 'fonts'), exist_ok=True)
            shutil.copyfile(p, os.path.join(OUTDIR, 'fonts', fn))
            ft = fitz.Font(fontfile=p)
            adv = ft.glyph_advance(ord('a'))
            # posição da linha de base numa caixa de linha (métricas hhea, como o Chrome)
            asc, desc = ft.ascender, ft.descender
        else:
            warnings.append('fonte %s não encontrada (kpsewhich) -- copie-a para fonts/' % fn)
            adv, asc, desc = 0.525, 0.8, -0.2
        lst_fonts[fam] = (fn, adv, asc, desc)
    return fam, lst_fonts[fam][1], lst_fonts[fam][2], lst_fonts[fam][3]

def lstlisting(body):
    m = re.match(r'@@LST(\d+)@@', body.strip())
    opts, code = LISTINGS[int(m.group(1))]
    o = lst_options(opts)
    def col(key, dflt):
        mm = re.search(r'\\color\{([^}]*)\}', o.get(key, ''))
        return color_hex(mm.group(1)) if mm else dflt
    def dim(key, dflt):
        mm = re.match(r'\s*(-?[\d.]+)\s*(pt|mm|cm)?', o.get(key, ''))
        if not mm: return dflt
        return float(mm.group(1)) * {'pt': PT, 'mm': 2.83465, 'cm': 28.3465, None: PT}[mm.group(2)]
    size, bskip = 10.95, 13.6
    for k, v in LST_SIZES.items():
        if re.search(r'\\' + k + r'\b', o.get('basicstyle', '')): size, bskip = v
    size *= PT; bs = bskip * PT
    fam, adv_em, asc, desc = lst_font(size)
    adv = adv_em * size; cw = 1.2 * adv
    kws, sens, lcom, strs = lst_language(o.get('language', ''))
    c_basic = col('basicstyle', '#000000'); c_kw = col('keywordstyle', c_basic)
    c_id = col('identifierstyle', c_basic); c_str = col('stringstyle', c_basic); c_com = col('commentstyle', c_basic)
    lines = code.strip('\n').split('\n')
    lines = [l.lstrip(' \t') for l in lines]          # frame [fragile]: o Beamer remove o recuo
    tab = int(o.get('tabsize', '8') or 8)
    top = 0.7 * bs - (bs / 2 + (asc + desc) / 2 * size)   # desloca a linha de base para 0.7*bs
    other = r'[^\sA-Za-z_0-9' + ''.join(re.escape(c[0]) for c in lcom + strs) + r']+'
    tokre = re.compile(r'[A-Za-z_][A-Za-z_0-9]*|[0-9]+|' + other + r'|\S')
    out = []
    for line in lines:
        line = line.expandtabs(tab).rstrip()
        spans, pos, mode = [], 0, None
        while pos < len(line):
            if line[pos] == ' ': pos += 1; continue
            if mode is None and any(line.startswith(c, pos) for c in lcom): mode = 'com'
            if mode is None and line[pos] in strs:            # string: um token só até o delimitador
                j = line.find(line[pos], pos + 1); j = len(line) if j < 0 else j + 1
                toks = [(mm.start() + pos, mm.group(), 'str') for mm in re.finditer(r'\S+', line[pos:j])]
                pos = j
            else:
                mm = tokre.match(line, pos); t = mm.group()
                if mode == 'com': kind = 'com'
                elif re.match(r'[A-Za-z_]', t): kind = 'kw' if (t if sens else t.lower()) in kws else 'id'
                else: kind = 'basic'
                toks = [(pos, t, kind)]; pos = mm.end()
            for c0, t, kind in toks:
                n = len(t); g = n * (cw - adv) / (n + 1)
                color = {'kw': c_kw, 'id': c_id, 'str': c_str, 'com': c_com}.get(kind, c_basic)
                spans.append('<span style="left:%.3fpt;letter-spacing:%.3fpt;padding-left:%.3fpt;color:%s">%s</span>'
                             % (c0 * cw, g, g, color, H.escape(t)))
        out.append('<div class="lst-l">%s</div>' % ''.join(spans))
    rule = dim('framerule', 0.4 * PT); sep = dim('framesep', 3 * PT)
    xl = dim('xleftmargin', 0); xr = dim('xrightmargin', 0)
    framed = re.search(r'single|lines|shadowbox|^[tblrTBLR]+$', o.get('frame', 'none')) is not None
    pad = (rule + sep) if framed else 0
    style = ('font-family:\'%s\';font-size:%.3fpt;--lst-bs:%.4fpt;--lst-top:%.3fpt;margin-left:%.3fpt;margin-right:%.3fpt;'
             'padding:%.3fpt;background:%s;%s' % (
                 fam, size, bs, top, xl - pad, xr - pad, pad, col('backgroundcolor', 'transparent'),
                 'box-shadow:inset 0 0 0 %.3fpt %s;' % (rule, col('rulecolor', '#000000')) if framed else ''))
    return '<div class="lst" style="%s">\n%s\n</div>' % (style, '\n'.join(out))

# ---------- tabular (+ booktabs) ----------
# Medido no PDF da aula Lab3 (11pt): \toprule/\bottomrule 0.873 pt, \midrule 0.545 pt, \belowrulesep 3.14 pt
# (0.65ex), \aboverulesep 1.93 pt (0.4ex), \tabcolsep 5.98 pt, linhas com strut 0.7/0.3 \baselineskip.
RULES = {'toprule': (0.873, 0, 3.14), 'midrule': (0.545, 1.93, 3.14), 'bottomrule': (0.873, 1.93, 0),
         'hline': (0.398, 0, 0)}
def tabular(body, width=None):
    i = skipws(body, 0)
    if body[i:i + 1] == '[': _, i = bracket(body, i); i = skipws(body, i)
    spec, i = group(body, i); rows_src = body[i:]
    # colunas: alinhamento + se há \tabcolsep à esquerda/direita (@{} tira)
    cols, j, pend_at = [], 0, False
    spec = re.sub(r'\*\{(\d+)\}\{([^{}]*)\}', lambda mm: mm.group(2) * int(mm.group(1)), spec)
    while j < len(spec):
        ch = spec[j]
        if ch == '@':
            _, j = group(spec, j + 1)
            if cols: cols[-1]['r'] = 0
            else: pend_at = True
            continue
        if ch in '<>!':
            _, j = group(spec, j + 1); continue
        if ch in 'lcr':
            cols.append({'a': ch, 'l': 0 if pend_at else 5.98, 'r': 5.98}); pend_at = False; j += 1; continue
        if ch in 'pmbX':
            w = '' if ch == 'X' else group(spec, j + 1)[0]
            if ch != 'X': j = group(spec, j + 1)[1]
            else: j += 1
            cols.append({'a': 'l', 'l': 0 if pend_at else 5.98, 'r': 5.98, 'w': w}); pend_at = False; continue
        j += 1
    # linhas: separa por \\ e & no nível 0
    def split_top(s, sep):
        parts, d, cur, k = [], 0, '', 0
        while k < len(s):
            if s[k] == '{' and (k == 0 or s[k - 1] != '\\'): d += 1
            elif s[k] == '}' and (k == 0 or s[k - 1] != '\\'): d -= 1
            if d == 0 and s.startswith(sep, k) and (k == 0 or s[k - 1] != '\\'):
                parts.append(cur); cur = ''; k += len(sep); continue
            cur += s[k]; k += 1
        parts.append(cur); return parts
    html_ = []
    for row in split_top(rows_src, '\\\\'):
        row = row.strip()
        while True:
            mm = re.match(r'\s*\\(toprule|midrule|bottomrule|hline|cmidrule)(\([^)]*\))?(\[[^\]]*\])?(\{[^}]*\})?', row)
            if not mm: break
            if mm.group(1) in RULES:
                h, above, below = RULES[mm.group(1)]
                html_.append('<div class="tab-rule" style="height:%.3fpt;margin:%.2fpt 0 %.2fpt"></div>' % (h, above, below))
            row = row[mm.end():]
        if not row.strip(): continue
        # \rowcolor{cor} no início da linha (colortbl; aula 3.1): fundo de todas as células da linha
        rowbg = ''
        mm = re.match(r'\s*\\rowcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}', row)
        if mm:
            rowbg = 'background:%s;' % color_model(mm.group(1), mm.group(2)); row = row[mm.end():]
        cells = split_top(row, '&')
        if rowbg:
            cells += [''] * (len(cols) - len(cells))   # a cor vai até o fim da linha, mesmo sem as últimas células
        for k, c in enumerate(cells):
            cdef = cols[k] if k < len(cols) else {'a': 'l', 'l': 5.98, 'r': 5.98}
            # \cellcolor{cor} (pacote colortbl; aula 2): fundo da célula inteira
            bg = rowbg
            mm = re.search(r'\\cellcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}', c)
            csp = ''
            if mm:
                bg = 'background:%s;' % color_model(mm.group(1), mm.group(2))
                # (PO I, aula 2.0) "\cellcolor{cor} 10": o espaço depois da chave é um espaço de verdade na célula
                # (só o do começo da célula é ignorado; o \cellcolor vem antes dele) -> span.csp com a largura do espaço
                if mm.start() == len(c) - len(c.lstrip()) and re.match(r'[ \t\n]+\S', c[mm.end():]): csp = '<span class="csp"></span>'
                c = c[:mm.start()] + c[mm.end():]
            txt = inline(conv(c.strip())).strip()
            if csp and txt: txt = csp + txt
            if cdef.get('w') == '' and txt: txt = '<p>%s</p>' % txt   # coluna X: parágrafo justificado (texbreak.js)
            html_.append('<div class="td %s%s" style="%spadding-left:%.2fpt;padding-right:%.2fpt">%s</div>'
                         % (cdef['a'], ' x jus' if cdef.get('w') == '' else '', bg, cdef['l'], cdef['r'], txt))
        for k in range(len(cells), len(cols)): html_.append('<div class="td"></div>')
    if width is not None:  # tabularx: as colunas X dividem o que sobra da largura (texto em várias linhas)
        tmpl = ' '.join('minmax(0,1fr)' if c.get('w') == '' else 'auto' for c in cols)
        return ('<div class="tab tabx" style="grid-template-columns:%s;width:%.2fpt">\n%s\n</div>'
                % (tmpl, width, '\n'.join(html_)))
    return '<div class="tab" style="grid-template-columns:repeat(%d,auto)">\n%s\n</div>' % (len(cols), '\n'.join(html_))

def env(name, body):
    if name == 'lstlisting':
        return lstlisting(body)
    if name == 'tabular':
        return tabular(body)
    if name == 'center':  # \justifying dentro do center desfaz o \centering (aula 10: texto das colunas)
        return '<div class="center%s">%s</div>' % (' jus' if has_top_justifying(body) else '', blocks(conv(body)))
    if name == 'minipage':  # (PO I, aula 1.0) minipage[pos]{w}: caixa de largura fixa, centralizada (frame 7)
        i = skipws(body, 0)
        if body[i:i + 1] == '[': _, i = bracket(body, i); i = skipws(body, i)
        wspec, i = group(body, i)
        mw = re.match(r'\s*([\d.]*)\s*\\(textwidth|linewidth)', wspec)
        w = float(mw.group(1) or 1) * TEXTWIDTH if mw else TEXTWIDTH
        jus = ' jus' if has_top_justifying(body[i:]) else ''
        return '<div class="minipage%s" style="width:%.2fpt">%s</div>' % (jus, w, blocks(conv(body[i:])))
    if name == 'ctrgrp':  # (PO I, aula 1.0) {\centering ... \par}: parágrafos centralizados, sem o topsep do center
        return '<div class="ctrgrp">%s</div>' % blocks(conv(body))
    if name == 'flushleft':  # mesma lista (trivlist) do center, alinhada à esquerda (aula 10)
        return '<div class="center fl">%s</div>' % blocks(conv(body))
    if name == 'table':  # table do Beamer (não flutua) -- aula 10
        i = skipws(body, 0)
        if body[i:i + 1] == '[': _, i = bracket(body, i)
        CAP_ENV.append('table')
        try: inner = blocks(conv(body[i:]))
        finally: CAP_ENV.pop()
        return '<div class="table">%s</div>' % inner
    if name == 'tabularx':  # {largura}{colunas}: a coluna X ocupa o resto da largura (aula 10)
        i = skipws(body, 0); w, i = group(body, i)
        mm = re.match(r'\s*([\d.]*)\s*\\(textwidth|linewidth)', w)
        wpt = float(mm.group(1) or 1) * TEXTWIDTH if mm else TEXTWIDTH
        return tabular(body[i:], wpt)
    if name in ('figure', 'figure*'):  # figure do Beamer (não flutua; centralizada); legenda não suportada
        i = skipws(body, 0)
        if body[i:i + 1] == '[': _, i = bracket(body, i)
        CAP_ENV.append('figure')
        try: inner = blocks(conv(body[i:]))
        finally: CAP_ENV.pop()
        # o figure do Beamer é um center (\begin{center} no beamerbaselocalstructure.sty); um center logo no
        # início dele não acrescenta espaço (lista dentro de \item sem texto) -> figure{center{...}} = center (aula 2)
        if re.fullmatch(r'<div class="center[^"]*">.*</div>', inner, flags=re.S) and inner.count('<div class="center') == 1:
            return inner
        # figure só com \includegraphics (sem \centerline): é um center com um parágrafo de figuras; o texto
        # seguinte fica a topsep + \baselineskip (22.5pt) do fim da figura, não a 36 (aula 3)
        if re.fullmatch(r'<p class="imgs[^"]*">(?:(?!</p>).)*</p>', inner.strip(), flags=re.S):
            return '<div class="center">%s</div>' % inner.strip()
        return '<div class="figure">%s</div>' % inner
    if name == 'tcolorbox':
        i = skipws(body, 0); opts = ''
        if i < len(body) and body[i] == '[': opts, i = bracket(body, i)
        cls = 'tcb' + (' bs0' if re.search(r'boxsep\s*=\s*0pt', opts) else '') + ' jus'  # corpo justificado (\parbox)
        # (PO I, aula 1.2) colframe diferente de MyBlue (ex.: BrickRed no frame 40): a borda é o box-shadow do .tcb
        mf = re.search(r'colframe\s*=\s*([\w!]+)', opts); sty = ''
        if mf and mf.group(1) != 'MyBlue':
            sty = ' style="box-shadow: inset 0 0 0 1.42pt %s"' % color_hex(mf.group(1))
        return '<div class="%s"%s>%s</div>' % (cls, sty, blocks(conv(body[i:])))
    if name in ('block', 'alertblock', 'exampleblock'):
        i = skipws(body, 0); title, i = group(body, i)
        rest = body[i:]
        t = blocks(conv(title))
        t = re.sub(r'^<div class="center">(.*)</div>$', r'\1', t, flags=re.S)
        t = re.sub(r'^<p>(.*)</p>$', r'\1', t, flags=re.S)
        kind = {'alertblock': ' alert', 'exampleblock': ' example'}.get(name, '')
        # {\center Título}: a barra passa a ter a altura das letras do título (slides.js, classe tc; aula 10)
        # \begin{center}Título\end{center} faz o mesmo (aula 3: "Modelagem" 15.62, "Heurística" 14.79)
        tc = ' tc' if re.search(r'\\center\b|\\begin\{center\}', title) else ''
        return ('<div class="block%s%s"><div class="block-title%s">%s</div>'
                '<div class="block-body%s">%s</div></div>') % (kind, tc, tc, t, jclass(rest, False), blocks(conv(rest)))
    if name in ('enumerate', 'itemize'):
        pre_, items = split_items(body)
        lis = []
        for ii, it in enumerate(items):
            attrs, it2 = '', it
            mm = re.match(r'\s*<([^>]*)>', it2)
            if mm: attrs += ' data-on="%s"' % mm.group(1); it2 = it2[mm.end():]
            mm = re.match(r'\s*\[([^\]]*)\]', it2)
            if mm: attrs += ' data-label="%s"' % H.escape(mm.group(1)); it2 = it2[mm.end():]
            inner = re.sub(r'^<p>(.*?)</p>', r'\1', blocks(conv(it2)), count=1, flags=re.S)
            # o próximo item era \semitransp{\item ...} (= {\color{..}\item ...}): o "push" da cor entra depois do
            # espaço do fim deste item, e o \unskip do \item não o remove; se a linha está cheia, o TeX quebra nele
            # e sobra uma linha vazia (aula 10, slides 59, 62, 65 e 73) -> data-tsp (slides.js)
            if re.search(r'\s$', it2) and ii + 1 < len(items) and re.match(r'\s*\\semitransp\b', items[ii + 1]):
                attrs += ' data-tsp'
            lis.append('<li%s>%s</li>' % (attrs, inner))
        tag, cls = ('ol', 'enum') if name == 'enumerate' else ('ul', 'itemz')
        return '<%s class="%s%s">\n%s\n</%s>' % (tag, cls, jclass(pre_, True), '\n'.join(lis), tag)
    if name == 'columns':
        i = skipws(body, 0)
        opts = ''
        if body[i:i + 1] == '[': opts, i = bracket(body, i)
        # (PO I, aula 1.0) [T]/[t]: colunas alinhadas pelo topo; onlytextwidth: só a largura do texto (css .cT, .otw)
        ol = [o.strip() for o in opts.split(',')]
        cls = 'columns' + (' cT' if 'T' in ol or 't' in ol else '') + (' otw' if 'onlytextwidth' in ol else '')
        return '<div class="%s">%s</div>' % (cls, blocks(conv(body[i:])))
    if name == 'column':
        i = skipws(body, 0); w, i = group(body, i)
        frac = float(re.match(r'\s*([\d.]*)', w).group(1) or 1)
        rest = body[i:]
        inner = blocks(conv(rest))
        # figura mais larga que a coluna: o TeX quebra o parágrafo antes dela e sobra uma linha vazia em cima
        # (+13.55pt; aula 10, frames [plain] com a figura à esquerda) -> p.imgs.ovf
        def _ovf(mm):
            ws = [float(x) for x in re.findall(r'width:([\d.]+)pt', mm.group(1))]
            return '<p class="imgs ovf">' if ws and max(ws) > frac * TEXTWIDTH + 0.05 else '<p class="imgs">'
        inner = re.sub(r'<p class="imgs">((?:(?!</p>).)*)', lambda mm: _ovf(mm) + mm.group(1), inner, flags=re.S)
        return '<div class="column%s" style="width:%.2fpt">%s</div>' % (jclass(rest, True), frac * TEXTWIDTH, inner)
    if name in DISPLAY_ENVS:
        tag = ''
        numbered = not name.endswith('*') and name != 'displaymath'
        if numbered:
            counters['eq'] += 1; tag = '<span class="eqno">\\((%d)\\)</span>' % counters['eq']
        b = body
        if name.startswith('alignat'):  # \begin{alignat*}{n} -> alignedat do KaTeX (aula 3)
            i = skipws(body, 0)
            n, i = group(body, i)
            # linhas do amsmath a \baselineskip + \jot = 16.54pt; o KaTeX dá 16.36 -> +0.18pt (0.165pt do KaTeX = 0.0165em)
            rows = re.sub(r'\\\\(?!\s*\[)', lambda _: '\\\\[0.165pt]', body[i:].rstrip().rstrip('\\').rstrip())
            b = '\\begin{alignedat}{%s}%s\\end{alignedat}' % (n.strip(), rows)
        elif name.startswith('align') or name.startswith('gather'):
            b = '\\begin{%s}%s\\end{%s}' % ('aligned' if name.startswith('align') else 'gathered', body, 'aligned' if name.startswith('align') else 'gathered')
        if '\\onslide' in b:
            parts, i = [], 0
            for m in re.finditer(r'\\onslide<([^>]*)>\{', b):
                if m.start() < i: continue
                if b[i:m.start()].strip():
                    parts.append('<span>\\[%s\\]</span>' % fixmath(b[i:m.start()].strip()))
                arg, j = group(b, m.end() - 1)
                parts.append('<span data-on="%s">\\[%s\\]</span>' % (m.group(1), fixmath(arg.strip())))
                i = j
            if b[i:].strip():
                parts.append('<span>\\[%s\\]</span>' % fixmath(b[i:].strip()))
            return '<div class="eq eq-row">%s</div>' % ''.join(parts)
        cls = 'eq alignat' if name.startswith('alignat') else 'eq'   # alignat: espaços próprios (css, aula 3)
        return '<div class="%s">\\[%s\\]%s</div>' % (cls, fixmath(b.strip()), tag)
    if name == 'algorithm':
        i = skipws(body, 0)
        if body[i:i + 1] == '[': _, i = bracket(body, i)
        body = body[i:]
        cap = ''
        m = re.search(r'\\caption\{', body)
        if m:
            c, j = group(body, m.end() - 1); cap = inline(conv(c)); body = body[:m.start()] + body[j:]
        counters['alg'] += 1
        alg = re.search(r'\\begin\{algorithmic\}(\[[^\]]*\])?', body)
        inner = env_end(body, alg.end(), 'algorithmic')[0] if alg else body
        # \label antes do algorithmic: o algorithmic deixa de ser o 1º item do float e ganha o \topsep (+5.37pt; aula 8)
        lbl = ' lbl' if alg and '\\label' in body[:alg.start()] else ''
        return ('<div class="algorithm%s">\n<div class="alg-cap"><b>Algorithm %d</b> %s</div>\n<div class="alg-body">\n%s\n</div>\n</div>'
                % (lbl, counters['alg'], cap, algorithmic(inner)))
    if name == 'minipage':  # {largura} ignorada: assume \linewidth
        i = skipws(body, 0)
        if body[i:i + 1] == '[': _, i = bracket(body, i); i = skipws(body, i)
        if body[i:i + 1] == '{': _, i = group(body, i)
        return blocks(conv(body[i:]))
    if name == 'algorithmic':
        return '<div class="algorithm bare"><div class="alg-body">\n%s\n</div></div>' % algorithmic(body)
    warnings.append('ambiente não suportado (convertido como texto simples): ' + name)
    return '<div class="unknown-%s">%s</div>' % (name, blocks(conv(body)))

# ---------- páginas do PDF compilado (para o que o conversor não reproduz, ex.: TikZ) ----------
PDF_FILE = os.path.splitext(SRC)[0] + '.pdf'
NAV_FILE = os.path.splitext(SRC)[0] + '.nav'
def page_of_frame(k):
    """1ª página do PDF do k-ésimo frame (1 = primeiro), lida do .nav"""
    if not os.path.isfile(NAV_FILE): return None
    fp = re.findall(r'\\beamer@framepages\s*\{(\d+)\}\{(\d+)\}', open(NAV_FILE, encoding='latin-1').read())
    return int(fp[k - 1][0]) if 0 < k <= len(fp) else None
def page_svg(pg):
    if not os.path.isfile(PDF_FILE): return None
    os.makedirs(os.path.join(OUTDIR, 'img'), exist_ok=True)
    out = os.path.join(OUTDIR, 'img', 'pagina-%d.svg' % pg)
    subprocess.run(['pdftocairo', '-svg', '-f', str(pg), '-l', str(pg), PDF_FILE, out], check=True, capture_output=True)
    return 'img/pagina-%d.svg' % pg

# ---------- documento ----------
short_title, title = meta('title')
short_author, author = meta('author')
_, date = meta('date')
title_html = inline(conv(title)); author_html = inline(conv(author)); date_html = inline(conv(date))
if date.strip() == '\\today': date_html = ''

sections, frames_html = [], []
TOC_TITLE = [None]   # título do frame do sumário (aula 1.2)
subsections = {}   # índice da seção -> [títulos das \subsection] (sumário; aula 10)
pos, cur_section = 0, ''
# capa de seção só existe se o preâmbulo tiver \AtBeginSection (aula 7 não tem)
HAS_SEC_FRAMES = re.search(r'^[^%\n]*\\AtBeginSection', pre, flags=re.M) is not None
# o argumento de \section é lido com group() (aceita chaves internas: \section{X \textit{y}})
tok = re.compile(r'\\section\*?(\[[^\]]*\])?\s*(?=\{)|\\subsection\*?(\[[^\]]*\])?\s*(?=\{)|\\begin\{frame\}')
while True:
    m = tok.search(body, pos)
    if not m: break
    g = m.group(0)
    if g.startswith('\\subsection'):
        sub, pos = group(body, m.end())
        if sections: subsections.setdefault(len(sections) - 1, []).append(sub)
        continue
    if g.startswith('\\section*'):  # \section* não entra no sumário nem tem capa (aula 3: References)
        _, pos = group(body, m.end())
        continue
    if g.startswith('\\section'):
        cur_section, pos = group(body, m.end()); sections.append(cur_section)
        if HAS_SEC_FRAMES: frames_html.append('<section class="frame sec notitle" data-section="%s">\n<div class="fc"><div class="sec-title">%s</div></div>\n</section>'
                           % (H.escape(cur_section), inline(conv(cur_section))))
        continue
    fb, pos = env_end(body, m.end(), 'frame')
    i = 0; i2 = skipws(fb, i); opts = ''
    if fb[i2:i2 + 1] == '<': _, i = bracket(fb, i2, '<', '>'); i2 = skipws(fb, i)
    if fb[i2:i2 + 1] == '[': opts, i = bracket(fb, i2); i2 = skipws(fb, i)
    ftitle = fsub = None
    mt = re.match(r'\\frametitle\{', fb[i2:])
    if fb[i2:i2 + 1] == '{':
        ftitle, i = group(fb, i2); i2 = skipws(fb, i)
        if fb[i2:i2 + 1] == '{': fsub, i = group(fb, i2)
    content = fb[i:]
    mt = re.search(r'\\frametitle\{', content)
    if mt and ftitle is None:
        ftitle, j = group(content, mt.end() - 1); content = content[:mt.start()] + content[j:]
    ms = re.search(r'\\framesubtitle\{', content)
    if ms and fsub is None:
        fsub, j = group(content, ms.end() - 1); content = content[:ms.start()] + content[j:]
    if '\\titlepage' in content or '\\maketitle' in content:
        extra = blocks(conv(content.replace('\\titlepage', '').replace('\\maketitle', '')))
        extra = re.sub(r'^<div class="center">(.*)</div>$', r'\1', extra, flags=re.S)
        extra = re.sub(r'<p class="imgs">(.*?)</p>', r'\1', extra, flags=re.S)
        frames_html.append('<section class="frame titlepage notitle">\n<div class="fc">\n<div class="tp-title">%s</div>\n'
                           '<div class="tp-author">%s</div>\n<div class="tp-date">%s</div>\n<div class="tp-img">%s</div>\n</div>\n</section>'
                           % (title_html, author_html, date_html, extra))
        continue
    if '\\tableofcontents' in content:
        TOC_TITLE[0] = ftitle   # (PO I, aula 1.2) \begin{frame}{Conteúdo}\tableofcontents: o título aparece no PDF
        frames_html.append('@@TOC@@'); continue
    olist = [o.strip() for o in opts.split(',')]
    if 'plain' in olist and '\\begin{tikzpicture}' in content:
        # frame [plain] só com um desenho TikZ/pgfplots (aula 9): o HTML usa a própria página do PDF compilado
        pg = page_of_frame(len(frames_html) + 1)
        url = page_svg(pg) if pg else None
        if url:
            frames_html.append('<section class="frame plain notitle" data-section="%s">\n<div class="fc">\n'
                               '<img class="pagina" src="%s" alt="">\n</div>\n</section>' % (H.escape(cur_section), url))
            continue
        warnings.append('tikzpicture: página do PDF não encontrada (compile o .tex para gerar o PDF e o .nav)')
    cls = ['frame']
    if 't' in olist: cls.append('t')
    if 'b' in olist: cls.append('b')  # (PO I, aula 1.2) conteúdo encostado embaixo (css .frame.b)
    if 'plain' in olist: cls.append('plain')
    FOOTNOTES.clear()
    hdr = ''
    if ftitle is not None:
        hdr = '<header class="ft"><h2>%s</h2>%s</header>\n' % (
            inline(conv(ftitle)), '<div class="subtitle">%s</div>' % inline(conv(fsub)) if fsub else '')
        if not fsub: cls.append('only-title')
    else:
        cls.append('notitle')
    fc_cls = 'fc' + (' jus' if has_top_justifying(content) else '')
    inner = blocks(conv(content))
    fns = ''
    if FOOTNOTES:
        fns = '<div class="footnotes">%s</div>\n' % ''.join(
            '<p class="fn"><span class="fn-mark">%d</span>%s</p>' % fn for fn in FOOTNOTES)
    frames_html.append('<section class="%s" data-section="%s">\n%s<div class="%s">\n%s\n</div>\n%s</section>' % (
        ' '.join(cls), H.escape(cur_section), hdr, fc_cls, inner, fns))

# subseções no sumário: o Beamer mostra por padrão; só some com \setbeamertemplate{subsection in toc}{} vazio
SUBS_IN_TOC = not re.search(r'\\setbeamertemplate\{subsection in toc\}\{\s*\}', pre)
toc = '<section class="frame toc notitle">\n<div class="fc">\n%s\n</div>\n</section>' % '\n'.join(
    ('<div class="toc-gap"></div>' if k else '') +  # \vfill entre as seções (css .toc-gap)
    '<div class="toc-item"><span class="toc-num">%d</span><span class="toc-txt">%s</span></div>' % (k + 1, inline(conv(s))) +
    # subseções numeradas logo abaixo da seção (\setbeamertemplate{subsection in toc}[subsections numbered]; aula 10)
    ''.join('\n<div class="toc-sub"><span class="toc-subnum">%d.%d</span><span class="toc-txt">%s</span></div>' % (k + 1, j + 1, inline(conv(t)))
            for j, t in enumerate(subsections.get(k, [])) if SUBS_IN_TOC)
    for k, s in enumerate(sections))
if TOC_TITLE[0]:
    toc = toc.replace('<section class="frame toc notitle">\n',
                      '<section class="frame toc notitle">\n<header class="ft"><h2>%s</h2></header>\n' % inline(conv(TOC_TITLE[0])), 1)
frames_html = [toc if f == '@@TOC@@' else f for f in frames_html]

# ---------- copia o "motor" do modelo ----------
if OUTDIR != MODELO:
    for d in ('css', 'js', 'lib', 'fonts', 'ferramentas'):
        if os.path.isdir(os.path.join(MODELO, d)):
            shutil.copytree(os.path.join(MODELO, d), os.path.join(OUTDIR, d), dirs_exist_ok=True,
                            ignore=shutil.ignore_patterns('node_modules', '__pycache__'))
    if os.path.isfile(os.path.join(MODELO, 'contexto.md')):
        shutil.copyfile(os.path.join(MODELO, 'contexto.md'), os.path.join(OUTDIR, 'contexto.md'))
anim = sorted(f for f in os.listdir(os.path.join(OUTDIR, 'js', 'anim')) if f.endswith('.js') and f != 'core.js') \
    if os.path.isdir(os.path.join(OUTDIR, 'js', 'anim')) else []
anim_tags = ''.join('<script src="js/anim/%s"></script>\n' % f for f in (['core.js'] + anim)) if anim or \
    os.path.isfile(os.path.join(OUTDIR, 'js', 'anim', 'core.js')) else ''
color_css = ''.join('.%s { color: %s; }\n' % (c, v) for c, v in sorted(used_colors.items())
                    if c not in ('c-myblue', 'c-brickred'))
color_css += ''.join('@font-face { font-family: "%s"; src: url(fonts/%s); }\n' % (f, v[0]) for f, v in sorted(lst_fonts.items()))
style = '<style>\n%s</style>\n' % color_css if color_css else ''

# sem \usefonttheme[onlymath]{serif} o Beamer compõe a matemática em sans (letras cmssi, dígitos e ( ) = + cmss)
SANSMATH = '' if re.search(r'^[^%\n]*\\usefonttheme\[onlymath\]\{serif\}', pre, flags=re.M) else ' class="sansmath"'

page = '''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%s</title>
<link rel="stylesheet" href="lib/katex/katex.min.css">
<link rel="stylesheet" href="css/beamer.css">
%s</head>
<body%s data-author="%s" data-shorttitle="%s">
<main id="deck">

%s

</main>
<script src="lib/katex/katex.min.js"></script>
<script src="lib/katex/contrib/auto-render.min.js"></script>
<script src="lib/hyphen/hyphen.js"></script>
<script src="lib/hyphen/pt.js"></script>
<script src="js/texbreak.js"></script>
%s<script src="js/slides.js"></script>
</body>
</html>
''' % (H.escape(H.unescape(re.sub(r'<[^>]+>', '', title_html))), style, SANSMATH,
       H.escape(H.unescape(re.sub(r'<[^>]+>', '', inline(conv(short_author))))),
       H.escape(H.unescape(re.sub(r'<[^>]+>', '', inline(conv(short_title))))), '\n\n'.join(frames_html), anim_tags)

open(OUT, 'w', encoding='utf-8').write(page)
print('frames: %d   figuras: %d   saída: %s' % (len(frames_html), len(sizes), OUT))
for w in sorted(set(warnings)): print('AVISO:', w)
