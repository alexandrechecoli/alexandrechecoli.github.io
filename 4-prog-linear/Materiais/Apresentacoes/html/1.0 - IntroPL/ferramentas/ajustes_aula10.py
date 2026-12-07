"""Aula 1.0 (PO I, Introdução à PL): edições à mão do index.html gerado pelo tex2html.py.

Numeração dos frames = a do rodapé do PDF (82 frames, versão de 2026-12-05 com a força bruta do 70! em 44-49). Pode ser rodado mais de uma vez (cada
troca só acontece se o texto original ainda estiver lá).
Ordem depois de reconverter (da pasta da aula):
    python html/ferramentas/tikz2svg.py IntroPL.tex html        (desenhos TikZ e figuras de macros: figmacros.py)
    python html/ferramentas/tex2html.py IntroPL.tex html --forcar
    python html/ferramentas/ajustes_aula10.py html/index.html
(o tabelas_aula10.py não é mais usado: desde 2026-12-05 as tabelas são booktabs, compiladas como figuras)
"""
import re, sys, os

P = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
s = open(P, encoding='utf-8').read()
_base = os.path.dirname(os.path.abspath(P))

def rep(old, new, desc):
    global s
    if old in s:
        s = s.replace(old, new); print('ok   ', desc)
    elif new in s:
        print('já   ', desc)
    else:
        print('FALTA', desc)

# 0) componentes de animação desta aula (o conversor inclui os js/anim/*.js que existem; aqui só garante a ordem dos
#    dados antes dos componentes que os usam)
for _js in ('dados/ww2', 'dados/ww2mapa', 'dados/forcabruta_cenas'):
    if 'js/anim/%s.js' % _js not in s:
        s = s.replace('<script src="js/anim/core.js"></script>\n',
                      '<script src="js/anim/core.js"></script>\n<script src="js/anim/%s.js"></script>\n' % _js, 1)

# 1) \mbox{\textbf{Fantasie}}: o \mbox impede a hifenização (classe nohyph, respeitada pelo slides.js)
rep('\\mbox<b>Fantasie</b>', '<b class="nohyph">Fantasie</b>', 'Fanta: \\mbox{Fantasie}')

# 2) "\&" do \section ficou com a barra no data-section
s = s.replace('data-section="História, influências \\&amp; influenciados"',
              'data-section="História, influências &amp; influenciados"')

# 4) "Por que linear?": cases com \onslide<n->{...} em cada linha. O conversor partiu a fórmula em pedaços.
#    \onslide deixa o conteúdo invisível ocupando o lugar = \phantom; uma alternativa (\only) por passo.
ROWS = [
    (r'7 x_1 + 14 x_2 + 2 x_3 +  x_4  \geq 60', r'\textsf{inequação {\color{#0061a5} linear}}'),
    (r'2 {\color{#b6321d}x_1^2} + 3 x_2 + 3 x_3  + 10 x_4 = 30', r'\textsf{equação {\color{#b6321d} não linear}}'),
    (r'f(x_1,x_2) = x_1 + {\color{#b6321d}x_1x_2 }', r'\textsf{função {\color{#b6321d} não linear}}'),
    (r'\sum_{i=1}^{5}x_i = 5', r'\textsf{equação {\color{#0061a5} linear}}'),
]
def cases(step):
    rows = []
    for r, (a, b) in enumerate(ROWS, 2):
        rows.append('%s &amp; %s' % ((a, b) if step >= r else (r'\phantom{%s}' % a, r'\phantom{%s}' % b)))
    return (r'\[\left\{{\def\arraystretch{1.242}\kern-0.4em\begin{array}{ll}' + r' \\ '.join(rows) +
            r'\end{array}\kern-0.5em}\right.\]')
alts = '\n'.join('<div data-only="%s" class="eq par">%s</div>' % ('%d' % st if st < 5 else '5-', cases(st))
                 for st in range(1, 6))
m = re.search(r'<div class="eq par eq-row">.*?</div>', s, flags=re.S)
if m:
    s = s[:m.start()] + alts + s[m.end():]; print('ok    Por que linear: cases por passo')
elif 'class="eq par">\\[\\left\\{{\\def\\arraystretch{1.242}\\kern-0.4em\\begin{array}{ll}\\phantom' in s:
    print('já    Por que linear: cases por passo')
else:
    print('FALTA Por que linear: cases por passo')

# 4d) frame 75 (GUSEK): no PDF o corpo do block é ragged (espaços naturais), mas herdava o justify do .fc.jus
s = s.replace('<div class="block-body jus"><p>Baixe o programa', '<div class="block-body rag"><p>Baixe o programa')
rep('<div class="block-body"><p>Baixe o programa', '<div class="block-body rag"><p>Baixe o programa', 'frame 75: block ragged')

# 5) classe fN em cada <section> (N = número do frame, como no rodapé do PDF) para ajustes por frame
def _num(m):
    _num.k += 1
    cls = re.sub(r'\s*\bf\d+\b', '', m.group(1))
    return '<section class="%s f%d"' % (cls, _num.k)
