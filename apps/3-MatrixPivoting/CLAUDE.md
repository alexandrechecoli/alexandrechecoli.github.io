# MatrixPivoting — Pivoteamento com operações elementares

App para os alunos de PO I (Programação Linear, DEP/UFPR) treinarem o pivoteamento de sistemas lineares como nas aulas
(Revisão de Álgebra, 1.2.1). O aluno **digita a operação** (ex.: `L2 <- L2 - 3L1`); o app confere se é uma operação
elementar, faz as contas com frações exatas e mostra o novo sistema. O app **nunca escolhe nem sugere** operações.

Interface e textos em português (pt-BR). Só HTML, CSS e JS puros: sem build, sem dependências, sem CDN.

## Como rodar

- Abrir o `index.html` direto no navegador (duplo clique; funciona em `file://`, sem servidor e sem internet).
  Por isso os scripts são clássicos (não módulos ES) e carregados em ordem no fim do `index.html`.
- Testes do núcleo: `node tests/run.js` (refaz as soluções das aulas e confere as matrizes finais com as dos slides,
  as grafias aceitas e as operações recusadas).

## Decisões do professor (2026-11-21; não mudar sem perguntar)

1. **Só as operações elementares**: `L_t ← kL_t` (k ≠ 0), `L_t ← L_t + kL_i` (i ≠ t) e, desde 2026-11-22,
   a **troca de linhas** `L_t ↔ L_i`. Operações combinadas, como `L1 ← 1/4(L1 − 2L2)`, são **recusadas** com
   explicação (fazer em dois passos).
2. **O app faz as contas.** O aluno só escreve a operação.
3. **Nenhuma dica** (nem pivô sugerido, nem multiplicador).
4. **Escopo: só sistemas e matrizes** (o tableau Simplex ficou de fora da v1).
5. (2026-11-22) **Vários sistemas abertos**, no máximo **10** em "Meus sistemas"; **guardados no cache** do navegador
   (`localStorage`) e com **Salvar / Abrir arquivo** (.json).

## Arquivos

| Arquivo | Papel |
|---|---|
| `index.html` | Estrutura: topo (Novo sistema, Abrir, Salvar, Copiar link, LaTeX, A−/A+, tema), lista de exercícios e Meus sistemas, meta (variáveis da base com ✓), histórico de passos, campo da operação, ajuda de sintaxe, diálogos (`#dlg-novo`, `#dlg-latex`, `#dlg-salvar`, `#dlg-msg`), `#arq-abrir` (input de arquivo escondido). Um script inline aplica tema/tamanho salvos antes do primeiro desenho. |
| `js/fracao.js` | `Fracao` com BigInt (soma, sub, mul, div, `ler("1/2" \| "0,5")`, `latex()`). |
| `js/pivo.js` | Núcleo sem interface (global `Pivo`, também `require` no Node): `lerOperacao`, `lerPasso`, `aplicar`, `situacaoBase`, `solucao`, `baseInvertivel`, `lerSistema`, `ErroOp`. |
| `js/exercicios.js` | `EXERCICIOS`: exemplos A–D da Revisão de Álgebra (`M`, `base`, `aula` = nº de operações da solução da aula). Os do Método Gráfico foram tirados em 2026-11-22. |
| `js/arquivo.js` | Formato de arquivo e do cache, sem interface (global `Arquivo`, também `require`): `opTexto`/`passoTexto` (operação → texto que o `lerOperacao` relê), `exDeDados` (valida um sistema lido), `reproduz` (refaz os passos e para no 1º inválido), `sistemaDados`, `paraTexto`, `lerTexto`. |
| `js/app.js` | Interface: sessões (um sistema aberto = `{ sid, ex, passos, refazer }`), desenho do sistema/matriz, histórico, desfazer/refazer, Meus sistemas, cache, salvar/abrir arquivo, links, diálogo de sistema novo, exportação LaTeX. |
| `css/style.css` | Visual sóbrio (desde 2026-11-22): tons neutros, cantos de 4 px, sem sombras nem fundos coloridos; a cor das aulas (MyBlue `#0061a5`) só no botão Aplicar, no traço do item ativo e no foco. Linhas alteradas com fundo cinza claro (`--realce`); avisos, erros e o quadro da forma canônica com um traço colorido à esquerda. Temas claro/escuro por variáveis (`data-tema` no `<html>`). |
| `tests/run.js` | Testes do núcleo e do formato de arquivo no Node. |

