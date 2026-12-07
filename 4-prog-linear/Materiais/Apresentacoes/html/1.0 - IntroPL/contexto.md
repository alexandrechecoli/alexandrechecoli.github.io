# Slides Beamer → HTML: contexto da adaptação

> **Esta cópia é a da disciplina PO I (Programação Linear), aula 1.0 — Introdução à PL.** O motor veio da aula
> *4.0 - Algoritmos Gulosos* de Meta-heurísticas (a cópia mais completa em 2026-11-13). O que foi feito e mudado
> para esta aula está na seção **"PO I — Aula 1.0"**, no fim deste arquivo. É o modelo para as próximas aulas de PO I.

Este documento descreve como as apresentações Beamer (LaTeX) do Prof. Alexandre Checoli Choueiri
são convertidas em apresentações HTML/CSS/JS **visualmente idênticas ao PDF** e, depois,
enriquecidas com animações. Serve para dois públicos:

- **para você**: entender a estrutura, converter novas aulas e editar o HTML;
- **para o Claude** (ou outro assistente): ter todo o contexto técnico de uma vez, sem precisar
  redescobrir as medidas e as regras do Beamer. *Ao pedir uma nova conversão, peça para ler este
  arquivo primeiro.*

Aula de referência (onde tudo foi desenvolvido e validado):
`Aulas/5.0 - Algoritmos de solução única - Conceitos/` (125 frames, 145 páginas no PDF).

---

## 1. Visão geral

| Item | Situação |
|---|---|
| Fidelidade | Texto com as **mesmas quebras de linha e hifenização** do PDF; posições a < 1 pt na grande maioria das linhas (máx. ~4 pt) |
| Tema reproduzido | Beamer `Boadilla`, `\usecolortheme[named=MyBlue]{structure}`, 11pt, `aspectratio=169`, rodapé personalizado (autor \| título + n/total) |
| Fontes | Latin Modern Sans (as do LaTeX) para o texto; KaTeX (Computer Modern) para fórmulas |
| Funciona offline | Sim: fontes, KaTeX e hifenização ficam na própria pasta |
| Navegador | Chrome/Edge (testado); Firefox deve funcionar |

### Estrutura da pasta `html/`

```
html/
├── index.html            ← os slides (um <section class="frame"> por frame)  ★ arquivo de trabalho
├── contexto.md           ← este documento
├── css/beamer.css        ← tema Boadilla, todas as medidas em pt
├── js/
│   ├── slides.js         ← navegação, overlays, escala, quebras de linha estilo TeX
│   ├── texbreak.js       ← algoritmo de Knuth–Plass (quebra de parágrafo do TeX)
│   └── anim/             ← animações: core.js (motor) + um arquivo por tipo de figura
├── lib/                  ← KaTeX 0.16.11 e hyphen (padrões de hifenização pt)
├── fonts/                ← Latin Modern Sans (OTF, copiadas do MiKTeX)
├── img/                  ← figuras convertidas (PDF → SVG; superfícies pesadas → PNG 300 dpi)
└── ferramentas/
    ├── tex2html.py           ← conversor .tex → index.html (+ figuras + cópia do motor)
    ├── figura_geometria.py   ← extrai coordenadas de uma figura PDF (para criar animações)
    ├── figura_camadas.py     ← converte uma sequência de figuras PDF em camadas (para fig.js)
    └── verificacao/          ← scripts que comparam o HTML com o PDF
```

> ★ **Depois que um `index.html` recebe animações, ele passa a ser o arquivo de trabalho.**
> Rodar o conversor de novo sobrescreveria as animações (por isso o conversor se recusa a
> sobrescrever sem `--forcar`). Alterações de texto feitas no `.tex` depois disso devem ser
> repassadas à mão para o `index.html`. O `.tex` continua compilando normalmente o PDF.

### Uso em aula

| Tecla / ação | Efeito |
|---|---|
| → ↓ PageDown Espaço Enter, clique no slide | avança (próximo passo de overlay ou próximo frame) |
| ← ↑ PageUp Backspace, clique no quarto esquerdo do slide | volta |
| roda do mouse / touchpad | para baixo avança, para cima volta (um passo por giro; sobre a bola da curva de custo, a roda muda ε) |
| Home / End | primeiro / último frame |
| número + Enter | vai ao frame (ex.: `54` Enter) |
| F | tela cheia |
| R | repete a animação do frame atual |
| → durante uma animação | só completa a animação (não pula o slide) |
| Ctrl+P | imprime/gera PDF: um frame por página, overlays visíveis |

O endereço guarda a posição (`index.html#46.2` = frame 46, passo 2).

---

## 2. Converter uma nova apresentação

### Requisitos (uma vez só)

- **Python 3** com PyMuPDF: `python -m pip install pymupdf`
- **pdftocairo** no PATH (vem com o MiKTeX / TeX Live / Poppler)
- Para verificar (opcional): **Node.js** e, dentro de `ferramentas/verificacao/`, `npm install`
  (instala o `puppeteer-core`, que usa o Chrome/Edge já instalado — não baixa navegador).
  Dica: para não sincronizar ~15 MB no Google Drive, instale fora dele (`npm install puppeteer-core@23.11.1`
  numa pasta qualquer) e aponte a variável `NODE_PATH` para o `node_modules` dessa pasta.

### Passo a passo

```bash
# 1) compile o .tex normalmente (gera o PDF e o .nav, usados na verificação)
pdflatex aula.tex   # duas vezes, como de costume

# 2) converta (o "motor" é copiado da pasta html de referência)
python "<caminho>/html/ferramentas/tex2html.py" aula.tex html
#    -> html/index.html, html/img/..., css/, js/, lib/, fonts/, ferramentas/, contexto.md
#    Leia os AVISOS impressos no fim: comandos/ambientes não suportados, cores desconhecidas,
#    figuras não encontradas. Corrija no .tex ou à mão no index.html.

# 3) abra html/index.html no navegador e confira
```

O conversor lê do preâmbulo: `\title[curto]{longo}`, `\author[curto]{longo}`, `\date{}`,
`\definecolor` (RGB, rgb, HTML, cmyk) e `\graphicspath`. O título curto e o autor curto vão
para o rodapé; o título longo, para a capa.

### Verificar a fidelidade (recomendado)

```bash
cd html/ferramentas/verificacao
pdftoppm -png -r 144 ../../../aula.pdf ref/p                              # PDF -> ref/p-001.png ...
node medir.js ../../index.html ../../../aula.nav medidas.json             # mede todas as linhas
python verificar_linhas.py ../../../aula.pdf medidas.json                 # linhas iguais ao PDF?
python alinhar.py ../../../aula.pdf medidas.json                          # desvio vertical por página
node capturar.js ../../index.html ../../../aula.nav hs                    # capturas do HTML
python comparar.py ref hs sobreposicao                                    # sobreposições + ranking
```

Como ler:

- `verificar_linhas.py` → idealmente só sobram linhas de **dentro de figuras** (rótulos de gráficos).
- `alinhar.py` → `max|dy|` em pt por página; acima de ~3 pt vale olhar a sobreposição.
  "sem par" costuma ser texto de figura; "quebras diferentes" costuma ser artefato (o PDF divide
  linhas em vários trechos), confirme no `verificar_linhas.py`.
- `comparar.py` → em `sobreposicao/o-NNN.png`: **preto** = igual, **vermelho** = só no PDF,
  **ciano** = só no HTML.

---

## 3. Mapeamento LaTeX → HTML

| LaTeX | HTML gerado | Observações |
|---|---|---|
| `\begin{frame}[t]{Título}{Subtítulo}` | `<section class="frame t">` + `<header class="ft">` | `[t]` = topo; sem `[t]` = centralizado. Também `\frametitle`/`\framesubtitle` |
| `\section{X}` | frame de capa de seção (`frame sec`) + item no sumário | `\AtBeginSection` do template; `\subsection` é ignorado |
| `\titlepage` / `\tableofcontents` | `frame titlepage` / `frame toc` | o resto do frame da capa (ex.: figura) vai abaixo da data |
| `\justifying` | classe `jus` no ambiente atual | ver regras de justificação (§4.6) |
| `\begin{tcolorbox}[...]` | `<div class="tcb jus">` | `boxsep=0pt` → `tcb bs0`; corpo sempre justificado |
| `\begin{block}{T}` (e `alertblock`, `exampleblock`) | `.block > .block-title + .block-body` | título com `\textbf` fica em negrito; sem, normal |
| `enumerate` / `itemize` / `\item<2->` / `\item[8]` | `ol.enum` / `ul.itemz` / `li data-on` / `li data-label` | 2º nível em `\small` |
| `\begin{columns}` + `\begin{column}{.5\textwidth}` | `.columns > .column` (largura em pt) | colunas ocupam a largura **do slide** (§4.8) |
| `\begin{center}` | `.center` | só imagens → `p.imgs` (flex) |
| `\includegraphics[scale=s]{f}` | `<img class="ig" style="width:Wpt">` | W = largura natural (CropBox) × s; também `width=..\textwidth`/cm/mm/pt |
| `\includegraphics<1>{f}` | `img data-only="1"` | |
| `$...$`, `equation*`, `equation`, `align*`, `$$` | KaTeX `\(..\)` / `.eq \[..\]` | `equation` numerada → `.eqno` |
| `\onslide<2->{...}`, `\uncover`, `\visible` | `data-on="2-"` (no próprio bloco ou num `span`) | invisível mas ocupa espaço |
| `\only<1>{...}` | `data-only="1"` | não ocupa espaço |
| `\textbf`, `\textit`, `\emph`, `\underline`, `\texttt`, `\textsc` | `b`, `i`, `i`, `u`, `code`, small-caps | `\textbf{\textit{}}` = negrito **reto** (como o cmss) |
| `{\color{MyBlue} ...}`, `\textcolor{c}{..}`, `\alert{}` | `span.c-myblue`, `.c-<nome>`, `.c-alert` | classes de cor extras vão num `<style>` no `index.html` |
| `algorithm` + `algorithmic` (algpseudocode) | `.algorithm` (régua, legenda "Algorithm n", linhas `.l1…l5`) | `\State \While \If \Else \For \Return \Require` ... |
| `"texto"` (babel português) | “texto” | o PDF mostra ”texto” (quirk do babel) — o HTML corrige |
| `\href`, `\url` | `<a>` | |
| `\pause` | **não convertido** (aviso) | use `\onslide<n->{}` no .tex ou `data-on` no HTML |
| `tabular` (+ booktabs), `lstlisting`, `\begin{x}` do pacote `comment` | `.tab` (grid) / `.lst` (código em colunas fixas) | a partir do conversor da aula Lab3 (ver "Aula Lab3") |
| `\begin{figure}[h!]` + `\centerline{...}` | `.figure > .cline` | a partir da aula 8 (ver "Aula 8"); legenda de figura não é convertida |
| `\footnote{}` | `sup.fnm` + `div.footnotes` no pé do frame | a partir da aula 9 |
| frame `[plain]` só com `tikzpicture`/pgfplots | página do PDF compilado (`img/pagina-N.svg`) | a partir da aula 9 (precisa do PDF e do `.nav`) |
| `\vspace{x}` entre blocos | `div.vsp` | a partir da aula 9 |
| `tikzpicture` dentro de outro conteúdo, `\cite` | **não convertidos** (aviso: "ambiente não suportado") | converter à mão; TikZ: compile como figura PDF à parte |

Figuras: `pdftocairo -svg` (vetorial, idêntico). Se o SVG passar de 1 MB (ex.: superfícies do
pgfplots com milhares de faces) vira **PNG a 300 dpi**. PNG/JPG são copiados.

### Overlays (passos dentro do frame)

- `data-on="2"`, `"2-"`, `"1-3"`, `"-2"`, `"1,3-"` — mesma sintaxe do Beamer.
- O número de passos do frame é o maior número citado; `data-steps="3"` no `<section>` força mais passos
  (usado para passos extras de animação).

---

## 4. Fidelidade ao Beamer: medidas e regras

Tudo em **pt do PDF** (1/72 pol; o TeX usa pt = 1/72.27 pol: 30pt TeX = 29.89 pt PDF). O slide
mede **453.543 × 255.118 pt** e é escalado inteiro com `transform: scale()` (o layout não muda
com o tamanho da janela). As medidas abaixo foram obtidas medindo o PDF com PyMuPDF e
comparando automaticamente com o HTML no Chrome.

### 4.1 Fonte e linha

- Texto: Latin Modern Sans 10 a **10.91 pt**, entrelinha **13.55 pt** (`\baselineskip` 13.6 TeX pt).
- Para esta fonte, a linha de base fica a **L/2 + 0.4225·tamanho** do topo de uma caixa de linha de
  altura L (métricas hhea 1.154 / 0.309). Ex.: L = 13.55 → 11.385 pt.
- Título do frame: LM Sans 12, 14.35 pt, cor MyBlue `#0061A5`, linha de base em **y = 21.1**, x = 8.5.
- Subtítulo: LM Sans 9, 8.97 pt, linha de base em **y = 35.1** (pode descer ~0.8 pt se houver acento
  maiúsculo, como "Ú" — o TeX empurra a caixa; ignorado).
- Rodapé: 12.398 pt de altura; esquerda 0–181.415 pt `#1A71AE` texto branco; direita a partir de
  181.415 pt (largura 317.48, transborda) `#E5EEF5` texto MyBlue; LM Sans 8 a 6.97 pt;
  número com 32.1 pt de espaço antes e 3.1 pt depois.
- Fontes precisam estar **todas carregadas antes de medir** (negrito/itálico/KaTeX só carregam ao
  aparecer). `slides.js` faz `document.fonts.load()` de todas antes de quebrar as linhas.

### 4.2 Área de texto e centralização vertical (código do `beamerbaseframe.sty`)

- Margens: esquerda 29.9 pt, direita 19.85 pt → `\textwidth` = **403.7 pt**. (Aula 10: a direita passou a 19.93 pt
  = 20 pt TeX; com 19.85 a largura ficava 403.79 e uma quebra de linha no limite da tolerância mudava.)
- Área útil vertical: de **y = 38.9** (com subtítulo; 24.9 só com título; 0 sem título) até **y = 236.0**.
- Frame centralizado `[c]`: o Beamer põe `0pt plus 1fill` **acima** e `0pt plus 1.5fill` **abaixo**
  (não é meio a meio!) → em CSS, `::before{flex:1}` e `::after{flex:1.5}` numa coluna flex.
- Frame `[t]`: `\vskip .2cm` (5.69 pt) no topo.
- Capa de seção: o template tem `\vfill` extra → proporção 2 : 2.5.
- Se o conteúdo não cabe, o TeX **encolhe as colas** com componente *minus* (topsep do `center`
  até 5 pt, `\itemsep` até 1.95 pt, espaços de fórmulas até 6 pt) proporcionalmente; o
  `shrinkToFit()` do `slides.js` faz o mesmo (tolerância de 2 pt, pois o TeX mede até a
  profundidade da última linha).
- Primeiro parágrafo do frame: `margin-top: -1.2pt` (o TeX põe a 1ª linha de base a ~10.2 pt
  do topo, não a 11.385).

### 4.3 Caixas `tcolorbox` (colframe=MyBlue, colback=white, arc=0.1mm)

- Borda 1.42 pt (0.5 mm) desenhada com `box-shadow: inset` — **bordas CSS são arredondadas para
  pixels inteiros** e deslocam o texto; sombra interna não.
- Padding (incluindo a borda): **6.37 / 15.62 / 9.84 pt** (topo / lados / base). `boxsep=0pt`:
  3.52 / 12.77 / 6.99.
- Espaço antes da caixa: 6.7 pt. Caixa → texto: 3.9 pt. `center` dentro da caixa: sem margens.
- O corpo da tcolorbox é **justificado por padrão** (é um `\parbox`), mesmo sem `\justifying`.

### 4.4 Blocos (`block`, tema Boadilla = rounded + shadow)

- Ultrapassam a área de texto em 4 pt de cada lado; cantos 4 pt; sombra 2.4 pt deslocada.
- Barra de título `#CCDFED`, altura 16.7 pt, 11.96 pt (`\large`), MyBlue, centralizada; corpo `#E6EFF6`.
- Margens: 6.7 pt antes, 5.5 pt depois; bloco → texto: 0; caixa → bloco: 13.8 pt.
- O corpo do bloco **herda** a justificação do frame.

### 4.5 Listas

- Texto do item 21.8 pt à direita da margem; rótulo ("1." em MyBlue, ou quadrado MyBlue 4.1 pt no
  `itemize`) alinhado à direita, 5.4 pt antes do texto.
- Antes da lista 3.05 pt; entre itens 2.95 pt; lista → texto 2.2 pt.
- 2º nível: `\small` (9.96 pt / 11.96 pt), mesmo recuo de 21.8 pt, itens sem espaço extra.
- Itens são **alinhados à esquerda** (o Beamer usa `\raggedright` nas listas), salvo `\justifying`
  dentro da lista.

### 4.6 Quem é justificado

| Contexto | Padrão |
|---|---|
| texto solto no frame | à esquerda (Beamer) — justificado se houver `\justifying` no frame |
| tcolorbox | **justificado** |
| corpo de block | herda do frame |
| listas | à esquerda, salvo `\justifying` dentro da lista |
| colunas | à esquerda (`\raggedright` do Beamer), salvo `\justifying` |

### 4.7 Quebra de linha e hifenização (o ponto mais importante para "ficar igual")

O navegador quebra linhas de forma gulosa; o TeX otimiza o parágrafo inteiro. `js/texbreak.js`
reimplementa o **algoritmo de Knuth–Plass** com as medidas reais das palavras (medidas no navegador,
iguais às do TeX a ±0.1 pt) e "congela" cada linha num `<span class="tl">` com o espaçamento exato.

- Parâmetros do LaTeX: `\pretolerance=100` (1ª passada, sem hifenizar), `\tolerance=200` (2ª, com
  hífens), `\linepenalty=10`, `\hyphenpenalty=50`, `\adjdemerits=10000`, `\doublehyphendemerits=10000`,
  `\finalhyphendemerits=5000`; classes de *fitness*; empate → vence a quebra mais tardia (`<=`).
- Espaço do cmss10: 0.3333 em, estica 0.1667 em, encolhe 0.1111 em; no negrito ×1.1.
  Tolerância de 0.12 pt no limite de encolhimento (erro de medição).
- **`\nonfrenchspacing`** (babel português não liga o frenchspacing): após `. ? !` o espaço ganha
  +0.111 em, estica ×3 e encolhe ×1/3; `:` 2000, `;` 1500, `,` 1250; após maiúscula o fator vira 1000.
  Os espaços afetados viram `<span class="sf" data-sf="3000">`.
- **Hifenização**: padrões do português (biblioteca `hyphen`, mesmos padrões do TeX), mínimo 2 letras
  antes e 3 depois. **Regra crucial**: o documento usa codificação **OT1** (sem `\usepackage[T1]{fontenc}`),
  então letras acentuadas são montadas com `\accent` e o TeX **só hifeniza a parte da palavra antes do
  primeiro acento** ("oti-mização", "vizi-nhança", "repre-sentação"; nunca "solu-ções").
  ⚠ Se uma apresentação usar `\usepackage[T1]{fontenc}`, essa restrição **não** vale: ajuste a função
  `hyph` em `slides.js` (remover o corte no primeiro caractere acentuado).
- Linhas ragged (à esquerda) usam estiramento infinito: o algoritmo minimiza o número de linhas e
  não comprime espaços sem necessidade.

### 4.8 Colunas

`columns` sem `[onlytextwidth]` coloca as colunas em `\hbox to \textwidth` com `\hskip-\beamer@leftmargin`
e `\hfill` entre elas → **ocupam a largura do papel**, com espaços iguais antes, entre e depois
(`justify-content: space-evenly` com margens negativas). Cada coluna é uma `minipage` que começa com
`\leavevmode\raggedright`. Margem antes das colunas: 13.2 pt.

### 4.9 Fórmulas em destaque

- O TeX põe a linha de base da fórmula a `\abovedisplayskip (11pt) + \baselineskip` = **24.55 pt** da linha
  anterior e a seguinte a 24.55 pt da fórmula. Uma caixa de linha de **35.55 pt** com a fórmula inline
  reproduz isso exatamente (baseline a 22.385 pt do topo).
- Linha anterior curta (termina antes de 2 em à esquerda da fórmula) ou fórmula logo após outra:
  `\abovedisplayshortskip` (0) e `\belowdisplayshortskip` (6.5) → classe `.short` (marcada pelo JS).
- Fórmulas altas (raiz, frações): o TeX troca `\baselineskip` por `\lineskip` (1 pt) — o JS soma a
  diferença como margem.
- Fórmulas **inline** não aumentam a altura da linha (`.katex-html` com altura 0).
- `\text{}` dentro de fórmula usa a fonte **sans** (Beamer com `[onlymath]{serif}`) → convertido para `\textsf{}`.

### 4.10 Algoritmo (`algorithm` + `algpseudocode`)

Régua superior 0.8 pt, régua abaixo da legenda 0.4 pt, régua inferior 0.4 pt (desenhadas com
`linear-gradient`, que não é arredondado para pixels); 11.5 pt antes; recuos 10.9 / 27.3 / 43.7 … pt.

### 4.11 Capa, sumário e capa de seção

- Capa: título 14.35 pt MyBlue, autor e data 10.91 pt, centralizados no eixo do `\textwidth`
  (x = 231.75, não no centro do papel).
- Sumário: círculos MyBlue de 8.5 pt com número branco; linhas de base a 49.6 + 34.3·k.
- Capa de seção: título 14.35 pt MyBlue centralizado no eixo do `\textwidth`.

---

## 5. O motor (`js/`)

### `slides.js`

- Cada `<section class="frame">` é um frame; o rodapé é gerado (`data-author`, `data-shorttitle` no `<body>`).
- Overlays: `data-on` (visibility) e `data-only` (display).
- Escala: `#deck` de 453.543×255.118 pt centralizado e escalado para caber na janela.
- KaTeX renderiza `\(..\)` e `\[..\]` no carregamento.
- Ao mostrar cada frame (e, em segundo plano, todos os demais): hifeniza, quebra as linhas (Knuth–Plass),
  marca fórmulas curtas/altas e encolhe colas se o conteúdo não couber.
- Eventos em cada `<section>`: `enter` `{from, step}`, `step` `{step, prev}`, `leave`.
- `window.Deck`: `show(i, passo)`, `next()`, `prev()`, `frames`, `current`.

### `js/anim/core.js` — animações

Uso no HTML:

```html
<span class="anim" data-anim="cube" data-from="s1" data-state="s2,s2b"></span>
```

- `data-state`: estado da figura em cada passo do frame (o último vale para os seguintes).
- `data-from`: estado em que a figura estava no frame anterior; a animação de entrada parte dele.
- Regras: **anima** só ao avançar com → (do frame anterior, ou para o próximo passo); voltar, pular
  ou imprimir mostra direto o estado final. → durante a animação a completa; R repete;
  "reduzir movimento" do sistema desliga as animações.
- Elementos clicáveis/arrastáveis precisam de `data-interactive` (para o clique não avançar o slide).

Um componente é registrado assim:

```js
Anim.define('nome', function (host, opts) {
  // monte o SVG/canvas dentro de host
  return {
    snap: function (estado) { /* desenha o estado final, sem animar */ },
    play: async function (de, para, h) {
      // h.tween(ms, function (e, t) {...}, Anim.ease.inOut)  -> Promise
      // h.wait(ms), h.all([...])
    }
  };
});
```

Utilitários: `Anim.svg(tag, attrs, pai)`, `Anim.ease.{linear,inOut,out,back}`, `Anim.lerp`, `Anim.mix(cor1, cor2, t)`.
Cuidados: no `snap`, **zere tudo** que a animação possa ter deixado (opacidades, transformações),
porque a animação pode ser interrompida a qualquer momento.

### Componentes existentes (aula de referência)

| Arquivo | `data-anim` | Slides | O que faz |
|---|---|---|---|
| `cube.js` | `cube` | 54–62 | cubo das soluções binárias (flip): vizinhos brotam com o bit trocado em destaque, carta percorre o caminho, arestas de ε=2; clique num vértice mostra a vizinhança |
| `ciclo.js` | `ciclo` | 6–9, 40–43 | ciclo gerar → selecionar (figura principios_S): no 6 a figura se monta e o ciclo roda; 7/40 geração (soluções saem de s pela seta e viram candidatos); 8 reposição (candidato escolhido volta a s); 9 memória (histórico guardado e consultado); 41 transformações locais (cópia de s no conjunto, raios até cada candidato); 42 idem + conjunto destacado como vizinhas de s. Estado final = figura original |
| `continuo.js` | `continuo` | 47–48 | vizinhança de raio ε: eixos e s1 se montam; no 48 surgem soluções no plano, o raio gira desenhando o disco e as de dentro ficam azuis; arrastar a ponta do raio muda ε |
| `landscape.js` | `landscape` | 120 | busca local (melhor vizinho num raio de 10 pt ao longo da curva) em cada forma de landscape: o Vale chega ao fundo, os rugosos ficam presos; as bolinhas ficam nos ótimos locais (vermelhas) com o rastro; clicar num painel solta outra bolinha |
| `fig.js` + `dados/*.js` | `fig` (`data-fig` = `casas`, `predio`, `carta`, `carta2`, `mundo`) | 13–37 | figuras em camadas: a passagem de uma figura do PDF para a seguinte é animada a partir da diferença entre elas (casas sobem do chão, setas são traçadas com a ponta surgindo no fim, textos surgem palavra por palavra, janela que muda de cor troca suave com pulso); efeitos por cena: anel no apartamento de referência (prédio), ficha percorrendo os saltos e caindo no vão (carta), carimbo "NÃO É UMA VIZINHANÇA ACEITÁVEL!!" (mundo) |
| `swap.js` | `tsp3`, `tspswap`, `ksA`, `ksB`, `ksC`, `viz` | 64–91 | grafos de vizinhança com o operador swap (TSP e mochila): o hexágono do TSP com 3 cidades cresce camada por camada; vizinhos de (1,2,3,4) brotam e os dois elementos trocados mudam de lugar no rótulo; ficha percorre os caminhos contando os movimentos; clique num nó mostra a vizinhança. **Corrige o PDF**: o vizinho swap(1,2) é (2,1,3,4) (no Ipe estava (2,1,4,3)) e o caminho do slide 71 tem 4 movimentos (por paridade, não existe caminho com 3). Mochila: vizinhos de (0,1,1,0) e de (1,1,1,0) brotam com os bits trocando de lugar; caixa "????" surge na aresta e balança no slide 76; no 79 os dois grafos entram deslizando e depois ganham contornos e arco. Mantém, como no PDF, o nó (0,1,1,0) entre os vizinhos de (0,1,1,0) (swap(1,4) troca dois zeros). Vizinhanças/infactibilidade (`viz`, 82–91): N1 e N2 crescem a partir de um nó, sobrepõem-se e se desconectam; infactíveis ficam vermelhos com um pulso; a ficha percorre o caminho de 4 movimentos e depois o atalho de 2 pelo nó infactível; no 91 a aresta que liga o ótimo à parte factível some |
| `localopt.js` | `localopt` | 95–103 | curva de custo, bola de vizinhança deslizando, ótimos locais marcados por varredura; arrastar a bola / roda do mouse muda ε |
| `flgraph.js` | `flgraph` | 108–111 | grafo do espaço de busca "deita" no piso; custos crescem; soluções sobem à altitude |
| `surface3d.js` | `surface3d`, `reveal` | 112–119 | superfícies do pgfplots em 3D ao vivo (girar com o mouse, duplo clique volta), entrada girando, malha→superfície, busca local na malha, plano de corte + curva |

---

### Componentes desta aula (6 - Busca Local) — `js/anim/buscalocal.js`

| `data-anim` | Slides | O que faz |
|---|---|---|
| `busca` (estados `vazio`, `ls1`…`ls10`, `t1`, `t2`) | 6–15, 20–21 | landscape redesenhado a partir da geometria de `img/ls*.pdf`: eixos e curva se desenham; s brota; a vizinhança (círculo de raio ε) cresce; para achar o melhor vizinho, um marcador percorre a curva dentro do círculo (rastro vermelho = pior que s, verde = melhor) e o vizinho brota; o halo azul (solução atual) desliza até ele e a nova vizinhança cresce; no ls10 a busca corre até o vale, não acha vizinho melhor (as duas laterais vermelhas) e surge "ótimo local". t2 traça o retângulo do detalhe |
| `arvore` (estados `t2`, `z`, `zw`, `zb`, `f`, `fb`, `fbr`) | 22–26 | zoom exato do retângulo do slide 21 até o detalhe (as caixas de `ls_type3–6` são o mesmo landscape, mesma escala, só transladado: +0.19, −47.8); 22: vizinhos piores recusados (vermelho + ✗); 23: vários vizinhos melhores (verde); 24–26: em cada ramo, a escolha encenada — *first* (um pior recusado, o seguinte melhor aceito), *best* (varre tudo e fica com o mais baixo), *random* (sorteia entre os melhores) |
| `pseudo` (estados `p`, `i0`, `w0`, `g0`, `sel0`, `if0`, `mv0`, `run`, `sel8`, `if8`, `pare`, `ret`; frame com `data-steps="12"`) | 17 | passo 1 = algoritmo no tamanho original (igual ao PDF); no passo 2 o `.algorithm` encolhe (`scale(0.62)`, origem no canto) e o landscape recortado (x até 126) aparece à direita (o `span.anim` fica em `position:absolute` dentro do `.fc`); a cada → uma linha é executada: classe `alg-on` destaca a linha e a figura mostra o efeito (s brota, vizinhança cresce, Seleciona varre e escolhe s′, o `if` compara com a linha tracejada no nível de s — ✓/✗ —, s = s′ desliza o halo). 1ª iteração passo a passo; iterações 2–8 num passo só (`run`); última: s′ pior, `else`, `Pare` + "ótimo local", `return s` |
| `tabela` (estados `vazio`, `type1`…`type4`; dados `js/anim/dados/tabela.js`) | 27–30 | exemplo binário: cópias de 101 deslizam até cada linha e o bit trocado pelo flip sai e entra em azul; setas da seleção são traçadas; no 30, linhas destacadas em verde/vermelho conforme melhoram ou não 15 e a linha escolhida voa para a caixa de cada método (*random*: 12 e 9 piscam alternados e os dois vão, com "Ou") |

Notas: o trecho sólido da curva (no PDF, curva cheia sob máscaras brancas do Ipe) vira um recorte retangular de y = 56.93 até o fundo do último círculo (tabela `YEND`). Os textos com acento OT1 dos dados (`Solu¸c˜ao`) foram trocados por Unicode (`Solução`).
Calibração feita nesta aula (`beamer.css`): frames `[t]` só com título começam em y = 26.28 (não 24.9; a aula 5 não tinha nenhum) e uma figura logo no início ganha +0.62 pt.

### Aula 7 (Simulated Annealing) — conversão e ajustes do motor

Convertida com o motor da aula 6 (68 frames, 49 figuras; animações: slides 4–10, 12–14, 16–17, 20–28, 30–35, 36, 39–54, 57–61, 64 e 66, ver abaixo). Melhorias feitas
**só na cópia desta aula** (as aulas 5 e 6 não foram alteradas; dá para copiar estes arquivos para lá):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | capa de seção só se o preâmbulo tiver `\AtBeginSection` (esta aula não tem); `\Comment{}` → `.alg-cmt`; `minipage` (conteúdo direto); `\scalebox{f}{}` → `div.scalebox` com `transform: scale(f)`; `\center` solto (título de block) ignorado; `algorithmic` sem `algorithm` → `.algorithm.bare` (sem réguas); sumário com `div.toc-gap` entre as seções |
| `js/texbreak.js` | `finalhyph: 0` — o `\raggedright` do Beamer zera `\finalhyphendemerits` e o `\justifying` do ragged2e não o restaura (slides 65 e 68); hífen no negrito 10% mais largo (cmssbx10; slide 37); `<br>` (`\\`) vira quebra forçada: cada trecho é otimizado à parte, com a mesma passada (com/sem hífen) para o parágrafo todo (slide 62) |
| `js/slides.js` | `shrinkToFit` encolhe também o topsep **depois** do `center` (slide 16: figura alta seguida de texto); parágrafos com `<br>` passam a ir para o `texbreak.js` (antes ficavam com a quebra do navegador) |
| `css/beamer.css` | sumário com `\vfill` 2 : 1 : 2.5 (vale para qualquer nº de seções; confere com 5 e 8); `center` dentro de tcolorbox a 8.97 pt do texto nos dois lados; `.algorithm.bare`; `.scalebox` (espaço de 3.64 pt antes da caixa, sem espaço vertical, −3 pt no topo de frame `[t]`) |
| `index.html` | `<style>` da capa (título sem acento: −2 pt); ornamentos `\pgfornament` do slide 18 recortados do PDF em `img/ornamentos.svg`; "ATENÇÃO" em `\large` (slide 65) |

Verificação: sem Node no computador, as capturas foram feitas com o Chrome headless
(`chrome --headless=new --window-size=1210,681 --screenshot=... index.html#N`) e comparadas com
`pdftoppm -r 192` + `comparar.py`; medidas do DOM com `--dump-dom` e um script injetado.
Resultado: quebras de linha iguais ao PDF, exceto no slide 19 (no 64 só o fim de uma linha muda; ver abaixo); posições a
≤ 1 pt na maioria; frames centralizados verticalmente ficam até ~2 pt deslocados (não investigado).

#### Componente desta aula — `js/anim/annealing.js` (dados: `js/anim/dados/annealing.js`)

| `data-anim` | Slides | O que faz |
|---|---|---|
| `annealing` (estados `vazio`, `T1`, `T2`, `T3`, `T4`, `T6`, `T9`, `T10`) | 20–27 | termômetro + caixas de átomos redesenhados da geometria de `img/T*.pdf` (gerada por `ferramentas/figura_annealing.py`, que separa átomos, núcleos, setas, caixas, reticências e mercúrio; remove átomos duplicados do T10). 20: termômetro surge, mercúrio sobe (aquecimento), caixa se desenha, átomos brotam agitados e as setas crescem; 21: reticências surgem uma a uma; 22/24: caixa de equilíbrio se desenha e cópias dos átomos voam até ela, girando as setas; 23/25: o equilíbrio some, o mercúrio desce, o rótulo troca (T1→T2→T3) e os átomos se rearranjam (no 25 juntam-se na grade; no equilíbrio os núcleos vermelhos brilham); 27: resfriamento brusco — flash azul no bulbo, termômetro treme, átomos "congelam" de repente em aglomerados e as fissuras entre eles piscam em vermelho. Enquanto o slide está na tela, os átomos vibram com amplitude proporcional à temperatura (caixa de equilíbrio: 30%) |

| `saland` (estados `vazio`, `prob1`…`prob6`; js/anim/saland.js, dados `js/anim/dados/prob.js` de `figura_camadas.py`) | 30–35 | figuras em camadas (estado final = PDF) + efeitos passageiros. 30: eixos e curva se desenham, *s* brota; 31: candidatos aleatórios piscam perto de *s* até parar em *s′*, cota ΔE mostra que é pior, legenda entra; 32: termômetro surge, mercúrio e barra P sobem juntos, balão e seta; um número aleatório *u* sobe numa escala 0–1 e fica dentro de P → ✓; 33: o termômetro vai para a direita e o **SA roda de verdade** (Metropolis, T de 45 a 0,4 em 70 passos, semente fixa escolhida para atravessar o landscape e terminar no vale da direita), o mercúrio desce junto, movimentos piores aceitos deixam rastro vermelho; 34: barra P pequena, o mesmo *u* agora fica acima de P → ✗; 35: os pontos caem nos ótimos local e global, as caixas de átomos brotam deles e as setas se desenham |

| `sapseudo` (estados `p`, `i0`, `t0`, `w0`, `e0`, `g0`, `d0`, `if0`, `acc0`, `run`, `fim`, `ret`; frame com `data-steps="12"`; js/anim/sapseudo.js) | 36 | passo 1 = algoritmo como no PDF; no passo 2 o `\scalebox` encolhe (0.9 × 0.56, origem no canto) e surgem à direita o landscape (itens de `prob.js`: eixos, curva e o termômetro do prob4, a 0.765) e embaixo um painel com T, k (iteração até o equilíbrio, L = 3), ΔE = f(s′) − f(s), P = e^(−ΔE/T), u e o melhor s (f = altura acima do eixo). Cada → executa uma linha (classe `alg-on`): s brota; T = Tmax (mercúrio sobe, escala log de T); while T ≥ Tmin (✓); equilíbrio k = 1; vizinho sorteado; cota ΔE; if falso → else; P e u = 0,35 < P → s vai para s′ (a mesma 1ª iteração dos slides 30–32). `run`: o resto da execução (T0 = 45, α = 0,8, Tmin = 0,4, semente fixa escolhida para terminar no vale da direita) com as linhas 4–9 e 12 acendendo, rastro (vermelho = piora aceita) e o melhor s em verde; `fim`: T < Tmin, sai do laço; `ret`: return melhor s (pulsa). O `span.anim` fica em `position:absolute` cobrindo o `.fc` e vem **depois** do `.scalebox` (para não quebrar o ajuste `.scalebox:first-child`) |

| `boltz` (estados `vazio`, `plot1`, `plot3`, `plot4`, `plot5`, `plot6`; js/anim/boltz.js, dados `js/anim/dados/boltz.js` de `figura_camadas.py` sobre `img/LatexPlot/plot*.pdf`) | 57–61 | curvas do `plot.tex`: P = e^(−kΔE), k = 0,03 / 0,06 / 0,18; eixo: x = 45,22 + 0,98122·ΔE, y = 163,59 − 146,73·P. 57: moldura, marcas e rótulos se montam, a curva se desenha e um ponto a percorre mostrando ΔE e P; 58: a tracejada em 50 sobe e marca P ≈ 0,22 (guia até o eixo); 59: a tracejada desliza até 100 e P cai junto (0,05); 60: a legenda cresce e T1, T2 "descascam" da curva anterior (k aumenta, cor muda) com o rótulo T1 < T0, T2 < T1; 61: as três tracejadas sobem e os pontos das três curvas mostram P (rótulos empilhados sem sobrepor; < 0,00005 → "≈ 0"). **Interação**: mouse sobre o gráfico mostra uma linha no ΔE do cursor com o P de cada curva visível (`data-interactive`, então o clique no gráfico não avança o slide). As tracejadas do PDF vão até y = −129,86 (o PDF recorta): aqui recortadas por `clipPath` no retângulo dos eixos |