_num.k = 0
s = re.sub(r'<section class="([^"]*)"', _num, s)

# 6) capa sem figura: o conversor deixa um <div class="tp-img"> vazio
s = s.replace('<div class="tp-img"></div>\n', '')

# 7) \footnote dentro de block = nota de minipage (como na tcolorbox da aula 4 de MH): marca "a" em itálico
#    (cmssi8), nota em cmss9 DENTRO do bloco, depois do texto, com régua de 0.4\linewidth (161.49pt).
#    PDF: última linha de base -> régua (centro) 9.30; régua -> linha de base da nota 10.46; nota -> fim do corpo 6.79.
def mpfoot(s, n):
    m = re.search(r'<div class="footnotes"><p class="fn"><span class="fn-mark">%d</span>(.*?)</p></div>\n' % n, s)
    if not m: return s
    txt = m.group(1); s = s[:m.start()] + s[m.end():]
    k = re.search(r'\s?<sup class="fnm">%d</sup>' % n, s)
    mark = '<sup class="fnm mp">a</sup>' if n == 2 else ' <sup class="fnm mp">a</sup>'
    s = s[:k.start()] + mark + s[k.end():]
    j = s.index('</p></div></div>', k.start())
    s = s[:j] + '</p><div class="mpfn"><div class="fn"><span class="fn-mark">a</span>%s</div></div></div></div>' % txt + \
        s[j + len('</p></div></div>'):]
    print('ok    nota %d dentro do bloco' % n)
    return s
s = mpfoot(s, 1); s = mpfoot(s, 2)

# 8) figuras alternadas com \only dentro de figure+\centering: o conversor faz .figure > p (sem centralizar)
s2 = re.sub(r'<div class="figure">(<p data-only="1"><img.*?</p>\n<p data-only="2"><img.*?</p>)</div>',
            lambda m: '<div class="center">' + m.group(1).replace('<p data-only', '<p class="imgs" data-only') + '</div>', s)
if s2 != s: print('ok    figuras com \\only centralizadas'); s = s2

# 9) altura explícita em todas as figuras: <img> só com largura tem altura 0 até carregar, e a centralização do
#    frame (calculada pelo slides.js) varia com o tempo de carregamento
from PIL import Image as _Im
def _imgh(m):
    src, w = m.group(1), float(m.group(2))
    f = os.path.join(_base, src)
    try:
        if f.endswith('.svg'):
            t = open(f, encoding='utf-8').read(2000)
            sw = float(re.search(r'width="([\d.]+)', t).group(1)); sh = float(re.search(r'height="([\d.]+)', t).group(1))
        else:
            sw, sh = _Im.open(f).size
    except Exception:
        return m.group(0)
    # desenho recortado com folga (figmacros.FOLGA: a legenda do mapa passa da caixa): margem negativa igual, para o
    # lugar ocupado continuar sendo a caixa do TeX
    mr = ''
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import figmacros
        for _p, _f in getattr(figmacros, 'FOLGA', {}).items():
            if src.startswith('img/tikz/' + _p):
                mr = ';margin:%.2fpt %.2fpt %.2fpt %.2fpt' % (-_f[1], -_f[2], -_f[3], -_f[0])
    except ImportError:
        pass
    return '<img class="ig" src="%s" style="width:%.2fpt;height:%.2fpt%s"' % (src, w, w * sh / sw, mr)
s = re.sub(r'<img class="ig" src="([^"]+)" style="width:([\d.]+)pt(?:;height:[\d.]+pt)?"', _imgh, s)

# 9b) figuras de um passo só (\includegraphics<n> das tabelas e desenhos compilados, \only<n>{\designacao{..}} nas
#     colunas): todas empilhadas no mesmo lugar (span.pilha, grid de uma célula), com data-on="n" (invisível, mas
#     ocupando o lugar) no lugar de data-only. Assim a figura não anda entre os passos (no PDF ela não anda) e os
#     componentes de animação têm as duas figuras à mão
def _pilha(imgs):
    imgs = [re.sub(r'\s*data-only="([^"]*)"', '', im[0]).replace('<img ', '<img data-on="%s" ' % im[1], 1) for im in imgs]
    return '<p class="imgs"><span class="pilha">%s</span></p>' % ''.join(imgs)
s = re.sub(r'<p class="imgs">((?:<img [^>]*data-only="[^"]*"[^>]*>){2,})</p>',
           lambda m: _pilha([(x.group(0), x.group(1)) for x in re.finditer(r'<img [^>]*data-only="([^"]*)"[^>]*>', m.group(1))]), s)
s = re.sub(r'(?:<p data-only="[^"]*"><img class="ig" src="img/tikz/[^"]*"[^>]*></p>\n?){2,}',
           lambda m: _pilha([(x.group(2), x.group(1)) for x in
                             re.finditer(r'<p data-only="([^"]*)">(<img [^>]*>)</p>', m.group(0))]) + '\n', s)

