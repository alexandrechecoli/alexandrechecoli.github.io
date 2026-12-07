# WebPython

Editor de Python que roda inteiro no navegador, voltado para aulas de Pesquisa Operacional: o aluno escreve um modelo com `highspy` (solver HiGHS, PL e PLI) e vê a saída ao lado. Não há backend nem etapa de build; o Python roda via Pyodide (WebAssembly) em um Web Worker.

A interface e os textos são em português (pt-BR). O visual nasceu igual ao do app irmão WebHIGHS (`lp-solver.html`, fora desta pasta) e ainda compartilha as variáveis CSS, as abas e o painel de saída; desde 2026-10-10 o layout se afasta dele de propósito para ter cara de IDE (ver [Interface](#interface-appjs)).

> **Manutenção deste arquivo:** a cada alteração no projeto, atualize as seções afetadas e acrescente uma linha no [Histórico de alterações](#histórico-de-alterações), na mesma tarefa em que o código mudou.

## Como rodar

- `iniciar.bat`: sobe `python -m http.server` em `http://127.0.0.1:8765/` e abre o navegador.
- Precisa ser servido por HTTP. Abrir o `index.html` direto (`file://`) não funciona, por causa dos módulos ES e do worker.
- Precisa de internet: CodeMirror e Pyodide vêm de CDN.
- Não há testes, lint nem dependências locais. Para conferir uma alteração, abra o app e execute os exemplos.

## Arquivos

| Arquivo | Papel |
|---|---|
| `index.html` | Estrutura da página: toolbar, painel do editor (linha de abas com Executar/Parar à direita), painel de saída, barra de status, e os diálogos (`#ask-dialog`, `#examples-dialog`) e a área de avisos (`#toast-area`). Os ícones são SVG embutidos (classe `icon`), sem emojis. Carrega o CodeMirror 5.65.16 (cdnjs) e o `app.js` como módulo. |
| `app.js` | Thread principal: abas, editor, preferências, redimensionamento, temas, renderização da saída, ciclo de vida do worker e ações da toolbar. |
| `worker.js` | Web Worker (módulo ES): carrega o Pyodide e o `highspy` e executa o código do aluno. |
| `examples.js` | Exporta `EXAMPLES` (`{ id, kind, name, code, files? }`), que alimenta a galeria "Exemplos". `kind` (`PL`/`PLI`) vira etiqueta no cartão. `files` (`[{ name, content }]`) são abas de dados criadas junto com o exemplo. |
| `help.js` | Aba "Ajuda" do painel da direita: índice, páginas em Markdown, busca, histórico de navegação. Exporta `initHelp`, `openHelp`, `openHelpPage(id)` e repassa `DOC_PAGES` e `HIGHSPY_WORDS` (o `app.js` não importa o `docs.js` direto, para não criar mais um lugar com `?v=N`). |
| `docs.js` | Índice da ajuda: `DOC_SECTIONS`, `DOC_PAGES` (`{ id, section, title, summary, keywords }`) e `HIGHSPY_WORDS` (nomes do `highspy` para o autocompletar). |
| `docs/<id>.md` | Conteúdo da ajuda, uma página por arquivo, em Markdown. |
| `style.css` | Todo o visual: temas escuro/claro por variáveis CSS, layout e responsivo. |
| `iniciar.bat` | Servidor local para Windows. |

## Arquitetura

### Execução do Python (`worker.js`)

- Pyodide com versão fixa em `PYODIDE_URL` (`v314.0.7`, jsdelivr), para o `highspy` não mudar no meio do semestre. É carregado com `import()` dinâmico do `pyodide.mjs`, porque essa versão não carrega via `importScripts`.
- `highspy` é carregado na inicialização; outros pacotes entram sob demanda com `loadPackagesFromImports`.
- Cada execução usa um namespace novo (`globals` com `__name__ == "__main__"`), limpo depois por `_clear_namespace` (`ns.clear()` + `gc.collect()`).
- **Arquivos de dados:** antes de cada execução, `syncDataFiles` grava as abas de dados recebidas na pasta de trabalho do Python (onde `open("custos.csv")` as encontra) e apaga todo outro arquivo dessa pasta, inclusive os que o código gravou antes. É refeito a cada execução porque o sistema de arquivos some quando o worker é recriado ("Parar" ou falha); a página é a dona dos dados.
- **Arquivos de saída:** ao fim da execução (com ou sem erro), `sendOutputFiles` envia à página, na mensagem `files`, os arquivos de dados que o código gravou. "Gravado" é decidido pela data de modificação: `syncDataFiles` zera a data de cada aba gravada (`FS.utime(nome, 0, 0)`), e quem aparece depois com outra data foi criado ou regravado, mesmo com conteúdo igual. Só entram nomes com extensão de dados (`DATA_NAME`, a mesma regra de `isDataName` no `app.js`: mantenha as duas iguais) e até `MAX_OUTPUT_CHARS` (1 MB; acima disso vai só `{ name, tooLarge: true }`). A chamada vem depois de `clearNamespace`, que é o que fecha os arquivos abertos sem `with`.
- Quando um `import` exige download (ex.: pandas), o worker avisa com `loading` e depois `running`, para o status da página mostrar "Baixando pacotes Python…".
- stdout e stderr são enviados em lotes; o log do HiGHS (escrito em C) passa pelo mesmo caminho.
- `cleanTraceback` remove do traceback as linhas internas do Pyodide, deixando só o que vem de `File "<exec>"`.

### Protocolo de mensagens

Principal → worker: `{ type: "run", code, files }`, em que `files` é `[{ name, content }]` com todas as abas de dados.

Worker → principal:

| `type` | Significado | Reação no `app.js` |
|---|---|---|
| `ready` (`version`) | Pyodide e highspy carregados | Habilita "Executar", mostra a versão no selo |
| `loading` / `running` | Começou / terminou o download de pacotes importados | Atualiza o texto do status |
| `stdout` / `stderr` (`text`) | Saída do programa | `print()` |
| `files` (`files`: `[{ name, content }]` ou `{ name, tooLarge }`) | Arquivos de dados gravados pelo código; chega antes de `done`/`error` | `receiveOutputFiles()`: cria a aba de dados ou atualiza a de mesmo nome (sem confirmação e sem trocar a aba ativa) e imprime "Arquivo gravado: …", clicável |
| `done` | Execução terminou sem erro | `finishRun()` |
| `error` (`text`) | Exceção Python (ou uso recusado de `scipy.optimize`) | Imprime como erro e `finishRun()` |
| `crash` (`text`) | Falha do interpretador WebAssembly | Encerra o worker e cria outro |
| `fatal` (`text`) | Pyodide não carregou | Status de erro; não tenta de novo |

### Interface (`app.js`)

- Editor CodeMirror 5 em modo Python, indentação de 4 espaços, `Ctrl/Cmd+Enter` executa.
- **Layout de IDE:** o painel do editor não tem cabeçalho; a linha de abas (`.tab-row`) traz à direita os botões cheios, com ícone e rótulo, Executar (`#btn-run`, verde) e Parar (`#btn-stop`, vermelho), classe `.run-btn`, que ocupam o mesmo lugar: `updateButtons()` mostra um ou outro pelo atributo `hidden` (e troca o `title` de Executar enquanto o Python carrega). Antes deles, na mesma linha, ficam os botões A−/A+ da fonte do editor (`#font-dec`, `#font-inc`, `#font-size-display`), iguais aos de zoom da saída (atalhos `Ctrl+-`, `Ctrl++`, `Ctrl+0`). "Limpar" é um ícone no cabeçalho da saída. O tema do editor fica na caixa de preferências (`#settings-menu`, aberta por `#btn-settings`; fecha com Esc ou clique fora).
- **Diálogos do app** (nada de `prompt`/`confirm`/`alert` do navegador): `ask({ title, text, value?, okLabel, danger, validate })` abre o `<dialog id="ask-dialog">` e devolve uma Promise (`true`, o texto digitado, ou `null` se cancelar por botão, Esc ou clique fora). Com `value` mostra um campo de texto, com a parte antes da extensão selecionada (`selectBaseName`). `danger` pinta o botão de vermelho e põe o foco em "Cancelar". As chamadas entram numa fila (`askQueue`), uma pergunta por vez. `notify(texto, "error"?)` mostra um aviso no canto que some em 4 s. Com um `<dialog>` aberto, os atalhos globais não agem.
- **Galeria de exemplos** (`#btn-examples` abre `#examples-dialog`): um cartão por item de `EXAMPLES`, montado no carregamento, com etiqueta `kind`, "N abas de dados", o nome sem o "(PL)" final e o `summary` da página `ex-<id>`; botões "Abrir no editor" (`openExample`) e "Ver explicação" (`openHelpPage`).
- **Atalhos globais** (um `keydown` no `document`, perto do fim do `app.js`): `F5` executa, `Shift+F5` para, `F1` abre a ajuda da palavra sob o cursor, `Ctrl+S` salva a aba, `Alt+N` cria aba de código. `Ctrl+N` não é usado porque o navegador o reserva. Como o `F5` foi capturado, a página se recarrega com `Ctrl+R` ou `Ctrl+F5`.
- **Barra de status** (`updateStatusInfo`, chamada no `cursorActivity`, em `showActiveDoc` e em `applyRename`): `Ln/Col` (com o número de caracteres selecionados), indentação (`Espaços: 4` ou `Tabulação` em abas de dados) e tipo da aba (`Python` ou `Dados · CSV`). À esquerda, `finishRun(failed, errorLine)` mostra "Pronto · … executado em 0,42 s" ou, com o ponto vermelho, "Erro na linha N de "aba" · 0,42 s".
- **Painel da direita com duas visões**, "Saída" e "Ajuda" (`showPanelView`, abas `.panel-tab` no cabeçalho, cada uma com ícone e rótulo; o ícone da aba ativa fica na cor de destaque). Executar volta para "Saída"; o zoom vale para as duas; "Limpar" some na "Ajuda".
- **Ajuda** (`help.js`, no espírito do painel Help do RStudio):
  - As páginas são `docs/<id>.md`, listadas em `DOC_PAGES` (`docs.js`), baixadas sob demanda e convertidas com `marked` 12.0.2 (cdnjs). O índice inicial é montado a partir de `DOC_PAGES`, agrupado por `DOC_SECTIONS`.
  - `F1` no editor (`helpForCursor`) abre a ajuda da palavra selecionada ou sob o cursor: se ela está nas `keywords` de alguma página, vai à página e rola até o título `###` cujo código tem esse nome (`findAnchor`); senão, faz a busca por ela.
  - Busca: baixa todas as páginas na primeira vez e exige todas as palavras digitadas (sem acentos), ordenando por título, `keywords` e texto.
  - Links nas páginas: `outra.md` ou `outra.md#secao` navega na ajuda; `#exemplo-<id>` abre o exemplo de `EXAMPLES` com esse `id` (com as abas de dados dele); endereços `http…` abrem em outra aba do navegador.
  - Blocos de código: ```` ```python ```` ganha cores (`CodeMirror.runMode`, cores do tema da página) e botão "Copiar"; ```` ```python abrir ```` marca um programa completo e ganha também "Abrir no editor", que cria uma aba com o nome da página; ```` ```text arquivo=input.txt ```` é o conteúdo de um arquivo de dados e ganha o botão "Criar a aba de dados input.txt".
  - O histórico (voltar/avançar) vive só na memória; cada entrada é `{ id, anchor, scroll }`, e a rolagem (`scroll`) é guardada ao sair da entrada (`rememberScroll`, sempre na entrada que está na tela, `shownEntry`) e restaurada ao voltar/avançar. `go` não empilha o lugar em que o aluno já está (mesmo `id` e `anchor`): só volta ao topo ou à seção. A busca não entra no histórico: fica "por cima" da entrada atual (`showingSearch`), e Voltar com a busca aberta a fecha e mostra a página de baixo na mesma rolagem.
- **Abas** (mesmo modelo e mesmo CSS do WebHIGHS): `tabs` é uma lista de `{ id, name, doc }`, em que `doc` é um `CodeMirror.Doc` próprio; trocar de aba é `editor.swapDoc()` (`showActiveDoc`), o que preserva desfazer, cursor e blocos dobrados por aba. Funções: `newTab` (assíncrona), `activateTab`, `closeTab` (assíncrona), `renameTab` (duplo clique: o rótulo vira um `<input class="tab-rename">`; Enter ou clicar fora confirma, Esc cancela; `applyRename` aplica), `renderTabBar` (cada `.tab` tem `data-id`).
  - **Arrastar para reordenar** (`startTabDrag`, ligado no `pointerdown` de cada aba): com eventos de ponteiro, não com o arrastar nativo do HTML. Depois de 5 px de movimento, a aba segue o mouse (`translateX`, classe `.dragging`) e, quando o centro dela passa o de uma vizinha, as duas trocam de lugar no DOM e a vizinha desliza (`slide`). As posições usam `offsetLeft` (que ignora o `transform`), por isso `.tab-bar` tem `position: relative`. Ao soltar, `tabs` é reordenada pela ordem do DOM, a aba arrastada fica ativa e a ordem é salva; o `click` que vem junto é ignorado (`suppressTabClick`). Perto das bordas a barra rola. No toque não arrasta (o dedo rola a barra).
  - O editor é criado com `mode: getActiveTab().doc.modeOption`: recebendo um `Doc` com outro `mode`, o CodeMirror sobrescreve o modo do `Doc`, e uma aba de dados ativa ao carregar ganhava realce de Python.
  - As abas de código são **independentes**: "Executar" roda só uma aba, e uma aba de código não importa outra (isso exigiria gravar as abas de código como módulos no sistema de arquivos do Pyodide).
  - **Abas de dados:** o tipo da aba vem só do nome (`isDataName`): terminou em `.csv`, `.tsv`, `.txt`, `.json` ou `.dat`, é dado; o resto é código. O nome da aba é o nome do arquivo que o Python lê. São texto puro (sem realce, sem autocompletar, sem fechar aspas; Tab insere um tab de verdade, para colar/editar dados vindos do Excel). Criadas pelo botão "+ dados", por "Abrir" ou por um exemplo com `files`. Renomear trocando o tipo recria o `Doc` (`makeDoc`).
  - Nomes de abas de dados são únicos: abrir um arquivo ou exemplo com nome já existente atualiza a aba (com confirmação, por `ask`, se o conteúdo for diferente); renomear para um nome existente é recusado com um `notify`.
  - Executar a partir de uma aba de dados roda a última aba de código ativa (`codeTabToRun`, `lastCodeTabId`).
  - "Exemplos" e "Abrir" (aceita vários arquivos; `.py` vira código, extensões de dados viram dados) criam abas novas em vez de sobrescrever; "Salvar" baixa `<nome da aba>.py` ou, em abas de dados, o próprio nome.
  - Fechar uma aba com conteúdo pede confirmação (`ask`), porque o código só existe no navegador. Fechar a última aba cria uma vazia ("Sem título").
  - `swapDoc` não dispara o evento `change`: o que depende do documento ativo (barra de status) é atualizado em `showActiveDoc`.
- Recursos de IDE do editor, todos por addons do CodeMirror carregados no `index.html`:
  - Fecha e destaca parênteses/colchetes/aspas (`autoCloseBrackets`, `matchBrackets`) e destaca a linha atual (`styleActiveLine`).
  - `Ctrl+/` comenta/descomenta. É tratado no evento `keydown` pelo caractere (`e.key === "/"`), não em `extraKeys`: no teclado ABNT2 a tecla "/" tem um código que o CodeMirror não reconhece.
  - Busca com `Ctrl+F` (fica aberta; Enter vai à próxima, `F3`/`Shift+F3` navegam) e substituição com `Ctrl+H`. Os textos dos diálogos são traduzidos pela opção `phrases`.
  - Dobra de blocos pela seta na margem (`foldGutter` + `indent-fold`).
  - Autocompletar (`pythonHint`): palavras-chave/builtins do Python (`CodeMirror.hintWords.python`) mais os nomes do `highspy` documentados na ajuda (`HIGHSPY_WORDS`, em `docs.js`) e as palavras já presentes no código. Abre sozinho após 2 letras, fora de comentários e strings, ou com `Ctrl+Espaço`; Tab ou Enter aceitam. Não sabe o tipo dos objetos: sugere os mesmos nomes depois de qualquer ponto.
- Erros: as linhas do traceback com `File "<exec>", line N` ficam clicáveis na saída (classe `ll-link`) e levam à linha no editor (`goToLine`). Ao chegar um `error`, a última dessas linhas é destacada no editor (`cm-error-line`); o destaque some na próxima execução ou edição. O traceback pertence à aba que foi executada (`runTabId`): o destaque fica no documento dela e o clique volta para ela, mesmo que outra aba esteja ativa.
- Estado do worker em `ready` e `running`; `updateButtons()` deriva os botões a partir deles.
- "Parar" encerra o worker e cria outro (`stopCode`), pois não dá para interromper o Python sem `SharedArrayBuffer`. O Pyodide é recarregado em seguida.
- A saída é uma `div` por linha em `#output`. `logLineClass()` escolhe a classe `ll-*` pelo conteúdo da linha (cabeçalho do HiGHS, Optimal/Infeasible, tabela do B&B etc.), com a mesma classificação do WebHIGHS. Mensagens do próprio app usam `ll-info`.
- Abrir/salvar `.py` é feito no navegador (`<input type="file" multiple>` e download por Blob).
- Preferências ficam no `localStorage`, sempre via `loadSetting`/`saveSetting` (com `try/catch`, porque o armazenamento pode estar bloqueado):

| Chave | Conteúdo |
|---|---|
| `webpython.tabs` | JSON `{ activeTabId, tabSeq, tabs: [{ id, name, content }] }`, salvo 400 ms após cada alteração e no `pagehide` |
| `webpython.code` | Chave antiga (antes das abas). Só é lida na migração: vira a aba "modelo" quando não existe `webpython.tabs` |
| `webpython.theme` | Tema da página: `dark` ou `light` |
| `webpython.editor-theme` | Tema do CodeMirror, ou `auto` (padrão): segue o tema da página, Dracula no escuro e Eclipse no claro (`AUTO_EDITOR_THEMES`, `applyEditorTheme`) |
| `webpython.font-size` | Fonte do editor em px (níveis de 9 a 64, padrão 14) |
| `webpython.output-zoom` | Zoom da saída em % (níveis de 60 a 400, padrão 100) |

### Estilo (`style.css`)

- Tema escuro é o padrão em `:root`; o claro redefine as mesmas variáveis em `html[data-theme="light"]`.
- O tema do editor (CodeMirror) vem dos temas do próprio CodeMirror, de propósito: não há cores do editor fixadas no CSS. Por padrão ("Automático") ele acompanha o tema da página; escolher um tema fixo o desliga dela. A lista do autocompletar é a exceção: fica fora do editor e segue o tema da página.
- Abaixo de 760px os painéis empilham e a alça de redimensionamento some; abaixo de 420px a marca é ocultada.

## Armadilhas conhecidas

Estas restrições estão comentadas no código e não devem ser "simplificadas":

- **`scipy.optimize` é recusado** (regex `USES_SCIPY_OPTIMIZE`): ele traz sua própria cópia do HiGHS, que conflita com a do `highspy` e derruba o interpretador ("memory access out of bounds").
- **`runPython` é síncrono de propósito**: um objeto `Highs` criado dentro de `runPythonAsync` e destruído depois derruba o interpretador ("Fatal Python error: _PyThreadState_Attach").
- **O namespace é limpo dentro do Python** antes de ser descartado, para liberar os objetos do aluno.
- **O autocompletar não sugere nada quando a palavra digitada já está completa** (palavra-chave ou palavra que aparece em outro ponto do código): assim o Enter quebra a linha em vez de trocar a palavra por uma sugestão mais longa.
- **`variável_do_highspy * numpy.int64` dá erro** ("Unexpected parameters"); o inverso (`numpy.int64 * variável`) funciona. Valores lidos com pandas são tipos numpy, então os exemplos convertem com `.to_dict()`, que devolve números comuns do Python.
- **pandas + highspy funcionam juntos** (testado em execuções repetidas), mas o `import pandas` custa cerca de 11 s na primeira execução de cada carregamento da página. O `openpyxl` (Excel `.xlsx`) não vem na distribuição do Pyodide usada; ler Excel exigiria instalá-lo com `micropip`.
- **`h.writeModel(nome)`** só grava com extensão `.lp` ou `.mps` (outra extensão devolve `kError` sem gravar), e esses arquivos não voltam como abas (não estão em `DATA_NAME`). Por isso `docs/exportar.md` ensina a imprimir o `.lp` ou a copiá-lo para um `.txt`. Sem `name=`, as variáveis saem como `c_ekk0` e as restrições como `r0`, e `writeModel` devolve `kWarning`.
- **Linhas com `=>`** são tratadas como normais em `logLineClass`: é a legenda da tabela do B&B, que senão seria colorida como "Unbounded"/"Infeasible".

## Convenções

- JavaScript puro com módulos ES, sem framework, bundler ou `package.json`.
- Comentários e textos de interface em português; identificadores em inglês.
- Para adicionar um exemplo, inclua um item em `EXAMPLES` (`examples.js`), com `kind`; a galeria é montada sozinha.
- Cada exemplo tem um `id`, usado pelos links `#exemplo-<id>` da ajuda; ao criar um exemplo, crie também a página `docs/ex-<id>.md` e a entrada em `DOC_PAGES`.
- A seção "Python básico" da ajuda (páginas `py-*`) é escrita para alunos que só conhecem VBA: cada página tem caixas "Se você vem do VBA" (blocos ```` ```vb ````, sem realce) e exemplos com dados de PO, não genéricos.
- Nas páginas da ajuda, a forma com laços `for` explícitos (dicionário vazio preenchido no laço, somatório acumulado a partir de `0`) vem **antes** da forma com compreensão/`sum(... for ...)`, que é apresentada como atalho: o autor considera os laços mais fáceis para os alunos (`docs/py-modelo-lacos.md`). Ordem da seção "Python básico": valores, laços, dicionários, modelo com laços, compreensões, funções, do papel ao código.
- Para adicionar uma página de ajuda: crie `docs/<id>.md` e inclua a entrada em `DOC_PAGES` (`docs.js`). Em `keywords` vão os nomes que o `F1` deve levar a ela; para o `F1` rolar até a função, o título dela precisa ser um `###` com o nome em código (ex.: ``### `h.addConstr(expressão, name=None)` ``). Nomes novos do `highspy` entram também em `HIGHSPY_WORDS`.
- O conteúdo da ajuda descreve o `highspy` da versão fixa do Pyodide (HiGHS 1.13.1): assinaturas, mensagens de erro e resultados dos exemplos foram conferidos executando no app. Ao trocar `PYODIDE_URL`, revise as páginas; os blocos ```` ```python abrir ```` devem continuar rodando sem erro.
- Para adicionar um tema de editor, inclua o `<link>` do CSS do tema e a `<option>` em `index.html`.
- O visual não precisa mais ser idêntico ao do WebHIGHS (decisão de 2026-10-10), mas as variáveis CSS e os nomes de classes compartilhados devem ser mantidos, para as mudanças poderem ser levadas a ele.
- Ícones novos: SVG embutido com `class="icon"` (traço na cor do texto); botões só de ícone usam `.icon-btn`.
- **Cache do navegador:** os arquivos são referenciados com `?v=N` em seis lugares: `style.css` e `app.js` no `index.html`; `examples.js` e `help.js` (nos `import`) e `worker.js` (no `new Worker`) dentro do `app.js`; `docs.js` (no `import`) dentro do `help.js`. Ao alterar qualquer um deles, ou qualquer página de `docs/`, aumente o `N` nos seis; sem isso o navegador pode continuar usando a cópia antiga por horas (o `http.server` não envia `Cache-Control`). As páginas `docs/<id>.md` não têm número próprio: o `help.js` as busca com o mesmo `?v=N` com que ele foi carregado (`import.meta.url`). Valor atual: `v=18`. O próprio `index.html` também pode vir do cache ao navegar para o endereço; um recarregamento (`Ctrl+R`) o atualiza.

## Histórico de alterações

- 2026-10-09: criação deste `CLAUDE.md` a partir da leitura do projeto (sem mudanças no código).
- 2026-10-09: etapa 1 de "IDE" no editor: fechar/destacar parênteses, linha atual, `Ctrl+/`, buscar/substituir, dobra de código, autocompletar e traceback clicável com destaque da linha do erro. Alterados `index.html` (addons), `app.js` e `style.css`. Próximas etapas previstas: arquivos de dados e gráficos (etapa 2); `input()`, parar sem recarregar e depurador (etapa 3, exige `SharedArrayBuffer`).
- 2026-10-09: `app.js` e `style.css` passaram a ser referenciados com `?v=2` no `index.html`, para o navegador não usar a cópia antiga em cache.
- 2026-10-09: abas de arquivos independentes, no modelo do WebHIGHS (barra de abas, criar/fechar/renomear, persistência em `webpython.tabs` com migração de `webpython.code`, exemplos e arquivos abertos em aba nova, erro vinculado à aba executada). Versão dos arquivos: `v=3`.
- 2026-10-09: entrada de dados por abas de dados em texto (`.csv`, `.tsv`, `.txt`, `.json`, `.dat`), gravadas como arquivos no Pyodide a cada execução; botão "+ dados"; exemplo "Transporte com arquivos de dados (CSV)" com pandas; status de download de pacotes; `examples.js` e `worker.js` passaram a ter versão. Versão dos arquivos: `v=4`. Pendente (parte 2): Excel `.xlsx` via `openpyxl`, arquivos binários e arquivos de saída gerados pelo código.
- 2026-10-10: visual de IDE (afastando-se do WebHIGHS, com aval do autor): Executar/Parar como ícones na linha de abas, ícones SVG no lugar dos emojis, cabeçalho do editor removido (tema e fonte foram para a caixa de preferências), barra de status com Ln/Col, indentação, tipo da aba e resultado da execução, atalhos `F5`, `Shift+F5`, `Ctrl+S` e `Alt+N`. Alterados `index.html`, `app.js` e `style.css`. Versão dos arquivos: `v=5`. Ideias ainda não feitas: abas com ícone por tipo e marca de "modificado", saída embaixo como terminal, explorador de arquivos lateral.
- 2026-10-10: ajuda dentro do app (aba "Ajuda" no painel da direita): `help.js`, `docs.js` e 13 páginas em `docs/` (primeiros passos, referência do `highspy`, dados, log, erros comuns e os quatro exemplos comentados); busca, voltar/avançar, `F1` sobre a palavra, botões "Copiar" e "Abrir no editor", links para os exemplos (que ganharam `id`), nomes do `highspy` no autocompletar. `index.html` passou a carregar `marked` e o addon `runmode`. Versão dos arquivos: `v=6`. Não feito: `help()` automático do Python, fórmulas com KaTeX.
- 2026-10-10: arquivos de saída: o que o código grava com extensão de dados vira aba de dados ao fim da execução (mensagem `files`, `sendOutputFiles` no `worker.js`, `receiveOutputFiles` no `app.js`); `syncDataFiles` passou a apagar da pasta de trabalho tudo o que não é aba. Nova página de ajuda `docs/arquivos.md` ("Leitura e escrita em arquivos"), adaptada do tutorial do autor "Python para Otimização - SCIP" (caminhos do disco trocados por nomes de abas, imagem do arquivo trocada por texto); blocos ```` ```text arquivo=nome ```` com botão para criar a aba de dados. Versão dos arquivos: `v=8`. Continua pendente da "parte 2": Excel `.xlsx` e arquivos binários; arquivos de saída com outras extensões (ex.: `.lp`) não são mostrados.
- 2026-11-14: nova página de ajuda `docs/exportar.md` ("Exportar o modelo (.lp)"): `writeModel` em `.lp`/`.mps`, como ver o arquivo na saída ou levá-lo ao computador via `.txt`, `setObjective` + `solve` para exportar antes de resolver, leitura do formato LP e uso de `name=`. `objetivo.md` ganhou a seção de `setObjective` e a nota sobre a ausência de `optimize()`; `arquivos.md` aponta para a página nova. `docs.js`: entrada nova, `keywords` de `objetivo` ampliadas e `writeModel`/`setObjective`/`ObjSense`/`kMaximize`/`kMinimize` no autocompletar. Conferido executando no worker do app (sem mexer no código). Versão dos arquivos: `v=9`.
- 2026-11-14: interface mais moderna, sem mexer na saída (que continua idêntica ao que o solver imprime): Executar/Parar como botões cheios com rótulo (`.run-btn`); tema do editor "Automático" (novo padrão, segue o tema da página); diálogos do app no lugar de `prompt`/`confirm`/`alert` (`ask`, `notify`) e renomear aba no próprio rótulo; galeria de exemplos em cartões no lugar do `<select>` (exemplos ganharam `kind`; `help.js` passou a exportar `DOC_PAGES` e `openHelpPage`). Corrigido: aba de dados ativa ao carregar a página ganhava realce de Python. Alterados `index.html`, `app.js`, `style.css`, `examples.js`, `help.js`. Versão dos arquivos: `v=10`. Ideias ainda não feitas: ícone por tipo de aba e marca de "modificado", interruptor de tema com sol/lua, paleta de comandos, arrastar e soltar arquivos, erro sublinhado na linha.
- 2026-11-14: setas da ajuda corrigidas (`help.js`): voltar/avançar restauram a rolagem em que a página foi deixada; o mesmo lugar não é empilhado duas vezes (índice clicado no índice, `F1` repetido), o que fazia Voltar parecer não funcionar; Voltar com a busca aberta fecha a busca em vez de pular a página que estava por baixo. Versão dos arquivos: `v=11`.
- 2026-11-18: os botões A−/A+ da fonte do editor saíram da caixa de preferências e foram para a linha de abas, ao lado de Executar/Parar (como os de zoom da saída). Alterados `index.html` e `style.css` (`gap` em `.editor-actions`). Versão dos arquivos: `v=12`.
- 2026-11-18: nova seção "Python básico" na ajuda (entre "Começando" e "Referência do highspy"), para alunos vindos do VBA: `docs/py-dicionarios.md` (dicionários, tuplas como chave, listas a partir de 0, `set`), `docs/py-compreensoes.md` (compreensões de lista e de dicionário, `sum(... for ...)`, exemplo de designação) e `docs/py-papel-codigo.md` (tabela de tradução do modelo matemático para Python, exemplo de localização de depósitos, erros de tradução). `docs.js`: seção e três entradas; `inicio.md` aponta para a seção. Versão dos arquivos: `v=13`.
- 2026-11-18: seção "Python básico" completada com `docs/py-valores.md` (variáveis, contas com `**` e não `^`, textos, f-strings, comparações, `print`), `docs/py-lacos.md` (recuo como sintaxe, `if`/`elif`, `for` com `range`/`enumerate`/`zip`, `while`, exemplo de planejamento de produção com estoque) e `docs/py-funcoes.md` (`def`/`return`, argumentos nomeados, métodos, `import`, mochila resolvida em uma função para várias capacidades). Ordem da seção em `DOC_PAGES`: valores, laços, dicionários, compreensões, funções, do papel ao código; `range` passou para as `keywords` de `py-lacos`. Trechos sem `highspy` conferidos no Python local; os seis blocos ```` ```python abrir ```` da seção foram executados no worker do app (Pyodide 314.0.7) com os resultados esperados. Versão dos arquivos: `v=14`.
- 2026-11-18: ícones nas abas "Saída" (terminal) e "Ajuda" (ponto de interrogação) do painel da direita; o da aba ativa usa `--accent`. Alterados `index.html` e `style.css`. Versão dos arquivos: `v=15`.
- 2026-11-20: abas arrastáveis para mudar a ordem, como no Windows/navegador (`startTabDrag` no `app.js`; `.tab.dragging`, `body.tab-dragging` e `position: relative` na `.tab-bar` no `style.css`). A ordem nova é salva em `webpython.tabs`. Versão dos arquivos: `v=16`.
- 2026-12-06: mais níveis de tamanho, como no WebHIGHS: fonte do editor em `[9…16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 56, 64]` px (Ctrl+0 volta a 14) e zoom da saída/ajuda em `[60…160, 175, 200, 225, 250, 300, 350, 400]` %. Os botões andam pela lista (`LEVELS` + `nearestLevelIndex` no `app.js`); valor salvo fora da lista vai para o nível mais próximo. Versão dos arquivos: `v=17`.
- 2026-12-07: ícone da aba do navegador (favicon): o símbolo `</>` da marca em branco sobre grafite `#1f2937`, como SVG embutido num `<link rel="icon">` com `data:` no `index.html` (não há arquivo de ícone). Escolhido entre protótipos de forma e cor.
- 2026-12-07: nova página de ajuda `docs/py-modelo-lacos.md` ("Montar o modelo com laços for", seção "Python básico", entre dicionários e compreensões): variáveis em dicionário vazio preenchido no laço, somatórios com acumulador a partir de `0`, famílias de restrições (∀ fora, ∑ dentro, acumulador zerado dentro do laço de fora), objetivo, leitura da solução, o transporte completo só com laços e os erros silenciosos (acumulador zerado fora do laço, `addConstr` recuado demais) e o `AttributeError: 'bool' object has no attribute 'bounds'` do somatório vazio. `variaveis.md`, `restricoes.md` e `objetivo.md` passaram a mostrar a forma com laço antes da compreensão; `py-compreensoes.md`, `py-papel-codigo.md` e `ex-transporte.md` apontam para a página nova. Comportamento conferido no worker do app (Pyodide 314.0.7): `0 + variável` vira expressão, `+=` funciona, o exemplo completo dá custo 8600. Versão dos arquivos: `v=18`.
