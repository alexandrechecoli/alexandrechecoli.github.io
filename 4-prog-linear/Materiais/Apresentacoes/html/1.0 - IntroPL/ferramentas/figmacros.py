"""Figuras feitas por macros do preâmbulo (PO I, aula 1.0): cada chamada no corpo do .tex vira uma figura compilada à
parte pelo tikz2svg.py (como os tikzpicture) e o tex2html.py troca a chamada por \\includegraphics{@tikz/<nome>}.
Chamadas iguais dão a mesma figura (mesmo nome).

MACROS: (regex da chamada, nome da figura, texto a compilar). O texto padrão é a própria chamada.
"""
import re

MACROS = [
    # mapa do Exemplo I (frames 9-14): \mapaEUA{passo}
    (r'\\mapaEUA\{(\d)\}', 'mapa-{1}', None),
    # tabela da dieta (frames 18-23): \tabDieta{passo}{1.3cm}
    (r'\\tabDieta\{(\d)\}\{1\.3cm\}', 'dieta-{1}', None),
    # tabela da dieta embaixo (modelagem): no PDF é um nó TikZ [overlay] num ponto fixo da página; aqui só a tabela
    # (o ajustes_aula10.py põe a figura no lugar)
    (r'\\tabDietaBaixo\{(\d)\}', 'dietab-{1}', r'{{\footnotesize\def\dietaEstica{{1.25}}\tabDieta{{{1}}}{{0.75cm}}}}'),   # str.format: {{ }} = chave
    # designação (frames 39-42 e 50): \designacao{passo}
    (r'\\designacao\{(\d)\}', 'desig-{1}', None),
    (r'\\designacaoRede(?![a-zA-Z])', 'desig-rede', None),
    # cartão perfurado (frame 51)
    (r'\\cartaoPerfurado\{0\.5\}', 'cartao', None),
    # força bruta do 70! (frames 45-48 e 49; forcabruta_cenas.tex, gerado por forcabruta_cenas.py)
    (r'\\cenaFB\{(\d)\}', 'fb-cena-{1}', None),
    (r'\\reguaFB(?![a-zA-Z])', 'fb-regua', None),
    # tabelas booktabs (frames 15, 24 e 78) e a tabela de custos (17): figuras, uma por passo (\onslide/\only dentro
    # delas viram páginas; o tex2html.py usa \includegraphics<n>)
    (r'\\input\{(tab[124])\}', '{1}', None),
    (r'\{\\renewcommand\{\\arraystretch\}\{1\.25\}\s*\\begin\{tabular\}\{@\{\}l ccccc c@\{\}\}.*?\\end\{tabular\}\}',
     'custos', None),
    # frame do HiGHS: a dieta no formato LP (\ttfamily), numa coluna de .49\textwidth
    (r'\\begin\{tcolorbox\}\[colframe = MyBlue, colback = white, arc = 0\.1mm, title = \{\\centering A dieta no formato LP\}'
     r'.*?\\end\{tcolorbox\}', 'lp', r'\begin{{minipage}}{{.49\textwidth}}{0}\end{{minipage}}'),
]


def achar(body):
    """[(início, fim, nome, texto a compilar)] na ordem do texto"""
    out = []
    for rx, nome, txt in MACROS:
        for m in re.finditer(rx, body, flags=re.S):
            g = (m.group(0),) + m.groups()
            out.append((m.start(), m.end(), nome.format(*g), txt.format(*g) if txt else m.group(0)))
    out.sort()
    return out

# Figuras auxiliares só para as animações (não estão no .tex): compiladas pelo tikz2svg.py como as outras e convertidas
# para img/tikz/<nome>.svg por ele mesmo. (nome, texto a compilar)
EXTRAS = [
    # mapa do Exemplo I sem fábricas, depósitos e números (só o contorno e a legenda sem os ícones)
    ('mapa-0', r'{\tikzset{pics/fabrica/.style={code={}}, etiq/.style={opacity=0}}\mapaEUA{1}}'),
    # fábricas, depósitos, números e legenda, sem o mapa (fundo transparente): recortes animados (distribuicao.js)
    ('mapa-itens', r'{\renewcommand{\contornoEUA}[1]{}\mapaEUA{2}}'),
]

# folga do recorte (esq, cima, dir, baixo; pt) para desenhos que passam da caixa: a legenda do mapa ("fábrica (t)")
# termina ~8pt à direita da caixa ("depósito (t)") do useasboundingbox. O ajustes_aula10.py põe margem negativa igual na <img>
FOLGA = {'mapa-': (0, 0, 12, 0),
         # tabelas da dieta: a régua de baixo da grade (0.4 pt) fica centrada na borda de baixo da caixa do TeX e o
         # recorte a cortava (ficava 'sem a borda inferior')
         'dieta-': (0, 0, 0, 1), 'dietab-': (0, 0, 0, 1),
         'custos': (0, 0, 0, 1)}   # ottomrule da tabela de custos (frame 17): metade passava da caixa
# cartão perfurado em branco (todos os dígitos, sem furos nem texto), para a perfuração coluna a coluna do frame 46
# (revela.js); cartao_vazio.tex gerado pelo gera_cartao.py com texto vazio (ver contexto.md)
EXTRAS.append(('cartao-vazio', r'{\endlinechar=-1 \input{html/ferramentas/cartao_vazio.tex}\endlinechar=13 '
                               r'\cartaoVazio{0.5}}'))   # sem os fins de linha (cada um seria um espaço na caixa)