def _sec(n):
    m = re.search(r'<section class="[^"]*\bf%d"[^>]*>' % n, s)
    return m.start(), s.index('</section>', m.start())

# 10) tabela da dieta embaixo (modelagem, frames 56, 58, 61, 62, 64): no PDF é um nó TikZ [overlay] com âncora
#     south em (centro da página + 5pt, pé + 9mm). Aqui: a figura sai do fluxo e vai para essa posição (coordenadas
#     do slide, filho direto da <section>)
def dieta_baixo(n):
    global s
    a, b = _sec(n); sec = s[a:b]
    m = re.search(r'<p class="imgs"><img class="ig" src="img/tikz/(dietab-\d)\.svg" style="width:([\d.]+)pt;height:([\d.]+)pt'
                  r'(?:;margin:[^"]*)?" alt=""></p>\n?', sec)
    if not m:
        if 'dietab" src=' not in sec: print('FALTA dieta embaixo f%d' % n)
        return
    w, h = float(m.group(2)), float(m.group(3))
    x = 453.543 / 2 + 5 * 72 / 72.27 - w / 2
    # a figura tem a folga de baixo do recorte (figmacros.FOLGA['dietab-']): a caixa do TeX termina fb acima do fim dela
    import figmacros
    fb = figmacros.FOLGA.get('dietab-', (0, 0, 0, 0))[3]
    y = 255.118 - 9 * 72 / 25.4 - (h - fb)
    sec = sec[:m.start()] + sec[m.end():]
    # dentro do span.anim do dieta.js (data-tab="baixo"), que leva a posição; estados de cada frame em DIETAB_ST
    img = ('<span class="anim dieta" data-anim="dieta" data-tab="baixo" %s style="position:absolute;left:%.2fpt;'
           'top:%.2fpt;width:%.2fpt;height:%.2fpt"><img class="ig dietab" src="img/tikz/%s.svg" style="width:%.2fpt;'
           'height:%.2fpt" alt=""></span>\n' % (DIETAB_ST.get(n, 'data-state="d4"'), x, y, w, h, m.group(1), w, h))
    sec = sec + img
    s = s[:a] + sec + s[b:]
# estados do dieta.js: 58, os rótulos x1…x4 caem; 61, 62 e 64, os coeficientes voam da tabela para a fórmula
DIETAB_ST = {56: 'data-state="d4"', 58: 'data-from="d4" data-state="d5"', 61: 'data-state="d5,d5r" data-fly="rel"',
             62: 'data-state="d5,d5r" data-fly="res"', 64: 'data-state="d5,d5,d5r" data-fly="obj"'}
DIETAB = [int(n) for n in re.findall(r'<section class="[^"]*\bf(\d+)"[^>]*>(?:(?!</section>).)*?img/tikz/dietab-', s,
                                     flags=re.S)]
print('       dieta embaixo nos frames', DIETAB)   # 56, 58, 61, 62, 64
for _n in DIETAB:
    dieta_baixo(_n)

# 11) frame 50 (o confronto): três minipages lado a lado (foto + nome + texto | VS | designação), que o conversor não
#     monta. Refeito à mão, com as posições medidas no PDF (p. 81-82 do PDF de 77 frames; hoje 83-84), em coordenadas do .fc (origem 29.9, 38.9):
#     foto recortada (127.99 x 105) em (32.46, 39.73); nome \small, linha de base 159.56, x 57.97; texto do passo 2
#     \small em MyBlue, 133.22 de largura, x 29.89, linhas de base 177.19 + 11.955 k; "VS" (\scalebox{3}, 32.73pt),
#     linha de base 129.99, x 183.49; designação (187.09 x 164.41) em (245.19, 45.06)
def confronto():
    global s
    a, b = _sec(50); sec = s[a:b]
    if 'class="confronto"' in sec: return
    i = sec.index('<div class="fc">') + len('<div class="fc">\n')
    j = sec.rindex('</div>')
    ox, oy = 29.9, 24.9      # .fc de frame só com título (.frame.only-title .fc { top: 24.9pt })
    fotos = re.findall(r'<span class="igc".*?</span>', sec[i:j])
    if len(fotos) != 2: print('FALTA confronto'); return
    fotos = [re.sub(r'<span class="igc" style="', '<span class="igc cf-foto" style="left:%.2fpt;top:%.2fpt;'
                    % (32.46 - ox, 39.73 - oy), f, count=1).replace('<span class="igc', '<span data-only="%d" class="igc' % (k + 1), 1)
             for k, f in enumerate(fotos)]
    desig = re.search(r'<img class="ig" src="img/tikz/desig-4\.svg"[^>]*>', sec).group(0)
    # topo de uma linha de altura 0 com a linha de base dada (+0.47: medido no Chrome)
    lb = lambda base, fs: base - oy - 0.4225 * fs + 0.47
    # texto com as quebras do PDF (o TeX hifeniza "oti-mização"): uma linha por span, justificada
    html = ('<div class="confronto">\n%s\n'
            '<p class="cf-nome semtb" style="left:%.2fpt;top:%.2fpt">George B. Dantzig</p>\n'
            '<p class="cf-txt c-myblue semtb" data-on="2" style="left:%.2fpt;top:%.2fpt"><span>Dantzig virou um especialista</span>'
            '<span>em criar planejamentos usando</span><span>uma calculadora, porém sem oti-</span>'
            '<span>mização<span class="dots">...</span></span></p>\n'
            '<div class="cf-vs c-brickred" style="left:%.2fpt;top:%.2fpt">VS</div>\n'
            '<p class="imgs cf-desig" style="left:%.2fpt;top:%.2fpt">%s</p>\n</div>\n'
            % ('\n'.join(fotos), 57.97 - ox, lb(159.56, 9.96), 29.89 - ox, 177.19 - oy - 11.955 / 2 - 0.4225 * 9.96 + 0.49,
               183.49 - ox, lb(129.99, 32.73), 245.19 - ox, 45.06 - oy, desig))
    sec = sec[:i] + html + sec[j:]
    s = s[:a] + sec + s[b:]
    print('ok    frame 50 (confronto) montado')