## Regras de leitura das operações (`pivo.js`)

- Seta: `<-`, `←`, `:=` ou `=`. Linhas: `L2`, `l2`, `L_2`, `L₂`. Números: inteiros, frações `5/3`, decimais `0,5`/`0.5`.
  Multiplicação implícita (`3L1`, `1/2(…)`), `*`, `/` por número, parênteses, sinal unário.
- O lado direito vira uma combinação linear das linhas; a classificação é feita sobre ela (então `L2 <- L2/(-5)`,
  `L2 <- -L2/5` e `L2 <- -1/5 L2` são a mesma operação). Recusas, cada uma com mensagem própria: linha nula
  (`L1 <- L2 - L2`, `0L2`), `L_t` ausente à direita (`L2 <- 3L1`: perde a equação), `L2 <- L2`, combinada (coef. de
  `L_t` ≠ 1 junto com outra linha), mais de uma outra linha, número solto (`L2 + 3`), linha inexistente,
  linha × linha, divisão por linha ou por zero, parênteses, símbolos estranhos. Em `L2 <- L1` a mensagem sugere a
  troca (`L2 <-> L1`).
- **Troca**: `L1 <-> L2`, `L1 ↔ L2`, `⟷`, `⇄` ou `<=>` (normalizados para `<->` antes da seta simples). Só os nomes das
  duas linhas; recusa linha com ela mesma, número multiplicando, três linhas. Op. `{ t, tipo: 'troca', i }`.
- **Passo** = uma ou mais operações separadas por `;` (como `\op{…}{…}` nos slides). São aplicadas em ordem, e cada
  operação só pode usar linhas que **ainda não mudaram nesse passo** (evita a ambiguidade simultâneo × sequencial).
  O contador soma as operações, não os passos. A troca conta como alteração das duas linhas.

## Comportamento

- **Forma canônica** = cada variável da base tem coluna da identidade, em linhas distintas (a ordem das linhas não
  importa; a troca de linhas existe, mas não é exigida). Ao chegar nela, o app mostra x_B e x_N = 0,
  o nº de operações (e o da aula, se houver) e a conferência no sistema original (recolhida).
- Avisos (não bloqueiam): coluna da base que **deixou** de ser identidade; linha que virou 0 = c.
- Clique num estado antigo volta até ele (os passos seguintes vão para o Refazer; uma operação nova apaga o Refazer).
  Atalhos: Enter aplica; Ctrl+Z / Ctrl+Y (fora do campo ou com o campo vazio); Ctrl + / Ctrl − / Ctrl 0 (tamanho).
- **Sistema novo**: uma equação por linha (`x1 + 3x2 = 6`) ou só números (`1 3 | 6`); o aluno marca as variáveis da
  base (exatamente uma por equação), e o app recusa bases cujas colunas são linearmente dependentes. Limites: 8
  equações, 10 variáveis.
- **Sessões**: cada exercício pronto e cada sistema próprio guarda os seus passos; trocar de item na barra lateral não
  perde nada. **Meus sistemas** (até `MAX_PROPRIOS` = 10): sistemas digitados, abertos de arquivo ou de link. Nome
  automático "Sistema N" (menor N livre); título repetido vira "Título (2)". Com 10 abertos, "Novo" e "Abrir" ficam
  desativados. O × aparece ao passar o mouse; se o sistema tem operações, pede um 2º clique ("Fechar?", 3,5 s).
  Fechar o ativo leva ao vizinho (ou ao exemplo A).