| `resfria` (estados `texto`, `grafico`; frame com `data-steps="2"`; js/anim/resfria.js) | 64 | slide sem figura: passo 1 = PDF; no passo 2 a tcolorbox do topo some (`visibility:hidden`, o espaço continua reservado e nada se mexe) e no lugar dela (mais 12 pt de folga acima, medido em tempo real) entra um gráfico T × iterações: escadas para α = 0,5 / 0,8 / 0,95 / 0,99 com T0 = 100, Tmin = 1 e L = 5 iterações por temperatura (cada degrau = um equilíbrio), desenhadas uma a uma, com a legenda "n temperaturas (n·L it.)"; α = 0,99 passa do eixo (400 it.) e o gráfico avisa até onde vai. **Controle deslizante** de α (0,5–0,99; arrastar ou roda do mouse) desenha a curva tracejada azul ao vivo. O `span.anim` fica em `position:absolute` no `.fc`, depois do último parágrafo, com `data-interactive` |
| `lsprob` (estados `vazio`, `ls1`…`ls7`; js/anim/lsprob.js, dados js/anim/dados/ls.js de `figura_camadas.py ls … img/ls1…ls7.pdf`) | 4–10 | busca local presa: eixos/curva se desenham e s brota com a seta (4); a busca do PDF círculo a círculo — vizinhança cresce, o melhor vizinho (na borda, ladeira abaixo) brota, o traço sólido (curva sólida do Ipe escondida por máscaras brancas) é revelado por recorte; no último círculo o trecho da curva dentro dele pisca em vermelho e surge "ótimo local" (5 e 7); s salta em arco para a nova solução inicial (6); ótimo global pulsa, linhas de nível e cota Δf (8); 9: as 10 soluções iniciais brotam e cada uma roda a busca local (bolinha com rastro, raio 7,155 = círculos do PDF) até ✗ — o resultado fica 4 s e some (o core volta ao estado do PDF ao fim do play); 10: fronteiras sobem do eixo, regiões tingidas (vermelho = não chega ao global, verde = bacia do global) por ~2 s. Slides 9–10 interativos: clicar no gráfico solta uma solução ali (✓ verde se chegar ao ótimo global, ✗ vermelho se não). O rótulo "I" que sobra no slide 9 é do PDF |
| `pareixo` (estados `vazio`, `paradigma1`, `paradigma2`) e `parbusca` (`vazio`, `paradigma3`) — js/anim/paradigma.js, dados `par.js` (paradigma1–2) e `par3.js` (paradigma3) | 12–14 | 12: o eixo cresce do centro para as pontas, pontas e marcas brotam, a caixa "Paradigma de design" brota palavra por palavra; um cursor dourado desliza para a direita e acende "Solução única", "Busca local" e "Intensificação" ao passar por eles; 13: o cursor volta até a ponta esquerda acendendo "Populacionais", "Busca aleatória" e "Exploração"; 14: painel esquerdo (eixos, curva, "Busca local", busca círculo a círculo com o traço sólido revelado por recorte) e depois o direito ("Busca aleatória": uma ficha voa por cada seta e a solução brota onde cai: 4 saltos pelo landscape todo). Estados finais = PDF |
| `viztree` (`data-fig` = `vizls` (estados `vizinho1`–`8`), `vizsa` (`vizinho9`–`15`), `viz18`; js/anim/viztree.js, dados gerados com `figura_camadas.py --alinhar`) | 39–54 | árvores de vizinhos animadas a partir da diferença entre as figuras: nó novo entra pela aresta traçada a partir do nó que já está na tela (sem nenhum, começa por `first`), a ponta da seta surge e o nó brota no fim dela, textos um a um; troca de cor (aceite em vermelho) com pulso no nó; reticências ponto a ponto; no 54, retângulos traçados e cota/fórmula ΔE. **Acrescenta** à esquerda da figura (fora dela, também no estado final) um painel: busca local — f do vizinho × f atual (✗ pior / ✓ melhor) e "s ← sₖ"; SA — vizinho pior → sorteio (barra [0,1] enche até p, u roda e para; u < p aceita, u > p rejeita: valores de u inventados, 0,71 / 0,40 / 0,63), vizinho melhor → p = 1 aceito direto. Textos em `PANEL` |
| `metodos` (estados `vazio`, `metodos1`, `metodos3`, `metodos2`; js/anim/metodos.js, dados `met.js`) | 16, 17, 28 | árvore "Estratégias para melhorar busca local" (estrutura em `T`: rótulo, ponto, aresta do pai, filhos). 16: cresce da raiz nível a nível (seta traçada do ponto do pai, ponta e ponto do filho brotam, rótulo palavra a palavra); 17: para ILS, VNS e SA o caminho da raiz acende em azul e o destaque se abre da esquerda para a direita; 28 (`data-from=metodos3`): ILS e VNS apagam, o caminho até o SA acende e o destaque do SA pulsa. Slide 17 usa metodos3 e o 28 usa metodos2 (como no .tex) |
| `tspdemo` (estados `texto`, `demo`; frame com `data-steps="2"`; js/anim/tspdemo.js) | 66 | slide só com o enunciado: passo 1 = PDF; no passo 2 o enunciado some (visibility) e a demo ocupa o `.fc` inteiro. Esquerda: rotas (40 cidades, semente por instância) com seletor **mostrar: SA / busca local / as duas** (na opção "as duas" a da busca local fica tracejada), custos e resultado ("SA: x% melhor que a busca local"). Direita: quadro **Vizinhança usada: 2-opt** (desenho antes/depois: remove (a,b),(c,d) em roxo tracejado, liga (a,c),(b,d) em verde; regra de aceite da busca local e do SA); gráfico **Convergência** com eixo de custo à esquerda e de T à direita, legenda explicativa (custo da rota atual do SA, melhor do SA, busca local com ● no ótimo local, T), anotações que aparecem durante a execução (ótimo local; "T alta: aceita muitas pioras → oscila (exploração)"; "T baixa: quase só aceita melhoras → converge (intensificação)", com contorno branco); o gráfico guarda o histórico completo (`sa.hc`/`sa.hb`: custo atual e melhor de cada iteração; `ls.hc`; T calculada por `sa.Tat(i)`) e desenha uma janela de iterações com redução mín./máx. por trecho quando há mais pontos que pixels (antes, amostrar só o fim de cada lote fazia o "melhor" parecer cair sozinho); **zoom**: roda do mouse sobre o gráfico (eixo das iterações, em torno do cursor; o eixo do custo se ajusta ao trecho visível; janela mínima de 20 iterações), arrastar = mover, duplo clique = ver tudo; **leitura** ao passar o mouse (iteração, rota atual, melhor até aqui, T, busca local); botão **⤢ ampliar** põe o gráfico no quadro todo (o resto da demo fica escondido; "voltar"); anotações didáticas só na visão geral; status (iteração, T, % de pioras aceitas na última temperatura) e botões **modo lento/rápido**, pausar, rodar de novo, nova instância. Modo lento: um vizinho por vez — arestas na rota, "vizinho: remove (i,j) e (k,l), liga … · Δ" e a decisão (busca local: melhora/descartado; SA: P = exp(−Δ/T), u, aceito/descartado). Algoritmos: busca local 2-opt primeira melhora; SA com vizinho 2-opt sorteado, T0 para aceitar ~80% das pioras, α = 0,95, L = 10n, até T0·10⁻³, a partir da mesma rota inicial. A simulação roda em laço próprio (rAF), não no play (o core chama snap ao fim do play; snap('demo') não reinicia uma execução em andamento) e só avança com o frame `.active` |

- `figura_camadas.py` (melhorias desta aula): fontes Computer Modern Type 1 do pgfplots (`CMMI` → KaTeX_Math itálico, `CMR`/`CMSY` → KaTeX_Main; pontuação em CMMI usa KaTeX_Main) e texto girado (campo `r` em graus; `A.figBuild` aplica `rotate`). Quem fizer `reset` de transformações deve restaurar o `rotate` (ver `reset` em `boltz.js`). O caractere ∆ (U+2206, incremento, das fontes LM) vira Δ (U+0394), que o KaTeX_Main tem. Opção `--alinhar`: o Ipe recorta cada figura com uma caixa um pouco diferente (o mesmo nó aparece deslocado 0,5 pt), o que impede reconhecer itens iguais; com a opção, cada figura é transladada para que seus textos coincidam com os textos iguais da figura anterior (translação mais votada).
- Grupos de itens do `saland` (ids de `prob.js`) ficam na constante `G` do topo do arquivo; itens quase iguais entre figuras (curva, eixos) trocam sem animar; o que nenhum passo tratar entra/sai em fade no fim (rede de segurança).
- Estado final de cada slide conferido contra o PDF (fica até mais próximo do que o SVG convertido).
- `index.html?estatico` desliga a vibração (para capturas/verificação); "reduzir movimento" do sistema também.
- Teste das transições sem Node: página de teste com relógio falso (substitui `performance.now`,
  `requestAnimationFrame` e `setTimeout` e avança 16 ms por passo) + `chrome --headless --screenshot`;
  o `--virtual-time-budget` sozinho não dá quadros reproduzíveis.