confronto()

# 12) trocas pontuais no HTML de um frame (troca(n, antigo, novo)). Quebras de linha iguais às do PDF onde o TeX
#     aperta a linha mais do que o texbreak.js aceita: o parágrafo fica com a classe semtb (o slides.js não passa o
#     texbreak nele) e a linha apertada vira um span.l1 (uma linha, sem quebra, espaços encolhidos e justificada)
def troca(n, old, new):
    global s
    a, b = _sec(n); sec = s[a:b]
    if new in sec: return
    if old not in sec: print('FALTA troca f%d: %s' % (n, old[:40])); return
    s = s[:a] + sec.replace(old, new, 1) + s[b:]
# frame 52: no PDF "para" cabe na 1ª linha (412.99pt naturais em 403.72: 13 espaços encolhidos 0.71pt)
troca(52, '<div class="block-body jus"><p>Finalmente, sem as pressões da guerra, em 1947 Dantzig cria um método '
          'sistemático para <b>resolver</b>',
      '<div class="block-body jus"><p class="semtb"><span class="l1" style="word-spacing:-0.75pt">Finalmente, sem as '
      'pressões da guerra, em 1947 Dantzig cria um método sistemático para</span> <b>resolver</b>')
# frame 17, passo 2: o TeX quebra a fórmula depois do "50 · 7 +" (o KaTeX não quebra dentro da fórmula)
troca(17, '<p data-only="2">Custo do programa do mapa (entre colchetes, em t): \\(100 \\cdot 3 + 150 \\cdot 8 + 50 \\cdot 7 + '
          '80 \\cdot 2',
      '<p data-only="2" class="semtb"><span class="l1">Custo do programa do mapa (entre colchetes, em t): \\(100 \\cdot 3 + '
      '150 \\cdot 8 + 50 \\cdot 7 \\mskip4mu +\\)</span>\\(80 \\cdot 2')
# frame 48: no PDF a 2ª linha da pergunta termina em "funcionando" (bem espaçada) e o "desde" desce
troca(48, '<li>E se existissem \\(10^{40}\\) Terras cheias desses computadores, funcionando desde o big bang?',
      '<li class="semtb"><span class="l1">E se existissem \\(10^{40}\\) Terras cheias</span><span class="l1">desses '
      'computadores, funcionando</span>desde o big bang?')
# frame 74: no PDF a 3ª linha do 1º parágrafo termina em "É um"
troca(74, '<p>Existem diversos softwares, comerciais e gratuitos, que implementam os algoritmos que resolvem problemas de '
          'programação linear. Um deles é o <span class="c-myblue">HiGHS</span> (<a href="https://highs.dev">highs.dev</a>): '
          'um <i>solver</i> de código aberto, da Universidade de Edimburgo, para programação linear e inteira. É um dos',
      '<p class="semtb"><span class="l1">Existem diversos softwares, comerciais e gratuitos, que implementam os algoritmos '
      'que</span><span class="l1">resolvem problemas de programação linear. Um deles é o <span class="c-myblue">HiGHS</span> '
      '(<a href="https://highs.dev">highs.dev</a>): um <i>solver</i></span><span class="l1" style="word-spacing:-0.6pt">de '
      'código aberto, da Universidade de Edimburgo, para programação linear e inteira. É um</span>dos')