- **Cache** (`localStorage`, chave `pivo.sessoes`, com try/catch): a cada mudança (`desenhaTudo` → `salvaCache`)
  guarda os passos dos prontos, os sistemas próprios (mesmo formato do arquivo) e qual está ativo. O Refazer não é
  guardado. Só vale naquele navegador/computador; pode vir vazio (janela anônima, dados limpos). Ao abrir a página:
  restaura o cache; se o endereço é o do sistema que estava ativo, volta para ele; senão lê o link.
- **Arquivos** (.json, formato no topo do `arquivo.js`; legível e editável à mão; operações em texto, uma string por
  passo). **Salvar** (Ctrl S): só o sistema atual ou todos os meus sistemas, com ou sem as operações (sem = lista de
  exercícios); usa o seletor de arquivo do Chrome/Edge (`showSaveFilePicker`) e, se não houver, baixa para Downloads.
  **Abrir** (Ctrl O): vários arquivos de uma vez; cada sistema é validado (`exDeDados`) e os passos são refeitos com
  o `lerPasso` (um passo inválido para a reprodução ali). Problemas aparecem num diálogo; o que excede o limite de 10
  fica de fora, com aviso. Um sistema solto (`{ "M": …, "base": … }`) também é aceito.
- **Links**: `#ex=revC` (exercício pronto) ou `#a=1,3,6;3,1,6&base=1,2&t=Título` (sistema qualquer; frações como
  `1/2`). "Copiar link" gera esse endereço. Abrir um link de sistema já aberto só volta para ele (prefere o de mesmo
  título). Só serve para os alunos se o app estiver hospedado (ex.: GitHub Pages).
- **LaTeX**: exporta o histórico com os ambientes das aulas (`sist` ou `\left[\begin{array}{…|c}`, conforme a visão,
  e `\op{op1}{op2; …}`), um `equation*` por passo, com as definições em comentário.
- `localStorage` guarda também tema, tamanho do texto e visão (sistema/matriz).

## Histórico de alterações

- **2026-11-21** — Versão 1: núcleo (`fracao.js`, `pivo.js`) com 81 testes, interface completa (sistema/matriz,
  histórico, desfazer/refazer, sistema novo, links, LaTeX, tema, tamanho), exercícios das aulas 1.2.1 e 1.2.2.
  Conferido no Chrome headless (capturas e roteiros de clique, sem erros de JavaScript).
- **2026-11-22** — A pedido do professor: (1) **troca de linhas** `L1 <-> L2` / `L1 ↔ L2` como 3ª operação
  (núcleo, histórico com as duas linhas destacadas, botão ↔, LaTeX `\leftrightarrow`, ajuda, sugestão na mensagem de
  `L2 <- L1`); (2) **tirados os exercícios do Método Gráfico** (links `#ex=mg…` antigos caem no exemplo A). 87 testes.
  Conferido no Chrome headless. Versão anterior guardada só no scratchpad da sessão.
- **2026-11-22** — Interface **mais sóbria**, a pedido do professor (só o `style.css`): fim do amarelo nas linhas
  alteradas, do verde no quadro final, nas fichas e nas colunas unitárias, do azul nas variáveis básicas, nas
  operações e nas setas; item ativo e alternador com fundo cinza; título em preto; sem sombras.
- **2026-11-22** — A pedido do professor: **vários sistemas abertos** (até 10, em "Meus sistemas"), cada exercício
  com o seu histórico; **cache** no navegador (sistemas e progresso voltam ao reabrir a página); **Salvar / Abrir
  arquivo** (.json; módulo novo `js/arquivo.js`). 112 testes no Node. Conferido no Chrome headless em duas rodadas
  com o mesmo perfil (criar, aplicar, salvar, abrir 3 arquivos com 1 válido, 1 com base singular e 1 com passo
  inválido, encher até 10, fechar com confirmação, recarregar), sem erros de JavaScript. `replaceState` agora monta o
  endereço completo (com `<base>` na página dava SecurityError).