**Aspas do babel engolem o espaço seguinte**: `"perfeita" (com`, `"testar" esses` e
`"equilibro" entre` saem no PDF como ”perfeita”(com, ”testar”esses, ”equilibro”entre. O HTML mantém
o espaço (texto correto), por isso os slides 19 e 64 quebram as linhas de outro jeito. Para o PDF ficar
certo, use ``` ``perfeita'' ``` no `.tex`.

### Aula Lab3 (Local Search 2-OPT) — conversão e ajustes do motor

Convertida com o motor da aula 7 (29 frames, 19 figuras; animações nos slides 5–14, 17–20, 22–24 e 26).
Os arquivos de animação das aulas 5–7 que o conversor copia (`js/anim/*.js` e `dados/`) foram apagados desta pasta
(não são usados aqui). Melhorias feitas **só na cópia desta aula** (dá para copiar para as outras):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | **`lstlisting`** (pacote listings): lê `\lstset`/`\lstdefinestyle` (style, basicstyle, keywordstyle, identifierstyle, commentstyle, stringstyle, backgroundcolor, frame, framesep, framerule, rulecolor, x*margin, tabsize), as palavras-chave da linguagem direto do `lstlang*.sty` do MiKTeX (`kpsewhich`) e copia a fonte Latin Modern Mono do tamanho certo para `fonts/` (`@font-face` no `<style>` do `index.html`). O código é guardado **antes** de tirar os comentários `%`. **`tabular`** (+ booktabs `\toprule` `\midrule` `\bottomrule`, `\hline`, `@{}`, `l c r p{}`). Pacote **`comment`**: `\includecomment{x}` = ambiente transparente, `\excludecomment{x}` = some. Cores **svgnames** (`xcolor={…,svgnames}` redefine Orange, Blue, Green, Gray… por cima dos dvipsnames). Figuras: `pdftocairo -svg -noshrink -nocenter` (ver abaixo) |
| `js/texbreak.js` | **cola das fórmulas inline**: os espaços do KaTeX (`.mspace` 0.2222em = `\medmuskip` 4mu plus 2mu minus 4mu; 0.2778em = `\thickmuskip` 5mu plus 5mu) entram no cálculo da linha e recebem o mesmo fator de ajuste das palavras (slides 9 e 24: o PDF comprime "i + 1" para caber "precisamos" / "o j" na linha) |
| `js/slides.js` | `shrinkToFit`: tcolorbox no fim do frame conta o *after skip* (4.08 pt) e não usa a tolerância de 2 pt; o espaço depois de um `center` não encolhe se vier uma tcolorbox (slides 6, 24, 26). `lastLineDepth`: a tcolorbox fecha a partir da profundidade real da última linha (tabela `DEPTH` do cmss10: g/j/p/q/y 0.1944 em, parênteses 0.25 em…), não de uma linha "padrão" (slide 3: última linha sem descendentes → caixa 2.12 pt mais baixa) |
| `css/beamer.css` | `.lst*` (código), `.tab*` (tabela: célula com altura fixa — o negrito tem métricas maiores), `p + .tcb` 8.55 pt (texto → tcolorbox: 10.84 pt da linha de base ao topo da caixa, medido também nos PDFs das aulas 5 e 7), `.tcb + p` 4.7 pt, `.fc > .tcb:last-child` margem 4.08 pt (entra na centralização de frames `[c]`), `center` dentro de `center` sem espaço (slide 4), espaços da tabela num `center` |

**`lstlisting` — como o listings posiciona o código** (medido caractere a caractere no PDF, erro máx. 0.54 pt):
colunas fixas de largura 0.6 em da fonte cmtt (= 1.2 × o avanço de um caractere; cmtt8: 5.077 pt). Cada "palavra"
(letras/dígitos, ou uma sequência de outros símbolos) ocupa n colunas e a sobra é distribuída em n+1 espaços iguais
(`\hss`) → no HTML cada palavra é um `span` posicionado na sua coluna com `letter-spacing` = `padding-left` =
n(cw − adv)/(n+1). Linhas a cada `\baselineskip` da fonte (`\scriptsize` 9.5 pt), linha de base a 0.7 dele. Em frames
`[fragile]` o Beamer **tira o recuo** das linhas (o PDF mostra o código VBA sem indentação; o HTML faz o mesmo).

**Bug do `pdftocairo` com figuras do Ipe**: o Ipe grava MediaBox A4 e CropBox = desenho; sem `-noshrink` o
`pdftocairo -svg` encolhe o desenho para caber num "papel" (aqui 0.976: o vetor do slide 10 ficava 2,4% menor).
`-noshrink -nocenter` dá a translação exata. **A aula 7 tem o mesmo defeito** em 21 figuras (0,3–1% menores:
T*, ls*, metodos*, paradigma*, capa); as aulas 5 e 6 não.

**Verificação sem Node** (`ferramentas/verificacao/sem_node/`, Git Bash + Chrome; caminhos absolutos):
- `capturar.sh index.html pasta n1 n2…` → `pasta/h-NNN.png` (1210×681, `?estatico`); referência:
  `pdftoppm -png -r 192 aula.pdf ref/p` (renomeie p-01 → p-001) e `comparar.py ref pasta sobreposicao`.
- `python desvio.py ref pasta n1 n2…` → para cada faixa de conteúdo do PDF, o deslocamento (dy, dx) em pt do HTML
  que melhor coincide, com a correlação; correlação baixa = quebras de linha diferentes.
- `medir.sh pasta_html saida.txt` → posições (pt) de figuras, linhas `.tl`, caixas e tabelas de cada frame (DOM).
- `filme.sh pasta_html frame saida.png [n] [dt] [passo] [altura]` → "filme" da transição para o frame (ou para o
  passo): relógio falso (substitui `performance.now`, `requestAnimationFrame`, `setTimeout`), copia o SVG da
  animação a cada `dt` ms numa grade; erros de JS aparecem em vermelho embaixo. Não rode dois ao mesmo tempo
  (mesmo perfil do Chrome).

#### Componente desta aula — `js/anim/doisopt.js`

Desenha vetor + rota a partir de um estado (sem `dados/`): células de 8 pt, nós e rótulos nas posições do PDF, arcos =
cidades consecutivas do vetor (setas "normal" do Ipe: ponta + (−3, ±1)), vermelho `#8b0000`, destaques azul/verde
com opacidade 0.5 / 0.1. Estados finais conferidos contra o PDF (≤ 0.4 pt). Cenas em `SCENES` (no topo do arquivo).

| `data-anim` / `data-scene` | Slides | O que faz |
|---|---|---|
| `doisopt` `tsp` (`t0`…`t5`, `data-scale` 1.65 / 1.7) | 5–9 | 5: os nós surgem e a rota é percorrida — a cada cidade a célula entra no vetor e o arco cresce. 6: **o movimento 2-OPT** — uma cópia desliza para a direita, os arcos (i,i+1) e (j,j+1) piscam e somem, o trecho de i+1 a j **gira 180°** no vetor (inverte), os arcos do trecho mudam de sentido (ficam vermelhos) e os novos arcos são traçados sobre os pontilhados. 7: rótulos e destaques entram um a um (o nó correspondente pulsa). 8: retângulo e seta; i e j+1 pulsam nos dois vetores (não mudaram). 9: idem à direita e cópias das células do trecho voam da esquerda para a direita, em ordem invertida |
| `inverte` (`v0`…`v5`) | 10–14 | as setas são traçadas; a cada slide os dois elementos trocam de lugar **seguindo as próprias setas** (o da direita por cima, o da esquerda por baixo) e as setas se fecham para o par seguinte |
| `doisopt` `idx` (`x0`, `x6`, `x7`, `x8`, `x8b`) | 17–20 | 17: rótulos i, i+1 entram. 18: o segundo par desliza célula a célula até fim − 3 e as 3 últimas células (i+1, j, j+1) piscam. 19: i some, j, j+1 surgem em i + 2 (com i em cinza) e o segundo par desliza até o fim. 20: j+1 = último elemento pulsa |
| `doisopt` `wrap` (`w0`, `w1`, `w1b`, `w2`) | 22–24 | 22: os arcos a remover ficam vermelhos (pulso) e os rótulos entram. 23: j pulsa, um arco tracejado "dá a volta" do fim do vetor ao início e j+1 pulsa com o arco (7, 0) do grafo. 24: o movimento 2-OPT com j no fim do vetor |
| `doisopt` `adj` (`a0`, `a1`) | 26 | os dois arcos (adjacentes, compartilham o 0) pulsam e o movimento é feito: **todos** os arcos mudam de sentido (a rota inteira se inverte) |

Os slides 27 e 28 (rotas com 3 e 4 pontos) ficaram como figura estática.

### Aula 8 (ILS & VNS) — conversão e ajustes do motor

Convertida com o motor da aula Lab3 (53 frames / 57 páginas, 31 figuras; animações nos frames 4, 8–13, 16, 20,
25–30 e 32–46 do HTML = páginas 4, 8–13, 16, 20, 29–34 e 36–50 do PDF). Verificação final: todas as páginas a
≤ 1.1 pt do PDF, com as mesmas quebras de linha. Melhorias feitas **só na cópia desta aula** (o `tex2html.py` da
aula Lab3 também recebeu as mudanças do conversor, que são compatíveis com ela):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | `\section{...}` com chaves dentro (`\section{ILS No \textit{fitness landscape}}`) é lido com `group()`; **`figure`** (`[h!]` ignorado) → `div.figure`; **`\centerline{}`** → `div.cline` (linha própria, centralizada); `<body class="sansmath">` quando o preâmbulo **não** tem `\usefonttheme[onlymath]{serif}`; `\Until{ texto}` (espaço no início do argumento) → espaço duplo (`span.sp`); texto do sumário num `span.toc-txt` (num flex, o espaço antes de `\textit{}` sumia: "ILS Nofitness") |
| `css/beamer.css` | `figure`/`\centerline` (medidas abaixo); **matemática sans** (abaixo); réguas de 0.4 pt do `algorithm` como pseudo-elementos (o Chrome **descarta fundos com menos de 1 px** antes da escala — a régua sob "Algorithm n" não aparecia; vale conferir nas aulas 5–7); `algorithm` 10.45 pt antes e corpo 4.6 pt abaixo da régua da legenda; `algorithm` dentro de `center` alinhado à esquerda; slide 56 (dois `algorithm` em colunas) com posições fixas (`.cols-alg`); **fim da área útil dos frames `[c]` de conteúdo em y = 239.0** (não 236.0: com 236 todos os frames centralizados desta aula ficavam 0.8–2.6 pt altos — provavelmente o "~2 pt não investigado" da aula 7); lista no topo de frame `[t]` +1.65 pt; lista → tcolorbox 8.68 pt (10.84 da linha de base ao topo da caixa); `ol.enum + p` 3.0 pt (a aula 5 calibrou 2.2; aqui só há um caso) |
| `js/slides.js` | `algWrap`: `\Comment` que não cabe na linha quebra como no TeX (abaixo); profundidade real da última linha também no **fim de frames `[c]`** (muda a centralização); **altura real da 1ª linha da tcolorbox** (maiúscula acentuada, "OBSERVAÇÃO" ≈ 0.90 em → a linha desce 2.28 pt); fontes com `unicode-range` carregadas com texto (`document.fonts.load(f, 'a0')`); `KaTeX_Caligraphic` na lista de fontes |
| `js/texbreak.js` | **badness inteira**, como no TeX (`Math.round`): comprimir 6% dá 0.02 → 0, empata com a outra quebra e vale a mais tardia (slide 22: "and" fica na 1ª linha) |
| `index.html` | `<style>` da capa (título em 2 linhas: entrelinha 17.94 pt) |
| `ferramentas/figura_camadas.py` | maiúsculas do **CMSY** → `KaTeX_Caligraphic` (o 𝒩 das figuras saía como N romano) |
| `ferramentas/verificacao/sem_node/*.sh` | perfis do Chrome em `%TEMP%` (antes ficavam dentro da pasta, no Google Drive) |

**`figure` + `\centerline`** (posição exata dos XObjects no PDF): `\centerline` no topo de frame `[t]` → topo da
figura em y = 29.45 e a próxima linha de base uma `\baselineskip` (13.55) abaixo do fim; `figure` → 8.97 pt acima
e 8.97 + 13.55 abaixo (linha de base a 36.06 do fim da figura); frame `[c]` só com uma figura que não cabe → topo
em y = 27.77 (o TeX encolhe a cola de cima; o `::before` do flex vira 0); figura + tcolorbox num `[c]` (slide 16):
5.3 pt acima, fim da figura → 1ª linha de base da caixa = 41.88.

**Matemática sans** (sem `[onlymath]{serif}` o Beamer compõe as fórmulas em sans): letras em cmssi (LM Sans
Oblique), dígitos e `( ) [ ] = + : ; ! ?` em cmss; `< > , . /` continuam no cmmi, `∗ − ′` e as caligráficas no
cmsy. Em CSS: `@font-face` "MathSans"/"MathSansIt" com `unicode-range` só nesses caracteres e
`font-family: MathSans, KaTeX_Main` — o resto cai no KaTeX. (A aula 6 também não tem `onlymath` e ficou com a
matemática serifada.)

**`\Comment` em colunas estreitas** (slide 56): o algpseudocode faz `\hfill ▷ texto` dentro do parágrafo da
linha. Se não cabe, a 1ª linha leva tantas palavras do comentário quantas couberem (com o `\hfill` todas as quebras
têm badness 0 e vale a mais tardia; os espaços podem encolher) e o resto continua na linha de baixo **no recuo do
nível 1** (margem do algorithmic), sem hifenizar. `algWrap` mede palavra a palavra (retângulo de cada caractere ou
fórmula) e cria um `div.l1.alg-cont`.

#### Componentes desta aula

| `data-anim` | Frames | O que faz |
|---|---|---|
| `arvore` (`js/anim/arvore.js`, dados `dados/met.js`; estados `metodo`, `metodo2`) | 4, 20 | a árvore do `metodos.js` da aula 7 (mesma figura do Ipe, itens renumerados): cresce da raiz nível a nível; o caminho até o *Iterative local search* acende e o destaque se abre e pulsa. No 20 o destaque do ILS apaga e acende o caminho até o *Variable neighborhood search* |
| `camadas` (`js/anim/camadas.js`; `data-fig` = `ils`, `comp`, `vnd`, `fl`; dados em `dados/`) | 8–13, 16, 25–30, 32–46 | motor genérico de figuras em camadas (faz aqui o papel do `fig.js`): itens regravados pelo Ipe no mesmo lugar trocam sem animar; curva ativa ⇄ pontilhada e texto trocado (s₁ → s₃) fazem *crossfade* (texto com pulso); o que sai some; o que entra: curvas desenhadas (sempre da esquerda para a direita; pontilhadas por recorte), caixas e círculos, setas traçadas com a ponta surgindo no fim e uma ficha percorrendo a seta, **bolinhas da busca local em cadeia** (vizinho mais próximo a partir do ponto inicial; uma ficha "rola" de uma para a outra), textos palavra por palavra (os que ficam perto do fim da cadeia primeiro: "ótimo local s₁" antes de "s_best = s₁"). Cena `ils`: pontos iniciais das buscas; `s_best` só muda no fim (`late`). `comp`: monta da esquerda para a direita (caixa com o texto → seta → caixa) e uma ficha dá duas voltas no ciclo perturbação → intensificação → aceitação, com cada caixa pulsando. `vnd`: setas do fluxograma traçadas com a ficha; troca 𝒩₁ ⇄ 𝒩ₗ com pulso. `fl`: a curva da vizinhança ativa fica sólida, a busca local rola pela curva a partir de s₁ (ou de onde a anterior parou) e, quando a vizinhança não melhora (frames 41, 44 e 45), um ✗ vermelho aparece na solução atual antes da troca; no último, as bolinhas se dissolvem e fica o rastro do caminho |

Os acentos OT1 das figuras ("Solu¸c˜ao") são recombinados em Unicode no `figBuild` (`camadas.js`). As figuras
`ILS*` e `VND_FL*` foram processadas com `figura_camadas.py --alinhar`.

### Aula 9 (LNS & ALNS) — conversão e ajustes do motor

Convertida com o motor da aula 8 (27 frames / 65 páginas, 8 figuras + um gráfico pgfplots; animações nos frames 6, 9,
12–14 e 25). Verificação final: as 65 páginas a ≤ 1.1 pt do PDF, mesmas quebras de linha, nenhuma faixa com
correlação baixa. Os arquivos de animação da aula 8 (`arvore.js`, `camadas.js`, `dados/`) foram apagados desta pasta;
o `figBuild` agora está em `lns.js`. Melhorias feitas **só na cópia desta aula** (as aulas 5–8 e Lab3 não foram
alteradas; o motor desta pasta é o mais completo para converter as próximas):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | **`\footnote{}`** → marca `sup.fnm` no texto + `div.footnotes` no pé do frame; frame **`[plain]`** sem rodapé, e se só tiver `tikzpicture` usa a **própria página do PDF compilado** (`img/pagina-N.svg`, página achada pelo `.nav`); **fórmula que abre parágrafo** (linha em branco antes, início de caixa, depois de bloco) → `.eq.par` (função `vert()` em `conv`: modo vertical do TeX; grupos `\only` anteriores são transparentes; depois de fórmula o parágrafo continua); **overlays sem `div.ov-block`**: `data-on`/`data-only` vão em cada bloco (as regras de espaçamento entre irmãos continuam valendo); **`\vspace{x}`** entre blocos → `div.vsp`; **`cases`** → `\left\{` + `array{ll}` com `\arraystretch` 1.242 (linhas de 16.26 pt como no amsmath; o `cases` do KaTeX ignora `\arraystretch`); **aspas** em `span.q` (0.5 em, sem kerning) e as do babel (`"`) em `span.q q34`; `algorithm` com `\label` depois do `\caption` → `.lbl`; `<title>` sem `&amp;amp;` |
| `css/beamer.css` | `.eq.par` / `.parlong` / fórmula no topo da tcolorbox; `.xsp`, `.lstrut`, `.vazia`, `.q`; rodapé de notas; `.frame.plain`; block (título 11.31 pt abaixo do topo da barra, barra 1.71 pt mais baixa, corpo a 27.99 pt; aulas 5–8 têm o título 1.44 pt baixo); algorithm recalibrado (vale para as aulas 8 e 9, ver abaixo); lista depois de tcolorbox 9.62 pt; `columns` 12.5 pt; **frames `[t]` também terminam em y = 239** (o encolhimento das colas ficava 3 pt maior que o do TeX); `\text{}` com a fonte do texto e `&nbsp;` corrigido |
| `js/slides.js` | `texFit` faz **um passe por passo** quando o frame tem `\only` (antes o conteúdo que só aparecia em passos seguintes não era quebrado nem medido); `prevVis` (irmão anterior visível); `sameAsAlternative` (alternativas de `\only` herdam a margem da 1ª); **`tallLines`**: linhas com fórmula inline alta usam a regra do `\lineskip` (`d + h + 1`), também entre parágrafos, depois de fórmula e em `center`; block e figura num `center` depois de texto: distância = profundidade real da última linha + 7.95 (block) ou + 1 + 6.57 (figura); 1ª linha do corpo do block pela altura real; fórmulas `.par`, consecutivas (sempre curtas) e no fim de tcolorbox (a caixa fecha na profundidade da fórmula); tcolorbox no fim do frame limitada a y = 236.04 |
| `js/texbreak.js` | **`span.xsp`**: espaço que não some no começo da linha (os `\onslide` põem *whatsits* antes e depois do argumento: "vizinhos.␣}␣\onslide<3->{␣Da" = 3 espaços, a 2ª linha começa com 2); **hífen explícito** ("Big-O", "Very-Large") é ponto de quebra nas duas passadas; aspas do babel com `\sfcode` 1000 (depois de `O".` o espaço volta a ter fator 3000) |
| `ferramentas/figura_camadas.py` | fontes `CMSS*` → "LM Sans" (texto sans dentro do pgfplots); `CMSSBX`/`CMBX` em negrito |
| `index.html` | `<style>` da capa e da fórmula com `cases` (10.8 pt invisíveis à direita no PDF); `span.xsp` nos slides 6, 8 e 20; linha vazia antes do "Ainda" (slide 8, `p.vazia`); slide 20 com o `\onslide<2->` continuando o parágrafo; colunas do slide 24 deslocadas ±1.22 pt (espaços dos `\onslide` em volta de cada `column`); animações |

**Medidas e regras do TeX encontradas nesta aula** (todas conferidas no PDF com PyMuPDF):

- **Fórmula depois de linha em branco** (`.par`): o TeX abre um parágrafo vazio (linha de largura 0) e a fórmula é
  "curta" se começa a mais de 2 em da margem: linha de base = anterior + 13.55 (linha vazia) + 13.55 (ou `d + h + 1`).
  Se a fórmula começa a menos de 2 em (coluna estreita), usa 11 pt acima e abaixo (`.parlong`). Duas fórmulas
  seguidas: a 2ª é sempre curta (parágrafo vazio entre elas). Depois de uma fórmula `.par` vem
  `\belowdisplayshortskip` (6.5).
- **tcolorbox**: o conteúdo começa e termina 9.92 pt dentro da borda de fora; fórmula no topo da caixa: linha vazia no
  topo + 13.55 (ou 11 + 13.55, se `parlong`); a caixa fecha na profundidade da última fórmula. Depois de texto, o topo
  da caixa fica a ~10.8 pt da linha de base, qualquer que seja a profundidade da linha (≠ block).
- **block**: topo da barra = linha de base anterior + profundidade da linha + 7.95 (`\lineskip`; 9 casos nas aulas 5 e 9).
- **Linhas com fórmula inline alta** (`\dfrac` no texto, `cases`): distância entre linhas = max(13.55, d + h + 1).
- **Algorithm** (a partir do topo T da régua de cima): legenda em T + 10.36, régua da legenda T + 14.67, 1ª linha
  T + 25.05 (T + 30.42 com `\label` — o algorithmic ganha o `\topsep`), régua de baixo 4.37 abaixo da última linha.
- **Nota de rodapé**: régua de 0.4\textwidth × 0.4 pt em y = 217.26; `\footnotesize` (8.97/10.96, LM Sans 9);
  marca numa caixa de 1.8 em; 1ª linha de base em 227.78; marca no texto em `\scriptsize` elevada 3.97 pt.
- **Aspas**: no OT1 as aspas duplas medem 0.5 em (LM Sans OTF: 0.472 em, e o navegador aplica kerning com o ponto).
  As do babel (`"`) são o caractere 34 (`\sfcode` 1000), por isso `"Big-O".` tem espaço de fator 3000 depois.
- **`&nbsp;`** do LM Sans mede 0.5 em (o KaTeX usa `&nbsp;` nos espaços de `\text{}`).

**Ferramentas desta conversão** (no scratchpad, não na pasta): as edições à mão do `index.html` foram mantidas num
script reaplicável enquanto o conversor mudava; o `index.html` final é o arquivo de trabalho (§1).

#### Componentes desta aula — `js/anim/lns.js` (dados: `dados/swap.js`, `vrp.js`, `plot.js`)

| `data-anim` | Frames | O que faz |
|---|---|---|
| `swap` (estados `vazio`, `swap1`…`swap4`, `total`) | 6 | as 4 figuras do `\only` viraram um só componente (um estado por passo). Os pontos brotam; a cada passo os arcos do ponto da vez são traçados um a um e os rótulos dos dois pontos trocam de lugar seguindo o arco (o vizinho) e voltam, com um contador "vizinhos: n" que some no fim; no passo 5 (caixa 4 + 3 + 3 = 10) os 10 arcos são traçados por grupo e o contador chega a 10 |
| `plot` (estados `vazio`, `plot`) | 9 (`[plain]`) | gráfico do pgfplots recriado a partir da página do PDF: moldura, grade, rótulos, título; f(n) desenhada com um ponto na ponta, depois g(n) tracejada (recorte); legenda. **Interativo**: com o mouse sobre o gráfico, uma linha vertical mostra n, f(n), g(n) e f(n)/g(n) = (n−1)/n, que tende a 1 |
| `vrp` (estados `vazio`, `VRP1`, `VRP2`, `VRP3`) | 12–14 | VRP1: o depósito surge e cada rota é percorrida por um veículo, com os clientes surgindo quando ele passa. VRP2 (destruição): sorteio (anéis piscam em clientes ao acaso), os removidos ficam vermelhos, suas arestas ficam tracejadas e somem e as rotas se fecham. VRP3 (reconstrução): cada cliente removido é reinserido — a aresta onde entra estica até ele como um elástico e vira duas (também em cadeia: dois removidos vizinhos). As arestas são calculadas a partir das rotas (polilinhas) das figuras; no VRP3 o PDF tem nós pretos e vermelhos sobrepostos, só os vermelhos são desenhados |
| `roleta` (estados `off`, `on`; frame com `data-steps="3"`) | 25 | **passo extra** (o texto do passo 2 continua visível): duas roletas com ρ⁺ = (3,4; 1; 1; 1; 1) e (1,59; 1; 1; 1; 1) — P(1) = 46% × 28% —, as fatias crescem, as roletas giram e param num operador sorteado e 200 sorteios enchem barras de frequência. Clicar numa roleta gira de novo |

### Aula 10 (Algoritmos Genéticos) — conversão e ajustes do motor

Convertida com o motor da aula 9 (101 frames / 117 páginas, 57 figuras; **ainda sem animações**: `js/anim/` só tem o
`core.js`; `lns.js` e `dados/` da aula 9 foram apagados desta pasta). O `.tex` era mais novo que o PDF da pasta: a
verificação usou um PDF recompilado à parte (mesmas 117 páginas). Verificação final (medição das linhas de base de
todas as páginas contra o PDF, por texto): 98 de 108 páginas com texto a ≤ 0.5 pt e 104 a ≤ 1 pt; todas as figuras a
≤ 0.1 pt; mesmas quebras de linha, exceto o slide 63 (aspas do babel, ver abaixo). Melhorias feitas **só na cópia
desta aula** (o motor desta pasta é o mais completo para converter as próximas):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | `\semitransp{\item ...}` (`\textcolor{fg!15}`) vira `\item \semitransp{...}` antes da divisão da lista (`span.c-semitransp`, #D9D9D9; o rótulo fica MyBlue); **`flushleft`** → `div.center.fl`; **`table`** (não flutua) → `div.table`; **`tabularx`** `{largura}{lX}` → grade com a coluna X em `minmax(0,1fr)` e células X com `<p>` justificado (quebra e hifenização do TeX); `center` com `\justifying` no topo → `div.center.jus`; **`alertblock`/`exampleblock`** → `block alert`/`block example`; título de block com `{\center ...}` → classe `tc`; figura mais larga que a coluna → `p.imgs.ovf`; item seguido de um `\semitransp{\item}` → `li[data-tsp]`; **subseções no sumário** (`div.toc-sub`, "1.1"); PNG de figuras pesadas com **`-cropbox`** (antes o PNG tinha a página A4 inteira do Ipe e a figura saía pequena) |
| `js/texbreak.js` | aspas (`span.q`) no início/fim de linha vão inteiras para a linha (sobrava um `span.q` vazio que virava uma **linha em branco**); **kerning nos hífens suaves**: o navegador perde o kerning nos pontos de hifenização ("ale\|a\|to" 0.33 pt menor que "aleato"); se a palavra está num só nó de texto, os pedaços são medidos como prefixos sem os hífens suaves (slide 88); tolerância de 0.25 pt também no estiramento, só no limite da tolerância (o espaço do LM Sans no navegador mede 0.3318 em, não 0.3333 em; slide 15: badness 98.5 no PDF, 102 aqui) |
| `js/slides.js` | colunas ao lado de figura (abaixo); barra do título `tc`; fim do corpo do block pela profundidade real da última linha; `algorithm` antes/depois (abaixo); `\lineskip` entre **itens de lista** com fórmula alta (`\dfrac`); tcolorbox que termina numa lista usa a profundidade da última linha do último item; `trailingSpace` (linha vazia dos itens `data-tsp`); figura num `center` depois de texto: `10.4 + prof. − 2.73` (era 8.2; aqui o topsep não encolhe) |
| `css/beamer.css` | **margem direita 19.93 pt** (= 20 pt TeX; era 19.85, o que dava `\textwidth` 403.79 em vez de 403.7 e mudava quebras no limite); frames `[plain]` com conteúdo comum (a regra da aula 9 servia só para a página-imagem do TikZ): margens normais, área útil de y = 0 a 251.3; alertblock (título #FFCCCC/vermelho, corpo #FFE6E6) e exampleblock; `\semitransp`; `flushleft`; tabela `tabularx`; lista aninhada (rótulo "1.1", `\small` no item de fora); texto depois de figura num `center` (7.06 pt); frame `[c]` terminando em tcolorbox (7.08 pt) ou em `algorithm` (12.75 pt); block no topo de frame `[c]`; capa; sumário com subseções |

**Medidas e regras do TeX encontradas nesta aula** (conferidas no PDF com PyMuPDF; scripts de medição no fim):

- **Frame `[plain]`** (sem título nem rodapé, centralizado): área útil de y = 0 a **251.3** (3.8 pt de folga embaixo),
  proporção 1 : 1.5 como nos outros frames `[c]`; `columns` 12.5 pt acima. Frame `[plain]` só com um `center`: 5.57 pt
  acima e 0 embaixo; `center` + texto (`\onslide`): 11.8 pt acima e 9.4 pt no fim.
- **Figura mais larga que a coluna** (`\includegraphics` maior que `.4\textwidth`, por ex.): o TeX quebra o parágrafo
  antes dela e sobra uma **linha vazia de 13.55 pt em cima** (`p.imgs.ovf`); a figura encosta à esquerda da coluna.
  Os frames com a figura menor que a coluna (ga_pass9) não têm essa linha.
- **Coluna de texto ao lado da figura** (`[c]`): o TeX centra a caixa das letras (topo = 1ª linha de base − altura da
  linha; fim = última linha de base + profundidade), não as caixas de linha de 13.55 pt. Texto direto ao lado de figura
  `ovf`: a coluna sobe `4.575 + (11.385 − h₁)/2 − (2.165 − d)/2` (exato a 0.02 pt nos 15 frames PMX/OX/substituição/RK);
  texto dentro de `\begin{center}\justifying` desce `2.075 − d/2` (erro ≤ 0.31 pt). Uma tcolorbox (`\onslide`) no fim
  da coluna fecha exata (sem a correção da profundidade).
- **Título de block com `{\center Título}`**: vira parágrafo sem strut; barra = 3.0 + altura (mín. 0.694 em) +
  profundidade (mín. 1.5 pt) + 1.99 pt (Atenção 15.32, Conclusão 14.79, ATENÇÃO 18.09); linha de base a 3.0 + altura
  do topo; fim da barra → 1ª linha de base do corpo = 4.49 + altura da linha (12.06). Fim do corpo = última linha de
  base + profundidade + 3.5.
- **`algorithm` [H]**: régua de cima = linha de base anterior + profundidade dela + 12.96 (\lineskip + \intextsep);
  régua de baixo = última linha de base + profundidade + 4.37; num frame `[c]` o \intextsep de baixo (12.75) entra na
  centralização.
- **Linha vazia por causa de cor**: `\semitransp{\item ...}` = `{\color{..}\item ...}` põe o *push* da cor **antes** do
  `\item`, depois do espaço do fim do item anterior; o `\unskip` do `\item` não remove esse espaço e, se a última linha
  do item anterior está cheia, o TeX quebra nele e sobra uma linha vazia (slides 59, 62, 65 e 73).
- **Lista aninhada**: o `\small` da lista interna vale para o parágrafo do item de fora (as linhas dele ficam a 11.96 pt).
- **Texto depois de `center` só com figura** (frame `[t]`): linha de base = fim da figura + 22.51 (topsep de 9 pt sem
  encolher + 13.55).
- **Tabela `tabularx` + booktabs**: as réguas e as linhas de 13.55 pt seguem o `tabular` da aula Lab3; células X: 1ª
  linha de base alinhada com as outras células (9.48 pt do topo da linha) e fim da célula na profundidade do strut (4.08
  pt abaixo da última linha de base).
- **Sumário com subseções**: "1.1" preto na margem, texto a 21.82 pt, 13.55 pt entre linhas; os `\vfill` entre seções
  continuam iguais (o bloco da seção 1 tem 4 linhas).
- **`É` no início de linha**: o PyMuPDF dá como origem da linha a do acento (2.73 pt acima); não é erro do HTML.

#### Componente desta aula — `js/anim/cruzamento.js` (PMX e OX)

| `data-anim` | Frames | O que faz |
|---|---|---|
| `cruz` (estados `vazio`, `p1`…`p5` = PMX1–5, `x1`…`x3` = OX1–3) | 75–82 | vetores redesenhados a partir de um **exemplo** (pais + cortes) com a geometria das figuras do Ipe (células de 12 pt; com o exemplo original o estado final é a figura do PDF). 75: as células dos pais surgem; 76: os cortes descem, os interiores se destacam, as linhas dos filhos surgem e os interiores descem trocados; 77: o resto é copiado posição a posição — o valor repetido pisca em vermelho com ✗ e a posição fica vaga; 78: setas do mapeamento traçadas par a par; 79: cada vaga segue a cadeia do mapeamento (o par pisca, a seta pulsa; repete se o valor mapeado também já estiver no filho) e o valor final desce; 80: setas e o que o PMX preencheu somem; 81/82: varredura do OX a partir do 2º corte, "dando a volta" — a seta vermelha cresce sob o pai, os repetidos recebem ✗ ("pula") e os outros descem (em #a52a2a) para a próxima posição livre. Legenda explicativa abaixo da figura durante a animação. **Botões** "🎲 novo exemplo" (sorteia pais e cortes, interior de 3 a 5) e "↺ original" — o exemplo é compartilhado pelos 8 slides e o slide atual reanima; R repete |

Integração: a `<img>` do PDF continua dentro do `span.anim.cruz` (invisível, reserva o espaço) e o SVG fica por cima —
o layout e os ajustes do `slides.js` (colunas com figura larga) não mudam. Lógica testada com 20 000 exemplos
sorteados (filhos são permutações e os interiores são preservados); `Anim.cruz.solve` fica exposto para testes.

#### Componente desta aula — `js/anim/agdemo.js` (AG ao vivo no TSP; modelo: `tspdemo.js` da aula 7)

| `data-anim` | Frame | O que faz |
|---|---|---|
| `agdemo` (estados `texto`, `demo`; frame com `data-steps="2"`) | 100 | passo 1 = PDF (o enunciado); no passo 2 o enunciado some (`visibility`) e a demo ocupa o `.fc`. **Esquerda**: melhor rota (30 cidades, semente por instância) sobre a rota da busca local 2-opt (vermelho tracejado), custos e resultado ("AG x% pior/melhor que a busca local"); parâmetros em rádios — **seleção** roleta / SUS / torneio (k = 3), **p_m** 0 / 0,01 / 0,05 / 0,2, **população** 20 / 50 / 100, **AG híbrido** não / sim (cada filho passa por uma busca local 2-opt, primeira melhora, antes de entrar na população) — mudar roda de novo na mesma instância. **Direita**: quadro "Este AG" (população aleatória, f = 1/z, seleção atual explicada, OX com p_c = 0,9, swap com p_m, substituição geracional + elitismo de 2); **convergência** por geração (melhor, média da população, referência 2-opt, diversidade = % média de arestas diferentes das da melhor rota, eixo à direita), anotações "diversidade < 5%: convergiu" e "AG passou a busca local", leitura ao passar o mouse; botão **⤢ ampliar** (como no SA) põe o gráfico no quadro todo com legenda e status numa linha, "pausar" e "voltar"; nos dois modos, roda do mouse = zoom no eixo das gerações em torno do cursor (o eixo do custo se ajusta ao trecho visível; janela mínima de 10 gerações), arrastar = mover, duplo clique = ver tudo; a escala da visão geral vai do custo médio mais alto a partir da geração 1 (a geração 0 aleatória pode passar do topo); **população**: 8 rotas por posição (1ª, 2ª, 3ª, ¼, ½, ¾, penúltima, última) com custo e probabilidade de seleção (roleta/SUS: f/Σf; torneio: ((m−r)³ − (m−r−1)³)/m³); status e botões velocidade (lenta/normal/rápida), pausar, rodar de novo, nova instância. 400 gerações; o OX é o dos slides 80–82. Laço próprio em rAF (como na aula 7), só avança com o frame ativo |

Comportamento (simulado fora do navegador, 3 instâncias): o AG puro com OX + swap termina **15–40% acima** da busca
local 2-opt — boa deixa para falar de AG híbrido; com roleta (f = 1/z) a pressão de seleção é fraca (probabilidades
de ~3% a ~1,3%) e a população não converge em 400 gerações; o torneio converge em 20–60 gerações e, com p_m = 0,
converge cedo e para (convergência prematura: as 8 miniaturas ficam iguais). O **híbrido** passa a busca local já na geração 1 e chega à melhor rota de 200 buscas locais em até 10 gerações (≤ 1,2 ms por geração; a diversidade fica em ~25%: ótimos locais diferentes). `Anim.agdemo` fica exposto para testes.

#### Componente desta aula — `js/anim/selecao.js` (roleta, SUS e torneio; dados `dados/roleta.js`, `dados/torneio.js`)

Dados gerados com `figura_camadas.py roleta … selection_roleta.pdf selection_roleta_universal.pdf` e
`figura_camadas.py torneio … Torneio1.pdf Torneio2.pdf Torneio3.pdf`. As duas figuras da roleta têm a mesma origem
mas alturas diferentes (33,526 × 34,064: os marcadores de baixo da SUS) — o `viewBox` é o de cada uma. Como no PMX,
a `<img>` fica invisível dentro do host e o SVG por cima; os painéis do 2º passo (`div.sel-panel`, absoluto no
`.fc`) ficam logo abaixo da figura, no lugar do parágrafo (que fica `visibility:hidden`).

| `data-anim` | Frames | O que faz |
|---|---|---|
| `roleta` (estados `r0`, `r1`, `r2`; `data-steps="2"`) | 68 | r0→r1: as rotas surgem; cada fatia nasce da sua rota (a rota pulsa e a fatia abre), o marcador cai e a roleta gira (2–3 voltas, desaceleração cúbica) e para: a fatia e a rota escolhidas piscam (a rotação fica onde parou). r1→r2: o parágrafo sai, as fatias passam às **proporções exatas** 45 : 20 : 15 (56,3 · 25 · 18,8%; as do PDF, desenhadas à mão, têm 57,5 · 28,2 · 14,4%) e surge o painel: "girar" (animado), "girar 100×", "zerar"; barras da frequência obtida com o traço da probabilidade |
| `roleta` com `data-fig="sus"` (estados `s1`, `s2`) | 69 | r1→s1: surgem os outros 3 marcadores e a roleta gira UMA vez: cada marcador escolhe um pai ("2×", "1×" nas rotas). s1→s2: painel — numa rodada são escolhidos 4 pais; histogramas do nº de vezes que a rota azul (56,3%) sai por rodada: roleta (4 giros: binomial, 0 a 4, desvio ~1,0) × SUS (1 giro: sempre 2 ou 3 — 75% / 25%, desvio ~0,43), com o teórico pontilhado, média e desvio; "1 rodada" (anima o giro da SUS; a roleta é sorteada), "100 rodadas", "zerar" |
| `torneio` (estados `t0`…`t4`; frame 72 com `data-steps="2"`) | 70–72 | t0→t1: a população surge rota a rota. t1→t2: caixa e seta; o sorteio — um anel salta entre as rotas e para numa; a cópia (com o rótulo) desce para a caixa; 3 vezes. t2→t3: o pódio surge, as barras sobem (3º, 2º, 1º) e as cópias sobem a ele pela ordem do fitness; a vencedora pulsa. t3→t4: painel com a chance de cada rota vencer um torneio com k = 3 — teórica (enumeração dos 20 trios sem repetição, empates divididos: 22,5 · 0 · 22,5 · 0 · 50 · 5%), obtida e a da roleta (17,7 · 7,9 · 17,7 · 7,9 · 39,4 · 9,4%); "novo torneio" (repete sorteio e pódio na figura, com o novo trio), "100 torneios", "zerar". Com k = 3 as duas piores (20%) nunca vencem |

Grupos do torneio: as 6 rotas (fundo cinza + pontos + traço) são agrupadas pela caixa do fundo; as cópias são
translações delas (vagas da caixa: centros dos itens 44/51/58; pódio: 74 = 1º, 88 = 2º, 81 = 3º). O sorteio do PDF
é 45% (1ª), 20% (4ª), 24% (6ª) e o pódio 1ª, 6ª, 4ª. Os botões dos painéis usam um executor próprio (`Own`,
cancelável como o do core) e respeitam "reduzir movimento".

#### Componente desta aula — `js/anim/fitfo.js` (do custo ao fitness)

| `data-anim` | Frame | O que faz |
|---|---|---|
| `fitfo` (estados `f1`…`f5`; frame com `data-steps="5"`) | 64 | f1 = PDF. Nos passos 2–5 o conteúdo sai (`visibility`) e a demo ocupa o `.fc`: **f2** barras do custo z(xᵢ) de 5 soluções (menor é melhor; barras arrastáveis); **f3** bᵢ = 1/z — as barras se transformam uma a uma (a ordem se inverte) e a tabela ganha a coluna b e Σb; **f4** fᵢ = bᵢ/Σb — as barras se normalizam (Σ = 100%), coluna f; legenda com a razão melhor/pior = z_max/z_min (pressão fraca do 1/z); **f5** as barras deitam numa faixa de 100%, a faixa vira a roleta (fatias abrem em ordem), o marcador fica à direita e a roleta gira e para: a linha da solução escolhida acende. Botões de custos (exemplo 120/150/90/200/160, "parecidos", "um bem melhor", "sortear") e "↻ girar a roleta". Arrastar uma barra muda o custo em qualquer vista (nas vistas b e f, subir = custo menor) |

O `span.anim` fica depois da tcolorbox no `.fc`: a caixa deixa de ser `:last-child`, e as margens de fim de frame
(4.08 / 7.08 pt) passaram a valer também para `.tcb:has(+ .anim:last-child)` (sem isso o slide descia 2,9 pt).

#### Componente desta aula — `js/anim/darwin.js` (a evolução segundo Darwin; dados `dados/antonio.js`, `gapass.js`, `gafinal.js`)

Como o PMX: `span.anim.sel` com a figura do PDF invisível e o SVG por cima; o estado final de cada slide é a figura do
PDF (camadas do `figura_camadas.py`). Cada slide anima do estado do slide anterior (`data-from`) até o seu.

| `data-anim` | Frames | O que faz |
|---|---|---|
| `antonio` (a0 → a1 → a2) | 36, 37 | chão, pedras e Antônio entram; o alimento cai no vão; o Antônio dá um passo e inclina o corpo (45° em torno do quadril, as pernas ficam): o bico encosta nas bordas do vão e não chega ao alimento. No 37, nova tentativa e o aviso "pouco apto". O hachurado das pedras é um padrão do PDF que o `figura_camadas` não lê (o item 12 é lixo e fica fora): foi redesenhado, linhas cinza recortadas pelo contorno (item 13) |
| `gapass` (g0, g1, g1b, g2, g3, g4, g4b, g5, g6, g7, g8) | 38–47 | ga_pass1–8: pássaros chegam voando; pulsam; fitness conta de 0 ao valor; anel salta e escolhe os pais, setas traçadas; cópias dos pais descem e se juntam, o filho brota; "?" e o filho balança; seta da mutação, clarão, bico mutante pulsa; caixa alarga e o mutante sobe para a 8ª vaga (75%); anel escolhe o menos apto, X carimbado; ele cai, o 8º ocupa a vaga, a caixa volta. `data-wide="1"` nos frames 45–46 (ga_pass6/7 têm 172,8 de largura; as outras 152,8): na troca estreita↔larga o conteúdo desliza 10 unidades junto com a caixa, sem salto |
| `ciclo` (c0 → c1) | 48 | `span.anim.ov`: camada **por cima** da ga_pass9 (a figura continua visível): uma ficha percorre o ciclo 3 vezes, cada etapa acende quando ela passa, contador "geração n" |
| `final` (f0 → f1) | 49 | começa com a população da ga_pass8 (deslocada 1,62 para cima) e, geração a geração, cada pássaro vira o da figura final e o fitness sobe até o valor final; o título troca para "População final" |

| `avesrotas` (a → t1 … t6; dados `dados/avesrotas.js` = ga_generico_pass + ga_tsp_generico) | 53 | **entrada** (vindo do 52): caixas, setas e títulos trocam; depois, linha a linha, cada pássaro encolhe e vai até a sua rota, que brota de onde ele estava e é traçada (o 7º pássaro das linhas de 7 some; na seleção, o 8º — o mutante — vira a 7ª rota). A figura do TSP está 0,94 abaixo da dos pássaros na página (`DY`). **Passos 2–6**, um destaque por item da lista: rotas da população traçadas de novo; fitness pulsa linha a linha; pais destacados, setas traçadas e o filho brota; filho → seta da mutação → a rota dele desliza até o mutante e **dois vértices trocam de lugar** (achados comparando as ordens de visita: é uma mutação por troca); o anel percorre a seleção e marca por um momento uma das piores (20%) |

Agrupamento dos indivíduos (`groupParts`): o corpo é a peça grande preenchida (pássaro ou pentágono cinza); cada
outra peça vai para o corpo mais próximo que a contém (o bico de um pássaro invade a vaga do vizinho — por isso não
dá para agrupar por faixas de x; o `final` também usa isso). O fundo branco da ga_tsp_generico não é desenhado: a
figura invade a coluna do texto (`ovf`) e a camada animada fica por cima dele (cortava o "C" de "Considere").

ga_pass11 (frame 50) tem imagens raster: ficou estática.

#### Componente desta aula — `js/anim/landga.js` (convergência no fitness landscape)

| `data-anim` | Frame | O que faz |
|---|---|---|
| `landga` (l1, l2; frame com `data-steps="2"`) | 56 | l1 = figura do PDF (`fitness_landscape.png`, um bitmap com os quadros I, II e III — não é pgfplots, então não há projeção a casar). No passo 2 a figura sai e a demo ocupa o `.fc` (padrão do `fitfo`): superfície parecida com a da figura, `f = 0,9x² + 0,08y + 0,22·sen(5πx)·cos(2πy)` (picos em grade, o mais alto no canto vermelho), desenhada num `<canvas>` (pintor, colormap `hot`, caixa: arestas de trás antes, as da frente por cima em cinza); 30 indivíduos e um AG de verdade (elitismo 2, torneio binário, cruzamento **uniforme** — cada coordenada de um dos pais, o que mantém os filhos na grade de picos —, mutação gaussiana σ = 0,03 com p = 0,2). Fase como na figura: I na geração 0; III quando ≥ 80% da população está a menos de 0,12 do melhor; II no meio (em geral converge em ~8 gerações). Painel: geração, melhor/média e o gráfico por geração; botões "próxima geração", "▶ rodar", "↺ nova população"; arrastar gira, duplo clique volta |

#### Componente desta aula — `js/anim/pseudoga.js` (pseudocódigos executáveis)

| `data-anim` | Frames | O que faz |
|---|---|---|
| `pseudoga` `data-kind="pop"` (p, s0…s5, run, ret; `data-steps="9"`) | 6 | template populacional. p = PDF; no passo 2 o `.algorithm` encolhe (`scale(0.6)`, origem no canto) e à direita surge um painel (SVG posicionado pelos `offset*` do algoritmo dentro do `.fc`) com Pₜ e P′ₜ em barras (altura = fitness). Cada → executa uma linha (`alg-on`): P = P₀ (8 barras brotam), t = 0, while (✓/✗ ao lado de "pare quando t = 3"), Gera-Pop (8 novos, cada um ligado ao indivíduo de origem), Seleciona-Pop(Pₜ ∪ P′ₜ) (os 8 piores dos 16 ganham ✗ e saem; os melhores vão para Pₜ₊₁, ordenados), t = t+1. `run`: iterações 2 e 3 mais rápidas e a saída do laço; `ret`: o melhor pulsa |
| `pseudoga` `data-kind="ga"` (p, s0…s7, run, ret; `data-steps="11"`) | 57 | template evolucionário: Gere-Pop (8 barras "?" não avaliadas), Avaliar (as barras crescem até o fitness), Selecao (roleta, 12 sorteios, contagem ×n), Reproducao (6 filhos "?", cada um ligado aos 2 pais), Substituicao (os 2 melhores ficam, os 6 piores saem com ✗, os filhos sobem), t = t+1. Os filhos só são avaliados no Avaliar seguinte (como no template); no `return` a população final é avaliada e o melhor pulsa |

A execução é pré-calculada (semente fixa, `mulberry32`): cada estado é sempre o mesmo, indo ou voltando.

#### Componentes desta aula — `js/anim/rk.js` (chaves aleatórias e BRKGA; dados `dados/rk.js` = CrossRK1 + CrossRK2)

| `data-anim` | Frames | O que faz |
|---|---|---|
| `rkcross` (r0 → r1) | 92 | os cortes descem; os trechos do meio dos pais pulsam; as linhas vazias dos filhos entram; o meio de p₂ desce para o₁ e o de p₁ para o₂ (cruzados), e os números somem no caminho (na figura do 92 os filhos só têm as cores) |
| `rkcross` (r1 → r2, r3; `data-steps="2"`) | 93 | os valores do meio entram; o resto de cada filho é copiado do próprio pai, célula a célula (sem repetidos: nenhuma correção). **Passo novo (r3), decodificação**: os índices 1…9 aparecem sob as chaves, as células se ordenam pela chave (em arco: quem vai para a direita sobe, quem vai para a esquerda desce) e o índice toma o lugar da chave — a linha é a permutação (o₁ = 7 8 3 5 1 6 9 2 4, o₂ = 3 7 9 2 5 6 4 1 8), com ✓ |
| `brkga` (b0 → b1 → b2) | 95 | `span.anim.ov` (camada sobre a figura): ficha percorre o fluxograma (Begin → Generate → Decode → Stopping? → no → Sort → Classify → Copy elite → Mutants → Combine → volta pela direita até Decode), 3 gerações e depois yes → Stop (verde). Caixas acendem quando a ficha passa; Decode em vermelho. Na 1ª geração, 10 soluções (fileira sob "Sort") se ordenam pelo fitness, a elite (3) fica dourada, os 2 piores viram mutantes (vermelhos) e o meio, filhos. Gerações 2–3 mais rápidas. Passo 2 (o texto do slide): a caixa Decode pulsa duas vezes |

#### Componentes desta aula — `js/anim/extras.js` (sugestão 10; dados `dados/timeline.js`, `popmet.js`, `galapagos.js`, `subst.js`)

| `data-anim` | Frames | O que faz |
|---|---|---|
| `tline` (t0…t8) | 13–15, 17, 18, 20, 23, 24 (16, 19, 21, 22 repetem a figura: sem host) | t0 → t1: a moldura é traçada e as células surgem da esquerda para a direita. Depois cada balão novo chega pelo seu lado (de cima ou de baixo, 22 pt) e o ano mais próximo da seta pulsa em vermelho. t7 → t8: tudo esmaece menos Holland/1975. **O PDF esmaece também os textos** (transparência que o `figura_camadas` não lê): opacidade 0,3 em todo texto fora da coluna x ∈ [188, 252] |
| `popmet` (p0 → p1) | 5 | `span.anim.ov` sobre a figura: 3 soluções vão pela seta "Gerar população" e viram novas (vermelhas) no conjunto da direita; voltam pela seta de baixo desviando pela Memória, que acende e guarda um registro (pontinho); 2 rodadas |
| `galap` (g0 → g5; g5 → g6) | 33; 35 | 33: o mar e as ilhas surgem, o pássaro do continente brota, os pássaros pequenos surgem em onda de baixo para cima com as setas (linhas tracejadas + pontas) e por fim os das ilhas. 35: os pássaros e setas da esquerda saem, a lupa brota, as linhas são traçadas e o círculo de zoom cresce a partir da lente. Pássaros agrupados pelo corpo (azul, fo 0,75), folga 9 (o bico dos grandes sai do corpo). As figuras pass1–4 (29–32) são outra cena, de outro tamanho: ficaram de fora |
| `subst` (s1 → s2; s2 → s3; `data-h` = altura da figura) | 87; 88 | 87: seta "Ordenação crescente" e a caixa nova são traçadas; cada rota voa (em arco) da 1ª linha para a sua posição na linha ordenada (casamento pelo rótulo + forma da rota relativa ao pentágono). 88: a 3ª linha desce da 2ª, a região dos k = 3 primeiros é traçada e um anel salta entre eles e para no sorteado, que recebe o ✗ (2 vezes). Os ✗ vermelhos ficam fora do agrupamento (estão dentro do pentágono) |
| `passaros` (q0 → q1 → q2 → q3 → q4; dados `dados/passaros.js` = pass1…4) | 29–32 | 29: a moldura é traçada, os pássaros chegam um a um (de baixo) e os bicos crescem a partir da cabeça. 30: a linha laranja liga os bicos (pontos nas pontas) e cada bico pulsa — "bicos diferentes". 31: a linha some, os bicos encolhem até sumir e o contorno do 1º pássaro (dourado) desliza sobre o 2º e o 3º e encaixa — "muito semelhantes". 32: o mesmo bico quadrado cresce nos três ao mesmo tempo e pulsa — "ancestral comum?". (A moldura tem laterais no SVG e na `<img>`, mas não na renderização do PDF pelo poppler: diferença anterior, não mexida) |
| `mutdemo` (m1, m2; `data-steps="2"`) | 83 | passo novo com a demo (padrão do `fitfo`): 12 rotas de 8 cidades, todas iguais (população convergida); em cada geração cada posição troca com outra com probabilidade pₘ (as células trocadas cruzam de lugar e acendem). Botões pₘ = 0,001 / 0,01 / 0,1 / 0,3, "1 geração", "▶ rodar 20 gerações", "↺ reiniciar"; contadores de trocas (na geração, total, esperado 12·8·pₘ) e de rotas diferentes |

Teste com a injeção de cliques (`capfast.sh` / `fast_inj.js`): a lista de rótulos é separada por vírgula, e o rótulo
"0,3" quebra a lista — usar uma cópia que separa por `|`.

**Margens de fim de frame com um `span.anim` no `.fc`**: o span passa a ser o último filho, e as regras
`:last-child`/`:only-child` deixam de valer. Já existiam as variantes `:has(+ .anim:last-child)` para `.tcb`
(slide 64); foram acrescentadas para `.algorithm` (frames centralizados: 12,75 pt — o slide 57 descia 5 pt) e para o
`.center` único do frame [plain] (slide 56: 5,57 pt no topo e 0 embaixo — a figura descia 3 pt; a verificação de
layout mede só texto e não pegou isso: conferir figuras sozinhas pela posição da tinta na captura × PDF).

Tamanhos: o canvas e o SVG são dimensionados em **pt** (`style.width = W + 'pt'`); o frame já é escalado por
`transform`, então medir em px de tela e aplicar de novo dobra a escala. Resolução do canvas = pt × (px/pt na tela) × dpr. `play` do `gapass` desenha a união dos itens dos dois estados;
no fim, uma rede de segurança mostra o que não entrou e apaga o que não saiu (e registra no `console.debug`).
Filmes no headless: com `overflow: visible`, um pássaro fora da caixa aparece desenhado no quadro **vizinho** da
galeria — não é defeito da animação.

**Animações sempre ligadas**: o computador do professor está com *Efeitos de animação* do Windows desligados, e o
Chrome então informa `prefers-reduced-motion: reduce`. A pedido do professor, nesta aula o `core.js` **ignora** essa
preferência (`const reduce = false`): as animações rodam em qualquer computador, também no GitHub Pages, sem
parâmetro na URL (o antigo `?animar` não é mais necessário).

**Diferença conhecida**: slide 63 — o PDF mostra `”bˆonus”no` (as aspas do babel engolem o espaço, ver aula 7); o HTML
mantém o espaço e por isso a palavra "pode" cai na última linha da caixa.

**Ferramentas desta verificação** (no scratchpad da sessão; podem ser recriadas): `mapa.py` (página do PDF → frame.passo,
pelo `.nav`), `figpos.py` (posição exata de cada figura no PDF, seguindo a matriz `cm` até o `Do`), `medir2.sh` (posições
no DOM de `frame.passo` escolhidos, com a linha de base de cada `.tl`), `linhas.py` (casa as linhas do HTML com as do
PDF pelo texto e dá dy/dx). Para depurar uma quebra de linha: injetar no `<head>` um script que liga um registro dentro
de `breakLines` (largura, estiramento, badness de cada candidata) — foi assim que se acharam a margem direita e o kerning.

### Aula 2 (Introdução & Problemas) — conversão e ajustes do motor

Convertida com o motor da aula 10 (94 frames / 113 páginas, 54 figuras + o ornamento; animações: frames 5–10, 16–26,
28–29, 32–54, 62–64 e 68–70, ver "Animações propostas" abaixo). O `.tex` era mais novo que o PDF da pasta: a verificação usou um PDF recompilado à
parte (mesmas 113 páginas, mesmo tamanho de arquivo). Verificação final (linhas de base de todas as páginas contra o
PDF, casadas pelo texto): **103 de 113 páginas a ≤ 1 pt** (91 a ≤ 0.5 pt), **mesmas quebras de linha em todas**,
todas as figuras a ≤ 0.6 pt (uma a 0.67). Diferenças que sobram: ver "Diferenças conhecidas" abaixo.
Melhorias feitas **só na cópia desta aula** (o motor desta pasta é o mais completo para converter as próximas):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | `\onslide<n>{\item ...}` vira `\item<n> ...` antes da divisão da lista (quebrava o conversor); `\justify` = `\justifying`; **`\small`, `\footnotesize`, `\scriptsize`** (antes ignorados): `span.sz` / `p.sz-*`; em `{\footnotesize ...}` o parágrafo termina fora do grupo → classe `sz-grp` (só a fonte muda, entrelinha 13.55); `conv(..., grp=True)` para grupos `{...}`; **`\cellcolor{cor}`** (colortbl) → fundo da célula; **`figure` contendo só um `center`** → só o `center` (o `figure` do Beamer É um `center`, e um center logo no início de outro não soma espaço; antes: 24 pt a mais de espaço); **`\only<n>{texto}` abrindo parágrafo** → `<p data-only>` próprio (num `<p>` só, o texbreak congelava as linhas do passo 1 e a alternativa do passo 2 nunca era quebrada); parágrafo só de figuras também quando uma está num `\onslide` (`span data-on` com `img`) → `p.imgs`; `\sectionline` (ornamento do pgfornament) → `div.ornamento` com `img/ornamento.svg` (recortado do PDF com `ferramentas/recorta.py`) |
| `js/texbreak.js` | **`\sloppy` das minipages**: o `\@arrayparboxrestore` do LaTeX (toda minipage: corpo de tcolorbox, column do Beamer) termina com `\sloppy` → `\tolerance` 9999 na 2ª passada e uma **3ª passada com `\emergencystretch` 3em** (32.73 pt, em do `\normalsize`): a cola extra entra só no cálculo da badness; a linha é composta com a cola real (`rReal`), por isso fica *underfull* como no PDF (o log mostra "Underfull \hbox (badness 10000)"). Resolveu as quebras de todas as caixas estreitas do VRP |
| `js/slides.js` | padding da tcolorbox (1ª linha e profundidade da última) **considera o tamanho da fonte e a entrelinha** (`\footnotesize` numa linha de 13.55); **`columnsTeX`**: colunas [c] ao lado de uma figura (ver regras abaixo); **`shrinkToFit`**: em frame [t] o que falta é medido como no TeX (última linha de base + profundidade real, sem a tolerância fixa de 2 pt); **encolhimento por passo** (`f._shrink`, aplicado no `applyStep`) quando o frame tem `\only`; entre itens a cola encolhe até 2.95 pt (era 1.95) e o espaço antes de uma lista depois de texto até 2.63 pt; `baselineOf()` |
| `css/beamer.css` | seção "Aula 2" no fim: tamanhos `sz-*`; ornamento; **notas de rodapé alinhadas por baixo** (última linha de base em 238.74; a aula 9 tinha nota de 2 linhas, por isso a régua em 217.26); nota em frame [c] reserva 6.12 pt; título em `center` no topo de frame [t]; `\justify` depois de tcolorbox (`p.jtop`); tabela booktabs depois de texto/lista; frame [c] só com um block; corpo de block em `\small` |
| `ferramentas/ajustes_aula2.py` | edições à mão do `index.html` (reaplicáveis depois de uma nova conversão): `\justify` do frame 8, lista aninhada do frame 49, linhas que começam com a marca de nota (frames 4 e 15), dois espaços do `\only` do frame 29, `<style>` da capa |
| `ferramentas/verificacao/sem_node/` | novos: `caps.sh` (captura cada **página** do PDF como `frame.passo`, pelo `.nav`), `medir_tl.sh`/`medir_tl.js` (linha de base de cada linha, figuras, caixas e células, **em todos os passos**), `linhas.py` (casa linhas HTML × PDF pelo texto e dá dy; ignora texto dentro de figuras), `figcmp.py` (figuras × posição exata no PDF), `paginas.py`; em `ferramentas/`: `figpos.py` (posição exata de cada XObject: segue o `cm` até o `Do`), `recorta.py` (recorta um trecho de página do PDF como SVG) |

**Medidas e regras do TeX encontradas nesta aula:**

- **`\justify` ≠ `\justifying`**: no ragged2e, `\justify` é o ambiente `justify` (`\trivlist\justifying\item`); usado
  como comando depois de uma caixa, põe o `\topsep` (8.97) no lugar do *after skip* da tcolorbox.
- **Colunas [c]** (`columns` sem opção: cada coluna é `minipage[c]` que começa com `\leavevmode\raggedright`; o TeX
  alinha os **centros** das caixas das colunas). Caixa de cada coluna: figura num `center` → linha vazia + topsep +
  `\lineskip` = **9.96 pt acima da figura** (embaixo nada: o `\unskip` da minipage tira o topsep); texto direto →
  caixa das letras; tcolorbox → 10.84 pt acima (calibrado nos 11 frames do VRP, que transbordam 0.52 pt). Topo do
  conjunto depois de um título em `center`: linha de base + profundidade + 9.97; primeiro num frame [t]: y = 41.41.
  Conferido: no frame 12 os centros caem exatamente em y = 123.11.
- **Encolhimento vertical** (frames [t] que não cabem): a mesma razão para todas as colas; máximos: topsep do center
  5 pt, espaço antes da lista 2.63, entre itens 2.95 (frames 38 e 54).
- **Notas de rodapé**: bloco alinhado por baixo, última linha de base em y = 238.74; régua 10.96 pt acima da 1ª linha.
- **Tabela booktabs** num `center` depois de texto ou lista: régua de cima 12.52 pt abaixo da última linha de base.
  `\cellcolor` pinta a caixa do strut da linha (9.49 acima e 4.06 abaixo da linha de base).
- PyMuPDF dá a origem de uma linha que começa com maiúscula acentuada (É, À) na altura do acento (2.73 pt acima) — já
  anotado na aula 10; aparece aqui nos frames 8 e 49.

**Diferenças conhecidas** (não corrigidas): aspas do babel engolem o espaço seguinte no PDF (`"sabor" desses`,
`"úteis" que`, `"encher" os`: o HTML mantém o espaço; mesmas quebras, espaços um pouco diferentes; frames 3, 28 e 39);
frame 38 (página 49): a lista fica até 2.4 pt abaixo do PDF (o TeX encolhe mais do que o modelo prevê; não achei a
regra); o texto do corpo do block em `\small` (frames 4 e 15) usa um deslocamento empírico de 1.67 pt.

#### Animações propostas para esta aula

Conferidas frame a frame contra o `index.html` (numeração dos frames = rodapé n/94) e as figuras. Em ordem de
prioridade (ganho didático × esforço). Quase todas as sequências de figuras têm o mesmo quadro do Ipe e servem para o
`figura_camadas.py` (+ um componente no estilo do `camadas.js` da aula 8 ou do `darwin.js` da aula 10).

1. **TSP — frames 5–10** (`tsp1`…`tsp5`) — **implementada** (`js/anim/caixeiro.js`, ver abaixo).
2. **VRP — frames 16–26** (`vrp1`, `vrp2`, `vrp4`–`vrp8`) — **implementada** (`js/anim/vrp.js`, ver abaixo).
3. **BPP dentro do VRP — frames 37–38** (`vrp4`, escala 0.5) — **implementada** (estados `v4`, `g4`, `r4` do `js/anim/vrp.js`, ver abaixo).
4. **Mochila — frames 28–29** — **implementada** (`js/anim/mochila.js`, ver abaixo).
5. **Designação — frames 68–70** — **implementada** (`js/anim/designacao.js`, ver abaixo).
6. **Bin packing 3D → camadas — frames 32–36 e 39** — **implementada** (`js/anim/paletes.js`; tabelas pelo modo `monta` do `mochila.js`; ver abaixo).
7. **Carregamento 2D — frames 41–44** — **implementada** (`js/anim/corte2d.js`, ver abaixo). Obs.: com os dados do
   frame 30 (C = 500, peso total 3745) First-Fit e First-Fit Decreasing dão as mesmas 8 mochilas (= limite inferior
   ⌈3745/500⌉): uma demo FF × FFD precisa de outra instância.
8. **Localização de facilidades — frames 51–54** — **implementada** (`js/anim/pmedianas.js`, ver abaixo).
9. **Programação da produção — frames 62–64** — **implementada** (`js/anim/sequencia.js`, ver abaixo).
10. **Planejamento da produção — frames 59–60** (`producao1` → `2`): o que passa da linha C desce para períodos
    anteriores e vira estoque (verde). Demo: arrastar a produção de cada período.
11. **Balanceamento de linhas — frames 56–57** (`SALBP`, `LineBalancingPlot`): o grafo de precedência se monta em
    ordem topológica; as tarefas ganham a cor do posto e as barras de carga sobem até a linha CT = 5.
12. **Projetos — frame 66** (`SALBP` + `project`): as barras do Gantt com recursos ilimitados se reorganizam para a
    solução com 2 pessoas.
13. **Escalas de trabalho — frames 73–76** (`r1`…`r4`): a linha da Enf. 1 é preenchida dia a dia e cada violação
    (r2: dois turnos no dia; r3: máximo de noturnos; r4: turnos consecutivos) pisca em vermelho com um contador.
14. **Timetabling — frames 79–93** (`timetabling1`…`10`; 79–80 e 85–86 e 89–92 repetem a figura): as tabelas (turmas,
    disciplinas, professores) entram em sequência; as tuplas voam para a grade; conflitos (88, 89) piscam em vermelho;
    no 93 os blocos se reagrupam em PM04.
15. Menor prioridade: **capa** (`capa`, icosaedro com o ciclo hamiltoniano — o jogo icosiano de Hamilton: traçar o
    ciclo), **TSP aplicações (12–14)** (caminhão na rota; a furadeira da placa eletrico1 → eletrico2; zoom na Mona
    Lisa), **frame 72** (`tipos_restricoes`: a árvore pesadas/leves brota). A `CLP.png` (46–48) virou um contêiner 3D
    (`js/anim/conteiner.js`, ver abaixo). Sem animação: os frames só de definição.

**Erros encontrados nas figuras** (estão no PDF também; não corrigidos): `producao1`/`producao2` têm o rótulo **D₅
duas vezes** (o último deveria ser D₆); `SALBP` × `LineBalancingPlot` têm tempos diferentes (F = 5 / H = 2 no primeiro,
F = 4 / H = 1 no segundo); `arvore_produto` tem o nó **4 duas vezes**.


#### Componente desta aula — `js/anim/caixeiro.js` (TSP, frames 5–10)

Como o PMX da aula 10: `span.anim.cx` com a `<img>` do PDF invisível (reserva o espaço; o `slides.js` continua achando a
`img`) e o SVG por cima, no quadro do Ipe (156.4 × 96.4; pontos, arestas `#00008b` 0.4 e setas de 3 × 2 copiados do
PDF com `figura_geometria.py`). Conferido contra a versão sem animação: a figura cai no mesmo lugar.

| `data-anim` | Frames | O que faz |
|---|---|---|
| `caixeiro` (estados `vazio`, `pts`, `t2`, `t3`, `t2ok`, `t3x`, `t4`, `t5`) | 5–10 | 5: os 7 pontos brotam da esquerda para a direita. 6: uma ficha dourada sai de A (onda azul), cada aresta cresce atrás dela, a seta brota no fim e o contador "comprimento" soma (grade do Ipe = 4 pt: **74,8**); volta a A com outra onda. 7 (`data-from=t2`): a rota some, 5 rotas sorteadas (semente fixa) aparecem uma atrás da outra com o comprimento e a ficha traça a do PDF (**102,2**); **painel** à direita (`data-painel="comb"`): n pontos com − / + (4 a 60), (n−1)!/2 rotas e o tempo para testar todas a 1 bilhão por segundo (7 → 360, menos de 1 ms; 20 → 6,1 × 10¹⁶, ~2 anos; ...). 8: as duas rotas traçadas ao mesmo tempo (a menor termina antes); passo 2: a da direita fica verde, pulsa e ganha "✓ a menor das 360 rotas" (força bruta nas 360), a da esquerda fica vermelha com "✗ 37% mais longa". 9: a ficha percorre a rota, o ponto esquecido treme, ganha um anel vermelho e "fora da rota". 10: cada sub-rota é traçada pela ficha, se pinta (vermelho 10%) e ganha o rótulo "sub-rota k"; no fim as duas piscam |

- Os acréscimos (contador, ✓/✗, anel, sub-rotas, painel) **ficam no estado final** (voltar, pular e imprimir os
  mostram); o resto é idêntico ao PDF.
- **Interação**: os pontos podem ser arrastados em qualquer um dos 6 frames (a posição é compartilhada; todas as
  figuras, comprimentos, % e o "✓ a menor das 360" são recalculados na hora). O botão "↺ pontos originais" aparece no
  canto da figura quando algo foi movido (no frame 8, só na figura da direita). Os pontos e os botões do painel são
  `data-interactive` / `button`: clicar neles não avança o slide. Enquanto a figura anima, o arraste fica desligado.
- Medidas: rota do PDF `tsp2` = 74,8 é a ótima das 360; `tsp3` = 102,2; a pior = 154,0.


#### Componente desta aula — `js/anim/vrp.js` (VRP, frames 16–26; dados `dados/vrp.js`)

Figuras em camadas: `figura_camadas.py vrp ../html/js/anim/dados/vrp.js vrp1.pdf vrp2.pdf vrp4.pdf … vrp8.pdf` (rodar
em `img/`; mesmo quadro 312.4 × 268.4; `vrp3` não é usado nos slides). Os textos das figuras são em **Iwona** (fonte do
Ipe): `fonts/iwona-regular.otf` (copiada do MiKTeX, `fonts/opentype/nowacki/iwona`), `@font-face "Iwona"` no CSS e
entrada `'Iwona'` em `FONTS` do `figura_camadas.py`. Os grupos de itens (caminhões, caixas, setas, rotas) ficam em
`G` e `E` no topo do arquivo; itens com a mesma geometria em figuras vizinhas (ex.: caixa de demanda com borda
0.4 → 0.8) trocam sem animar. `span.anim.vr` como o `.cx`: a `<img>` do PDF invisível e o SVG por cima. Conferido
contra a versão sem animação: só diferenças de suavização (textos com `text-rendering: geometricPrecision`).

| Estado (`data-state`) | Frame | O que faz |
|---|---|---|
| `v1` (de `vazio`) | 16 | depósito brota com uma onda; C1, C2, C3 brotam; o depósito pulsa de novo |
| `v2` | 17 | um caminhão (clone do caminhão do PDF, vira na direção da rota e nunca fica de cabeça para baixo) sai do depósito e percorre D → C1 → C2 → C3 → D; a rota se traça atrás dele, a seta brota na chegada, cada cliente pisca em verde |
| `v4` | 18 | a rota some; as caixas de demanda brotam uma a uma; o caminhão entra pela direita e a caixa "Cap. (10un)" brota |
| `v5` | 19 | o caminhão vai até o depósito; **dois caminhões saem juntos** (D → C1 → C2 → D e D → C3 → D), com a ocupação no baú (0% → 50% → 80%; 0% → 100%) e a caixa do cliente pulsando na coleta; no fim os caminhões do PDF (80% / 100%) brotam e "Ocupação do veículo" aparece |
| `v5obj` | 20 | painel à direita: "veículos" conta 1, 2 (cada caminhão pulsa) e cada trecho de rota acende em azul enquanto a "distância total" soma (grade de 16 pt: 32,4) |
| `v5cap` | 21 | um caminhão "fantasma" tenta atender todos: 50%, 80%, e vai a C3 por um tracejado vermelho provisório → 180%, treme, "18 un > 10 un"; no painel: "✓ 8 un e 10 un ≤ 10 un" e "✗ um veículo só: 18 un > 10 un" |
| `v6` | 22 | o caminhão de 80% se ajeita (8 pt), as caixas crescem a partir das antigas, "Dem." desliza para o novo lugar, TS e JT entram palavra por palavra, depois a legenda |
| `v6tw` | 23 | **relógio**: os dois caminhões saem às 08:00 e andam conforme o horário (4 pt de rota = 1 min; tempo de serviço parado no cliente; os caminhões do PDF ficam apagados); cada cliente é marcado na chegada (anel e horário em verde ✓ / vermelho ✗ com "antes de" / "depois de"); 08:00 → tudo ✓; depois **08:45 → C2 às 09:57 ✗ (depois de 09:43)**. Painel com o horário de saída: **− / +** (15 min, 06:30–10:00) recalcula na hora, **▶ simular** anima de novo (execução própria, cancelada ao sair do frame). Quem chega fora da janela não é atendido (sem tempo de serviço) |
| `v7` | 24 | legenda e caminhões das rotas saem; os dois tipos de caminhão entram pela direita com as caixas; a seta da nota se traça e o texto entra palavra por palavra |
| `v7cost` | 25 | cada tipo pulsa e ganha o custo por unidade de capacidade (R$ 2,00 / R$ 1,75 por un) |
| `v8` | 26 | as rotas dos dois caminhões saem; o caminhão grande vai até o depósito e faz D → C1 → C2 → C3 → D sozinho (25% → 40% → 90%), traçando C2 → C3 e C3 → D; o caminhão de 90% do PDF brota; comparação: "2 pequenos: R$ 20 + R$ 20 = R$ 40" × "1 grande: R$ 35 ✓" |

| `v4` (de `vazio`) | 37 | (BPP dentro do VRP, mesma figura na escala 0.5) depósito e clientes brotam, as caixas de demanda uma a uma, o caminhão entra pela direita com "Cap. (10un)"; demandas e capacidade pulsam juntas |
| `v4`, `g4`, `r4` | 38 | frame com **`data-steps="3"`** (a `<img>` perdeu o `data-only="1"`, senão o espaço da figura sumia nos passos 2–3). Passo 1 = PDF. Passo 2 (**agrupar = BPP**): à direita da figura (fora dela, x 350–452) dois veículos de capacidade 10 (10 unidades de desenho por un); cada demanda pulsa e voa da caixa para dentro do veículo, **First-Fit** na ordem C1, C2, C3: C1 e C2 no veículo 1 (80%); C3 tenta o veículo 1, fica vermelho e treme com "18 > 10 ✗" e vai para o veículo 2 (100%); cada cliente ganha um anel com a cor do grupo (azul / laranja). Passo 3 (**rota de cada grupo**): dois caminhões saem juntos e traçam as rotas do `vrp5` (itens 8, 24, 25, 28–34 mostrados sobre o `vrp4`: `EXTRA_IDS`), depois os caminhões de 80% / 100% do `vrp5` brotam. O item da lista da parte em andamento fica azul (`li.vr-on`) |

- Os acréscimos (painéis, horários, custos) **ficam no estado final** (voltar/imprimir mostram); o painel de um
  frame sai em fade no início da animação do seguinte. O horário de saída do frame 23 é guardado (`tw.dep`).
- Os dados de horário são **inventados** para o exemplo (o PDF só dá as janelas e os tempos de serviço): 4 pt de rota
  = 1 minuto (D → C1 ≈ 21 min, C1 → C2 ≈ 41 min, D → C3 ≈ 21 min).


#### Componente desta aula — `js/anim/mochila.js` (mochila, frames 28–29)

Trabalha sobre a **própria tabela do slide** (`div.tab`; nº de colunas lido do `repeat(N, …)` do estilo; coluna j = células j, N + j, 2N + j …). O `span.anim.mo` é o
**primeiro filho do `div.center` da tabela**, com `position: absolute` (tamanho zero): fora do fluxo, sem virar
primeiro/último filho do `.fc` (há regras de CSS e do `shrinkToFit` que olham `.fc > ol.enum:first-child` e o último
filho do `.fc`). Conferido: o passo 1 do frame 29 é idêntico ao da versão sem animação.

| `data-fig` / estados | Frame | O que faz |
|---|---|---|
| `monta` (`t0` … `th` no passo 6, `tv` no 7; `tc` de `vazio` nos frames 36 e 39: a tabela entra coluna a coluna na chegada) | 28, 36, 39 | passo 6: a tabela entra coluna a coluna (da esquerda para a direita, descendo 4 pt); passo 7: valores e pesos aparecem coluna a coluna |
| `demo` (`data-from="plain"`, estados `s1`, `s2`, `demo`) | 29 | frame com **`data-steps="3"`**; a resposta "Capacidade: 130, Utilidade: 50" passou de `data-only="2"` para `"2-"` (fica no passo 3; nada se mexe). Passo 1: as colunas da solução do slide (H₂O, Canivete, PS4) acendem uma a uma (o estado final é o fundo `#bdd4e6` do PDF). Passo 2: elas piscam com a resposta. **Passo 3 (novo)**: a lista some (`visibility`, o espaço fica) e no lugar dela (posição medida da `ol`) entra a mochila: barra de peso com a marca C = 130 (a escala cresce se passar), peso, valor e um aviso; parte da solução do slide (130 / 50), tira H₂O, põe Carne e Arroz → **110 / 87, "✓ ótimo: a melhor das 2⁸ = 256 combinações"** (força bruta). As colunas da tabela ficam com a cor do item. **Interação**: clicar numa coluna põe/tira o item (passou da capacidade: barra vermelha e "✗ excede a capacidade em X"); botões "solução do slide", "guloso (valor/peso)" (põe por ordem de valor/peso, mostra quem não cabe — aqui chega ao ótimo, 87), "ótimo", "limpar". A seleção é guardada (voltar ao passo 3 mostra a última) |

#### Componente desta aula — `js/anim/designacao.js` (designação, frames 68–70)

`span.anim.al` em volta da `<img>`; a figura do PDF **fica visível** e o SVG por cima (quadro 240.8 × 244.8; o
`alocacao3` tem 241.77 por causa do círculo na borda, mesma origem). Os soldados são imagens raster no PDF:
`img/soldado.png` foi extraído do `alocacao1.pdf` (xref 238, 512 × 512, cinza + alfa). Quando os soldados se mexem, a
`<img>` some e o SVG mostra `img/alocacao1.svg` (grade, números, soldados da esquerda) ou `alocacao2.svg` como fundo +
os soldados designados + os círculos (centro do número: 91.45 + 48·tarefa, 57.33 + 48·soldado; r = 5.66, `#8b0000`).
Aptidões: [3 2 3 7; 4 3 3 5; 1 7 3 3; 3 5 1 3]; designação do slide = (AT2, AT1, AT3, AT4), soma 12.

| Estado | Frame | O que faz |
|---|---|---|
| `a1` (de `vazio`) | 68 | cada soldado pulsa e uma faixa azul varre a sua linha ("consegue executar as 4 tarefas"); estado final = PDF |
| `a2` | 69 | uma cópia de cada soldado voa (em arco) até a tarefa designada e o número da célula pulsa; estado final = PDF |
| `a3` | 70, passo 1 | frame com **`data-steps="2"`**. Os círculos vermelhos brotam um a um e, à direita da figura, a soma se monta: "2 + 4 + 3 + 3 = 12" (fica no estado final) |
| `opt` | 70, passo 2 (novo) | **busca local por trocas**: "trocar as tarefas de dois soldados melhora a soma?" → a **melhor troca** (soldados 1 e 4) leva a **19**; aí nenhuma troca de dois soldados melhora: **"ótimo local"** (em vermelho); "…mas a melhor das 24 designações soma 20" → três soldados mudam juntos → **20 ✓** (AT4, AT3, AT2, AT1). Obs.: com *primeira melhora* (trocas na ordem (1,2), (1,3), …) a busca chega a 20 (12 → 17 → 19 → 20); com *melhor melhora* para em 19 — gancho para ótimos locais. **Interação**: clicar em dois soldados troca as tarefas deles (moldura azul no primeiro); botões "designação do slide", "melhor troca" (uma troca por clique; avisa o ótimo local), "ótimo". A designação é guardada |

#### Componente desta aula — `js/anim/paletes.js` (carregamento de paletes → BPP, frames 32–35; dados `dados/bpp.js`)

Uma cena por figura (quadros diferentes): `dados/bpp.js` é a concatenação de quatro saídas do `figura_camadas.py`
(`bpp1` … `bpp4`, cada uma com um só estado). O `h_max` do BPP4 é **Iwona itálica**: `fonts/iwona-italic.otf`
(`@font-face` com `font-style: italic`) e o `figura_camadas.py` passou a marcar `st: italic` também para a Iwona.
`span.anim.pl` como o `.vr` (a `<img>` invisível, o SVG por cima). As `<img>` perderam o `data-only="1"` (sem efeito
em frames de 1 passo; no 35, com 2 passos, a figura sumiria). Conferido contra a versão sem animação: só suavização.

| Cena / estados | Frame | O que faz |
|---|---|---|
| `bpp1` / `b1` | 32 | o palete sobe; as caixas caem nele linha por linha, de baixo para cima e da esquerda para a direita; a legenda (20 / 10) brota |
| `bpp2` / `b2` | 33 | a caixa da esquerda brota e cópias dela voam (em arco) para o padrão de carregamento, girando 90° nas peças verticais; o título entra palavra por palavra |
| `bpp3` / `b3` | 34 | o eixo h cresce para cima e a base para a direita; cada caixa cresce do chão e a tracejada leva a sua altura até o eixo |
| `bpp4` / `b4`, `b4p` | 35 | frame com **`data-steps="2"`**. Passo 1: cada camada se monta caixa a caixa (com o rótulo), o palete sobe e a régua h_max cresce. **Passo 2 (novo)**: cópias das camadas (encolhidas a 0.8 na largura, a largura do palete) voam para o palete, com a altura desenhada (laranja 16, vermelha 12, azul 8; h_max = 72 = do topo do palete à ponta da seta): laranja, laranja, vermelha, vermelha, azul; a laranja seguinte passa da tracejada de h_max, fica vermelha, treme, "não cabe" e volta; a azul fecha exatamente em h_max ("cheio"). A régua é redesenhada por cima da pilha. No canto livre de cima: "cada camada = um item (tamanho = altura) / cada palete = uma mochila (capacidade = h_max) / → é o bin packing problem (BPP)!". Os números 20 / 10 / 50 da figura não são usados (as alturas são as do desenho) |

#### Componente desta aula — `js/anim/corte2d.js` (carregamento 2D, frames 41–44; dados `dados/bp2d.js`)

`figura_camadas.py bp2d … bin_packing1.pdf bin_packing2.pdf` (mesmo quadro 140.4 × 100.4). Peças = itens com o mesmo
retângulo (contorno e preenchimento são desenhos separados no Ipe); cada peça que sai do lado direito (só no
`bin_packing1`) é casada com uma que entra no retângulo maior (só no `bin_packing2`) pela cor e pelo tamanho
(**arredondado**: o Ipe grava 20.000000000000004 × 8 e a peça ficava sem par), na ordem de cima para baixo. As 11 que
estão nas duas figuras no mesmo lugar são as que ficam de fora. Área ocupada: 3360 / 3840 (48 × 80) = 87,5%.
`span.anim.pl` (a `<img>` invisível, o SVG por cima).

| Estado | Frame | O que faz |
|---|---|---|
| `c1` (de `vazio`) | 41 | o retângulo maior brota; as peças brotam grupo a grupo (por cor, de cima para baixo) |
| `c2` (de `c1`) | 42 | a barra azul voa girando 90° para a coluna da direita do retângulo; depois as outras peças, da maior para a menor (laranja, vermelhas, azuis-claras, verdes), com voos sobrepostos (uma a cada 180 ms); o contador "área ocupada" sobe até 87,5%; as que ficaram de fora piscam e aparece "11 peças ficaram de fora" (fica no estado final) |
| `c2` (sem `data-from`) | 43, 44 | mesma figura: o contador continua, sem animação |

#### Componente desta aula — `js/anim/pmedianas.js` (p-medianas, frames 51–54; dados `dados/pmed.js`)

`figura_camadas.py pmed … p_medianas1.pdf p_medianas2.pdf p_medianas3.pdf` (mesmo quadro 232.4 × 136.4): 29 pontos
(cada × são dois itens, 0–57), centros 87–89 (quadrados 8 × 8), capacidades 90–97, demandas escritas 98–106 (só 3),
linhas de atribuição do `p_medianas3` 58–86 (**pontilhadas `1 3`**: o `mk` precisa aplicar o `da` dos dados). A
atribuição do PDF **não** é a do centro mais próximo (o ponto em (80, 48) vai ao centro de baixo): soma 307,0 (grade
de 4 pt); centro mais próximo: 288,3; localiza ↔ aloca: 277,3 → 275,6 (para em 2 rodadas). Demandas e capacidades
não entram na conta (a figura só dá 3 demandas). `span.anim.pl`.

| Estado | Frame | O que faz |
|---|---|---|
| `m1` (de `vazio`) | 51 | os 29 pontos brotam em ordem embaralhada (semente fixa); para os 3 com demanda escrita, o ponto pulsa e "d = …" entra |
| `m2` | 52 | as demandas saem; cada centro cai do alto (onda ao pousar) e a capacidade entra |
| `m2`, `demo` | 53 | frame com **`data-steps="2"`**. Passo 2: as linhas (pontilhadas, como no PDF) crescem de cada centro até os pontos mais próximos, com a "distância total" somando (288,3); "o slide seguinte soma 307,0 — dá para mover os centros?"; **localiza ↔ aloca** (Cooper): cada centro desliza até a mediana geométrica (Weiszfeld, 100 iterações) do seu grupo, depois os pontos são reatribuídos ("rodada k: antes → depois, n pontos mudam de centro"), até nenhum centro se mexer (275,6). **Interação**: arrastar os centros (atribuição e total na hora); botões "localiza ↔ aloca" e "posições do slide". Painel à direita da figura (fora do quadro). As posições são guardadas; entrando direto no passo 2 (ou voltando), os centros já estão onde a heurística para |
| `m3` (de `m2`) | 54 | as capacidades saem; de cada centro, as linhas de atribuição do PDF crescem até os seus pontos (um centro por vez); estado final = PDF |

#### Componente desta aula — `js/anim/sequencia.js` (programação da produção, frames 62–64; dados `dados/seq.js`)

`dados/seq.js` = `figura_camadas.py seq … seq1 seq2 seq3` (mesmo quadro 132.75 × 96.49) + `arv … arvore_produto`
(concatenados). Gantt: t = 0 em x = 17.55, 16 unidades por período; faixas M1 / M2 / M3 em y = 26.59 / 42.59 / 58.59.
Árvore: 0 → (1, 2), 1 → (3, 4), 2 → (4) (o "4" repetido é da figura); o seq3 respeita as precedências (folhas em
0–2; 1 e 2 em 2–4; 0 em 4–6). `span.anim.pl`; `data-fig="gantt"` ou `"arvore"`.

| Estado | Frame | O que faz |
|---|---|---|
| `s1` (gantt, de `vazio`) | 62 | eixos crescem (setas, marcas, rótulos); P1, P2, P3 crescem em série na M3, cada rótulo entra no fim da barra; marca vermelha tracejada "término: 6" (fica) |
| `s2` (gantt, de `s1`) | 63 | P2 (M3, 2–4) e P3 (M3, 4–6) deslizam em arco para M2 e M1 em 0–2; a marca do término recua de 6 para 2 |
| `t1`, `t2` (árvore, de `vazio`) | 64 | passo 1: a árvore se monta da raiz para baixo (aresta revelada do pai ao filho, seta e nó brotam). Passo 2: cada nó ganha um disco com a **cor da sua barra** no seq3 (alfa 0.45, pulso) quando a tarefa termina — de baixo para cima (fica no estado final) |
| `vazio`, `g3` (gantt, sem `data-from`) | 64 | o seq3 está num `span data-on="2"`; no passo 2 um cursor de tempo ("t = …") varre 0 → 6 (650 ms por período) e cada barra cresce na sua hora; "P0 espera P1 e P2" aparece na M1 entre 2 e 4. As duas instâncias (árvore e Gantt) recebem o passo juntas e usam a mesma tabela `SCHED` e o mesmo relógio, por isso ficam sincronizadas |

#### Componente desta aula — `js/anim/conteiner.js` (contêiner 3D no lugar de `img/CLP.png`, frames 46–48)

Pedido do professor: trocar a imagem do carregamento de contêiner por um contêiner em 3D. `span.anim.ct` em volta da
`<img>` da CLP.png (invisível, reserva o espaço 2:1) com um `<canvas>` por cima (resolução 3× o tamanho CSS). Sem
biblioteca (funciona offline): perspectiva própria, faces sombreadas por uma luz fixa, **ordem de pintura por
ordenação topológica** (caixas alinhadas aos eixos e sem sobreposição: num eixo que separa duas caixas, a que está
do lado oposto ao da câmera vem antes; ciclo → a mais distante), piso / lateral do fundo / parede do fim como
caixas finas na mesma ordenação, arestas do contêiner por cima.

- **Instância e carregamento** (calculados ao carregar a página, determinísticos): contêiner 12 × 4 × 4; caixas com
  lados em {1, 1.5, 2, 2.5} e cores de uma paleta parecida com a da imagem, sorteadas até 95% do volume (37 caixas,
  **semente 1195769**, escolhida entre 400 por dar bom resultado). Heurística de **pontos extremos**: caixas por volume
  decrescente, cada uma no ponto extremo de menor (x, z, y) (enche "em paredes" da boca para o fundo), 6 orientações,
  apoio ≥ 70% da base, pontos extremos também projetados para baixo. Resultado: **34 caixas, 93% do volume, 3 não
  cabem** (ficam no chão, à direita, como na imagem original). Conferido: nenhuma sobreposição, tudo dentro.
  (Com volume total > 100% ou caixas menores a heurística deixava 15–30 caixas de fora.)
- Estados: `vazio`, `cheio`. Frame 46 (`data-from="vazio"`, `data-info`): as caixas entram uma a uma na ordem do
  carregamento (descem 1.6 unidades e aparecem; 75 ms entre caixas) com o contador "caixas carregadas: n de 37 ·
  volume ocupado: x%" acima da figura; no fim as 3 que não couberam aparecem fora e "· 3 não couberam". Frames 47–48:
  `cheio`, sem contador (figura menor, ao lado do vrp7).
- **Interação**: arrastar gira a câmera (guinada e inclinação 0.05–1.45 rad); duplo clique volta à vista inicial
  (guinada −2.42, inclinação 0.42: boca do contêiner à esquerda, comprimento para a direita, como na imagem).
  O canvas é `data-interactive` (clicar nele não avança). Para testar outras vistas: `index.html?ctv=guinada,inclinação#46`.
- A escala da projeção é fixada na vista inicial (todas as caixas + contêiner cabem com 4% de margem) e não muda ao girar.

### Aula 3 (Métodos de Resolução) — conversão e ajustes do motor

Convertida com o motor da aula 2 (71 frames / 86 páginas, 43 figuras + 1 recorte do PDF; **ainda sem animações**:
`js/anim/` só tem o `core.js`; os componentes e `dados/` da aula 2 foram apagados desta pasta, e as `<script>` deles
tiradas do `index.html`). `.tex` e PDF da pasta com a mesma data (verificação direto com eles). Reconverter:
`python ferramentas/tex2html.py "../3 - Metodos de Resolução.tex" . --forcar` e depois
`python ferramentas/ajustes_aula3.py index.html` (rodar **uma vez** por conversão: os `<style>` da capa e das
referências entram de novo a cada execução). Verificação final (linhas de base de todas as páginas contra o PDF, por
texto): **77 de 86 páginas a ≤ 0.5 pt e 84 a ≤ 1 pt**, **mesmas quebras de linha em todas**, todas as figuras a
≤ 0.5 pt. As duas acima de 1 pt: o sumário (artefato da medição: o marcador vira item do flex `.toc-item`; conferido na
sobreposição, está igual) e a p25 (1.06 pt, ver "Diferenças conhecidas").
Melhorias feitas **só na cópia desta aula** (o motor desta pasta é o mais completo para converter as próximas):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | **`alignat`/`alignat*`** `{n}` → `alignedat` do KaTeX (classe `eq alignat`; linhas `\\[0.165pt]`: o amsmath usa `\baselineskip + \jot` = 16.54 pt, o KaTeX 16.36); **`\textbf{}` dentro de fórmula** → `\textsf{\textbf{}}` (é fonte de texto: cmssbx10, sans negrito; o KaTeX punha o negrito serifado); **`figure` só com `\includegraphics`** (sem `\centerline`) → `div.center` com `p.imgs` (o `figure` do Beamer é um `center`: texto seguinte a 22.5 pt do fim da figura, não a 36); **`\section*`** não entra no sumário (References); título de block com **`\begin{center}..\end{center}`** também vira `tc` (mesma regra do `{\center ..}`: "Modelagem" 15.62, "Heurística" 14.79) |
| `js/slides.js` | **`alignatSpacing`**: a `alignat` não é tratada como uma fórmula alta (o KaTeX centra o bloco no eixo); a 1ª linha de base fica a `--al-a` pt do início e a última a `--al-b` pt do fim (css); **tabela num `center` depois de parágrafo**: o topo depende da profundidade da última linha (`\lineskip`; css supõe 1.39 pt: frame 17 "(…)" 2.73, frame 31 "ç" 1.85); **`shrinkToFit`**: cola dentro de caixa (`.tcb`, `.block-body`) não encolhe (a caixa já está pronta: no frame 16 o JS encolhia o espaço da `alignat` dentro da tcolorbox); frame **`overfull`** (classe, ver abaixo): encolhe cada cola até o máximo; **hifenização**: só a 1ª palavra depois de um espaço (o TeX pula a pontuação antes dela, a palavra acaba na 1ª não-letra e o resto até o próximo espaço não é hifenizado: "mundo...so-mente" não existe; isso fazia o frame 7 ter 4 linhas em vez de 5) |
| `css/beamer.css` | seção "aula 3" no fim: `\frametitle{\textbf{}}` no LM Sans negrito; linha de base do título de block `tc` (+0.8 pt, ver abaixo); fim do corpo do block +0.28 pt; `algorithm` no topo de frame `[t]` com subtítulo, sem `\label`, e texto depois do float; frames `[t]` com subtítulo; `\centerline` + texto / + tcolorbox; `figure` + tcolorbox; block `tc` no topo de frame `[t]` só com título; `alignat`; tcolorbox depois de tabela; `.block.b-gap` |
| `ferramentas/ajustes_aula3.py` | edições à mão do `index.html`: matriz `blockarray` do frame 21 (o KaTeX não tem `blockarray`) → **recorte vetorial do PDF** `img/matriz_d.svg` (`ferramentas/recorta.py`, página 22, x 163–294, y 84–152); **frame de Referências** (`\frame[allowframebreaks]{… \bibliography}`; o conversor só lê `\begin{frame}`) escrito à mão a partir do `.bbl` (`\footnotesize`, 2ª linha com recuo de 10.91 pt, 1ª linha comprimida para 403.7 pt); capa (mesmas medidas da aula 2 + o espaço no início de `\title{ Metaheuristicas…}`, que o TeX mantém: o título centrado anda 2.39 pt); frame 19 com `{\large …}` e `\centering` na tcolorbox (o conversor ignora os dois); classe `overfull` no frame 16; `sub-acc` no frame 37; deslocamentos verticais medidos de 8 frames `[c]` (ver abaixo) |
| `ferramentas/verificacao/sem_node/medir_tl.js` | mede também as linhas da bibliografia (`.bib-item > div`) |

**Medidas e regras do TeX encontradas nesta aula:**

- **Frame `[t]` com subtítulo**: 1ª linha de base em **53.96** e `\centerline` no topo com a figura em 41.41 (o css
  punha 0.67 pt abaixo); um `figure`/`center` no topo já caía certo. Subtítulo com maiúscula acentuada ("Árvore de
  métodos"): o TeX desce a caixa do título (~0.7 pt) e o conteúdo fica onde o css genérico põe (classe `sub-acc`).
- **Título de block centrado** (`{\center T}` ou `\begin{center}T\end{center}`): linha de base sempre **11.30 pt** abaixo
  do topo da barra; barra = 11.30 + profundidade do título (mín. 1.5) + 1.99; 1ª linha do corpo 12.06 pt abaixo da
  barra. O `slides.js` já calculava a barra certa, mas no Chrome a linha de base ficava 0.80 pt alta (`padding-top`).
  Fim do corpo = última linha de base + profundidade + 3.78 (0.28 a mais que na aula 10).
- **`algorithm` [H]** no topo de frame `[t]` com subtítulo: régua de cima em 53.36; sem `\label`, 1ª linha 0.54 pt mais
  alta que com (a diferença do `\label` aqui é 5.97 pt, não 5.37); texto depois do float: linha de base **25.71 pt**
  abaixo da régua de baixo (`\intextsep` + `\baselineskip`).
- **`\centerline` + texto**: linha de base 13.58 pt abaixo do fim da figura; **`\centerline` + tcolorbox**: topo da caixa
  10.77 pt abaixo (o css dava 6.7); **`figure{\centerline}` + tcolorbox**: 15.35 pt.
- **`alignat*`** (amsmath) abrindo parágrafo dentro de tcolorbox: 1ª linha de base **28.06 pt** abaixo do topo interno;
  última linha de base 4.15 pt acima do fim interno; linhas a 16.54 pt. Fora de caixa, depois de um `cases` (frame 18):
  62.1 pt abaixo da linha de base anterior.
- **Tabela booktabs depois de parágrafo**: `\lineskip` → o topo depende da profundidade da última linha (acima).
  **tcolorbox depois da tabela**: 4.65 pt.
- **Frame overfull** (frame 16: `alignat` numa caixa + lista de 4 itens que não cabem): o TeX encolhe todas as colas
  ao máximo (entre itens 1.95 pt, antes da lista 1.6 pt) e ainda transborda (última linha de base em 234.7 com "(" →
  237.4). O modelo do `shrinkToFit` (fim em 239, capacidades 2.95/2.63 da aula 2) encolhia só metade. Isso também
  explica a "diferença conhecida" do frame 38 da aula 2 (o TeX encolhe mais do que o modelo prevê): vale testar a classe
  `overfull` lá.
- **Frames `[c]`**: o TeX centra a caixa real das letras (altura da 1ª linha, profundidade da última); o css (caixas
  de linha de 13.55 pt + calibrações) erra até ~2 pt conforme o conteúdo. Nesta aula, deslocamentos medidos
  (`transform: translateY` no `.fc`, `ajustes_aula3.py`): frames 3 (+1.17), 10 (+1.15), 23 (+0.80), 28 (+1.04),
  33 (+1.22), 56 (−1.67), 59 (+1.02), 61 (+1.46, e 11.96 pt entre os dois blocks: `b-gap`). Uma regra geral (centrar
  pela caixa das letras no JS) resolveria esses casos de uma vez.
- `\large` dentro de tcolorbox: a altura da 1ª linha (que define a 1ª linha de base) usa o tamanho do `\large`.

**Diferenças conhecidas** (não corrigidas): frame 22 (p25): o texto depois das três fórmulas com `\left[…\right]` fica
~1 pt acima e as fórmulas seguintes ~0.8 pt acima (os colchetes do TeX são mais fundos que os do KaTeX, e o frame
transborda: o encolhimento compensa qualquer ajuste de margem); frames 29 e 30 (p37/38, p42): até 0.73 pt; lista do
frame 70 (Atividade): até 0.82 pt no último item.

#### Animações propostas para esta aula

Em ordem de prioridade (ganho didático × esforço). As sequências de figuras do Ipe têm o mesmo quadro e servem para
o `figura_camadas.py` (+ componente no estilo do `vrp.js`/`sequencia.js` da aula 2).

1. **Branch and Bound — frames 42–55** (`bb1`…`bb14`) — **implementada** (`js/anim/bnb.js`, ver abaixo).
2. **Explosão combinatória — frames 29 e 31** — **implementada** (`js/anim/forcabruta.js`, ver abaixo).
3. **Espaço de busca — frames 25–27 e 33–36** — **implementada** (`js/anim/espaco.js`, ver abaixo).
4. **TSP com 4 pontos e a matriz D — frame 21** — **implementada** (`js/anim/matrizd.js`, ver abaixo).
5. **2-OPT — frame 64** — **implementada** (`js/anim/doisopt3.js`, ver abaixo).
6. **Busca local executável — frame 67** — **implementada** (`js/anim/buscaopt.js`, ver abaixo).
7. **Processo de decisão — frames 4–9** — **implementada** (`js/anim/decisao.js`, dados `dados/dec.js`, colocado pelo
   `ajustes_aula3.py`). 4: caixas brotam, setas se traçam, setas de retomar entram; 5–8: ficha dourada pela seta até a
   etapa seguinte, a anterior apaga e a nova acende com pulso ("Sol." pulsa no 8); 9: Implementar apaga e três fichas
   percorrem as setas de retomar, o pontilhado fica azul atrás delas (máscara). Estado final = PDF. No Ipe o
   preenchimento cinza das caixas fica **por cima** do nome da etapa (texto acinzentado): o componente põe os nomes no
   início do grupo; `textLength` com a largura do PDF (kerning "Fo").
8. **Árvore de métodos — frames 37–38, 41, 58, 60, 62–63, 65, 69** — **implementada** (`js/anim/arvoremr.js`, dados
   `dados/mr.js` de `figura_camadas.py mr … metodos_resolucao1…8`; colocado pelo `ajustes_aula3.py`, cada frame com
   `data-from` = figura anterior da árvore, mesmo com outros frames no meio). As 8 figuras só diferem nas caixas de
   destaque (itens 0–11). 37: a árvore cresce nível a nível (aresta traçada do pai, ponta brota, rótulo palavra a
   palavra); nos outros, o destaque anterior encolhe e some, o caminho da raiz até cada nó novo acende em azul (cópias
   das arestas) e o destaque se abre da esquerda para a direita; o azul apaga (estado final = PDF). O frame 62 repete
   a figura do 60: estado-apelido `metodos_resolucao5p` (o core não anima de um estado para ele mesmo) e o destaque pulsa.

**Correções de conteúdo (pedidas pelo professor), frames 30 e 31** (no `ajustes_aula3.py`; o `.tex`/PDF continuam com
os valores antigos): todos os tempos seguem o mesmo modelo (10⁹ somas/s, n somas por rota = n!/10⁹ s), o mesmo do
painel do frame 31. Frame 30: 10⁹/20 = **50 milhões** de rotas/s (era 53), 19! = **1,22**×10¹⁷ (era 1,2) e
1,22×10¹⁷ / 50 milhões = **77 anos** (era 73). Frame 31 (tabela): 10 → **0.004s** (era 0.003s), 15 → **22 min**
(era 20), 20 → **77 anos** (era 73), 25 → **492 milhões de anos** (491,5; era 470); as barras do `forcabruta.js` usam os
valores novos.

**Links (`\href`)**: no PDF não são sublinhados; css `.fc a { color: inherit; text-decoration: none }` (sublinhado só
ao passar o mouse) — frame 56.
9. **Modelo da mochila — frames 17–18** — **implementada** (`js/anim/mochila3.js`, adaptado do modo `demo` do
   `mochila.js` da aula 2, estilos `.mo-*`; colocado pelo `ajustes_aula3.py`). Cada frame ganha um **passo 2** (o
   passo 1 é o PDF: o 17 é o enunciado do exercício). A seleção de itens é compartilhada entre os dois frames.
   - 17 (`data-fig="tab"`, `span.anim.mo3` de tamanho zero no center da tabela): abaixo da tabela, a mochila (barra
     de peso com C = 150); entrada: o **guloso** (maior valor/peso: Carne, PS4, Arroz, Canivete, Aveia; Ipod,
     Abobrinha e H₂O não cabem) chega a valor 95 / peso 145, que é o **ótimo** (força bruta nas 256 combinações).
     Clicar numa coluna põe/tira o item; botões "guloso (valor/peso)", "ótimo", "limpar".
   - 18 (`data-fig="modelo"`, span absoluto no fim do `.fc`, `top:136pt`): o vetor x (8 botões 0/1, na cor do item),
     a função objetivo somada e a restrição conferida ("… = 145 ≤ 150 ✓ cabe (solução factível)" / "> 150 ✗ não
     cabe (infactível)"); entrada: os x_i aparecem um a um; sem seleção, começa no ótimo.
10. **Exato × aproximado — frames 39–40** — **implementada** (`js/anim/exapx.js`, dados `dados/sea.js` de
    `figura_camadas.py sea … solucao_exata_aproximada.pdf`, quadro 477 × 148.3, dois gráficos com a mesma curva, o da
    direita deslocado 224 pt; estilo do `lsprob.js` da aula 7; colocado pelo `ajustes_aula3.py`, estados `f` (39, de
    `vazio`) e `f2` (40, de `f`)). 39: à esquerda, eixos e curva se desenham e o **exato** varre todo o espaço (anel
    verde = melhor até agora) e para em s4 ("ótimo global garantido ✓", passageiro), ponto, seta e "solução exata"
    entram; à direita, o **aproximativo** (bolinha, busca local) desce de s12 até o vale de s10, ponto, seta e
    "solução aproximada" entram e aparece a cota **Δ** (tracejado vermelho no nível do ótimo global: "Δ: não é o
    ótimo"). 40 ("um aproximativo pode encontrar o ótimo"): uma 2ª bolinha parte do morro da esquerda e cai em s4;
    anel verde e "pode achar o ótimo, mas sem garantia" (acima do vale, seta tracejada até o ponto). A cota Δ (39–40)
    e a 2ª solução com a legenda (40) **ficam** no estado final.

#### Componente desta aula — `js/anim/buscaopt.js` (busca local executável com 2-OPT, frame 67, passos 2–11 acrescentados)

Mesma ideia do `pseudo` da aula 6: o `.algorithm` encolhe (`scale(0.62)`, origem no canto; o layout não muda, o
texto de baixo fica no lugar — conferido: p82 a 0.23 pt) e a linha em execução ganha `alg-on` (css). O
`ajustes_aula3.py` dá ao section `data-steps="11"` e põe `span.anim.bo` (absoluto, `left:258pt; top:14pt`) como último
filho do `.fc`. Frame 67 porque é o do comentário "Colocar o 2-OPT aqui" (o 66 fica estático).

- Instância: 7 cidades com o gerador do `doisopt3.js`, **semente 23**, rota inicial aleatória; 2-OPT de melhor troca
  (o vizinho mostrado é sempre o melhor da vizinhança): 461,8 → 388,5 → 313,9 → 295,2; depois o melhor vizinho
  piora (313,9) e a busca para.
- Passos: 1 `p` (PDF) · 2 `i0` s = s₀ (o algoritmo encolhe, a rota é traçada arco a arco, f(s)) · 3 `w0` while
  (critério: "para quando nenhum 2-OPT melhorar s") · 4 `alt1` Altere s por s′ (arcos que saem em vermelho pulsando,
  que entram em azul tracejado, f(s′)) · 5 `if1` "f(s′) = 388,5 < 461,8 ✓ melhor" · 6 `mv1` s = s′ (rota nova, trecho
  invertido laranja por um instante, "trocas feitas") · 7 `run` iterações 2 e 3 de uma vez (as linhas acendem em
  sequência) · 8 `altL` o melhor vizinho (313,9) · 9 `ifL` "✗ não melhora" · 10 `pare` end while ("critério
  satisfeito") · 11 `ret` return s: a rota fica verde, "ótimo local: nenhum 2-OPT melhora s".

#### Componente desta aula — `js/anim/doisopt3.js` (2-OPT, frame 64, passo 2 acrescentado; dados `dados/opt.js`)

`figura_camadas.py opt … 2-OPT.pdf` (uma figura, 84 itens, quadro 240.4 × 128.4: três painéis). Ideias do `doisopt.js`
da aula Lab3 (que é ligado às figuras de lá: vetor + grafo). `span.anim.pl` em volta da `<img>`, estados `f,demo`;
o section ganha `data-steps="2"` (ambos pelo `ajustes_aula3.py`). Rota original 1→2→5→4→3→6→1, arcos (2,5) e (3,6)
se cruzando; nova rota 1→2→3→4→5→6→1 (trecho 5→4→3 invertido).

| Estado | Passo | O que faz |
|---|---|---|
| `f` (de `vazio`) | 1 | rota original: caixa, nós brotam, a ficha dourada percorre a rota traçando cada arco (a ponta brota na chegada), anel vermelho e "cruzamento" no ponto onde os arcos se cruzam; "Substituindo os arcos": os arcos mantidos entram, os dois que se cruzam (vermelhos pontilhados) pulsam e os novos 2–3 e 6–5 (azuis) se traçam; "Nova rota": a ficha percorre o hexágono, o trecho 3→4→5 pisca em laranja ("trecho invertido: 5→4→3 vira 3→4→5", só durante a animação); à esquerda da "Nova rota", o **comprimento** das duas rotas no desenho: original 289,5, nova 249,8 (−14%) — **fica** no estado final |
| `demo` | 2 (novo) | a figura some e, no mesmo espaço, 9 cidades (semente fixa) numa rota aleatória; o 2-OPT de **melhor troca** é aplicado movimento a movimento: os dois arcos que saem ficam vermelhos (pulso), os novos (azuis) se traçam e o trecho invertido fica laranja; contador "comprimento · movimentos 2-OPT"; termina em "nenhum 2-OPT melhora: ótimo local" (semente 7: 943,7 → 473,4 em 7 movimentos). Botões (`data-interactive`): "2-OPT (1 troca)" e "↺ nova rota" (outra semente) |

#### Componente desta aula — `js/anim/matrizd.js` (matriz D interativa, frame 21, passo 2 acrescentado)

O frame 21 é o enunciado do exercício: o **passo 1 é o PDF** (conferido: sem diferença) e o `ajustes_aula3.py` dá ao
section `data-steps="2"` e põe `span.anim.md` (tamanho zero, `z-index: 1` para ficar acima do recorte
`img/matriz_d.svg`, que tem fundo branco) como 1º filho do `div.bkarr`; estados `vazio,demo`. Coordenadas em pt a
partir do canto do `div.bkarr` (margem do texto, topo do recorte = y 84 do PDF); centros das células medidos no PDF.

- Passo 2: à esquerda, o grafo dos 4 pontos (quadrado p1 p2 / p4 p3) com as 6 distâncias nas arestas (tracejadas);
  à direita, as 6 rotas de 𝕊 como botões; abaixo da matriz, a conta f(s) montada termo a termo.
- Entrada (passo 1 → 2): a força bruta percorre as 6 rotas — a ficha dourada anda no grafo traçando a seta, a célula
  d_ij usada acende na matriz (pulso) e o termo entra na soma; a 1ª rota devagar, as outras rápido; cada botão ganha
  o seu f (10, 8, 10, 8, 10, 10). No fim as ótimas ([1 2 4 3] e [1 3 4 2], f = 8) ficam verdes com ✓ e o estado final
  mostra a rota [1 2 4 3] com "= 8 (mínimo)".
- **Interação**: clicar numa rota refaz a conta dela (animação própria, cancelada por outro clique; ignorada enquanto
  a animação de entrada roda). Os botões são `data-interactive` (o clique não avança o slide).

#### Componente desta aula — `js/anim/espaco.js` (espaço de busca, frames 25–27 e 33–36; dados `dados/eb.js`, `dados/ebm.js`)

Mesmo estilo do `lsprob.js` da aula 7 (curva amostrada das Béziers do Ipe, recorte que revela, anel que pulsa, bolinha
azul de miolo branco). `figura_camadas.py eb … espaco_busca1 2 3` e `ebm … espaco_busca6 7 8 9` (quadro 248.72 ×
144.4; as figuras 6–9 entram com `scale=1.1`). `span.anim.pl` em volta de cada `<img>` (`data-fig` = `eb` / `ebm`),
colocado pelo `ajustes_aula3.py`. Estados = nomes das figuras + `vazio`. Estado final = figura do PDF **mais os
contadores** ("soluções avaliadas: 15 de 15" nos frames 26–27; "2", "6", "10 — e o ótimo global foi encontrado" nos
frames 34–36), que ficam.

- **ebm**: a curva sólida do Ipe (item 0) fica sob máscaras brancas (itens 1, 2, 3, 15–18) e cada figura troca as
  máscaras. A ordem mesclada do `figura_camadas` punha as máscaras 15–18 por cima da curva pontilhada; o componente
  as move para logo depois da curva sólida. Para revelar um trecho, uma "tampa" branca temporária (grupo `cover`, entre
  as máscaras e a pontilhada) recua junto com a bolinha.
- Posição de s_i no eixo: x = 39.5 + 12(i − 1) (rótulos girados do Ipe); o mínimo da curva cai em s4 (75.48).

| Estado | Frame | O que faz |
|---|---|---|
| `espaco_busca1` (de `vazio`) | 25 | eixos se traçam; os rótulos s1…s15 brotam um a um ("escrevemos todo o espaço no eixo x") |
| `espaco_busca2` | 26 | **força bruta**: um varredor revela a curva da esquerda para a direita; em cada s_i uma haste sobe do eixo até f(s_i) e o ponto aparece; contador "soluções avaliadas: k de 15"; um anel verde ("melhor até agora") pula para cada novo mínimo e para em s4; no fim os pontos do PDF brotam e as hastes somem |
| `espaco_busca3` | 27 | s4 fica vermelho, anel vermelho pulsa, o centro do ponto fica vermelho; "ótimo global" entra |
| `espaco_busca6` (de `vazio`) | 33 | eixos; a curva pontilhada (o espaço que não conhecemos) é revelada da esquerda para a direita |
| `espaco_busca7` | 34 | o método avalia s16 (ponto e rótulo brotam), a bolinha desce até s17 revelando o trecho sólido; contador 2 |
| `espaco_busca8` | 35 | a bolinha desce o vale da direita s8 → s9 → s10 → s11, os rótulos brotam na passagem; contador 6 |
| `espaco_busca9` | 36 | s1 (e o início da curva), **salto em arco** sobre o morro (não avaliado) até s3, desce a s4, sobe a s5; anel verde em s4 e "e o ótimo global foi encontrado"; contador 10 |

#### Componente desta aula — `js/anim/forcabruta.js` (explosão combinatória, frames 29 e 31; dados `dados/tsp.js`)

Dois componentes, colocados pelo `ajustes_aula3.py` (com o `<script>` dos dados antes):

| `data-anim` | Frame | O que faz |
|---|---|---|
| `tsprotas` (`data-fig` = `TSP1`/`TSP2`/`TSP3`, estados `vazio,v`, `data-delay` 0 / 1400 / 4700 ms) | 29, passo 2 | `figura_camadas.py tsp … TSP1 TSP2 TSP3` (quadro 72.8 × 48.8). TSP1: os 3 pontos brotam. TSP2 e TSP3 (cada uma espera a anterior): os pontos brotam e uma ficha dourada percorre a rota (1→2→3→1 e 1→3→2→1), a aresta se traça atrás dela e a seta brota na chegada. Legendas "rota 1: 1 → 2 → 3 → 1" / "rota 2: …" no canto de baixo de cada figura (**ficam** no estado final) |
| `forcabruta` (estados `vazio` → `b`) | 31 | `span.anim.fb` de tamanho zero como 1º filho do `div.center` da tabela (como o `mochila.js` da aula 2); as posições das linhas são medidas na tabela composta (`geom()`). À direita: escala logarítmica de 10⁻⁷ s a 10¹⁸ s (marcas 1 s, 1 h, 1 ano, 10⁶ anos) e uma barra por linha com o tempo **da tabela**. Entrada: as células de tempo acendem uma a uma e a barra de cada linha cresce; a de 25 (vermelha) cresce devagar e pulsa. Depois, à esquerda, o **painel** (estilos `.cx-*` da aula 2): n com − / + (3 a 60), (n − 1)! rotas e o tempo da força bruta **calculado** com o modelo do frame 30 (10⁹ somas/s, n somas por rota = n!/10⁹ s), e uma marca dourada "n = …" na escala (fora da escala: "→" na borda). Painel e barras **ficam** no estado final (os botões somem na impressão) |

- Os números do PDF eram aproximados (53 milhões de rotas/s, 73 anos, 470 milhões de anos); a pedido do professor o
  `ajustes_aula3.py` corrige os frames 30 e 31 com o modelo exato (ver "Correções de conteúdo" acima). Painel,
  barras e tabela ficam coerentes.
- Para testar com o slide inteiro (o painel é HTML, fora do SVG): `ferramentas/verificacao/sem_node/instante.sh
  pasta_html frame passo|- "t1 t2 …" prefixo` — o relógio falso do `filme.sh`, mas com a foto da página inteira em cada instante.

#### Componente desta aula — `js/anim/bnb.js` (Branch and Bound, frames 42–55; dados `dados/bb.js`)

`figura_camadas.py bb ../html/js/anim/dados/bb.js bb1.pdf … bb14.pdf` (rodar em `img/`; mesmo quadro 320.4 × 188.4,
305 itens). `span.anim.pl` em volta de cada `<img>` (invisível; o SVG por cima), colocado pelo `ajustes_aula3.py`
(com o `<script>` dos dados antes do `bnb.js`). Estados = nomes das figuras (`bb1`…`bb14`) + `vazio`; frame 42 com
`data-from="vazio"`, os outros com a figura anterior. **O estado final de cada frame é exatamente a figura do PDF**
(conferido nas 14 páginas); legendas extras ("vazia: inviável", "podado: 11,8 < 13,0", "solução ótima") só durante a
animação.

- Geometria: origem do gráfico em (24.2, 168.2), 16 pt por unidade. **Função objetivo** (o `.tex` não a escreve):
  max z = 5x₁ − x₂, que bate com os rótulos da raiz (3.8, 2.7 → 16.3), de P¹ (3.0, 1.6 → 13.4) e de P⁴ (3.0, 2.0 →
  13.0). Em coordenadas do quadro as retas de nível são 5X + Y = c. **Erro na figura** (está no PDF, não corrigido):
  P³ = (2.5, 1.0) daria z = 11.5, o rótulo diz 11.8.
- Itens com a mesma geometria em figuras vizinhas (o Ipe redesenha marcas dos eixos e nós com centésimos de
  diferença) trocam sem animar (`same()`); o que a coreografia não trata entra/sai em fade; no fim, `showSet` da figura.
- Rótulos das arestas (x₁ ≤ 3, …) são texto girado (`r` nos dados): a transformação da animação é composta por fora
  da rotação (`setT`).
- No PDF renderizado pelo poppler as linhas verticais das setas de ramificação (frames 44–45, 0.8 pt) saem apagadas
  e a comparação de pixels as marca como "só no HTML"; em alta resolução elas estão no PDF.

| Estado | Frame | O que faz |
|---|---|---|
| `bb1` (de `vazio`) | 42 | eixos se traçam, marcas e rótulos entram; a região viável aparece e o contorno se traça; **Simplex**: a reta de nível z (tracejada, vermelha) desliza no sentido em que z cresce até o vértice ótimo (anel); o ponto x̄ brota, o rótulo (x₁, x₂, z) e x̄ = (3.8, 2.7, 16.3) entram; o nó P brota e o rótulo **voa** do gráfico para cima do nó |
| `bb2` | 43 | o 3.8 fica vermelho e pulsa (x₁ fracionário); as retas pontilhadas x₁ = 3 e x₁ = 4 se traçam; 3 e 4 brotam |
| `bb3` | 44 | rótulo e ponto saem; as pontilhadas viram as setas de ramificação (traçadas); o pedaço da região entre 3 e 4 pisca em vermelho e some |
| `bb4` | 45 | as arestas P → P¹ e P → P² se traçam, os nós brotam, x₁ ≤ 3 / x₁ ≥ 4 entram; no gráfico P¹ brota na região e P² (vermelho) brota no vazio e treme |
| `bb5` | 46 | "vazia: inviável" no gráfico; P² e as setas saem; o ✗ vermelho se traça sobre o nó P² ("inviável") |
| `bb6` | 47 | Simplex em P¹ (reta de nível até (3, 1.6)); ponto e rótulo; o rótulo voa para o lado do nó P¹ |
| `bb7` | 48 | o 1.6 fica vermelho e pulsa (x₂ fracionário) |
| `bb8` | 49 | rótulo, ponto e "P¹" saem; setas x₂ ≤ 1 / x₂ ≥ 2 se traçam (1 e 2 brotam no eixo); a faixa 1 < x₂ < 2 pisca em vermelho e some (ficam P⁴ em cima e P³ embaixo) |
| `bb9` | 50 | o rótulo de P¹ desliza 2 pt (o Ipe o redesenhou); arestas P¹ → P³ e P¹ → P⁴ se traçam, nós brotam, x₂ ≤ 1 / x₂ ≥ 2 entram; P⁴ e P³ brotam nas regiões |
| `bb10` | 51 | setas saem; Simplex em P⁴ até (3, 2); rótulo com os valores inteiros em azul (pulsam); o rótulo voa para baixo de P⁴; "Solução inteira!" brota e o nó P⁴ pulsa (incumbente) |
| `bb11` | 52 | Simplex em P³ até (2.5, 1); rótulo; voa para baixo de P³ |
| `bb12` | 53 | ponto e rótulo saem; as caixas azuis dos dois rótulos aparecem, o colchete se traça e o texto da explicação entra palavra por palavra |
| `bb13` | 54 | texto, colchete e caixas saem; o ✗ se traça sobre P³; "podado: 11,8 < 13,0" |
| `bb14` | 55 | os nós ficam brancos (transição suave); P⁴ ganha o contorno grosso, pulsa; "solução ótima" |

### Aula 3.1 (Representação de Soluções) — conversão e ajustes do motor

Convertida com o motor da aula 3 (47 frames / 72 páginas, 24 figuras; as 10 animações propostas estão implementadas,
ver a tabela abaixo; os componentes, `dados/` e o `ajustes_aula3.py` da aula 3 foram apagados desta pasta). `.tex` e PDF da
pasta com a mesma data (verificação direto com eles). Reconverter (da pasta da aula):
`python html/ferramentas/tex2html.py "3.1 - RepresentacaoDeSoluções.tex" html --forcar` e depois
`python html/ferramentas/ajustes_aula31.py html/index.html` (rodar **uma vez** por conversão: os `<style>` entram de
novo a cada execução). Verificação final (linhas de base de todas as páginas contra o PDF, por texto): **69 de 72
páginas a ≤ 0.5 pt**, **mesmas quebras de linha em todas**, todas as figuras a ≤ 0.5 pt; as 3 restantes são artefatos
da medição conferidos na sobreposição (sumário 4.64 — o mesmo da aula 3; título "Conclusão" do block do frame 21 0.88 e a frase
centrada do frame 38 0.81: iguais na imagem). O título da capa é "Representação de S oluções" (espaço no `.tex`):
mantido como no PDF.
Melhorias feitas **só na cópia desta aula** (o motor desta pasta é o mais completo para converter as próximas):

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | **`\rowcolor{cor}`** (colortbl) no início da linha da tabela: fundo em todas as células, inclusive as vazias do fim (JSS, frames 39 e 43); **`\scalebox{f}{tabular}`** → `div.scalebox.stab` com **`zoom`** (o espaço ocupado escala, como no TeX, e a tabela continua centrada; antes era `transform`, que só escala a imagem); **aspas `"`** (babel): sempre o caractere 34 do OT1 (**”**, abrindo e fechando: "”entre”") e o espaço depois delas some (o `"` do babel é ativo e lê o próximo caractere: PDF "”entre”os", "”segmentos”completos") |
| `js/slides.js` | **espera as figuras carregarem** antes do 1º ajuste (antes, um `<img>` só com largura tinha altura 0 e o `shrinkToFit` não via a figura transbordar); **figura no fim de frame `[t]`** (center só com imagens por último): o TeX encolhe as colas quando o fim da figura passa de **y = 229.77** (o topsep do fim do center conta) e divide o encolhimento também com a cola de baixo do último center (frames 5–8: 0.76 pt; frame 39: 1.75 pt em cada uma das 4 colas) |
| `js/texbreak.js` | o **hífen** de fim de linha vai dentro do elemento da última palavra: num `\onslide` escondido some junto (frame 31: um "-" aparecia sozinho no fim da linha) e no negrito sai negrito |
| `css/beamer.css` | seção "aula 3.1" no fim: `.scalebox.stab` (flex, centrada; sem isso a tabela ficava numa linha com strut, 9 pt abaixo); texto depois da tabela escalada (`.center:has(> .stab) + p`, 1.97 pt: linha de base 17.93 abaixo da régua); `columns` no topo de frame `[t]` (7.77 pt) e `\vspace` + texto depois de columns com tabela (−2.25); `.tcb + .center` (figura depois de tcolorbox: 8.87 natural, o TeX encolhe 0.88 com a regra da figura no fim); **`\only<1>..<n>` em sequência num center**: no passo 1 os fins de linha entre as alternativas ficam como um espaço depois da 1ª figura (3.64 pt) e ela anda 1.82 pt para a esquerda (só no passo 1; frames 18 e 43) |
| `ferramentas/ajustes_aula31.py` | edições à mão do `index.html`: capa sem `\titlegraphic` (título/autor/data centrados na vertical: linhas de base 81.30 / 119.51 / 161.56); frame 13 (`\onslide<2>{equation}` no fim do parágrafo: o "}" do `\onslide` deixa uma linha vazia depois da fórmula → o frame transborda e as colas encolhem: espaçador de 13.6 pt); frame 30 (`\\ \vspace{0.5cm} $cases$ \vspace{0.5cm} \\`: os dois `\vspace` estão na linha da fórmula, o espaço vem depois dela; parágrafos separados com as distâncias do PDF); frame 31 (dois espaços antes de "Convencionando": `xsp`); frames 29 e 42 (`\onslide<2->{⏎Texto` começa com um espaço; "No entanto" com dois); frame 41 (`\only<1>{..} \only<2>{{\color{BrickRed}..}}` **dentro da fórmula** → duas fórmulas alternativas, uma por passo; colunas deslocadas: fórmulas −10.6 pt, figura −1.72); frame 43 (coluna da fórmula −8.72 pt); frame 45 (item com enumerate aninhado: margens medidas); frame 47 (`[c]` que não cabe: cola entre itens 1.93 pt e conteúdo no topo); `img/r6.svg` (entra com `scale=0.2`: traços de 0.08 pt, quase apagados no navegador; +1.0 nos traços, como o leitor de PDF mostra) |

**Medidas e regras do TeX encontradas nesta aula:**

- **Figura no fim de frame `[t]`**: o limite efetivo é y = 229.77 (fim da figura), não 239 − 2: o topsep de baixo do
  center continua na caixa do frame. Todas as colas dos centers (de cima e de baixo, inclusive a do último) encolhem
  por igual (`minus` 5 pt cada no modelo).
- **`columns` [c]** (minipages centradas no eixo): uma coluna só de fórmulas em destaque fica simétrica em torno da
  fórmula do meio no TeX; no flex a coluna fica mais baixa (−10.6 pt com 3 fórmulas, −8.72 com 1). Uma regra geral
  (centrar a coluna de fórmulas pela caixa das fórmulas, sem os `abovedisplayskip`) resolveria os dois casos.
- **`\onslide<n>{⏎ texto`** abrindo parágrafo: o fim de linha vira espaço no início (1 espaço; 2 quando há mais um
  espaço antes do `\onslide`). Em outros parágrafos parecidos o PDF não mostra o espaço: conferir caso a caso (`x` da
  1ª letra no PDF: 29.89 = sem espaço, 33.5 = um, 37.2 = dois).
- **`\onslide<n>{\begin{equation}…\end{equation}}`** no fim do parágrafo: uma linha vazia depois da fórmula.
- **`\vspace` dentro do parágrafo** (depois de `\\`): vira `\vadjust`, o espaço entra **depois da linha em que
  está**, não antes.
- **Frame `[c]` que não cabe** (frame 47): o conteúdo começa no topo (1ª linha de base 38.44 com título) e a cola
  entre os itens encolhe (16.49 → 15.47).
- **Overfull \vbox** do log (9.16 pt) é o frame 30 (DESAFIO): corrigido com as distâncias medidas.
- **Frame 30, caixa DESAFIO menor que no PDF (de propósito, pedido do professor)**: com as distâncias do PDF ela
  terminava ~3 pt acima do rodapé e, no navegador, chegava a entrar nele. `.pos-cases30 + .tcb` (CSS, seção 3.1):
  3 pt a menos acima e margens internas 4.4 / 6.8 pt (em vez de 6.37 / 9.84) → ~10 pt de folga; o texto da caixa
  fica ~5 pt mais alto que no PDF.

**Diferenças conhecidas** (não corrigidas): frame 41 passo 2, texto da tcolorbox 0.41–0.46 pt abaixo; frame 43,
fórmulas da coluna da esquerda 0.38 pt; `img/r6.svg` mais escura/clara que o PDF conforme o zoom (é questão de
desenho de linha fina).

**Observação de conteúdo** (não alterada): frame 14 diz que o espaço de busca é **64⁸**, "mais de 4 bilhões de
possibilidades". 64⁸ ≈ 2,8×10¹⁴ (281 trilhões); 4 bilhões é C(64,8) = 4.426.165.368 (8 casas distintas, rainhas
iguais). Os outros dois números conferem: 8⁸ = 16.777.216 ≈ 16 milhões e 8! = 40.320.

#### Animações propostas para esta aula

Em ordem de prioridade (ganho didático × esforço).

| # | Frames | Figura / conteúdo | Animação proposta |
|---|---|---|---|
| 1 | 43 | JSS: decodificação `indirect1–3` | **implementada** (`js/anim/jssdec.js`, ver abaixo) |
| 2 | 20 (passo 2) | 8 rainhas (`xadrez6`) | **implementada** (`js/anim/rainhas.js`, ver abaixo) |
| 3 | 21 (passo 2) | Cod. 1 / 2 / 3 | **implementada** (`js/anim/espbusca.js`, ver abaixo) |
| 4 | 30–31 | TSP, x₁…x₄ | **implementada** (`js/anim/tsprota.js`, ver abaixo) |
| 5 | 29 | bin-packing ABBA / BAAB | **implementada** (`js/anim/binpart.js`, ver abaixo) |
| 6 | 25–26, 28, 32–33, 44 | `mapeamento*` (1-1, 1-M, M-1) | **implementada** (`js/anim/mapeam.js`, ver abaixo) |
| 7 | 23–24 | genótipo → fenótipo (`representacao1/2`) | **implementada** (`js/anim/genfen.js`, ver abaixo) |
| 8 | 35–36 | decodificador | **implementada** (`js/anim/decod.js`, ver abaixo) |
| 9 | 41 | Gantt `JSS1` + listas (j,o,b,e) | **implementada** (`js/anim/tuplas.js`, ver abaixo) |
| 10 | 5–8 | codificações diretas (binária, discreta, reais, permutação) | **implementada** (`js/anim/codir.js`, ver abaixo) |

#### Componente desta aula — `js/anim/codir.js` (codificações diretas e o operador de movimento, frames 5–8)

`dados/codir.js` = os quatro `figura_camadas.py` (`rep_binario`, `rep_discreto`, `rep_reais`, `rep_permutacao`;
quadro 193.2 × 177.2, `scale=1`) concatenados. A figura é redesenhada igual (textos com acentos consertados); as partes
que mudam são geradas: valores do vetor (células de 16 a partir de x0 = 16.6 no binário e 52.6 nos outros; valor igual
ao do PDF fica na posição do PDF, valor novo centrado na célula), as ligações da designação (nó k em y = 60.6 + 12(k−1),
esquerda x = 56.6, direita 136.6) e a rota (pontos 1 (32.6, 96.6), 2 (64.6, 52.6), 3 (156.6, 60.6), 4 (80.6, 124.6),
5 (108.6, 88.6)). Painel (`.cd-pnl`, HTML) à direita da figura, fora da moldura: o operador, a dica, a leitura e
"↺ como no slide". Colocado pelo `ajustes_aula31.py`; cada frame tem um passo, estado `v` (de `vazio`).

| Frame | Operador (clique) | Leitura no painel | Demonstração na entrada |
|---|---|---|---|
| 5 binária | inverter um bit (o dígito vira) | itens na mochila; vizinhos com 1 bit = 10 | o 2º bit vira 1 e volta |
| 6 discreta | trocar um valor (1 → … → 5 → 1); a ligação do nó vai para o novo destino (em vermelho) | x; designação ✓ sem repetição / ✗ "o k se repete" (localização ✓) | o 3º valor vai a 3 e volta a 2 |
| 7 reais | arrastar um valor ↕ (0,1 a cada 4 px, de 0 a 99,9) | f(x, y, z, h, i) = 2x + xy − 3z³ + h/i ao vivo (PDF: −493,91) | o 3º valor desce de 5.5 a 2.0 e volta |
| 8 permutação | clicar em dois valores troca os dois (swap); a rota nova se traça em vermelho | rota, comprimento e o menor possível (303,5, força bruta) | troca o 2º com o 4º e destroca |

#### Componente desta aula — `js/anim/tuplas.js` (tuplas (j,o,b,e) ↔ blocos do Gantt, frame 41)

A imagem `JSS1` continua visível (classe `.anim.tp`: o svg por cima só desenha destaques; a `.pl` esconderia a
imagem). Geometria do Gantt igual à do `jssdec.js` (t = 0 em x = 20.74, 16 por período; faixas com topo em 56.93 /
36.93 / 16.93); números do eixo em x = 27.33 + 16(p−1), y = 80.06. As 8 tuplas são as células das fórmulas da coluna
da esquerda (`.col-align-c .pstrut + .mord`, classe `.tp-cell`; a 1ª lista tem duas versões, passos 1 e 2); 1ª fórmula
= M3, 2ª = M2, 3ª = M1. Início e fim contam segmentos completos (a OBS do frame): bloco [t0, t1] → b = t0 + 1, e = t1.

| Estado | Passo | O que faz |
|---|---|---|
| `ler` (de `vazio`) | 1 | "lê" a solução: cada tupla acende junto com o seu bloco, uma de cada vez (620 ms), na ordem das listas; no fim nada fica aceso (= PDF) |
| `ex` | 2 | a tupla do exemplo, (3,3,6,7), fica ligada ao seu bloco (o bloco pisca ao entrar) |

Nos dois passos, passar o mouse numa tupla acende o bloco e vice-versa; clicar fixa (clicar de novo solta). Destaque:
fundo e contorno na cor do job na tupla; no Gantt, contorno grosso na cor do job, faixa vermelha "períodos b–e" (ou
"período b") acima do bloco e os números b..e do eixo em vermelho. As fórmulas e o host recebem `data-interactive`.

#### Componente desta aula — `js/anim/decod.js` (decodificador determinístico e estocástico, frames 35 e 36)

`dados/decod.js` = `figura_camadas.py dec … decodificador` (cena renomeada para `decod`; quadro 181.8 × 61.3,
`scale=1.3`; no frame a figura vai de x = 113.6 a 349.9 e a tcolorbox começa em y = 128.9). Os acréscimos ficam nas
margens: coluna de resultados à direita (x = 188 da figura, 3 posições de 20 em 20), botão e dica à esquerda (HTML
absoluto no frame), legenda acima, alinhada à direita em 433.

| Frame / estado | O que faz |
|---|---|
| 35 `det` (de `vazio`) | a ficha [J2 J1 J3] sai da Representação pela curva da seta, entra no Decodificador (a caixa pulsa, reticências), sai como mini-Gantt pela outra curva até a Solução e vai para o topo da coluna, com o makespan (C = 14); duas vezes, mesmo resultado; "mesma entrada → mesma solução" |
| 36 `est` (de `det`) | três decodificações da mesma entrada, três soluções diferentes (C = 13, 10, 8); "mesma entrada → soluções diferentes" |

Botão "▶ decodificar de novo" (aparece no fim da entrada): mais uma execução (determinístico: sempre C = 14;
estocástico: sorteia uma ordem diferente da anterior); a coluna guarda as 3 últimas. Os mini-Gantts são a instância do
JSS (frame 38) decodificada como no `jssdec.js` (escala de 14 períodos); no estocástico, "cada execução sorteia a
ordem das operações empatadas" é ilustrado sorteando uma das 6 ordens.

#### Componente desta aula — `js/anim/genfen.js` (genótipo → fenótipo, frames 23 e 24; passos 2 e 3 com acréscimos)

`dados/rep.js` = `figura_camadas.py rep … representacao1 representacao2`; as duas figuras têm quadros diferentes
(268.4 × 88.4 e 269.63 × 89.22, `scale=1.4`) e os itens de cada uma estão nas coordenadas dela (`data-fig` = 1 ou 2
escolhe o quadro). Os textos do PDF vêm com acentos quebrados: o componente escreve o texto certo na mesma posição.

| Frame / estado | Passo | O que faz |
|---|---|---|
| 23 `r1` (de `vazio`) | 1 | "Representação" surge, a seta se traça, "Solução" surge, uma ficha vermelha percorre a seta |
| 24 `r2` (de `r1`) | 1 | as caixas ficam; o cromossomo cresce de baixo para cima, "(genótipo)"; a pessoa surge, "(fenótipo)"; a seta longa se traça e "é manifestado como" entra palavra a palavra |
| 24 `meio` | 2 | (acréscimo) a pessoa pulsa e atrás dela surgem dois fenótipos do mesmo genótipo: um mais baixo (azul), um mais alto (vermelho) — "o fenótipo é influenciado pelo meio" |
| 24 `sols` | 3 | (acréscimo) a caixa "Solução" vira um maço de três cartas, com "várias soluções" embaixo: uma mesma codificação pode representar soluções diferentes; os fenótipos ficam |

A pessoa e a caixa "Solução" do PDF são semitransparentes (cinza e azul a 50%): os acréscimos ficam atrás de uma
máscara branca com a mesma forma, senão apareciam através delas.

#### Componente desta aula — `js/anim/mapeam.js` (mapeamento representação-solução, frames 25, 26, 28, 32, 33, 44)

`dados/map.js` = `figura_camadas.py map … mapeamento mapeamento_1_1 mapeamento_1_M mapeamento_M_1` (quadro
243.93 × 119.86, `scale=1`). Cada painel tem uma versão normal e uma esmaecida (itens diferentes; as tabelas de índices
estão no topo do arquivo); os estados são os conjuntos de itens de cada figura. Os 3 textos da esquerda vêm do PDF com
os acentos quebrados ("Solu¸c˜oes"): o componente escreve o texto certo na mesma posição. Colocado pelo
`ajustes_aula31.py` em volta de cada imagem (as três de `mapeamento_M_1` são os frames 32, 33 e 44, nessa ordem).

| Frame | Estado (de) | O que faz |
|---|---|---|
| 25 | `todos` (`vazio`) | os rótulos da esquerda entram; painel a painel: caixa e círculo surgem, soluções e codificações brotam, as setas se traçam da solução para a codificação, o nome do painel aparece |
| 26, 28, 32 | `p0`, `p1`, `p2` (`todos`, `p0`, `p1`) | os painéis trocam de versão (normal ↔ esmaecida, 650 ms); no painel em destaque os nós pulsam e uma ficha vermelha corre por cada seta |
| 33, 44 | `p2b` (`p2`) | mesma figura do 32 (estado-apelido: o core não anima de um estado para ele mesmo); só as fichas |

Nos estados de destaque, clicar numa solução ou codificação do painel em destaque (áreas `.mp-hit`, o host recebe
`data-interactive`) acende em azul as setas e os nós ligados a ela e escreve acima da figura quantas são: "1
codificação", "2 codificações (redundância)" (1-M), "representa 2 soluções" (M-1), "nenhuma codificação"…; clicar de novo
apaga. **Atenção na verificação**: o PDF renderizado pelo poppler (referência das sobreposições) desenha esse painel
com bordas pontilhadas e **sem** a seta vertical s₁→c₁ do 1-M; o SVG da figura (o que o navegador já mostrava) e os
dados do Ipe têm a seta — a diferença é do renderizador.

#### Componente desta aula — `js/anim/binpart.js` (ABBA e BAAB são a mesma partição, frame 29)

`span.anim.sb` filho do `<section>` (`span_fim` no `ajustes_aula31.py`), `data-from="vazio"`, estados
`itens,abba,baab`; tudo no espaço vazio à direita das fórmulas (x ≥ 280). Passo 1: as peças 0–3 brotam ao lado de
L = [0,1,2,3]. Passo 2: duas caixas abertas (x 303 e 371, y 150–196, etiquetas A e B em `KaTeX_Math`); cada letra de
ABBA acende e o item voa em arco para a sua caixa e ganha a cor do grupo ({0,3} verde `#1a7f37`, {1,2} roxo
`#7b3fa0`). Passo 3: as letras de BAAB acendem com as **mesmas cores** (posição a posição), as etiquetas giram e
trocam A ↔ B, os itens só pulsam no lugar, e entra "mesma partição: {0, 3} e {1, 2} / só os nomes das caixas mudam"
(y 139–147, entre o texto e as caixas). As letras são as da fórmula (KaTeX): o KaTeX junta letras iguais seguidas
num só `span.mathnormal` ("BB"); o componente separa em um span por letra (mesma classe, a correção itálica fica na
última) antes de colorir. A fórmula é achada pelo texto do `.katex-html` (o `textContent` do `.eq` inteiro inclui o
MathML: "ABBAABBA" contém "BAAB").

#### Componente desta aula — `js/anim/tsprota.js` (uma rota, várias codificações, frames 30 e 31)

Sem figura no PDF: 7 pontos (0–6) numa elipse, na ordem do ciclo de x₁ (0-3-2-1-4-5-6), com uma pequena
irregularidade, no espaço vazio à direita das chaves (frame 30: centro (330, 120), 76 × 30; frame 31: (340, 158),
70 × 34). Como o `espbusca.js`, é um `span.anim.sb` **filho do `<section>`** (svg do tamanho do frame, em pt),
colocado pelo `ajustes_aula31.py` (`span_fim`).

| Frame / estado | Passo | O que faz |
|---|---|---|
| 30 `rota` (de `vazio`) | 1 (fica no 2) | os pontos brotam; para cada xᵢ a linha acende (faixa azul atrás, `mix-blend-mode: multiply`, o texto continua preto), uma ficha percorre a rota na ordem de xᵢ e a ordem de visita (1–7) aparece ao lado de cada ponto; em x₁ as arestas se traçam, nas outras só acendem; x₂ e x₃ começam em 3 e em 2, x₄ anda ao contrário. Fim: "1 rota, 4 codificações / cada rota de 7 pontos tem 2·7 = 14 codificações" (à esquerda do mapa) |
| 31 `mapa` (de `vazio`) | 1 | o mesmo ciclo aparece |
| 31 `zero` | 2 (convenção (a)) | ao lado de cada linha, "começa em k ✓/✗"; o ponto 0 acende e as duas saídas possíveis se traçam: seta azul para 3 (x₁) e vermelha para 6 (x₄); "duas formas de sair do 0" |
| 31 `canon` | 3 (convenção (b)) | "· 2º < último: 3 < 6 ✓" em x₁ e "6 < 3 ✗" em x₄; x₂ e x₃ ficam cinza; a seta para 6 some, a ficha percorre a forma canônica e fica "forma canônica: [0, 3, 2, 1, 4, 5, 6]" |

#### Componente desta aula — `js/anim/espbusca.js` (espaço de busca em escala log, frame 21, a partir do passo 2)

Ao lado das chaves Cod. 1 / 2 / 3 (que entram no passo 2), no espaço vazio à direita (x 222–433, y 100–167; o
block "Conclusão" do passo 3 começa em 168.7), uma barra por codificação, alinhada com a linha do texto (linhas de
base 123.28 / 139.54 / 155.8; barra de 7 pt acima da linha de base), escala log de 13.48 pt por década a partir de
x = 222; valores em x = 357, tempos alinhados à direita em 433. Colocado pelo `ajustes_aula31.py` como
`<span class="anim sb" data-state="vazio,barras">` **filho do `<section>`, fora do `.fc`** (svg do tamanho do frame,
viewBox em pt, `pointer-events: none`): não entra no layout nem no `shrinkToFit` (um `span.anim` no fim do `.fc` vira o
"último elemento" e muda o encolhimento). Passo 2: título ("tamanho do espaço de busca (escala log)" / "avaliando
10⁶ por segundo"); as barras crescem uma a uma com o número contando (4,4 bilhões, 16,8 milhões, 40.320) e o tempo
para avaliar todas entra (74 min, 17 s, 0,04 s); por fim, tracejado em vermelho, o pedaço que cada codificação corta da
anterior: **÷ 264** e **÷ 416**. Cod. 1 = C(64,8) = 4.426.165.368 (o slide diz "4 bilhões"; o frame 14 fala em 64⁸,
ver a observação de conteúdo acima).

#### Componente desta aula — `js/anim/rainhas.js` (8 rainhas interativo, frame 20, passo 2 acrescentado)

Colocado pelo `ajustes_aula31.py`: o frame 20 ganha `data-steps="2"` e a imagem `xadrez6` (que tinha `data-only="1"`
do `\includegraphics<1>`) vai para um `span.anim.pl` com `data-state="fig,live"`, visível nos dois passos.
Geometria da figura (quadro 281.2 × 156.4, `scale=0.95`): casa (c, r) com canto em x = 9 + 16(c−1),
y = 0.2 + 16(8−r); casas creme `#ffffe0` (c + r ímpar) e verdes `#006400` com opacidade 0.5; números verdes
(`KaTeX_Main` 9.96: linhas em x = 1.0, colunas em y = 136.2); a rainha do Ipe são 7 caminhos pretos (base, coroa e
5 bolinhas), guardados como molde relativo ao canto da casa.

| Estado | Passo | O que faz |
|---|---|---|
| `fig` | 1 | a própria imagem (= PDF) |
| `live` | 2 | a imagem some aos poucos (fica no fluxo, `position: relative` por cima do svg); à esquerda fica o tabuleiro redesenhado igual com x = (6,2,1,4,7,2,6,6); à direita entra o painel; as linhas vermelhas entre os pares que se atacam se traçam |

Painel (`.rh-pnl`, absoluto no frame, do lugar do tabuleiro da direita até a margem): estado ("rainhas: n/8 · pares que
se atacam: k" ou "✓ solução"); **Cod. 1** coordenadas (coluna, linha), C(64,8) ≈ 4,4 bilhões, representa qualquer
posição; **Cod. 2** linha da rainha de cada coluna, 8⁸ ≈ 16,8 milhões — colunas vazias (–) ou com 2+ rainhas (6/2)
em vermelho e "✗ não representa"; **Cod. 3** permutação, 8! = 40.320 — linhas repetidas em vermelho (como no PDF) e
"✗ não é permutação"; sendo permutação, só falta a diagonal: "n pares" / "nenhum par" (92 das 40.320 são soluções).
Clicar numa casa põe/tira uma rainha (até 8; a 9ª dá aviso); botões: exemplo do slide, permutação do slide
(6,4,7,2,8,3,5,1 — é permutação, mas tem 3 pares na diagonal), "uma solução" (percorre as 92, calculadas por
backtracking; o botão mostra "solução k/92"), limpar. O host recebe `data-interactive` no passo 2 (o clique no
tabuleiro não avança o slide).

#### Componente desta aula — `js/anim/jssdec.js` (decodificador do JSS, frame 43, passo 4 acrescentado; dados `dados/jss.js`)

`dados/jss.js` = `figura_camadas.py jss … indirect1 indirect2 indirect3` (quadro 253.14 × 81.14, `scale=1.1`); da figura
vêm só os itens fixos (eixos, marcas 1–14, legenda, M1–M3); as barras são geradas do escalonamento: t = 0 em x = 20.74,
16 por período; faixas M1 / M2 / M3 com topo em 56.93 / 36.93 / 16.93 (altura 16), linhas de base dos rótulos 67.85 /
47.85 / 27.85; job 1 `#006400`, job 2 `#00008b`, job 3 `#a52a2a`, opacidade 0.3, contorno preto 0.8. Os rótulos das
8 barras do PDF ficam na posição do PDF (o Ipe não os centrou), os outros centrados. Colocado pelo `ajustes_aula31.py`:
**três instâncias**, uma por imagem (`data-only` 1, 2 e 3-; a 1ª com `margin-right: 3.64pt`, o espaço do passo 1), o
frame ganha `data-steps="4"` e a tabela do passo 3 fica visível no passo 4 (`data-only="3-"`).

Decodificador: na ordem de x, cada operação vai para o **instante mais cedo possível** na máquina — depois da
operação anterior do mesmo job, na 1ª folga da máquina em que cabe (inserção). Makespans: J1J2J3 13, J1J3J2 13,
**J2J1J3 14** (o do PDF), J2J3J1 10, J3J1J2 9, **J3J2J1 8** (ótimo: a carga da M2 é 8). Sem inserção (só no fim da
máquina) daria 13, 14, 14, 13, 12, 12.

| Estado | Passo | O que faz |
|---|---|---|
| `i1` (de `vazio`) | 1 | eixos crescem, M1–M3, marcas e números entram em sequência, legenda; as 3 operações do J2 entram |
| `i2` | 2 | as 2 do J1 |
| `i3` | 3 | as 3 do J3 (a 1ª, M2(4), aparece em t = 0 e desliza até 7, passando pelas folgas curtas) |
| `live` | 4 | as células J2 J1 J3 **da própria fórmula** (KaTeX) ganham fundo na cor do job e viram fichas (`.jd-chip`; a fórmula recebe `data-interactive` para o clique não avançar o slide); marca vermelha "makespan = 14" varre o eixo; embaixo do Gantt, as 6 ordens (`.jd-row`) com o makespan de cada uma ("?" até ser decodificada; a melhor conhecida fica verde; ficam conhecidas enquanto a página estiver aberta) |

Cada operação: aparece **tracejada** na máquina no instante em que o job fica livre, desliza até o início, ganha cor e
rótulo. No passo 4, **arrastar** uma ficha (as outras abrem espaço) ou **clicar em duas** troca a ordem; clicar numa
das 6 ordens também; a cada ordem nova as barras somem, a tabela apaga e é refeita job a job (linha acende, a célula da
operação fica mais escura enquanto ela é colocada) e a marca do makespan anda até o valor novo. As fichas são as
células do KaTeX (`.col-align-c .pstrut + .mord`): a troca muda só o dígito e a cor (`--jc`), e o arraste usa
`transform` — a tipografia continua a do PDF. A animação do passo 4 roda num relógio próprio (cancelado no `snap`).
Teste no Chrome headless: o `requestAnimationFrame` não anda com `--virtual-time-budget`; usar o relógio falso do
`instante.sh` (o teste das 6 ordens usou o mesmo esquema com eventos de ponteiro sintéticos).


### Aula 4 (Algoritmos gulosos) — conversão e ajustes do motor

Convertida com o motor da aula 3.1 (59 frames / 66 páginas, 21 figuras; animações: frames 34–38 e 43, ver abaixo; `js/anim/` tinha só o
`core.js` depois da conversão; os componentes, `dados/` e o `ajustes_aula31.py` da aula 3.1 foram apagados desta pasta). O `.tex` foi
corrigido antes da conversão (português, aspas ``` ``...'' ```, rodapé `.3\paperwidth`, nomes das figuras em minúsculas,
`\textit`) e **o PDF da pasta ficou desatualizado**: a verificação usou um PDF recompilado à parte (mesmas 66 páginas).
Reconverter (da pasta da aula): `python html/ferramentas/tex2html.py "4 - Algoritmos gulosos.tex" html --forcar` e
depois `python html/ferramentas/ajustes_aula4.py html/index.html` (rodar **uma vez** por conversão: o `<style>` entra de
novo a cada execução). Verificação final (linhas de base de todas as páginas contra o PDF, por texto): **64 de 66
páginas a ≤ 0.5 pt, mesmas quebras de linha em todas**, todas as figuras a ≤ 0.3 pt; sobram o sumário (4.64, o mesmo
artefato das aulas 3 e 3.1) e a p66 (0.53). Melhorias feitas **só na cópia desta aula** (o motor desta pasta é o mais
completo para converter as próximas):

**Animações sempre ligadas (conferido)**: o `core.js` ignora `prefers-reduced-motion` (`const reduce = false`) e nenhum
css/js da aula tem regra para essa preferência. Teste: Chrome com `--force-prefers-reduced-motion` (a página informa
`matchMedia('(prefers-reduced-motion: reduce)').matches = true`) e o `instante.sh` no meio das animações dos frames 12
(a dama a caminho de g7) e 41 (troca 2-opt): as animações rodam normalmente. Os componentes desta aula não consultam a
preferência; um componente novo também não deve consultá-la.

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | **`{\it ...}`, `{\bf ...}`** (`\itshape`, `\bfseries`): trocas de fonte até o fim do grupo, como `\color` (antes saíam como texto cru "\it"); **`\_`** no texto → `span.us` e nas fórmulas → `\kern0.06em\rule{0.3em}{0.4pt}` (o `\_` do OT1 é `\kern.06em\vbox{\hrule width.3em}`: régua de 0.4 pt **sobre** a linha de base, 3.27 pt de largura; o "_" da fonte é mais largo e mais baixo: "ordena_por_valor" ficava 7 pt mais largo); **espaço dentro de um grupo encostado num espaço de fora** (`abaixo - { \bf semi`, `{\it necessariamente } a`) = dois espaços no TeX → espaço normal + `span.xsp`, **nessa ordem** (o texbreak.js não põe cola entre um xsp e a palavra seguinte; com o xsp antes do espaço a linha justificada estourava a margem); **espaço no fim do argumento de `\If`/`\While`** (`\If{$f(s_c) < f(s_b) $ }`) + o `\ ` da macro → `span.sp` antes do then/do |
| `css/beamer.css` | seção "aula 4" no fim: rodapé com a caixa do autor em `.3\paperwidth` (136.064 pt; a direita de 136.064 a 453.543 — se o `.tex` de outra aula ainda tiver `.4`, apague essas duas regras); `.us` (régua do `\_` como pseudo-elemento: o Chrome descarta fundos com menos de 1 px) |
| `ferramentas/ajustes_aula4.py` | edições à mão do `index.html` (ver abaixo) |

**Medidas e regras do TeX encontradas nesta aula** (`ajustes_aula4.py`; todas conferidas no PDF com PyMuPDF):

- **Frames do xadrez (7–14)**: `columns` com o tabuleiro (154 pt de altura, `scale=1.2`) numa coluna e uma tcolorbox na
  outra, em frame `[c]` com subtítulo. O TeX **não centraliza** a linha das colunas no frame: o tabuleiro fica sempre em
  y = 61.28 = 38.9 + 12.5 (columns) + 9.96 (center na coluna), como se o frame não coubesse (o log não acusa overfull).
  O css centralizava (9.49 pt mais baixo; 3.5 nos frames 7 e 9). Os centros das duas colunas já ficavam alinhados como
  no TeX (≤ 0.13 pt). Frame 7: tcolorbox + `equation*` com `cases` na coluna — a fórmula fica 4.69 pt mais baixa em
  relação à caixa e **5.9 pt à esquerda** (o `cases` do amsmath tem o `\quad` da 2ª coluna vazia à direita, como na
  aula 9). Frame 14: `\begin{center}` dentro da tcolorbox → a caixa fecha 9.92 pt abaixo da linha de base (o css
  deixava 2.21 pt a mais).
- **`\footnote` dentro de tcolorbox** (frame 45) = nota de *minipage*: marcas **a, b** em itálico (cmssi8: 7.97 pt no
  texto, elevada 3.96; 5.98 pt na nota, numa caixa de 1.8 em = 16.59 pt, elevada 3.81) e o texto fica **dentro da
  caixa**, depois do conteúdo: régua de 0.4\linewidth (149.01 pt) com centro 7.18 pt abaixo da última linha de base,
  1ª nota 10.46 pt abaixo da régua, notas a 11.25 pt (`\footnotesize`), caixa fechando 9.92 + 3.28 abaixo da última nota.
  O conversor manda as notas para o pé do frame (`div.footnotes`, numeradas): o `ajustes_aula4.py` as move para dentro da
  caixa (`div.mpfn` com `div.fn` — **não `p`**: o slides.js quebra as linhas de todo `.fc p` e partia a caixa da marca em
  duas). O frame não cabe (log: `Overfull \vbox` 4.99 pt): conteúdo 1.92 pt abaixo do css.
- **`algorithm` (3 casos)**: as medidas do PDF são as da aula 9 (legenda T + 10.36, régua da legenda T + 14.68, 1ª linha
  T + 25.05, régua de baixo 4.37 abaixo da última linha), mas o css desta cópia punha o corpo em T + 24.38 e a régua de
  baixo a 4.11 → `.alg-body` +0.67 pt e `padding-bottom` 1.33 pt; T 0.21 pt alto (1.99 pt quando o algorithm abre um
  frame `[t]` só com título). Vale conferir nas próximas aulas se é geral.
- **Lista no topo de frame `[t]` só com título** (frames 25–28): todas as linhas 1.36 pt mais baixas no PDF.
- **Frame 20**: `\onslide<2->{⏎Uma solução` logo depois de uma fórmula: o parágrafo continua e começa com um espaço (xsp);
  `vazia).} \onslide<3->{ A cada` é **o mesmo parágrafo** (o conversor separava em dois `<p>`) com dois espaços de fator
  3000 → espaço normal + `xsp data-sf="3000"` (mesmas quebras do PDF: "...vazia). A cada / iteração ... adiciona-/do").
- **Frames `[c]` centralizados pela caixa das letras** (como na aula 3), deslocamentos medidos: frames 4 (−0.55),
  6 (−0.56), 46 (+0.88), 57 (+0.69), 58 (+0.70); frame 18 (alertblock depois de block, títulos `{\center}`) −1.95;
  frame 24 (texto depois da tabela) +0.78; frame 55 (lista no topo do corpo do block) +0.9.
- **Capa com `\includegraphics` depois do `\titlepage`**: linhas de base 43.06 / 82.07 / 124.13 e topo da figura em
  146.17 (o css da capa sem figura dava 2.3–3.3 pt mais alto e a figura 6.84 pt).

**Diferenças conhecidas** (não corrigidas): frame 55, o block fecha 0.85 pt antes do PDF; frame 53, `(\textit{K})`: o TeX põe a correção itálica depois do K (antes do ")"), o HTML não — a linha justificada
distribui os espaços um pouco diferente (< 1 pt, mesmas quebras); p66 a 0.53 pt.

**Correções de conteúdo (pedidas pelo professor)**: frame 38, `s = {0,1,2,3,4,7,6,5,8,9}` no `.tex` (era {0,…,9} em
ordem; a figura e o algoritmo dão 0-1-2-3-4-7-6-5-8-9); figuras `img/tsp2_4.pdf` e `tsp2_5.pdf` (frames 50 e 51): a partir
do 3 os candidatos (os 3 mais próximos: 4 = 87,4, 2 = 102,0, 1 = 116,0) eram {2, 4, **9**} (o 9 é só o 5º, 121,7) →
{2, 4, **1**}, e o sorteado passou de 9 para **1**. Sem o Ipe instalado, as duas figuras foram corrigidas no fluxo de
conteúdo do PDF (a linha `240 700 m 328 616 l` vira `… 160 616 l` e a ponta da seta é recalculada, 5 × 1.667); os
originais estão em `img/originais/`. **Não alteradas**: a mochila (frame 24) não tem capacidade; o
`\If{$s \cup e_i \leq $ C}` compara um conjunto com a capacidade; o template (frame 21) não tira o elemento infactível da
lista de candidatos.

#### Animações propostas para esta aula

Em ordem de prioridade (ganho didático × esforço). Coordenadas dos 10 pontos do TSP (centros na figura `tsp1`, pt):
0 (8.2, 164.2), 1 (44.2, 156.2), 2 (24.2, 92.2), 3 (124.2, 72.2), 4 (208.2, 96.2), 5 (228.2, 16.2), 6 (248.2, 64.2),
7 (252.2, 80.2), 8 (252.2, 148.2), 9 (212.2, 156.2). Vizinho mais próximo a partir de 0: 787.7; melhor ponto inicial
(4): 752.4; ótimo: 723.0 (0-1-9-8-4-7-6-5-3-2); a rota melhorada do `tsp6`: 727.7.

| # | Frames | Figura / conteúdo | Animação proposta |
|---|---|---|---|
| 1 | 34–38, 43 | vizinho mais próximo (`tsp1`–`tsp4`) | **implementada** (`js/anim/vizinho.js`, ver abaixo) |
| 2 | 39–42 | cruzamentos e rota melhorada (`tsp4.1`, `tsp5`, `tsp6`) | **implementada** (`js/anim/cruzamentos.js`, ver abaixo) |
| 3 | 47–51, 53 | semi-guloso (`tsp2_1`–`tsp2_5`) e semi-guloso iterativo | **implementada** (`js/anim/semiguloso.js`, ver abaixo) |
| 4 | 10–14 | xadrez (`xadrez1`–`xadrez5`) e *look-ahead* | **implementada** (`js/anim/xadrez.js`, ver abaixo; os frames 7–9, só com o tabuleiro vazio, ficaram com a imagem) |
| 5 | 21, 24, 29, 53 | template, mochila (tabela e guloso executável) e semi-guloso iterativo | **implementadas**: template (21) no `js/anim/template.js` (exemplo: Kruskal), mochila (24, 29) no `js/anim/mochila4.js`, semi-guloso iterativo (53) no `semiguloso.js` (ver abaixo) |
| 6 | 15–17 | árvore de métodos (`taxon1`, `taxon2`) | **implementada** (`js/anim/arvoreg.js`, ver abaixo) |

#### Componente desta aula — `js/anim/vizinho.js` (vizinho mais próximo, frames 34–38 e 43)

`span.anim.pl.vz` em volta da `<img>` de cada frame (colocado pelo `ajustes_aula4.py`, `wrap_img`): a imagem do PDF fica
invisível reservando o espaço e o SVG redesenha a figura no quadro do Ipe (268.4 × 180.4, `scale=0.7`), com a geometria
do `figura_geometria.py img/tsp4.pdf`: pontos r = 3 `#00008b`, arestas pretas de 0.8 de centro a centro, setas do Ipe
5 × 1.667 com traço 0.8 (ponta no centro do ponto, por cima dele), rótulos em **LM Roman 5** 11.21 (`fonts/lmroman5-regular.otf`,
copiada do MiKTeX; `@font-face` na seção "vizinho" do css). Estados finais conferidos contra o PDF (coincidem).

| Frame | Estado (de) | O que faz |
|---|---|---|
| 34 | `pts` (`vazio`) | os 10 pontos brotam da esquerda para a direita |
| 35 | `s0` (`pts`) | onda e anel no ponto 0 (o anel marca o ponto atual); "ordem: 0" |
| 36 | `t1` (`s0`) | **círculo de busca** (tracejado; máscara de bordas suaves — desfoque de 7 — que vai 150 além da figura dos lados, 14 em cima e só 4 embaixo, onde começa o texto; os pulsos e legendas ficam fora da máscara, inteiros mesmo nos pontos da borda) cresce do ponto atual até tocar o mais próximo livre (pulso dourado); a aresta cresce atrás de uma ficha, a seta brota, o comprimento soma e o anel passa para o novo ponto |
| 37 | `t2` (`t1`) | idem a partir do 1: o círculo alcança antes o 0, que **pisca em cinza com "já está na rota"** e é ignorado, e segue até o 2 (é o "que ainda não está na rota!" do slide) |
| 38 | `t9` (`t2`) | os 7 passos restantes, mais rápidos (os pontos já visitados que o círculo alcança só piscam), e a volta ao 0 ("volta ao início"); ~7 s |
| 43 | `obs` (`t9`, `data-painel="inicio"`) | a rota do slide fica; à direita entra o painel (fundo branco: o círculo de busca dos cliques passa por baixo dele) **"comprimento por ponto inicial"**: para cada início a rota do vizinho mais próximo passa em azul-claro e a barra cresce; linha vermelha = rota ótima (723,0); no fim o melhor início (4: 752,4) fica verde |

Acréscimos que ficam no estado final: anel do ponto atual (35–37), "comprimento" e "ordem: 0→1→…" (canto de cima à
esquerda, área vazia da figura; a ordem é escrita sem espaços porque o ponto 5 está em x = 228) e o painel do frame 43.
**Interação (frame 43)**: clicar num ponto da figura ou numa linha do painel refaz a rota a partir daquele início
(passos rápidos, metade do tempo), a linha fica em destaque e aparece "↺ rota do slide". Qualquer troca de frame/passo
volta à rota do slide (início 0). Comprimentos (pt da figura): 0 → 787,7; 1 e 3 → 758,2; 2 → 828,2; 4 → 752,4;
5 → 836,2; 6 → 882,4; 7 → 884,9; 8 → 784,8; 9 → 787,2; ótimo 723,0 (0-1-9-8-4-7-6-5-3-2).

**Observação**: a equação do slide 38 foi corrigida para a ordem mostrada (0→1→2→3→4→7→6→5→8→9).
**Verificação**: com a `<img>` invisível, o `figcmp.py`/`linhas.py` acusam "PDF tem 1 figura, HTML 0" nas páginas 36–40 e
45 — é esperado (a figura é o SVG); conferir essas páginas pela sobreposição (`caps.sh` + `comparar.py`).

#### Componente desta aula — `js/anim/semiguloso.js` (semi-guloso, frames 47–51 e 53)

**Regra (a do slide, "os p% mais próximos")**: a cada passo os candidatos são os ⌈p · n⌉ pontos livres mais próximos do
último ponto (n = pontos ainda livres) e um é sorteado com a mesma probabilidade; p = 33% e início no 0, como nas figuras
(3 candidatos de 9 e 3 de 8). A lista **encolhe** com n (⌈33% · 2⌉ = 1 no fim). Simulação nesta instância (comprimentos
em pt da figura; guloso = 787,7, ótimo = 723,0): melhor de 31 execuções = 748,3 (mediana), menor que o guloso em 94%
das vezes; melhor de 101 ≈ 727,7. (Com **k fixo = 3** em todos os passos a média sobe para ~1110 e a melhor de 30 não bate o
guloso — a análise das animações tinha usado essa variante por engano.) p = 0 → 1 candidato → vizinho mais próximo.
A parte pura (`cands`, `semi`, `rng` = mulberry32) fica em `window.SemiGuloso` e roda no Node (as sementes foram
escolhidas assim: `global.window = {}; eval(arquivo)`).

`semiguloso` (frames 47–51): `span.anim.pl.sg` em volta de cada `<img>` (ajustes_aula4.py), figura redesenhada no quadro
do Ipe (`scale=0.9`): pontos/rótulos como no `vizinho.js`, rota em traço 1.2, candidatos pontilhados (0.8, `1 3`), setas
5 × 1.667. Estados finais = PDF (com as figuras corrigidas). Textos no canto de cima, à esquerda (o LM Sans não tem ⌈ ⌉:
"candidatos: 33% de 8 = 2,7 → 3").

| Frame | Estado (de) | O que faz |
|---|---|---|
| 47 | `pts` (`vazio`) | os pontos brotam |
| 48 | `rcl0` (`pts`) | anel no 0; o círculo de busca (máscara suave, como no vizinho) cresce até o 3º mais próximo; cada candidato que ele alcança ganha um halo dourado e a seta pontilhada é traçada |
| 49 | `sel0` (`rcl0`) | sorteio: um destaque dourado salta entre os candidatos, cada vez mais devagar, e para no 3; as outras setas somem e a aresta 0→3 cresce atrás da ficha |
| 50 | `rcl1` (`sel0`) | candidatos a partir do 3: 4, 2, 1 |
| 51 | `sel1` (`rcl1`) | sorteio → 1 (aresta 3→1) |
| 51 | `fim` (passo 2 novo; `data-steps="2"`) | a rota é completada sorteando (semente 6: 0→3→1→9→8→4→7→6→5→2→0 = 947,7 — a melhor completação possível depois de 0→3→1; todas passam de 947) e fecha em 0; "pior que o vizinho mais próximo (787,7)". Botão **↻ sortear outra rota** (à direita da figura): outra rota a partir do 0, com Math.random |

`semiiter` (frame 53, `data-steps="8"`; `span.anim.si` filho do `<section>`, svg do tamanho do slide): mesma ideia do
`buscaopt.js` da aula 3 — o `.algorithm` encolhe (`scale(0.62)`, origem no canto) e a linha em execução ganha `alg-on`. À
direita, o mapa (x 290, y 84, escala 0.535) com s_c (azul) e s_b (verde, largo); embaixo do algoritmo, o gráfico
(x 46–278, y 184–228): f(s_c) de cada execução (pontos), f(s_b) (degraus verdes), referências "vizinho mais próximo 787,7"
(tracejada) e "ótimo 723,0" (pontilhada vermelha), rótulos com contorno branco por cima de tudo. Demonstração com a
semente 11 (K = 30, p = 33%): s_c inicial 950,9; k = 1: 824,3 < 950,9 ✓; melhor 743,7 em k = 19.

| Passo / estado | O que faz |
|---|---|
| 1 `p` | PDF |
| 2 `i0` | o algoritmo encolhe; s_c = semi_guloso(33%) é traçada; 1º ponto do gráfico |
| 3 `b0` | s_b = s_c (a rota verde é traçada por baixo) |
| 4 `f1` | for / s_c = semi_guloso(p): outra rota (k = 1) |
| 5 `if1` | "824,3 < 950,9 ✓ s_c é melhor" |
| 6 `mv1` | s_b = s_c |
| 7 `run` | k = 2…30: as linhas acendem a cada iteração, a rota azul troca, o gráfico enche; quando melhora, s_b = s_c (verde) |
| 8 `ret` | return s_b: a rota verde pulsa; "melhor de 31 execuções (p = 33%): 743,7 / melhor que o guloso (787,7)"; **controles**: p (0, 10, 20, 33, 40, 50, 60%), K (10, 30, 100) e **↻ rodar de novo** (Math.random). Com p = 0 todas as execuções dão 787,7 ("igual ao guloso"), a mensagem do frame 55 |

Verificação: os estados finais dos frames 47–51 e o passo 1 do 53 coincidem com o PDF recompilado; as transições foram
conferidas com o `instante.sh` (relógio falso) e os controles com cliques sintéticos (p = 0 → 787,7; K = 100 → 727,7).

#### Componente desta aula — `js/anim/mochila4.js` (mochila, frames 24 e 29)

Reaproveita o modo "tabela" do `mochila3.js` da aula 3 (que veio do `mochila.js` da aula 2): a barra da mochila
(`.mo-barwrap`, `.mo-bar`, `.mo-seg`, `.mo-cap`, `.mo-stats`, `.mo-msg`, `.mo-btns` — estilos já presentes no css), a paleta
`COL` dos itens, as colunas da tabela coloridas quando o item está na mochila e a força bruta do ótimo (2⁸ = 256
combinações). O slide não dá a capacidade: **C = 150** (a da aula 3, "capacidade de 150"), ajustável de 5 em 5
(15 a 310). Parte pura em `window.Mochila4` (`greedy(critério, C)`, `opt(C)`).

| `data-anim` / estados | Frame | O que faz |
|---|---|---|
| `mochila4` (`vazio`, `demo`; `data-steps="2"`; `span.anim.mo3` de tamanho zero como 1º filho do center da tabela) | 24 | passo 2 (novo): abaixo da pergunta do slide (posição medida do `<p>`), um painel compacto: "Mochila C = − 150 +", peso / C, valor, botões "ótimo" e "limpar", a barra (rótulo "C = …" embaixo dela) e a mensagem ("✓ ótimo: a melhor das 2⁸ = 256 combinações", "cabe, mas o ótimo é …", "✗ excede a capacidade em …"). Clicar numa coluna da tabela põe/tira o item (a coluna fica com a cor dele) |
| `mochexec` (`p`, `i0`, `ord`, `f1`, `if1`, `add1`, `run`, `ret`; `data-steps="8"`; `span.anim.mx` filho do `<section>`) | 29 | como o `buscaopt.js` da aula 3: o `.algorithm` encolhe (`scale(0.62)`) e a linha em execução ganha `alg-on`. À direita, a lista dos itens (valor, peso, v/p; x 290, y 40); embaixo do algoritmo, a mochila (x 30, y 127), a mensagem do passo e, no fim, a comparação. `i0` s = ∅ (lista na ordem da tabela) · `ord` as linhas deslizam para a ordem de E_s (transição do css) · `f1` e₁ = PS4 · `if1` "PS4: 0 + 25 = 25 ≤ 150 ✓ cabe" · `add1` s = s ∪ {PS4} (o segmento entra na barra) · `run` os outros 7 itens (Ipod, Abobrinha e H₂O "✗ não cabe") · `ret` "return s: valor 95, peso 145" + comparação (guloso por valor 95 ✓ ótimo; por valor/peso 95 ✓ ótimo; ótimo 95) e **controles**: C (− / +; a comparação e a mochila são recalculadas na hora), "ordenar por valor | valor/peso" e "↻ rodar o algoritmo" (a execução animada com o critério e a capacidade escolhidos) |

Nesta tabela ordenar por valor nunca perde para ordenar por valor/peso e é sempre ótimo (C = 1…310); valor/peso perde em
C = 25–39 e 160–194 (C = 170: 97 × 95, "✗ 2 abaixo do ótimo"; C = 30: 30 × 25). Verificação: o passo 1 dos dois frames
continua igual ao PDF; os passos e os controles foram conferidos com `instante.sh` e cliques sintéticos.

#### Componente desta aula — `js/anim/cruzamentos.js` (cruzamentos e rota melhorada, frames 39–42)

Mesma geometria do `vizinho.js` (pontos, rótulos em LM Roman 5, setas 5 × 1.667, traço 0.8; vermelho das figuras =
`#ff0000`). `span.anim.pl.cz` em volta da `<img>` de cada frame (ajustes_aula4.py: as duas `tsp4.1` na ordem, depois
`tsp5` e `tsp6`); painel HTML à direita da figura (`.cz-painel`, 104pt, centrado na vertical, como o `.vz-painel`).
"comprimento" e "ordem" no canto de cima, à esquerda, como no vizinho (continuidade com o frame 38).

**Como a tsp4.1 vira a tsp5** (conferido nas setas das figuras): duas trocas de 2 arcos (2-opt).
Troca 1: saem 4→7 e 5→8 (os que se cruzam, em (240,6; 84,4)), o trecho 7→6→5 se inverte, entram 4→5 e 7→8:
787,7 → 757,2 (−30,5). Troca 2: saem 9→0 e 1→2, o arco 0→1 se inverte (por isso ele é vermelho na tsp4.1), entram
9→1 e 0→2: → 727,7 (−29,5). Os arcos da troca 2 **não se cruzam** (o painel diz isso). 727,7 é ótimo local do 2-opt
(nenhuma troca de 2 arcos melhora), mas não o ótimo (723,0 = 0-1-9-8-4-7-6-5-3-2). Curiosidade não usada: o 2-opt de
melhor troca a partir do vizinho mais próximo chega ao ótimo em 2 trocas, começando por (3→4, 5→8), ganho 35,3 — maior
que o do cruzamento.

| Frame | Estado (de) | O que faz |
|---|---|---|
| 39 | `ruins` (`nn` = tsp4 toda preta) | 4→7 e 5→8 piscam (engrossam duas vezes) e ficam vermelhos; anel dourado e "cruzamento" no ponto de cruzamento; depois 9→0 e 0→1 ficam vermelhos (= tsp4.1) |
| 40 | `porque` (`ruins`) | painel "por que o cruzamento piora a rota?": 4→7 + 5→8 = 46,8 + 134,2 = 181,0 (vermelho) contra 4→5 + 7→8 = 82,5 + 68,0 = 150,5 (verde, tracejado também na figura); nota: os arcos que se cruzam são as diagonais do quadrilátero 4-5-7-8 e dois lados opostos sempre somam menos (desigualdade triangular), logo **trocar os arcos que se cruzam sempre encurta a rota** (−30,5) — a frase do slide |
| 41 | `melhora` (`porque`) | painel "trocas de 2 arcos" (registro); troca 1 e troca 2: os arcos que saem piscam e somem, as pontas de seta do trecho invertido correm para a outra ponta e viram (o trecho fica vermelho na "ordem"), os arcos novos crescem em vermelho (os tracejados somem), o comprimento desce e a linha da troca entra no painel; no fim "redução −60,0 (−7,6%)". Estado final = tsp5. ~9 s |
| 42 | `final` (`melhora`) | os arcos vermelhos ficam pretos (= tsp6) |
| 42 | `otimo` (passo 2 novo; `data-steps="2"`) | "Nenhuma outra troca de 2 arcos melhora: ótimo local"; a rota ótima (723,0) é traçada por baixo em verde largo translúcido; "Sem cruzamentos não basta para ser ótima" |

Verificação: os estados finais (passo 1) dos frames 39–42 coincidem com o PDF na região da figura (mesmo nível do
frame 38 do vizinho); as transições foram conferidas com o `instante.sh`.

#### Componente desta aula — `js/anim/xadrez.js` (xadrez guloso, frames 10–14)

Desenho = camadas das figuras do Ipe: `js/anim/dados/xadrez.js`, gerado por
`python html/ferramentas/figura_camadas.py xadrez html/js/anim/dados/xadrez.js img/xadrez0.pdf … img/xadrez5.pdf` (da
pasta da aula; o `ajustes_aula4.py` põe o `<script>` dos dados antes do `xadrez.js`). Tabuleiro 128.4 × 128.4 (casas de 16;
casa f, r com canto em x = 0.2 + 16f, y = 0.2 + 16(7 − r)); cada item é atribuído a uma casa pelo centro da caixa; setas =
itens `#8b0000`. `span.anim.pl.xq` em volta da `<img>` (a classe `xz` já é dos frames, nos ajustes medidos). As peças
brancas do Ipe não têm contorno (estão em casas escuras); nas jogadas clicadas elas ganham contorno de 0.35.

Posição (frame 10, brancas jogam): brancas Dc3, Rc1; pretas Db8, Rg8, Bg7. Parte pura em `window.Xadrez` (gerador de
lances só de rei, dama e bispo, valores do slide; roda no Node): 26 jogadas legais (Rb1 e Rb2 são ilegais: coluna b da
dama preta). Olhando uma jogada à frente (melhor captura das pretas em resposta): **Dxg7+** +3 agora, −6 depois (Rxg7);
**12** jogadas valem 0 (dama numa casa segura: Dd3, De3, Df3, Dh3, Da3, Dc4+, Dc5, Dc6, Dc2, Dd2, De1, Da5); **13** perdem a
dama (−9): dama em casa atacada ou rei que se move deixando a dama em c3, atacada pelo bispo de g7.

Placar acrescentado acima do tabuleiro (texto do svg, y = −4.6): "Σ pretas = …" e "Σ brancas = …" (rei não conta) — o
Σ do slide 9.

| Frame | Estado (de) | O que faz |
|---|---|---|
| 10 | `pos` (`vazio`) | as peças brotam uma a uma; o placar conta até 12 e 9 |
| 11 | `seta` (`pos`) | o guloso avalia as 26 jogadas: um ponto em cada casa de destino; em g7 um anel dourado e "+3" (a única que reduz os pontos das pretas); os outros somem, a seta c3→g7 é traçada (= xadrez2) |
| 12 | `cap` (`seta`) | a dama desliza até g7, o bispo some ao ser alcançado; Σ pretas 12 → 9 ("−3") |
| 13 | `ameaca` (`cap`) | a seta curva do rei é traçada; anéis vermelhos na dama |
| 14 | `perde` (`ameaca`) | o rei desliza até g7, a dama some; Σ brancas 9 → 0 ("−9") |
| 14 | `olhar` (passo 2 novo; `data-steps="2"`) | a caixa "PERDEU A DAMA!" sobe até o topo do tabuleiro e embaixo dela entra o painel **"Olhando uma jogada à frente"**: as 26 jogadas em 3 linhas (guloso: Dxg7+ +3 / −6; "olhando à frente": as 12 de saldo 0; as 13 de −9) e a conclusão. **Clicar numa jogada** a executa a partir da posição inicial, com a melhor resposta das pretas, e mostra a conta ("Dxg7+ → Rxg7: +3 − 9 = −6") |

O painel fica dentro do `.fc` (que nestes frames tem `transform`) e é posicionado pelas medidas da caixa e do tabuleiro.
Verificação: o tabuleiro dos frames 10–14 difere do PDF no mesmo nível do frame 9 (imagem original); transições e
cliques conferidos com o `instante.sh` e cliques sintéticos (Dxg7+, Da3 → 0, Dd4 → Bxd4 −9).

#### Componente desta aula — `js/anim/template.js` (template executável, frame 21)

`span.anim.kr` filho do `<section>` (`data-steps="8"`, svg do tamanho do slide; mesmo esquema do `semiiter`/`mochexec`:
o `.algorithm` encolhe para 0.62 e a linha executada ganha `alg-on`). Exemplo escolhido: **árvore geradora mínima
(Kruskal)**, citado no frame 6 como guloso que dá o ótimo — a mochila ficou de fora de propósito, porque é o exercício
dos frames 24–29. Mapeamento mostrado embaixo do algoritmo: E = arestas; seleciona-elemento = a de menor peso;
factível = não forma ciclo; completa = n − 1 = 5 arestas. Grafo de 6 vértices (A–F) e 9 arestas à direita (x 292, y 74,
140 × 100); embaixo do algoritmo, a lista dos candidatos em fichas (ordem de peso; verde = em s, riscada = rejeitada,
dourada = atual), s com o peso e a mensagem do passo.

Pesos da demonstração: E–F 1, B–E 2, A–E 3, A–B 4, A–D 5, D–E 6, B–C 7, C–F 8, C–E 9 → aceitas E–F, B–E, A–E, A–D, B–C
(peso 18 = ótimo); **A–B e D–E rejeitadas** (A–E–B e D–A–E já ligam as pontas: o caminho em s fica com um halo
vermelho); C–F e C–E nem são examinadas (s completa). As rejeitadas saem dos candidatos — o template do slide só exclui
as que estão em s (sem isso o while não terminaria); a mensagem final diz isso, o texto do slide não foi alterado.

| Passo / estado | O que faz |
|---|---|
| 1 `p` | PDF |
| 2 `i0` | o algoritmo encolhe; grafo, mapeamento e lista entram; s = ∅ |
| 3 `w1` | while: "s tem 0 de 5 arestas → incompleta" |
| 4 `sel1` | e₁ = E–F (a mais barata; aresta e ficha douradas) |
| 5 `if1` | "factível: E e F não estão ligados em s ✓" |
| 6 `add1` | s = s ∪ {E–F} (verde) |
| 7 `run` | as outras iterações (while → seleciona → if → adiciona ou descarta), ~12 s; no fim "5 de 5 → completa: sai do laço" e as rejeitadas |
| 8 `ret` | return s: peso 18; "ótimo (força bruta): 18 ✓"; botão **↻ outro sorteio de pesos** (1 a 9 embaralhados, Math.random): o template roda de novo, mais depressa, e confere com a força bruta |

Verificação: o passo 1 coincide com o PDF (sobreposição); passos, rejeição e botão conferidos com o `instante.sh` e
clique sintético.

#### Componente desta aula — `js/anim/arvoreg.js` (árvore de métodos, frames 15–17)

Adaptado do `arvoremr.js` da aula 3 (mesmos pedaços: aresta traçada a partir do pai, ponta que brota, rótulos palavra
por palavra, caixa que se abre da esquerda para a direita). Dados: `js/anim/dados/taxon.js`, gerado por
`python html/ferramentas/figura_camadas.py taxon html/js/anim/dados/taxon.js img/taxon1.pdf img/taxon2.pdf` (da pasta
da aula); o `ajustes_aula4.py` põe o `<script>` dos dados antes do `arvoreg.js`. Quadro 436.4 × 173.85; a taxon2 só
acrescenta a ligação pontilhada (item 31, traço `1 3`) e sua ponta (32), a caixa (33) e "Construtivas gulosas" (66,
67) — as pontas 3/4, 6/7, 23/24 trocam por versões quase iguais. Níveis e pontas da taxon1 estão no código (`LEVELS`,
`HEAD`). A aresta pontilhada é revelada por uma máscara (a própria aresta engrossada, traçada aos poucos), para o
pontilhado não se misturar com o tracejado da animação. `span.anim.pl` em volta de cada `<img>`.

| Frame | Estado (de) | O que faz |
|---|---|---|
| 15 | `taxon1` (`vazio`) | a árvore cresce nível a nível a partir de "Métodos de otimização" |
| 16 | `taxon2` (`taxon1`) | "Heurísticas" pulsa; a ligação pontilhada é traçada, a ponta brota, a caixa se abre e "Construtivas gulosas" entra; a caixa pulsa (dourado) |
| 17 | `taxon2t` (`taxon2`; apelido da taxon2, como o "…5p" da aula 3) | "Eles são específicos…": halo azul em "Heurísticas específicas"; "…mas também existe um *template* genérico!": etiqueta "+ template genérico" sob a caixa (os dois acréscimos ficam no estado final) |

Verificação: os estados finais coincidem com o PDF (sobreposição; a imagem de referência em 192 dpi mostra as arestas
"pontilhadas" e a seta vertical até "Heurísticas" quase sumida por serrilhado — em 600 dpi são linhas sólidas, como no
HTML).

## 6. Como criar uma nova animação a partir de uma figura

1. **Extraia a geometria** da figura PDF original:
   `python ferramentas/figura_geometria.py img/minhafigura.pdf`
   → círculos (nós), linhas/curvas com cor, espessura e tracejado, textos com fonte, tamanho e
   linha de base, em pt com origem no canto superior esquerdo (igual ao SVG).
2. Monte o SVG com `viewBox="0 0 W H"` (W×H = tamanho natural) e largura `W × scale` pt (o `scale`
   do `\includegraphics`). Use as mesmas espessuras e cores → o estado final fica idêntico à figura.
   Rótulos: `KaTeX_Main` (Computer Modern/Latin Modern Roman) e `KaTeX_Math` itálico para variáveis.
   Anel de nó típico do Ipe: `circle r=0.93 fill=#fff stroke-width=0.54` (anel de 1.2 / 0.66).
3. Defina os **estados** (um por figura do PDF, e estados extras para passos novos) e escreva `snap`
   e `play` (o `play` anima a diferença entre dois estados).
4. No `index.html`, troque o `<img>` por `<span class="anim" data-anim="..." data-from=".." data-state="..">`
   e inclua o `<script src="js/anim/arquivo.js">` (o conversor inclui automaticamente os arquivos de `js/anim/`).
5. **Teste**: `node ferramentas/verificacao/filmar.js index.html <frame-anterior> ArrowRight 250 12 quadros x,y,w,h`
   e `python ferramentas/verificacao/tira.py quadros tira.png 4`; confirme o estado final com
   `capturar.js` + `comparar.py`.

Padrões que funcionaram bem: ao avançar, o que é novo **aparece em sequência** (aresta cresce, nó "brota"
com leve *overshoot* `ease.back`, rótulo surge); destaques temporários em cor e negrito que voltam ao normal;
transições entre frames vizinhos com a mesma figura em vez de troca seca; passos extras via `data-steps`.

### Sequências de figuras quase iguais (`fig.js`)

Quando uma figura do PDF vira outra acrescentando ou tirando elementos (setas, rótulos, destaques),
não é preciso redesenhar nada:

```bash
cd img   # pasta das figuras PDF
python ../html/ferramentas/figura_camadas.py CENA ../html/js/anim/dados/CENA.js fig1.pdf fig2.pdf fig3.pdf
```

- As figuras precisam ter o **mesmo quadro** (o Ipe desenha um retângulo branco em volta; é o caso aqui).
- O script lista, para cada figura, os itens que entram (+) e saem (−) — confira se a diferença faz sentido.
- No `index.html`: `<script src="js/anim/dados/CENA.js">` antes de `fig.js`, e no frame
  `<span class="anim" data-anim="fig" data-fig="CENA" data-from="fig1" data-state="fig2">`
  (estados = nomes das figuras, mais `vazio`).
- Em `SCENES` (no topo de `fig.js`): `scale` (= `scale` do `\includegraphics`), `rise` (casas sobem do chão),
  `order: 'x'` (tudo da esquerda para a direita), e efeitos: `ref`, `travel`, `shake`, `stamp`, estados `extra`.
- Os dados ficam em `js/anim/dados/` (específicos desta aula; o conversor não os inclui em outras aulas).

### Gráficos do pgfplots em 3D (`surface3d.js`)

- A projeção do pgfplots (vista padrão `view={25}{30}`) é deduzida dos **cantos da caixa** no PDF
  (A = (xmin,ymin,zmin), B = (xmax,ymin,zmin), D = (xmin,ymax,zmin), T = (xmin,ymin,zmax)):
  `sx = (B−A).x / cos25°`, `sy = (B−A).y / (sin25°·sin30°)`, `kz = −(T−A).y / (sy·cos30°)`;
  centro da caixa = A + (ex+ey+ez)/2. Com isso a renderização ao vivo coincide com a imagem.
- O pgfplots **amplia o eixo z em 10% do intervalo dos dados** de cada lado (x e y não).
- Colormap padrão `hot`: azul → amarelo → laranja → vermelho (3 trechos iguais); cor da face = média
  dos 4 cantos; aresta = 80% da cor (`mapped color!80!black`), 0.3985 pt.
- Desenho em `<canvas>` com algoritmo do pintor; caixa: arestas das faces de trás.
- Parado, mostra a **imagem original**; o canvas só aparece ao girar/animar (troca imperceptível).
- Para um gráfico novo: acrescente uma entrada em `PLOTS` (função, domínio, amostras, estilo `surf`/`mesh`,
  cantos A/B/D/T lidos com `figura_geometria.py`, rótulos com posições do PDF).

---

## 7. Armadilhas conhecidas

- **Teste de animação no Chrome headless com `--virtual-time-budget`** (aula 2): o `requestAnimationFrame` não avança,
  então tudo que usa `h.tween` fica parado no 1º quadro na captura (`setTimeout` e transições CSS andam). Para capturar
  um instante no meio de uma animação, injete antes
  `window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16)` (ou use o `filme.sh`, que já
  troca o relógio). O `filme.sh` copia só o `svg` do `span.anim`: componentes sem SVG (mochila) ou com coisas fora do
  quadro (painel do BPP no frame 38) precisam de captura da página inteira.

- **Não rode o conversor sobre um `index.html` com animações** (ele se recusa sem `--forcar`).
- Bordas CSS finas são arredondadas para pixels inteiros → use `box-shadow: inset` ou `linear-gradient`.
- Margens em contêineres flex **não colapsam** (como as colas do TeX, que somam) — o layout usa flex de propósito.
- `getTotalLength()`/medidas em elementos com `display:none` dão 0: meça só com o frame visível.
- Medir texto antes de todas as fontes carregarem dá larguras erradas (fonte reserva) — sempre esperar `document.fonts.load`.
- SVG em `<img>` recorta conteúdo fora da CropBox; o `\includegraphics` do LaTeX não recorta.
- Ao inserir componentes por script, cuidado com imagens repetidas (a mesma figura em vários frames):
  embrulhe **a ocorrência certa** (já aconteceu de embrulhar duas vezes a mesma).
- **(Para o Claude)** no Bash deste ambiente (Git Bash no Windows), `\\` dentro de comandos pode virar `\`
  antes de chegar ao Python/sed — isso já corrompeu comentários (`\a` → caractere BEL). Para editar código com
  barras invertidas, use as ferramentas Edit/Write, ou `bytes([92])` no Python.
- **(Para o Claude)** saída do Python no Windows: use `PYTHONIOENCODING=utf-8`; leia JSON com `encoding='utf-8'`.
- PDF de referência renderizado pelo poppler mostra linhas pontilhadas finas mais apagadas do que o navegador —
  diferença só de renderização.

---

## 8. Se a próxima apresentação for diferente

| Mudança no .tex | O que ajustar |
|---|---|
| outra cor de estrutura | `--myblue` (e tons derivados: `--foot-l` = rodapé esquerdo, `--foot-r`, `--block-title`, `--block-body`) em `beamer.css` |
| outro tema Beamer (não Boadilla) | rodapé, blocos, títulos e capas mudam — medir o PDF novo (`python ferramentas/figura_geometria.py aula.pdf:5` lista cores, retângulos e textos da página 5) e recalibrar `beamer.css` |
| `aspectratio` ≠ 169 ou fonte ≠ 11pt | dimensões do slide, `--textwidth`, tamanhos e entrelinhas: recalibrar a partir do PDF |
| `\usepackage[T1]{fontenc}` | desligar a regra "hifenizar só antes do primeiro acento" (`hyph` em `slides.js`) |
| `\frenchspacing` | desligar `markSpaceFactors` em `texbreak.js` |
| idioma ≠ português | trocar `lib/hyphen/pt.js` pelos padrões do idioma (pacote npm `hyphen`) e `lang` no `<html>` |
| margens diferentes (`\setbeamersize`) | `.fc` left/right e `TEXTWIDTH` em `tex2html.py` |

---

## 9. Pedido sugerido ao Claude para uma nova aula

> "Leia `html/contexto.md` da aula *5.0 - Algoritmos de solução única - Conceitos*. Converta a
> apresentação `<arquivo>.tex` desta pasta para HTML com `ferramentas/tex2html.py`, verifique a
> fidelidade com os scripts de `ferramentas/verificacao/` e corrija o que for preciso. Depois,
> proponha animações para as figuras que mais ganham com movimento."

---

## PO I — Aula 1.0 (Introdução à Programação Linear) — conversão e ajustes do motor

Convertida em 2026-11-13 com o motor da aula 4.0 de Meta-heurísticas: **71 frames / 126 páginas, 32 figuras**. A primeira
animação (dieta) foi feita no mesmo dia (ver "Componente desta aula" no fim). Depois da cópia, os componentes de animação e os dados da aula de MH foram apagados (`js/anim/`
só tem o `core.js`), assim como o `ajustes_aula4.py`. A verificação usou um PDF **recompilado à parte** a partir do `.tex`
atual; desde 2026-11-13 (tarde) o `IntroPL.pdf` da pasta e o da raiz são esse PDF recompilado, com todas as correções.

**Reconverter** (da pasta da aula; a ordem importa). **Desde 2026-12-05** (ver "Atualização de 2026-12-05" abaixo):

```bash
python html/ferramentas/tikz2svg.py IntroPL.tex html            # só quando um desenho TikZ/tabela/macro mudar
python html/ferramentas/tex2html.py IntroPL.tex html --forcar
python html/ferramentas/ajustes_aula10.py html/index.html      # idempotente
```

(O `tabelas_aula10.py` não é mais usado: as tabelas viraram `booktabs` no `.tex` e são compiladas como figuras; ele
foi para `html/sem_uso/`.)

O `ajustes_aula10.py` pode ser rodado de novo (cada troca só acontece uma vez; o CSS da aula fica num
`<style id="ajustes-aula10">` no `index.html`, refeito a cada execução). Avisos esperados do conversor:
`\input`, `\linewidth`, `\tcbset`, `\mbox` (todos tratados pelos dois scripts).

**Resultado da verificação** (linhas de base de todas as páginas e passos contra o PDF, casadas pelo texto; figuras pela
posição exata): **todas as figuras a ≤ 0.4 pt**; linhas a ≤ 0.5 pt, exceto títulos de block centralizados
(até 1.16 pt: frames 27, 44, 45, 66), a 2ª caixa do frame 5 (0.63) e duas 2ªs linhas de item no frame 41 (0.73).
Tabelas, fórmulas KaTeX, notas e o parágrafo centralizado da bibliografia não são medidos linha a linha:
foram conferidos por sobreposição (ver "Verificação" abaixo).

### Mudanças no motor (só nesta cópia)

| Arquivo | Mudança |
|---|---|
| `ferramentas/tex2html.py` | `raster_dpi()`: PNG/JPG sem resolução gravada = **72 dpi** (como o pdfTeX). O PyMuPDF devolve 96 nesse caso, e 5 figuras (`micro.jpg`, `fanta.jpeg`, `punch.PNG`, `simplex3d.png`, `livros.png`) saíam com 3/4 do tamanho. JPEG com JFIF "unidade 0" (só proporção) também conta como 72 dpi |
| `js/slides.js` | `hyphenateText` ignora `.nohyph` (para `\mbox{...}`) |
| `css/beamer.css` | seção "PO I — aula 1.0" no fim: `.pdftab` (tabelas copiadas do PDF), `p.ctr` (parágrafo centralizado) |
| `ferramentas/verificacao/sem_node/caps.sh`, `medir_tl.sh` | variáveis `CHROME_PROF` (pasta do perfil do Chrome: aqui o `%TEMP%` é bloqueado, o Chrome saía na hora e o resultado era "SEM MEDIDAS") e `VTB` (orçamento de tempo virtual: 71 frames com todos os passos precisam de ~200000) |
| `ferramentas/verificacao/sem_node/linhas.py` | `TODAS=1` lista o dy de **cada** linha casada |
| `ferramentas/verificacao/sem_node/desloc_frames.py` | novo: junta o dy de linhas e figuras por frame (todos os passos) e separa os frames com desvio **uniforme** (sugere `translateY`) dos que têm espaçamento interno diferente. Use `figcmp.py ... 0` (lista todas as figuras, não só as que estão fora) |
| `ferramentas/tabelas_aula10.py` | novo (ver abaixo) |
| `ferramentas/ajustes_aula10.py` | novo: edições à mão do `index.html` + CSS por frame |

### Construções novas desta aula

- **`tctabularx`** (tcolorbox + tabularx com colunas `S` do `cellspace`; 4 tabelas via `\input{tab1..4}`): o
  conversor não trata. O `tabelas_aula10.py` copia a geometria **do PDF**. Fundos, réguas e a borda arredondada
  viram um SVG em coordenadas do slide (filho direto da `<section>`), e o texto vira `<text>` de verdade, uma
  palavra por elemento, no x e na linha de base do PDF (acentos OT1 recompostos em Unicode; o `∑` do cmex10 vira
  `KaTeX_Size1` 0.75 em abaixo). O passo de cada palavra (`\onslide<n->`) é deduzido comparando as páginas do
  frame. Um `div.pdftab-hold` com a altura da caixa fica no fluxo (no frame da bibliografia, o texto e a figura
  continuam sendo posicionados pelo motor). Reproduz até as esquisitices do original (células desalinhadas pelo
  `S`, borda direita dobrada porque a tabularx transborda). **Se o conteúdo de `tab*.tex` mudar, recompile o PDF e
  rode o script de novo.** Cuidados do script: as réguas têm largura ou altura zero (`Rect.intersects` dá falso) e os
  trechos de um contorno precisam ser encadeados num subcaminho só (senão o preenchimento some).
- **`\footnote` dentro de `block`** (frames 25 e 44) = nota de *minipage*, como na tcolorbox da aula 4 de MH: marca
  "a" (cmssi8), nota em cmss9 dentro do bloco, régua de 0.4\linewidth = **161.49 pt**. No PDF: última linha de base →
  centro da régua 9.30; régua → linha de base da nota 10.46; nota → fim do corpo 6.79 (`.mpfn`).
- **`cases` com `\onslide` em cada linha** ("Por que linear?", frame 57): o conversor partia a fórmula. Viraram 5
  alternativas `data-only` com `\phantom{}` nas linhas ainda ocultas (é o que o `\onslide` faz: deixa invisível, ocupando
  espaço).
- **`\centering` antes do fim do parágrafo** (bibliografia): o TeX centraliza o parágrafo inteiro → `p.ctr`
  (quebra de linha do navegador, aqui igual à do PDF).
- **Capa sem figura**: o conversor emitia um `div.tp-img` vazio; sem figura o TeX centraliza título/autor/data
  (linhas de base 81.3 / 119.51 / 161.56).
- **Sumário com 9 seções**: mesmo passo do PDF (23.33 pt), tudo 4.61 pt mais baixo (o artefato das aulas 3 e 3.1 de MH).
- **`columns[T]` com `\hfill` explícito entre as colunas** (frames 26 e 27): o vão do meio é o dobro
  (16.49 | col | 32.99 | col | 16.49) e as colunas se alinham pelo topo; a figura (dentro de `figure`) fica 11.55 pt abaixo
  do topo do bloco. As margens do `center` dessas colunas foram zeradas no CSS: o `shrinkToFit` às vezes as zerava e
  às vezes não (o `top` relativo da coluna entra na medição dele), e o frame 26 mudava 7.7 pt entre execuções.
- **Figuras alternadas com `\only` numa linha centralizada** (frames 35 e 42): a quebra de linha entre os dois `\only`
  é um espaço, centralizado junto → no passo 1 a figura fica 1.83 pt (meio espaço) à esquerda; no passo 2 o
  `\only<1>` vazio não abre parágrafo e o espaço é ignorado. O conversor também não centralizava (`.figure > p`).
- **Altura explícita em todas as `<img>`** (`ajustes_aula10.py`, item 9): sem ela a altura fica 0 até a figura
  carregar, e a centralização do frame depende do tempo de carregamento.

### Regras do TeX encontradas nesta aula

- **`\justify` (ragged2e) é um `trivlist`** (`\trivlist\justifying\item\relax`), não só uma troca de alinhamento:
  acrescenta topsep (~9 pt) onde aparece. No começo de um frame centralizado, o conteúdo desce ~0.6 × 9 pt; no começo
  de um frame `[t]`, o topsep some; entre dois parágrafos (frame 64), acrescenta 9.02 pt entre eles. É a causa da maioria
  dos `translateY` por frame (frames 36, 37, 43, 56, 71...). Como nunca é fechado (`\endjustify`), provavelmente também é
  o que deixa o texto mais perto da figura nos frames `[t]` 28–33 (9.17 pt).
- **Texto de item seguido de lista interna** é composto com o `\baselineskip` do `\small` (11.96 pt): a lista interna
  troca a fonte antes do `\par` do item. O motor acerta no frame 5, mas não no 41 (ajuste item a item).
- **Fórmula logo depois de lista** e **figura depois de lista** ficam vários pt fora (frames 47–55): ajustes medidos.
- Frames que transbordam no TeX (log: `Overfull \vbox` nas linhas 382, 601 e 900 = frames 23, 44 e 68): o TeX não
  encolhe nada, mas o `shrinkToFit` encolhe as colas → ajuste medido (frame 44).

### Ajustes por frame (`ajustes_aula10.py`, CSS)

Classe `fN` em cada `<section>` (N = número do frame no rodapé do PDF). Deslocamentos uniformes (`translateY` do
`.fc`): frames 4, 6, 7, 25, 34–40, 42, 48, 51, 54, 56, 57, 61, 69, 71. Ajustes por elemento: 5 (subitens), 26/27
(colunas), 28–33 (texto depois da figura), 41 (itens), 43, 44, 47, 49, 52 (figura), 48, 52, 53, 55 (fórmula),
50 (item depois da fórmula), 51 (2ª caixa), 55 (2º item), 64 (2º parágrafo e block), 66 (1º block), 68 (figura).
Edições no HTML: `\mbox{Fantasie}` → `b.nohyph`; frame 44 "sistemático&nbsp;para" e frame 41 "do&nbsp;big-bang?"
(o Knuth–Plass do motor quebrava a linha num lugar diferente do PDF; no 44 a linha do PDF encolhe os espaços para 2.90 pt, dentro do
limite; a causa não foi investigada); frame 64: corpo do block ragged (`.block-body.rag`; no PDF os espaços são naturais e
o HTML herdava o justify do `.fc.jus`).

### Verificação (como foi feita aqui)

```bash
# PDF de referência: compilar o .tex numa cópia FORA da pasta (não sobrescrever o PDF original)
pdftoppm -png -r 192 IntroPL.pdf ref/p                       # 1210 px de largura = 192 dpi
export CHROME_PROF='C:\...\perfil_chrome' VTB=200000 PYTHONIOENCODING=utf-8
bash ferramentas/verificacao/sem_node/medir_tl.sh . medidas.txt
TODAS=1 python ferramentas/verificacao/sem_node/linhas.py IntroPL.pdf IntroPL.nav medidas.txt 0.5 > todas.txt
python ferramentas/verificacao/sem_node/figcmp.py IntroPL.pdf IntroPL.nav medidas.txt 0 > figs.txt
python ferramentas/verificacao/sem_node/desloc_frames.py todas.txt figs.txt IntroPL.nav
bash ferramentas/verificacao/sem_node/caps.sh index.html hs IntroPL.nav <páginas>   # capturas para o comparar.py
python ferramentas/verificacao/comparar.py ref hs sobreposicao <páginas>
```

Os elementos sem medida automática (KaTeX, tabelas SVG, notas `.mpfn`) foram conferidos na sobreposição. O
deslocamento vertical de uma fórmula pode ser medido correlacionando os perfis de tinta (PDF × HTML) numa janela
que contenha só a fórmula nas duas imagens.

**(Para o Claude)** No Bash deste ambiente, não deixe um comando lendo da entrada padrão (ex.: `cat > arquivo` sem
heredoc): ele trava até estourar o tempo limite.

### Animações propostas para esta aula (análise de 2026-11-13; item 1 implementado)

Regra herdada de MH: **o estado final de cada passo é idêntico ao PDF**; a animação só mostra a passagem entre
estados, e as interações ficam em passos extras (`data-steps`) ou dentro do próprio passo, sem mudar o que o PDF mostra.
Números de frame = rodapé do PDF.

**Estrutura das figuras** (`figura_camadas.py`): todas as sequências do Ipe são decomponíveis em camadas, sem redesenhar:
`USA2→3` +15 itens (depósitos), `→4` +19 (setas), `→5` −8 (setas que saem); `dieta1→5` montam a tabela (cabeçalho,
proteína/gordura, R$/kg, demanda, rótulos x1–x4); `WW2_1→2` +15 caixas vermelhas sobre a foto, `→3` +22 pontos azuis,
`→4` +6 triângulos, `→5` a foto sai e as caixas ficam sólidas, `→6` +37 ligações; `alocacao1→2` soldados nas células,
`→3` +4 círculos. O `fig.js` da aula 5.0 de MH (figuras em camadas) serve de base; não foi copiado para cá.

**Números calculados** (para as interações):
dieta, ótimo do modelo do frame 56: x = (8.38, 0, 0, 1.32), Z = 79.19; exercício (frame 71): A = 15, B = 10,
lucro 1600 (vértices (0,0), (20,0), (15,10), (0,20)); alocação 4×4 (frames 38–40): 24 planos, aptidão total de 9 a 20,
o plano do slide soma 12; 70! ≈ 1.20 × 10^100; idade do universo ≈ 4.35 × 10^17 s (10^6 op/s → 4.4 × 10^23;
10^9 op/ns → 4.4 × 10^35).

| # | Frames | Conteúdo | Proposta | Ganho | Esforço |
|---|---|---|---|---|---|
| 1 | 16–19, 46–56 | dieta: tabela → modelo | a tabela se monta célula a célula (16–19); nos frames de modelagem, cada coeficiente **voa da tabela para a fórmula** (coluna da banana → 7x₁ e 2x₁; linha R$/kg → Z), com a célula de origem destacada; nos frames 50–51 a conta 7·(1) + 0 + 2·(0.5)… é feita termo a termo com as barras de proteína e gordura subindo até as linhas de 60 e 30; frame 56: o modelo completo se monta. Passo extra: **calculadora da dieta** (controles x₁…x₄ → proteína, gordura, factível?, custo Z), que vira desafio ("quem acha a dieta mais barata?", ótimo 79.19) | alto: é o centro da aula (de tabela a modelo) | médio–alto (componente reaproveitável em 1.2 Modelagem) |
| 2 | 71 | exercício da ração (A, B) | passo extra, escondido até a turma tentar: plano A×B com as restrições M1 e M2 entrando uma a uma, região factível sombreada, reta de lucro deslizando até o ótimo (15, 10) = 1600; arrastar um ponto mostra lucro e restrições violadas | alto: antecipa o método gráfico e a geometria do Simplex | médio (componente "gráfico 2D" reutilizável nas aulas 1.3, 2.0, 5.0, 6.0) |
| 3 | 36–42 | alocação 70×70 e "70!" | 38–40: os soldados saem da coluna e entram nas células, os círculos das aptidões se desenham e a soma aparece; passo extra: **clicar para alocar** (4×4, soma ao vivo, comparar com o melhor = 20) e **força bruta** percorrendo os 24 planos; 41: escala logarítmica em que cada cenário ("milhão por segundo", "bilhão por ns", "superfície da terra", "10^40 terras") cresce como uma barra e para longe de 70! ≈ 10^100; contador n! de 4 a 70 | alto: torna a explosão combinatória tangível (motiva todo o curso) | médio |
| 4 | 9–15 | distribuição (portos → depósitos) | portos surgem com a capacidade, depósitos "caem" com a demanda, setas se traçam a partir de cada porto (custo ∝ distância: espessura ou rótulo); 14: setas fora do plano somem e as do plano engrossam com a quantidade; latas percorrendo as rotas; tabela do 15 preenchida a partir do mapa | médio–alto | baixo–médio (camadas) |
| 5 | 57 | "Por que linear?" | cada linha entra e o termo não linear pulsa; passo extra: **teste de linearidade**: dobrar as variáveis (controle) dobra o lado esquerdo só nas lineares (proporcionalidade) e somar soluções (aditividade); minigráfico reta × parábola (x₁²) e plano × sela (x₁x₂) | médio–alto: são as hipóteses da PL | médio |
| 6 | 28–33 | WW2: do mundo ao modelo | sobre a foto, as caixas do maquinário se desenham uma a uma, depois as pessoas e os recursos; a foto se dissolve e as caixas ficam sólidas ("isolando os termos"); as ligações crescem entre os elementos | médio (narrativa forte) | baixo (camadas) |
| 7 | 44 | o método Simplex | o simplex padrão (θ ≥ 0, Σθ = 1) em 3D girável no lugar do `simplex3d.png` (parado = imagem original, como no `surface3d.js` de MH); clique num ponto mostra θ | médio (ponte para 1.3) | médio |
| 8 | 5, 15, 22, 45, 58–63 | listas e tabelas com `\onslide` | entrada suave (fade/deslize curto) em vez de troca seca; nas tabelas de análise (15, 22), cada resposta entra na célula com destaque da linha. **Perguntas de previsão** (GAMIFICACAO.md) cabem exatamente nesses pontos | médio | baixo (regra geral no `core.js`/CSS) |
| 9 | 7, 35, 42, 43, 64 | figuras ilustrativas | 7: a seta "modelagem" se traça do sistema à representação; 35: o círculo se desenha em Dantzig e o rótulo desliza; 42: "VS" entra com impacto; 43: o cartão perfurado é furado coluna a coluna; 64: o modelo da dieta digitado em MathProg (GUSEK) e "resolvido" (resultado pré-calculado) | baixo | baixo |

**Situação**: item 1 **implementado** (2026-11-13; o que faltava dele — frames 50, 51 e 56 — em 2026-11-15; ver "Componente desta aula — `js/anim/dieta.js`" abaixo). Itens 3 e 4 em 2026-11-15, itens 5, 6, 8 e 9 em 2026-11-16 (componentes abaixo). Item 2 descartado; item 7 (simplex 3D) não feito.

**Item 2 descartado** (2026-11-15, decisão do professor): é cedo demais na disciplina para mostrar o método gráfico.
O componente "gráfico 2D" fica para as aulas de Simplex. **Sem passos extras**: as interações entram dentro de um
passo existente (botão/clique no próprio slide), nunca como clique a mais nas setas (o passo extra 4 do frame 51 foi removido).

**Ordem sugerida**: 1 → 3 → 4 → 5; os itens 6, 8 e 9 podem ser feitos em lote (camadas e regra geral).
Os itens 1 e 2 viram componentes de PO I (tabela→modelo, gráfico 2D) reaproveitáveis nas próximas aulas.

**Observações de conteúdo encontradas na análise** — **corrigidas em 2026-11-13** a pedido do professor: porto do
noroeste 100 → 250 nas figuras `USA2–5` (originais em `../img/originais/`) e frame 41 com "um bilhão de alocações
completas por segundo"; os exemplos de programa (frames 15 e 22) foram mantidos. Texto original das observações:
- **Distribuição (frames 9–14)**: oferta total 100 + 150 + 200 = **450** e demanda 150 + 80 + 100 + 50 + 200 = **580**;
  com esses números, o problema do frame 13 ("todas as demandas atendidas, sem exceder as capacidades") é **infactível**.
  Isso pode ser intencional (e virar um gancho), mas a animação do item 4 deixaria isso evidente.
- **Frame 41**: conferido no texto original (Dantzig, "Linear Programming", *Operations Research* 50(1), 2002): "a
  million calculations per second [...] since the big bang fifteen billion years ago"; "nano-second speed and make
  **1 billion complete assignments per second**"; "the Earth were filled with such computers"; "**10^40** Earths [...]
  filled solid [...] until the Sun grows cold". O 10^40 do slide está certo (a primeira versão desta análise dizia
  10^50, de memória, e estava errada). A divergência é a velocidade: o slide diz "um bilhão de operações por
  **nanossegundo**" (10^18/s), o original diz um bilhão de alocações por **segundo** em velocidade de nanossegundos.
- **Tabela do frame 22**: o "exemplo de programa" (0.3 kg de banana + 0.3 de frango + 0.2 de arroz) dá 6.7 de proteína
  e 2.1 de gordura, longe dos mínimos 60 e 30 (é um programa, não um programa factível; a calculadora do item 1 mostraria isso).

#### Componente desta aula — `js/anim/dieta.js` (problema da dieta; frames 16–19, 49, 52, 53, 55 e 56)

Ligado pelo `ajustes_aula10.py` (item 10), que envolve a `<img>` de cada frame num `span.anim.dieta` e acrescenta o
host da calculadora. CSS do componente injetado pelo próprio JS.

| `data-anim` | Frames | O que faz |
|---|---|---|
| `dieta` (estados `vazio`, `d1`…`d5`; `data-from`) | 16–19, 49 | **Montagem da tabela**: a figura do estado novo surge **por pedaços recortados do próprio SVG** (`img/dietaN.svg`), por cima da figura anterior; no fim a `<img>` passa a mostrar a figura nova, então **o estado final é a figura do PDF** (conferido: igual pixel a pixel à página estática). 16 (vindo do 15): os 4 alimentos brotam; 17: rótulos Proteína/Gordura entram da esquerda e os valores brotam coluna a coluna; 18: linha R$/kg; 19: coluna Demanda (e a linha/coluna nova pisca em MyBlue); 49 (vindo do 48): os rótulos x₁…x₄ caem (KaTeX na linha de base do PDF: x em X[c] + 41.57, y = 23.32, 19.43 unidades; recortar a figura levaria junto a borda da célula e o topo do ícone) |
| `dieta` (estados `d5`, `d5r`; `data-fly="rel"`, `"res"`, `"obj"`) | 52, 53 (passo 2), 55 (passo 3) | **Da tabela à fórmula**: no passo em que a fórmula aparece, ela surge sem os coeficientes e cada coeficiente sai da célula da tabela (a partir da linha de base exata do número no PDF), cresce no meio do caminho e pousa no lugar dele na fórmula KaTeX (MyBlue, depois volta ao preto). O 1 implícito de x₄ voa até o x₄ e some nele; no 53, "≥ 60" e "≥ 30" saem da coluna Demanda; no 55, "5.50" vira "5.5" no caminho |
| `dietacalc` (estados `off`, `on`; frame com `data-steps="3"`) | 56, passo extra 3 | **Calculadora**: o texto e o modelo ficam invisíveis (classe `calc-on` no frame) e entra um painel com controles x₁…x₄ (0–12 kg; ícones recortados da figura), proteína e gordura em barras contra os mínimos 60 e 30, custo Z, factibilidade ("✗ Falta proteína (52.0)…"), melhor dieta factível encontrada e os botões "Exemplo (1, 0, 0.5, 0)" e "Mostrar o ótimo" (x = (285/34, 0, 0, 45/34), Z = 79.19). Começa no exemplo do frame 51. Não aparece na impressão |
| `dietasol` (estados `z` → `s`; `data-from="z"`) | 50, entrada | As linhas x₁ = 1, x₂ = 0, … caem uma a uma; o 1 de x₁ fica azul um pouco mais (é a única variável com valor) |
| `dietaconta` (estados `z`, `a`, `b`) | 51: entrada e passo 3 | **Entrada**: as duas contas da 1ª caixa são escritas termo a termo (7·(1), + 0, + 0, + 0, = 7). **Passo 3**: o que não mudou (rótulo, 7·(1), + 0, sinais) desce da 1ª caixa para a 2ª, o termo novo do arroz 2·(0.5) / 3·(0.5) entra em azul e o resultado desce trocando de valor no caminho (7 → 8, 2 → 3.5). (Houve um passo extra 4 com barras contra os mínimos 60 e 30; **removido** em 2026-11-15 a pedido do professor, para não acrescentar clique) |
| `dietamodelo` (estados `m0` → `m1`) | 56, passo 2 | O modelo se monta linha a linha (deslizando da esquerda) com o lugar do qualificador vazio; depois o **minimizar** em negrito do texto fica azul e voa (encolhendo para o tamanho da fórmula) até o lugar dele no modelo |

**Fórmulas que se montam** (`dietasol`, `dietaconta`, `dietamodelo`, no fim do `dieta.js`): as folhas do KaTeX ficam com
`visibility: hidden` e **fantasmas** (cópias com a fonte calculada da folha, alinhadas pelo retângulo dela, numa camada
`.dieta-gh` do frame, em pt) fazem o movimento; ao chegar, a folha reaparece. As linhas são agrupadas pela altura
(`rowsOf`: no `alignedat` o DOM do KaTeX vem **por coluna**), as chaves `\left\{` ficam de fora, e as contas são
separadas em rótulo / termos / `+` / `=` / resultado (`terms`). Hosts: `span.anim.dieta-host` vazio (position:absolute)
no fim do `.fc`, inseridos pelo `ajustes_aula10.py` (item 10, `host_dieta`). Conferido: estados finais iguais à página
estática (frame 51, passos 1 e 3: pixel a pixel) e nenhuma folha com cor ou fantasma sobrando.

Geometria das figuras `dieta*.pdf` (quadro 404.4 × 200.4, unidades da figura): colunas x = 8.2 | 76.2 | 140.2 |
204.2 | 268.2 | 332.2 | 400.2 (rótulo, 4 alimentos, demanda); linhas y = 12.2 | 80.2 | 120.2 | 156.2 | 192.2
(alimentos, proteína, gordura, R$/kg); números em LM Roman 19.43, linhas de base 107.33 / 147.33 / 183.33,
x = 101.77, 165.77, 229.77, 293.77 (custos: 89.77, 149.77, 217.77, 277.77; "≥" em 345.77).

**Armadilhas encontradas**:
- Nas folhas do KaTeX de um `cases`, o último número de uma linha e o primeiro da seguinte ficam **vizinhos na lista** ("60", "2"):
  só junte dígitos em um token se forem **irmãos no DOM**. Índices (`.msupsub`) ficam de fora.
- `input type=range` com passo 0.01 arredonda o ótimo (8.3824 → 8.38) e ele vira **infactível** (proteína 59.98):
  os valores exatos ficam num vetor à parte e o controle só os mostra.
- Controle deslizante com foco "rouba" as setas (o `slides.js` ignora teclas em `input`): o componente tira o foco ao
  soltar o mouse.
- `instante.sh` precisa do caminho **absoluto** da pasta html (com `.` a URL fica inválida e nada é capturado) e, aqui,
  de `CHROME_PROF`. `medir_tl.js` agora chama `_finish()` antes de medir (senão mede o meio da animação de entrada
  e a figura do frame 16 aparece "sem par").
- Teste de botões com animação no headless: injete `requestAnimationFrame = cb => setTimeout(...)` (armadilha da aula 2 de MH).
- **Cor com transição CSS** (`transition: color`) interrompida pelo `snap` do estado final ficou **presa em azul** no Chrome
  headless (frame 56; sem estilo inline e com `getComputedStyle` azul). Nos componentes novos a cor é um tween em JS
  (`G.tint`/`G.fade`, canceláveis com o resto). Os voos dos frames 52, 53 e 55 ainda usam a transição CSS (estado final
  conferido na época); se aparecer cor presa lá, trocar do mesmo jeito.
- Para depurar no headless: `--dump-dom` com o `instante_inj.js` + um `<pre>` com o que se quer ler (estilos inline e
  `getComputedStyle` das folhas) — a captura sozinha não diz se é estilo inline ou transição.

#### Componente desta aula — `js/anim/alocacao.js` (alocação 4×4; frames 39, 40 e 41)

Ligado pelo `ajustes_aula10.py` (item 11: `wrap_aloc` envolve a `<img>` num `span.anim.aloc`; host vazio no 41).

| `data-anim` | Frames | O que faz |
|---|---|---|
| `aloc` (estados `a1`, `a2`, `a3`) | 39 (entrada) | Cada soldado sai da coluna da esquerda (cópia recortada da figura 1) e desliza pela linha até a atividade do plano do slide (AT2, AT1, AT3, AT4), com um pulinho; no fim a `<img>` vira `alocacao2.svg` |
| `aloc` | 40 (entrada) | Sobre a figura 2, os 4 círculos vermelhos se desenham um a um (traço que se fecha, engrossado no começo); no fim a `<img>` vira `alocacao3.svg` |
| `aloc` com `data-troca` | 40, **sem passo novo** | **Troca de soldados por clique**: áreas clicáveis (`data-interactive`, não avançam o slide) sobre os 4 soldados das células. No 1º clique a figura vira a 1 + soldados e círculos desenhados por cima (mesma posição da figura 3) e aparece o painel à direita: soma das aptidões, melhor soma, "Planos vistos: n de 24", mensagem ao chegar a 20 ("Nenhum dos 24 planos passa de 20!") e o botão "Voltar ao plano do slide". Clicar num soldado o destaca; clicar em outro troca as atividades dos dois (cada um fica na sua linha; os círculos vão junto). Sair do frame, voltar ao plano ou imprimir restaura a figura do PDF (conferido pixel a pixel) |
| `respostas` (estados 1…9) | 41 (passos 3, 5, 7, 9) | As respostas em vermelho (NÃO!, Ainda não..., ...não, Talvez!) entram como carimbo (grandes e inclinadas → tamanho normal); o `span` vira `inline-block` só durante a animação |

Dados: aptidões A = [[3,2,3,7],[4,3,3,5],[1,7,3,3],[3,5,1,3]] (soldado × atividade); plano do slide (1,0,2,3) = 12;
24 planos de 9 a 20; ótimo único (AT4, AT3, AT2, AT1) = 7 + 3 + 7 + 3 = 20. Geometria (unidades da figura, × 0.8 no slide):
grade de passo 48 (colunas x = 0.4 | 48.4 | … | 240.4; linhas y = 48.4 + 48 i), soldado 40.96 em (3.92 + 48 c, 51.92 + 48 i),
aptidão com origem em (88.45 + 48 j, 59.93 + 48 i), círculos de raio 5.66 e traço 0.8 em #8b0000 (centros do PDF guardados;
nas outras células, origem do número + (2.91, −3.04)). A figura 3 é 0.97 mais larga (círculo da AT4): o `span` fica com a
largura da `<img>` original e a figura 1/2 é alinhada à esquerda dentro dele.

**Teste da interação no headless**: script injetado que chama `Deck.show(39, 1)` e clica nas `.al-hit` em sequência; é
preciso trocar o `requestAnimationFrame` por `setTimeout(16)` (senão a troca para no meio — armadilha já conhecida).

#### Componente desta aula — `js/anim/distribuicao.js` (distribuição; frames 9, 10, 11 e 14)

Ligado pelo `ajustes_aula10.py` (item 12: `wrap_usa` envolve a `<img>` num `span.anim.usa`). O mesmo item gera duas
figuras que não existem no PDF da aula, só se faltarem: `img/USA1.svg` (o mapa sem portos, de `../img/USA1.pdf`, mesmo
quadro das USA2…5; é o estado de partida do 9) e `img/USA3-itens.svg` (a USA3 sem as 2 primeiras camadas, o
preenchimento e o contorno do mapa).

| `data-anim` | Frames | O que faz |
|---|---|---|
| `usa` (`u1` → `u2`) | 9 (entrada) | Os 3 portos chegam nadando da esquerda (noroeste, nordeste, sul), um de cada vez, e a capacidade aparece logo depois (cresce do centro) |
| `usa` (`u2` → `u3`) | 10 (entrada) | Os 5 depósitos caem no mapa de oeste para leste (achatam um pouco ao assentar) e a demanda aparece em seguida |
| `usa` (`u3` → `u4`) | 11 (entrada) | As 12 rotas se traçam a partir dos portos (as 4 de um porto juntas, velocidade constante: a rota longa demora mais); a ponta da seta aparece quando a linha chega |
| `usa` (`u4` → `u5`) | 14 (entrada) | As 5 rotas fora do plano ficam cinza e somem; depois 3 latas (cor dos peixes) percorrem cada uma das 7 rotas do plano |

Frames 12 e 13 (mesma figura do 11) não têm animação. Duração: ~3.9 s (9), ~2.6 s (10), ~3.9 s (11), ~3.4 s (14).

**Como foi feito**: a `<img>` mostra a figura de partida e, por cima, entram recortes (div com `overflow: hidden` e a
figura inteira dentro, deslocada) de `USA3-itens.svg`. **Armadilha**: o mapa é translúcido (opacidade 0.723); um
recorte da figura com o mapa, por cima do mapa, deixa um retângulo mais escuro (e com fundo branco, bordas claras nos
pixels fracionários). Sem o mapa no recorte, o fundo é transparente e não há emenda. As rotas são linhas SVG com a
geometria do PDF (`figura_camadas.py USA2…5.pdf`: no PDF cada par de rotas de um porto é uma polilinha de 2 segmentos
com vértice no porto; aqui cada segmento vira uma rota) e as pontas são os caminhos do PDF. No fim a `<img>` passa a
mostrar a figura de chegada. Estados finais conferidos pixel a pixel contra a página sem animação (frames 9, 10, 11, 14).

**Observação de conteúdo (não alterada)**: o "possível programa" da figura USA5 (frame 14) não atende as demandas: os
depósitos de 100 e de 200 só recebem do porto do sul, que tem capacidade 200 (precisaria de 300). Por isso a animação
não mostra quantidades nas rotas, só as latas andando.

#### Componente desta aula — `js/anim/linear.js` ("Por que linear?"; frame 57)

Ligado pelo `ajustes_aula10.py` (item 13: host vazio `span.anim` no fim do `.fc`, `data-state="1,2,3,4,5"`).

| O quê | Quando | Como |
|---|---|---|
| Entrada de cada linha da chave | passos 2–5 (ao avançar) | a parte matemática desliza da esquerda; nas linhas não lineares o termo vermelho (x₁², x₁x₂) **pulsa** duas vezes (escala até 1.45); depois "inequação/equação/função" desliza e a palavra colorida ("linear"/"não linear") brota. ~2.5 s nas lineares, ~3.5 s nas não lineares |
| **Teste de proporcionalidade** | **sem passo novo**: clique numa linha já visível | áreas clicáveis (`.lin-hit`, `data-interactive`, fundo azul claro ao passar o mouse) sobre cada linha visível. O clique abre um painel **no lugar do bloco "Linearidade"** (o bloco some): gráfico de f(k·x) ÷ f(x) contra k (0 a 2.5), partindo de x = (1, …, 1). As linhas 1 e 4 (lineares) ficam na diagonal; a 2 (2k² + 16k) e a 3 (k + k²) se curvam. Controle k e tabela "f(k·x)" × "k·f(x)" com ✓/✗, mais uma frase sobre a linha clicada (curva e linha da tabela em destaque). Ao abrir, k vai de 1 a 2 sozinho ("dobrar as variáveis"). Só aparecem as linhas já mostradas no passo. Fecha com ×, com novo clique na mesma linha, ao mudar de passo/frame e na impressão |

Valores com x = (1, …, 1): f(x) = 24, 18, 2, 5; em k = 2: 48 = 2·24 ✓, 40 ≠ 36 ✗, 6 ≠ 4 ✗, 10 = 2·5 ✓.

**Como foi feito**: as linhas são lidas do DOM do KaTeX. No `array`, cada coluna (`.mtable > .col-align-l`) tem um `.vlist`
com **um filho por linha**: a célula é o `lastElementChild` desse filho (o primeiro é o `.pstrut`). O fantasma que se
move é um **clone da célula inteira** dentro de um `span.katex` com o `font-size` do original, alinhado pelo retângulo da
célula. Só as folhas que entram ficam visíveis no clone; nas originais muda só `visibility`, nunca a cor (o KaTeX põe a
cor *inline* nas folhas). **Armadilha**: copiar folha por folha (como no `dieta.js`) desmonta letras acentuadas em
`\textsf` ("equação": o ç e o ã são montados em `vlist`, e a folha tem altura 0). Estados finais dos passos 2–5 e o
slide depois de fechar o painel conferidos pixel a pixel contra a página sem animação.

#### Componente desta aula — `js/anim/ww2.js` (WW2: do mundo ao modelo; frames 29–33, item 6)

Ligado pelo `ajustes_aula10.py` (item 15: `wrap_img` envolve a `<img>` num `span.anim.ww2`, `data-from="WW2_k"`
`data-state="WW2_k+1"`). Dados: `js/anim/dados/ww2.js`, gerado por
`figura_camadas.py ww2 ../html/js/anim/dados/ww2.js WW2_1.pdf … WW2_6.pdf` (rodar de `../img`). A foto e o texto
"WWII" ficam só na `<img>`; o SVG por cima usa a geometria do PDF (viewBox 488.4 × 304.4, figura em escala 0.5).

| Frame (entrada) | O que faz |
|---|---|
| 29 (1→2) | as 15 caixas vermelhas do maquinário se desenham (traço com `pathLength=1`), da esquerda para a direita |
| 30 (2→3) | os 22 círculos azuis (capital humano) brotam |
| 31 (3→4) | os 6 triângulos (recursos naturais) caem no lugar |
| ~~32 (4→5)~~ | *(substituído pelo tabuleiro, ver abaixo)* as formas cheias da figura 5 apareciam sobre a foto e a foto se dissolvia |
| ~~33 (5→6)~~ | *(substituído pelo tabuleiro)* as 37 ligações se traçavam |

No fim de cada passagem a `<img>` passa a mostrar a figura de chegada. O código das passagens 4→5 e 5→6 continua no
`ww2.js`, sem uso.

#### Componente desta aula — `js/anim/tabuleiro.js` (WW2 como tabuleiro de hexágonos; frames 32 e 33)

**Decisão do professor (2026-11-16): nestes dois frames o fim da animação NÃO é igual ao PDF.** As figuras WW2_5 e
WW2_6 do PDF foram trocadas, só no HTML, por um tabuleiro de wargame **genérico** de hexágonos (nada do jogo War:
nem mapa, nem cores, nem peças). O `.tex`/PDF não mudou. O `ww2.js` usa o tabuleiro nos estados `mapa` (frame 32,
`data-from="WW2_4"`) e `rel` (frame 33, `data-from="mapa"`); a `<img>` fica oculta só para manter o lugar no layout.

- **Mapa**: `js/anim/dados/ww2mapa.js`, gerado por `python ferramentas/ww2_mapa.py ../img/WW2_1.pdf js/anim/dados/ww2mapa.js`.
  Grade de hexágonos "flat-top" de raio 14 (324 hexágonos sobre 488.4 × 304.4). Cada hexágono guarda a cor média da
  foto (o mosaico) e um terreno: mar acima da linha da costa y = 112 + 0.12x, praia logo abaixo onde a foto é clara,
  floresta onde a terra é escura, terra no resto.
- **Peças**: cada forma da figura 4 vira a peça do hexágono livre mais próximo. Caixas: navios N₁ (300 t) e N₂ (200 t),
  lancha (40 t), 2 aviões, 10 tanques. Círculos grandes: tropas com o número (T₁ = 12, 15, 10, 8). Círculos pequenos:
  patrulhas (3). Triângulos: recursos (ferro F₁ = 50 t e 35 t, madeira 80/60 t, água 200/150 mil L).
- **32 (entrada, ~7 s)**: grade sobre a foto → mosaico cinza (varredura da esquerda para a direita) → terrenos (de
  cima para baixo) → cada contorno desliza até o hexágono dele, encolhe e vira peça → **o tabuleiro se expande** até
  ocupar o slide inteiro acima do rodapé, cobrindo também o título do frame (y de 0 a 242.72 pt). O mapa vai da escala
  0.5 (a da `<img>`) a 0.699, cerca de 1.4× maior, centrado. As laterais são hexágonos **extra**, fora da foto
  (`extra = 1` em `ww2mapa.js`: terreno pela mesma regra, cinza por ruído determinístico), que surgem durante a
  expansão. O parágrafo do frame some e aparece a **barra de baixo** (30 pt, dentro do tabuleiro): legenda
  parâmetro × variável, o texto do slide (cópia do parágrafo, sem as linhas `span.tl`/`<br>` do texbreak, para
  quebrar de novo) e a dica "Clique numa peça…".
- **Geometria**: um SVG do tamanho do slide (filho da `<section>`, z-index 4), com o mapa num grupo
  `translate(tx, ty) scale(k)` e um `clipPath` em unidades do mapa. A expansão interpola k, tx, ty, o recorte e a
  borda entre a geometria da `<img>` (medida na hora) e a grande (`BIG` no topo do arquivo). Os estados parados (`mapa`
  e `rel`) já nascem grandes, com o parágrafo oculto (`visibility: hidden`, mantém o layout).
- **33 (entrada, ~5 s)**: território inimigo (hexágonos de baixo, entre x = 270 e 380) e 2 peças inimigas;
  setas de fluxo com as variáveis (N₁ → praia: x₁, x₂; T₁ → inimigo: x₃, x₄; F₁ → tanque a produzir, tracejado: y);
  cartas de restrição (x₁ + x₂ ≤ 300, x₃ + x₄ ≤ 12, 8y ≤ 50) e a carta-objetivo ("max Σ hexágonos inimigos tomados").
- **Clique numa peça (sem passo novo)**: ficha em **balão ao lado da peça**, dentro do tabuleiro (à direita dela; à
  esquerda se não couber), com os **parâmetros** (dados, azul) e as
  **variáveis** (decisões, vermelho com "?"), em KaTeX. Exemplos: navio c_i = 300 t e x_ij; tropa b_i = 12 e x_ij;
  ferro f_r = 50 t, 8 t por tanque e y_k; tanque m_t (custo de movimento por terreno) e x_ij; d_ij (distância entre
  hexágonos) em quase todas. Clicar de novo na peça ou no × fecha. A carta-objetivo do 33 fica no canto superior
  esquerdo, sobre os hexágonos extra.
- Impressão: tabuleiro e barra saem; a ficha e a dica, não.

**Armadilhas**: (1) em SVG, `style.transform` **substitui** o atributo `transform` do elemento: cada peça e cada carta
têm um grupo externo com a posição (atributo) e um interno que é animado (CSS). (2) Elementos SVG não têm `.click()`;
no teste headless, use `dispatchEvent(new MouseEvent('click', {bubbles: true}))`. Verificado: frames 29–31 iguais aos de
antes; o fim das animações dos frames 32 e 33 igual ao frame parado (pixel a pixel). Os estados da figura 6 vêm com itens repetidos
(o PDF desenha preenchimento e contorno separados); o componente tira as repetições. Frame 28 (foto sozinha) sem animação.

#### Componente desta aula — `js/anim/suave.js` (entradas suaves dos overlays; frames 5, 15, 22, 45 e 59, item 8)

Host vazio no fim do `.fc` (`ajustes_aula10.py`, item 16; `data-state="1,…,N"`, com N calculado a partir dos
`data-on`/`data-only` do frame). Ao avançar um passo, o que passa a aparecer entra suave:
- **blocos** (itens de lista, caixas): fade e deslize de 9 pt da esquerda (420 ms; vários juntos, um atrás do outro);
- **trechos dentro do texto** (`span data-only`, ex.: as respostas em negrito do frame 5): fade e fundo azul claro que se apaga;
- **tabelas copiadas do PDF** (`svg.pdftab`, frames 15 e 22): as palavras da resposta entram uma a uma e a faixa da
  coluna "Análise" (x = 206.35 a 401.92) pisca em azul claro.

Só se mexe em `opacity`/`transform`/`background` durante a animação. Dos frames 58–63 da proposta, só o 59 tem
overlays; 61 e 63 não têm passos (nada a fazer). As "perguntas de previsão" dependem do `GAMIFICACAO.md` (não feitas).

#### Componente desta aula — `js/anim/revela.js` (figuras ilustrativas; frames 7, 35, 42 e 43, item 9)

`span.anim.rv` em volta da `<img>` (`ajustes_aula10.py`, item 14). Técnica: **recortes** (div com `overflow:hidden`
e a figura inteira dentro, deslocada) que brotam, deslizam ou são varridos com `clip-path`. Num passo novo, a `<img>`
do passo (figura nova) fica oculta, uma cópia da figura anterior vai por cima e os recortes da figura nova revelam só
o que mudou. Funciona também com figuras raster (PNG) e com SVGs que trazem foto embutida.

| Cena (`data-rv`) | Frame | O que faz |
|---|---|---|
| `modelagem` | 7 (entrada) | "Sistema do mundo" brota, a seta é traçada, "Modelagem"/"matemática" entram, a caixa da representação brota, a OBS aparece |
| `gwh` | 35 (passo 2) | o círculo se desenha em volta de Dantzig (setor de coroa circular em `clip-path: path()`, centro (100.24, 26.86), raio 27.42, faixa ±3.2, ajustados nos pixels brancos da figura 2), a seta é traçada e o nome é escrito palavra a palavra |
| `vs1` | 42 (entrada) | o "VS" (região [543, 247, 716, 357] px do PNG) cai como carimbo e a figura treme |
| `vs2` | 42 (passo 2) | as lágrimas escorrem (varredura de cima para baixo) e o texto azul é escrito linha a linha |
| `punch` | 43 (entrada) | o cartão perfurado é furado coluna a coluna (80 colunas, 2.6 s) com uma "cabeça" azul passando |

`img/punch_vazio.png` (cartão sem furos nem impressão) é gerada pelo `ajustes_aula10.py` (item 14), só se faltar:
pixels escuros de `img/punch.png` (luminância < 190, dilatados 1 px) preenchidos por difusão do papel em volta.
**Armadilhas**: (1) o setor do anel em um arco só **degenera na volta completa** e o anel some; são usadas duas metades
de arco. (2) O anel não é um círculo perfeito (raio de 25.8 a 28.3) e a faixa alcança o começo da seta (x = 128.66);
um pedaço da figura 1 cobre esse trecho até a seta ser traçada.

#### Componente desta aula — `js/anim/gusek.js` (frame 64, Extra; item 9)

Host vazio no fim do `.fc` (`ajustes_aula10.py`, item 17). **Sem passo novo**: clicar no bloco "Usar o programa"
(cursor de mão, dica ao passar o mouse) abre por cima do slide uma janela no estilo do GUSEK. O modelo da dieta do
frame 56 é digitado em MathProg (~170 caracteres/s; clicar no editor completa a digitação) e o botão "▶ Resolver"
mostra a saída do glpsol, **pré-calculada** (não há GLPK no navegador): x1 = 8.38235, x4 = 1.32353, Z = 79.1912
(= 285/34, 45/34 e 2692.5/34). "↺ Digitar de novo" recomeça. Fecha com ×, ao sair do frame e na impressão.

**Verificação dos itens 6, 8 e 9** (2026-11-16): páginas estáticas de todos os frames tocados iguais pixel a pixel às
de antes da mudança; estado final de cada animação igual pixel a pixel à página estática; instantes do meio
conferidos por capturas (relógio falso do `instante.sh`).

### Atualização de 2026-12-05: o HTML acompanha o `.tex` novo (77 frames / 139 páginas)

O `.tex` foi muito mexido em 2026-12-05 (ver `../CLAUDE.md`): frames novos (16–17 rede e custos, 43 rede da designação,
48 dieta de Stigler, 62 hipóteses, 69 HiGHS, 77 exercício 2), frame da ementa removido, e as figuras do Ipe trocadas por
**desenhos em TikZ** (mapa da distribuição, tabela da dieta, designação, cartão perfurado) e as tabelas `tctabularx` por
**booktabs**. O HTML foi reconvertido do zero com o pipeline acima e as animações foram refeitas sobre os desenhos novos.
Cópia do HTML anterior (71 frames) no scratchpad da sessão (`backup_html10/html_2026-12-05/`); figuras e versões
antigas dos componentes em `html/sem_uso/` (ver `LEIAME.txt` lá).

**Mudanças no motor (só nesta cópia; ela passa a ser a mais recente de PO I)**

| Arquivo | Mudança |
|---|---|
| `ferramentas/tikz2svg.py` | copiado da aula 2.0. Novidades: `\input@path` = pasta do `.tex` (os desenhos fazem `\input{usa_contorno.tex}` etc.); figuras feitas por **macros do preâmbulo** (`figmacros.py`); figuras **auxiliares** só das animações (`figmacros.EXTRAS`, convertidas para SVG aqui mesmo); **folga do recorte** por prefixo (`figmacros.FOLGA`: a legenda do mapa passa 8 pt da caixa do `\useasboundingbox`) |
| `ferramentas/figmacros.py` | novo: regex de cada chamada (`\mapaEUA{n}`, `\tabDieta{n}{1.3cm}`, `\tabDietaBaixo{n}`, `\designacao{n}`, `\designacaoRede`, `\cartaoPerfurado{0.5}`, `\input{tab1|2|4}`, a tabela de custos, o modelo LP do HiGHS) → nome da figura e texto a compilar. Chamadas iguais = mesma figura. `EXTRAS`: `mapa-0` (só o mapa), `mapa-itens` (fábricas, depósitos, números e legenda sem o mapa), `cartao-vazio` (cartão sem furos, de `cartao_vazio.tex`) |
| `ferramentas/gera_cartao_vazio.py` + `cartao_vazio.tex` | o cartão em branco: roda o `prototipos/cartao/gera_cartao.py` com texto vazio, sem a linha dos furos, comando `\cartaoVazio`. No `EXTRAS` o `\input` é feito com `\endlinechar=-1` (cada fim de linha virava um espaço e a caixa ficava 18 pt mais larga) |
| `ferramentas/tex2html.py` | troca as chamadas das macros por `\includegraphics{@tikz/<nome>}` (com `\includegraphics<n>` quando a figura tem passos); `\medskip`/`\smallskip`/`\bigskip` no começo de parágrafo viram `vspace` (eram ignorados: frames 40, 42, 43, 70 ficavam 6 pt fora); grupo centralizado `{\centering …\par}` (`.ctrgrp`); `minipage`; figura recortada com `trim`/`clip` (`span.igc`, frame 7 e o 45); `\dots`, `\url`; `columns[T,onlytextwidth]` (`.cT.otw`) |
| `js/texbreak.js` | quebra forçada numa linha justificada (`\\` no meio do parágrafo: `segLb`/`lb`), `~` (nbsp) escapado, conferência de hifenização corrigida |
| `js/slides.js` | `fitVisible` pula os elementos `.semtb` (linhas quebradas à mão pelo `ajustes`, ver abaixo) |
| `css/beamer.css` | `.pilha` (figuras de um passo só empilhadas no mesmo lugar, grid de uma célula) |
| `ferramentas/verificacao/sem_node/tikzcmp.py` | novo: posição de cada desenho TikZ do HTML contra o PDF (pelo texto dentro do desenho) |

**`ajustes_aula10.py`** (reescrito; numeração do PDF de 77 frames): item 9, altura explícita nas `<img>` (e a margem
negativa da `FOLGA`); 9b, figuras de um passo só empilhadas (`span.pilha`); 10, a tabela da dieta embaixo (frames
51, 53, 56, 57, 59: no PDF é um nó TikZ `overlay` num ponto fixo da página; aqui `span.anim.dieta` absoluto, com os
estados do `dieta.js` em `DIETAB_ST`); 11, o confronto do frame 45 (foto recortada, nome, "VS", texto azul linha a linha
e a grade, em posições absolutas medidas no PDF); 12, linhas que o Knuth–Plass do motor não encolhe como o TeX (frames
17, 44, 47, 69: a linha vira `span.l1` com `word-spacing` negativo e o item ganha `.semtb`; a causa não foi achada);
13, ganchos das animações (`host()`, `wrap_img()`); depois, o bloco de CSS por frame. Armadilha: o `host()` põe o
`span.anim` no **fim** do `.fc`, então regras CSS com `:last-child` deixam de valer (o frame 60 ficou 2.8 pt fora até a
regra virar `p:last-of-type`).

**Animações refeitas sobre os desenhos novos** (nenhum passo novo; estado final de cada passo = página estática = PDF):

| Frames | Componente | O que faz |
|---|---|---|
| 9, 10, 11, 14 | `distribuicao.js` (`usa`) | 9: as 3 fábricas caem no mapa com a capacidade e a linha da legenda entra; 10: os 5 depósitos caem (oeste → leste) com a demanda; 11: as 15 rotas se traçam, as de cada fábrica juntas (curvas de Bézier tiradas do PDF do `mapa-3`); 14: as 5 rotas do programa se traçam em azul, a figura passa à do programa e latas percorrem as rotas. Recortes de `mapa-itens.svg`; base `mapa-0.svg` |
| 18–21, 51–60 | `dieta.js` | a tabela de cima se monta (18–21, grade e ícones em TikZ); na modelagem (`data-tab="baixo"`) os rótulos x₁…x₄ caem (53) e os coeficientes voam da tabela para as fórmulas (56, 57, 59); 54 e 55, solução e contas; 60, o modelo se monta, "minimizar" acende e o "min" surge; calculadora no 60 aberta por clique no modelo (× ou clique fora fecha). Geometria das duas tabelas em `TAB.cima`/`TAB.baixo` (medida nos SVG) |
| 39–42 | `alocacao.js` (`desig`) | 39, passo 1: os soldados entram marchando; passo 2: a grade se traça; 40: as aptidões aparecem linha a linha; 41: as células do plano se pintam de verde (div com `mix-blend-mode: multiply` sobre a `desig-3`); **42: troca por clique** (clicar numa célula põe aquele soldado naquela atividade e o que a fazia fica com a antiga; as células verdes deslizam; quadro sob o texto com "Este plano: … = soma", melhor soma, planos vistos de 24, aviso no ótimo 20 e "voltar ao plano do slide"). Sem clique, o slide é o PDF |
| 44 | `alocacao.js` (`respostas`) | NÃO!, Ainda não..., ...não, Talvez! entram como carimbo |
| 7 | `revela.js` (`modelagem`) | a figura se monta dentro do recorte (`span.igc`); a OBS agora é texto e aparece no fim |
| 37 | `revela.js` (`gwh`) | sem mudança |
| 45 | `revela.js` (`confronto`, componente à parte) | entrada: o "VS" cai como carimbo e a foto e a grade tremem; passo 2: a foto com as lágrimas varre de cima para baixo sobre a outra e o texto azul é escrito linha a linha |
| 46 | `revela.js` (`cartao`) | o cartão em branco é perfurado coluna a coluna (as 34 colunas do texto, com o caractere impresso), cabeçote azul |
| 5, 15, 17, 24, 49, 62, 64 | `suave.js` | entradas suaves; nas tabelas booktabs (15, 17, 24) a figura do passo anterior fica por baixo (`pilha`) |
| 31–35, 61, 70 | `ww2.js`/`tabuleiro.js`, `linear.js`, `gusek.js` | só religados aos números novos (o texto que reproduzem não mudou; o GUSEK continua com `minimize`, que é a sintaxe do MathProg) |

Removidos: o "VS" carimbado sobre a figura inteira (`vs1`/`vs2`) e a perfuração sobre `punch_vazio.png`; a alocação
sobre `alocacao1–3.svg`. As versões anteriores estão em `html/sem_uso/js/`.

**Folga do recorte também embaixo** (2026-12-05, apontado pelo professor): a régua de baixo de uma tabela (`\hline` da
grade da dieta, `\bottomrule` da tabela de custos) fica centrada na borda de baixo da caixa do TeX, e o recorte exato
do `tikz2svg.py` cortava metade dela ("tabela sem a borda inferior"). `figmacros.FOLGA` ganhou `'dieta-'`, `'dietab-'`
e `'custos'` = 1 pt embaixo; o `_imgh` do `ajustes` põe `margin-bottom: -1pt` e a tabela de baixo da dieta (posicionada
à mão) desconta a folga. Para achar outros casos: percorrer os PDFs de `ferramentas/tikz/` e listar traços que passam da
página (ignorando o cabeçalho/rodapé do beamer, que ficam fora do recorte). **Cifrão**: no `.tex` sem `fontenc` o `\$`
vinha do TS1 (`tcss1095`, bitmap no MiKTeX); o preâmbulo agora declara `\textdollar` no OT1 (`\char36`).

**Teste das interações no Chrome headless**: o `--dump-dom`/`--screenshot` com tempo virtual não roda
`requestAnimationFrame` fora do relógio falso do `instante.sh`; para testar cliques (frame 42), troque o
`requestAnimationFrame` por um `setTimeout(16)` no script injetado antes de clicar.

**Verificação (2026-12-05)**: percurso completo (`Deck.next` em todos os passos, 77 frames) **sem erro de JavaScript**;
instantes das animações conferidos por capturas; trocas do 42 conferidas com cliques simulados. Contra o PDF da pasta:
figuras do Ipe/fotos a ≤ 0.07 pt; desenhos TikZ no lugar (`tikzcmp.py`); linhas de texto: 212 de 291 a ≤ 0.5 pt, 244 a
≤ 1.0, todas a ≤ 1.52. Resíduos conhecidos (`desloc_frames.py`): frame 5 (subitens, até 1.49), 28–29 e 72 (títulos de
block, ~1.2), 37 (legenda, 1.5), 44 (últimos itens, 1.36), 47 (1.35), 49 (1.27), 69 (0.63). Frame 7: a OBS (`center`
depois de `figure`) ficava 2.49 pt abaixo; no TeX os dois espaços não se somam (vale o maior) → `top: -2.49pt` (agora
a 0.1 pt). Os frames 34–35 (tabuleiro de hexágonos) diferem do PDF por decisão do professor (2026-11-16).

### A força bruta do 70! (2026-12-05): frames 44–49, 82 frames / 141 páginas

**Numeração**: o frame 44 antigo (4 perguntas numa lista, componente `respostas` do `alocacao.js`, hoje sem uso) virou
6 frames; **tudo depois do 44 soma 5** (no `ajustes_aula10.py` já renumerado; nas seções acima, a numeração é a da época).

- **Uma descrição, duas saídas**: `ferramentas/forcabruta_cenas.py` (rodar da pasta da aula) descreve cada desenho como
  uma lista de itens (rect, circle, path, text, clip, grupos com `tag`, `on` = passo, `js` = só no HTML; pt, y para
  baixo) e grava `../forcabruta_cenas.tex` (TikZ `[x=1pt, y=-1pt]`: `\cenaFB{1..4}` e `\reguaFB`, `\input` no
  preâmbulo) e `js/anim/dados/forcabruta_cenas.js` (`window.FB_CENAS`). O `figmacros.py` compila as macros como
  figuras (`fb-cena-k-1/2`, `fb-regua`); o `js/anim/forcabruta.js` (`fbcena`, `fbregua`) redesenha o mesmo SVG por
  cima da figura (fundo branco; a `<img>` fica para a impressão) e anima. Fim de cada animação = desenho do PDF.
  Ao mudar um desenho: `forcabruta_cenas.py` → recompilar o `.tex` → `tikz2svg.py` → `tex2html.py` → ajustes.
- **Animações** (sem passo novo): 45–48, entrada (passo 1): a cena se monta (computador sobe com bobinas girando e
  luzes piscando; no 46 o selo ×1000 e traços de velocidade; no 47 a Terra é coberta da esquerda para a direita; no 48 a
  Terra coberta, um gomo cortado mostra que é cheia, e o zoom para trás revela a grade de Terras); passo 2: o relógio
  corre do big bang até hoje (anos sobre o ponto; os anéis do big bang se abrem), o contador sobe, a barra
  "verificadas / 70!" enche e só então entram a resposta e a explicação da coluna da esquerda. 49: a trilha corre pela
  régua logarítmica e cada caso brota quando ela passa. Hosts pelo `fb_host` do `ajustes_aula10.py`: dentro do
  `span.pilha` das cenas (as duas figuras empilhadas, item 9b) e do `p.imgs` da régua.
- **Posições** (regras no CSS do `ajustes_aula10.py`): na coluna da esquerda, a pergunta termina com a lista de dentro
  já em `\small`, e as linhas dela ficam a 11.955 pt (como no antigo 44); o `<b>` com `line-height: 0` (a caixa da
  fonte negrita aumentava a linha apertada); os parágrafos `\small`/`\footnotesize` com a fonte no próprio `<p>`
  (11.955 / 10.96 pt); deslocamentos medidos (coluna −7.43, resposta +1.61, parágrafos +8.35, cena −3.56); no 48 as
  quebras da pergunta são as do PDF (`troca`, linhas `.l1`); no 44 a tabela do 70! por extenso com as linhas do `\small`
  (8.37 + 3.59 pt). Resultado: texto dos frames 44–49 a ≤ 0.4 pt do PDF; cenas e régua conferidas por sobreposição.
- **Geradores** que estavam em `prototipos/` (apagada) agora em `ferramentas/`: `gera_cartao.py` (cartão do frame 51),
  `gera_contorno.py` (contorno dos EUA) e `forcabruta_cenas.py`.

### Onde parou (2026-11-16; atualizado em 2026-12-05) e próximos passos

- **2026-12-05 (fim do dia)**: força bruta do 70! na aula (seção acima); 82 frames. Falta o professor ver no navegador.
- **2026-12-05**: HTML atualizado para o `.tex` de 77 frames, com as animações refeitas (seção acima). Os números de
  frame nos itens abaixo (de 2026-11-16) são os do PDF antigo de 71 frames. Falta o professor ver a aula no navegador.

- **Pronto**: conversão completa da aula 1.0 (verificada contra o PDF), correções de conteúdo (PDFs da pasta e da raiz
  atualizados) e a animação 1 (dieta, `js/anim/dieta.js`) **completa**: tabela (16–19, 49), voos tabela → fórmula
  (52, 53, 55), contas dos frames 50–51, montagem do modelo no 56 e a calculadora
  (56, passo extra 3), testada por capturas no Chrome headless. **Item 3** (alocação, `js/anim/alocacao.js`): frames 39–41,
  com a troca de soldados por clique no 40. **Item 4** (distribuição, `js/anim/distribuicao.js`): frames 9, 10, 11 e 14. **Falta o professor
  ver a aula no navegador de verdade** (abrir `html/index.html`) e dar retorno sobre ritmo/estilo das animações.
- **Item 5 feito em 2026-11-16** ("Por que linear?", frame 57, `js/anim/linear.js`): as linhas entram e, sem passo novo,
  o clique numa linha abre o teste de proporcionalidade. Ficou de fora a aditividade (somar duas soluções) e o gráfico
  plano × sela; dá para acrescentar ao mesmo painel.
- **Itens 6, 8 e 9 feitos em 2026-11-16** (`ww2.js`, `suave.js`, `revela.js`, `gusek.js`; ver os componentes acima).
  Com isso, **todas as animações propostas para a aula 1.0 foram feitas ou descartadas** (2 descartado; 7, o simplex
  3D do frame 44, não foi pedido). Pendências: a escala logarítmica do 41 e as perguntas de previsão (gamificação).
  O próximo passo natural é o professor revisar a aula no navegador e depois converter a aula 1.2.
- **Item 4 feito em 2026-11-15** (frames 9, 10, 11 e 14; a tabela do 15 fica para o item 8). O item 2 (gráfico 2D do exercício da
  ração) foi descartado pelo professor: cedo demais para o método gráfico. **Item 3 feito em 2026-11-15** (frames 39, 40
  e 41; ver "Componente desta aula — `js/anim/alocacao.js`"); ficou de fora a escala logarítmica do 41 (não cabe no
  slide) e o "VS" do 42 (vai com o item 9). Depois: os itens 6, 8, 9 em lote (para as figuras em camadas, copiar o `fig.js` da aula 5.0 de MH).
- **Pendências pequenas** (não bloqueiam): títulos de block até 1.16 pt (frames 27, 44, 45, 66), frame 5 caixa 2
  (0.63 pt), frame 41 duas linhas (0.73 pt); a quebra diferente do Knuth–Plass no frame 44 não foi investigada.
- **Gamificação**: as perguntas em aberto de `../../GAMIFICACAO.md` continuam sem resposta (as "perguntas de previsão"
  do item 8 dependem delas).
- Ao retomar: ler o `CLAUDE.md` da raiz e esta seção; o pipeline de reconversão está no início da seção "PO I — Aula 1.0".