# 13) componentes de animação (js/anim/*.js; o conversor inclui todos os scripts da pasta). Numeração de 2026-12-05
#     (82 frames). host(n, nome, attrs): <span class="anim"> vazio no fim do .fc (position:absolute, não ocupa
#     lugar); wrap_img(n, src, ...): a <img> do frame é envolvida pelo span.anim do componente
def host(n, name, attrs, cls='dieta-host'):
    global s
    a, b = _sec(n); sec = s[a:b]
    if 'data-anim="%s"' % name in sec: return
    j = sec.rindex('</div>')
    sec = sec[:j] + '<span class="anim %s" data-anim="%s" %s></span>\n' % (cls, name, attrs) + sec[j:]
    s = s[:a] + sec + s[b:]
def wrap_img(n, src, cls, anim, attrs):
    global s
    a, b = _sec(n); sec = s[a:b]
    if re.search(r'data-anim="%s"[^>]*><img class="ig" src="img/%s"' % (anim, re.escape(src)), sec): return
    m = re.search(r'<img class="ig" src="img/%s"[^>]*>' % re.escape(src), sec)
    if not m: print('FALTA %s f%d' % (anim, n)); return
    sec = sec[:m.start()] + '<span class="anim %s" data-anim="%s" %s>%s</span>' % (cls, anim, attrs, m.group(0)) + sec[m.end():]
    s = s[:a] + sec + s[b:]
def _steps(sec):
    mx = 1
    for sp in re.findall(r'data-(?:on|only)="([^"]*)"', sec):
        for p in sp.split(','):
            for v in re.findall(r'\d+', p): mx = max(mx, int(v))
    return mx
# entradas suaves dos overlays (suave.js): listas, caixas e as tabelas que crescem por passo (15, 17, 24)
for _n in (5, 15, 17, 24, 54, 67, 69):
    a, b = _sec(_n); _N = _steps(s[a:b])
    host(_n, 'suave', 'data-state="%s"' % ','.join(str(i) for i in range(1, _N + 1)))
# WW2 (ww2.js + dados/ww2.js, frames 31-33) e o tabuleiro de hexágonos (tabuleiro.js + dados/ww2mapa.js, 34-35;
# o fim NÃO é igual ao PDF, pedido do professor)
for _n in range(31, 34):
    wrap_img(_n, 'WW2_%d.svg' % (_n - 29), 'ww2', 'ww2', 'data-from="WW2_%d" data-state="WW2_%d"' % (_n - 30, _n - 29))
wrap_img(34, 'WW2_5.svg', 'ww2', 'ww2', 'data-from="WW2_4" data-state="mapa"')
wrap_img(35, 'WW2_6.svg', 'ww2', 'ww2', 'data-from="mapa" data-state="rel"')
# figuras reveladas (revela.js): 7 a modelagem se monta (dentro do recorte span.igc); 37 o filme; 50 o confronto (VS
# carimbado, lágrimas e texto); 51 o cartão perfurado coluna a coluna (sobre img/tikz/cartao-vazio.svg)
wrap_img(7, 'modelagem.svg', 'rv', 'revela', 'data-rv="modelagem" data-from="vazio" data-state="m"')
wrap_img(37, 'good_will_hunting2.svg', 'rv', 'revela', 'data-rv="gwh" data-state="a,b"')
host(50, 'confronto', 'data-from="x" data-state="a,b"')
wrap_img(51, 'tikz/cartao.svg', 'rv', 'revela', 'data-rv="cartao" data-from="vazio" data-state="p"')
# "Por que linear?" (linear.js, frame 66): linhas da chave entram; clique numa linha abre o teste de proporcionalidade
host(66, 'linear', 'data-state="1,2,3,4,5"')
# distribuição (distribuicao.js): fábricas (9), depósitos (10), rotas (11) e o programa (14), sobre o mapa em TikZ
wrap_img(9, 'tikz/mapa-1.svg', 'usa', 'usa', 'data-from="m0" data-state="m1"')
wrap_img(10, 'tikz/mapa-2.svg', 'usa', 'usa', 'data-from="m1" data-state="m2"')
wrap_img(11, 'tikz/mapa-3.svg', 'usa', 'usa', 'data-from="m2" data-state="m3"')
wrap_img(14, 'tikz/mapa-4.svg', 'usa', 'usa', 'data-from="m3" data-state="m4"')
# designação (alocacao.js): 39 soldados entram (passo 1) e a grade se traça (passo 2), no lugar da pilha desig-1/2 do
# item 9b; 40 aptidões; 41 plano; 42 trocas por clique (data-troca)
a, b = _sec(39); _sec39 = s[a:b]
_m = re.search(r'<span class="pilha"><img data-on="1" class="ig" src="img/tikz/desig-1.svg"[^>]*>(<img) data-on="2-"( class="ig" '
               r'src="img/tikz/desig-2.svg"[^>]*>)</span>', _sec39)
if _m:
    _sec39 = (_sec39[:_m.start()] + '<span class="anim desig" data-anim="desig" data-from="g0" data-state="g1,g2">'
              + _m.group(1) + _m.group(2) + '</span>' + _sec39[_m.end():])
    s = s[:a] + _sec39 + s[b:]
elif 'data-anim="desig"' not in _sec39:
    print('FALTA desig f39')
wrap_img(40, 'tikz/desig-3.svg', 'desig', 'desig', 'data-from="g2" data-state="g3"')
wrap_img(41, 'tikz/desig-4.svg', 'desig', 'desig', 'data-from="g3" data-state="g4"')
wrap_img(42, 'tikz/desig-4.svg', 'desig', 'desig', 'data-state="g4" data-troca')
# força bruta do 70! (forcabruta.js + dados/forcabruta_cenas.js, gerados por forcabruta_cenas.py): nos frames 45-48
# a cena de cada caso se monta na entrada (passo 1) e, no passo 2, o relógio corre do big bang até hoje, o contador
# sobe, a barra enche e só então entram a resposta e a explicação; no 49 a trilha corre pela régua e os casos brotam.
# Nenhum passo novo; o fim é o desenho do PDF. O host fica dentro do <p class="imgs"> da figura
def fb_host(n, src, attrs):
    global s
    a, b = _sec(n); sec = s[a:b]
    if 'class="anim fbc-host"' in sec: return
    # cenas: as figuras dos 2 passos empilhadas (item 9b; o host cobre a pilha); régua: figura única
    for t in ('<span class="pilha"><img data-on="1" class="ig" src="img/tikz/%s"' % src,
              '<p class="imgs"><img class="ig" src="img/tikz/%s"' % src):
        if sec.count(t) == 1: break
    else:
        print('FALTA força bruta f%d' % n); return
    i = sec.index(t) + t.index('<img')
    sec = sec[:i] + '<span class="anim fbc-host" %s></span>' % attrs + sec[i:]
    s = s[:a] + sec + s[b:]
for _k in range(1, 5):
    fb_host(44 + _k, 'fb-cena-%d-1.svg' % _k, 'data-anim="fbcena" data-caso="%d" data-from="0" data-state="1,2"' % _k)
fb_host(49, 'fb-regua.svg', 'data-anim="fbregua" data-from="0" data-state="1"')
# casos 3 e 4: o conversor junta num parágrafo só a hipótese (\footnotesize) e a explicação do passo 2 (\small); no TeX
# são dois, separados por \medskip
for _n in (47, 48):
    a, b = _sec(_n); sec = s[a:b]
    _o = '</span></span> <span data-on="2-"><span class="sz sz-small">'
    if _o in sec:
        s = s[:a] + sec.replace(_o, '</span></span></p>\n<div class="vsp" style="height:6pt"></div><p><span data-on="2-">'
                                    '<span class="sz sz-small">', 1) + s[b:]
# dieta (dieta.js): a tabela de cima se monta (18-21); fórmulas que se montam (59, 60, 65); calculadora no 65, aberta
# por clique no modelo (sem passo novo)
wrap_img(18, 'tikz/dieta-1.svg', 'dieta', 'dieta', 'data-from="vazio" data-state="d1"')
wrap_img(19, 'tikz/dieta-2.svg', 'dieta', 'dieta', 'data-from="d1" data-state="d2"')
wrap_img(20, 'tikz/dieta-3.svg', 'dieta', 'dieta', 'data-from="d2" data-state="d3"')
wrap_img(21, 'tikz/dieta-4.svg', 'dieta', 'dieta', 'data-from="d3" data-state="d4"')
host(59, 'dietasol', 'data-from="z" data-state="s"')
host(60, 'dietaconta', 'data-from="z" data-state="a,a,b"')
host(65, 'dietamodelo', 'data-state="m0,m1,m1"')
host(65, 'dietacalc', 'data-state="off"', cls='dc-host')
# GUSEK (gusek.js, frame 75): clique no bloco "Usar o programa" abre o modelo da dieta em MathProg
host(75, 'gusek', 'data-state="1"')

# ---- CSS desta aula (num <style id="ajustes-aula10">, refeito a cada execução) ----
CSS = r'''
/* capa sem figura: o TeX centraliza o bloco título/autor/data (PDF: linhas de base 81.3 / 119.51 / 161.56) */
.frame.titlepage .fc::before { height: 67.05pt; }
.frame.titlepage .tp-date { position: relative; top: 0.26pt; }
/* sumário (9 seções): mesmo passo do PDF (23.33pt), 4.61pt mais baixo (o artefato das aulas 3 e 3.1 de MH) */
.frame.toc .fc { transform: translateY(4.61pt); }
/* nota de minipage dentro de block (frames 27 e 52) */
.fnm.mp { font-family: "LM Sans 8"; font-style: italic; }
.mpfn { position: relative; margin-top: 6.94pt; padding-top: 1.39pt; }
.mpfn::before { content: ""; position: absolute; left: 0; top: 0; width: 161.49pt; height: 0.4pt; background: #000; }
.mpfn .fn { font: 400 8.97pt/10.96pt "LM Sans 9", sans-serif; text-align: left; margin: 0; white-space: nowrap; }
.mpfn .fn b { font-family: "LM Sans"; }
.mpfn .fn-mark { display: inline-block; width: 16.59pt; text-align: right; font: italic 400 5.98pt/0 "LM Sans 8", sans-serif;
  vertical-align: 3.81pt; }
.block-body.rag { text-align: left; }
/* frame 52: a nota (2 linhas no PDF) quebra como texto normal, alinhada à esquerda */
.frame.f52 .mpfn .fn { white-space: normal; }
/* frame 59: os espaços em volta do sistema (cases dentro do item) são maiores no HTML; posições do PDF */
.frame.f59 .itemz > li:nth-child(-n+2) { position: relative; top: 6.76pt; }
.frame.f59 .itemz .eq { position: relative; top: -8.56pt; }
.frame.f59 .itemz > li:nth-child(3) { position: relative; top: -8.42pt; }
/* frame 65: modelo centralizado na caixa (ntering); texto do passo 3 em small com o espaço entre linhas do small */
.frame.f65 .tcb p { text-align: center; margin-top: -24.8pt; margin-bottom: -2.2pt; }   /* o alignedat do KaTeX deixa ~25pt vazios em cima */
.frame.f65 .fc > p:last-of-type { font-size: 9.96pt; line-height: 11.955pt; }   /* mesma fonte do span: a linha não cresce (last-of-type: depois dele vêm os span.anim) */
.frame.f7 .fc > .center:has(.minipage) { position: relative; top: -2.49pt; }   /* figure + center: no TeX os dois espaços não se somam (vale o maior) */
/* frame 77 (aulas): o 1º block fica 3.1pt mais alto que no PDF em relação ao 2º */
.frame.f77 .block:first-child { position: relative; top: 3.10pt; }
/* frame 74 (HiGHS): posições do PDF; columns[T] alinha o topo do título do block com o da tcolorbox */
.frame.f74 .fc > p:first-child { position: relative; top: -1.92pt; }
/* força bruta (frames 45-48), columns[T]: no PDF a pergunta termina com a lista de dentro já em \small, e as linhas
   dela ficam a 11.955pt; a explicação (\small) e a hipótese (\footnotesize) com o espaço entre linhas delas */
.frame.f45 .column:first-child, .frame.f46 .column:first-child, .frame.f47 .column:first-child,
.frame.f48 .column:first-child { transform: translateY(-7.43pt); }
.frame.f45 .column:last-child, .frame.f46 .column:last-child, .frame.f47 .column:last-child,
.frame.f48 .column:last-child { transform: translateY(-3.56pt); }
.frame.f45 .column:first-child li li, .frame.f46 .column:first-child li li, .frame.f47 .column:first-child li li,
.frame.f48 .column:first-child li li { position: relative; top: 1.61pt; }
.frame.f45 .column:first-child > p, .frame.f46 .column:first-child > p, .frame.f47 .column:first-child > p,
.frame.f48 .column:first-child > p { position: relative; top: 8.35pt; }
.frame.f48 .column:first-child > p { top: 9.70pt; }
.frame.f48 .column:first-child > .itemz { position: relative; top: 1.50pt; }   /* a pergunta do 48 (linhas montadas à mão) não tem o strut do 10^40 */
/* frame 44: o 70! por extenso (tabular em \small): linhas a 11.955pt, como no TeX */
.frame.f44 .tab { line-height: 8.37pt; }
.frame.f44 .tab .td { height: 8.37pt; padding-bottom: 3.59pt; }   /* 0.7 e 0.3 do aselineskip do \small */
.frame.f44 .fc > .center { padding: 1.88pt 0 1.36pt; }   /* vãos do PDF (o frame é centralizado na vertical) */
.frame.f45 .column:first-child > .itemz > li, .frame.f46 .column:first-child > .itemz > li,
.frame.f47 .column:first-child > .itemz > li, .frame.f48 .column:first-child > .itemz > li { line-height: 11.955pt; }
.frame.f45 .column:first-child b, .frame.f46 .column:first-child b, .frame.f47 .column:first-child b,
.frame.f48 .column:first-child b { line-height: 0; }   /* a caixa do negrito passava da linha apertada */
.frame.f45 .column:first-child > p, .frame.f46 .column:first-child > p, .frame.f47 .column:first-child > p,
.frame.f48 .column:first-child > p { font-size: 9.96pt; line-height: 11.955pt; }   /* \small: a fonte do próprio <p> */
.frame.f47 .column:first-child > p:has(.sz-footnotesize), .frame.f48 .column:first-child > p:has(.sz-footnotesize) {
  font-size: 8.97pt; line-height: 10.96pt; }
/* frame 78 (bibliografia): texto, tabela e livros com os vãos do PDF */
.frame.f78 img[src$="tab4.svg"] { position: relative; top: 1.46pt; }
.frame.f78 img[src$="livros.png"] { position: relative; top: 5.40pt; }
/* frame 51: legenda do cartão */
.frame.f51 .fc > .ctrgrp:last-child { position: relative; top: 2.52pt; }
.frame.f74 .column:first-child { transform: translateY(-9.40pt); }
.frame.f74 .column:last-child { transform: translateY(3.60pt); }
.frame.f74 .fc > .ctrgrp:last-child { position: relative; top: 5.70pt; }
/* frame 50 (confronto): posições do PDF (ajustes item 11) */
.confronto { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.confronto > * { position: absolute; margin: 0; }
.confronto .cf-nome { font-size: 9.96pt; line-height: 0; white-space: nowrap; }
.confronto .cf-txt { width: 133.22pt; font-size: 9.96pt; line-height: 11.955pt; }
.confronto .cf-txt > span { display: block; white-space: nowrap; word-spacing: -0.9pt; text-align: justify; text-align-last: justify; }
/* linha montada à mão (item 12): uma linha só, justificada */
.l1 { display: block; white-space: nowrap; text-align: justify; text-align-last: justify; }
.confronto .cf-txt > span:last-child { text-align-last: left; }
.confronto .cf-vs { font-size: 32.73pt; line-height: 0; }
.confronto .cf-desig { display: block; line-height: 0; }
/* columns[T] com \hfill explícito entre as colunas (frames 28 e 29): o vão do meio é o dobro dos de fora
   (PDF: 16.49 | col | 32.99 | col | 16.49) e as colunas se alinham pelo topo; a figura (dentro de figure)
   fica 11.55pt abaixo do topo do bloco. Margens do center zeradas (o shrinkToFit às vezes as zerava) */
.frame.f28 .columns, .frame.f29 .columns { align-items: flex-start; justify-content: space-between;
  padding: 0 16.49pt; box-sizing: border-box; }
.frame.f28 .column:first-child, .frame.f29 .column:first-child { position: relative; top: 11.55pt; }
.frame.f28 .column .center, .frame.f29 .column .center { margin: 0 !important; }
/* figuras de um passo só empilhadas (item 9b) depois de \centering\input{tabN}: no PDF a tabela fica 1.82pt à
   direita do centro (o espaço do fim de linha antes da tabela) */
.frame.f15 .pilha, .frame.f17 .pilha, .frame.f24 .pilha { margin-right: 3.64pt; }
/* designação (frames 39-42), columns[T]: o texto e o desenho ficam mais baixos que no PDF, cada um com o seu
   deslocamento (o desenho na mesma posição nos 4 frames, como no PDF) */
.frame.f39 .column:first-child, .frame.f40 .column:first-child, .frame.f41 .column:first-child,
.frame.f42 .column:first-child { transform: translateY(-10.97pt); }
.frame.f39 .column:last-child, .frame.f40 .column:last-child, .frame.f41 .column:last-child,
.frame.f42 .column:last-child { transform: translateY(-7.31pt); }
.frame.f43 .fc > p:not(.imgs) { position: relative; top: 2.29pt; }
.frame.f17 .tcb p[data-only="2"] { position: relative; top: 0.60pt; }
/* desenhos em TikZ seguidos de \vspace + tcolorbox (frames 9-14 e 16): no PDF o vão é ~4pt maior */
.frame.f9 .tcb, .frame.f10 .tcb, .frame.f11 .tcb, .frame.f13 .tcb, .frame.f14 .tcb { position: relative; top: 4.04pt; }
.frame.f16 .tcb { position: relative; top: 3.99pt; } .frame.f12 .tcb { position: relative; top: 4.45pt; }
''' + ''.join('.frame.f%d .fc { transform: translateY(%.2fpt); }\n' % kv for kv in sorted({
    # deslocamento uniforme medido contra o PDF (desloc_frames.py: -mediana), em pt
    4: 1.16, 6: 1.21, 7: 1.10, 9: -2.48, 10: -2.48, 11: -2.48, 12: -2.48, 15: -0.95, 24: -0.95, 13: -2.48, 14: -2.48, 16: -1.26,
    17: -2.51, 18: -2.50, 19: -2.50, 20: -2.50, 21: -2.50, 22: -2.50, 23: -2.50, 26: 1.62, 27: 0.59, 36: -0.68,
    28: -9.80, 29: -7.49, 38: 0.70, 78: -3.14, 65: 0.67, 77: 0.70, 43: -0.87, 75: 1.45, 53: 0.66, 57: 4.14, 60: -1.78, 63: 0.68, 66: 0.72, 71: -13.91,
    73: -0.43, 79: 0.73, 82: 0.69, 49: 1.07, 44: 0.60,
}.items()))
s = re.sub(r'<style id="ajustes-aula10">.*?</style>\n', '', s, flags=re.S)
s = s.replace('</head>', '<style id="ajustes-aula10">%s</style>\n</head>' % CSS, 1)

open(P, 'w', encoding='utf-8').write(s)
