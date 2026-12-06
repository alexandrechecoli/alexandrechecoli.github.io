# Seu primeiro modelo, passo a passo

O formato **LP** é um jeito de escrever um modelo de otimização quase como no papel: uma linha para o objetivo, uma linha para cada restrição. Esta página vai do enunciado ao modelo resolvido.

## 1. O problema

Uma marcenaria fabrica **mesas** e **cadeiras** e quer saber quanto produzir de cada uma para ter o maior lucro.

| | Mesa | Cadeira | Disponível |
|---|---|---|---|
| Lucro por unidade | R$ 40 | R$ 30 | |
| Horas de marcenaria | 2 | 1 | 100 h |
| Horas de acabamento | 1 | 1 | 80 h |
| Demanda máxima | 40 | sem limite | |

## 2. O modelo matemático

- **Variáveis de decisão:** `mesas` e `cadeiras`, as quantidades produzidas.
- **Objetivo:** maximizar o lucro, `40 mesas + 30 cadeiras`.
- **Restrições:**
  - marcenaria: `2 mesas + 1 cadeiras ≤ 100`
  - acabamento: `1 mesas + 1 cadeiras ≤ 80`
  - demanda: `mesas ≤ 40`
- **Não negatividade:** `mesas, cadeiras ≥ 0`.

## 3. O mesmo modelo no formato LP

```lp abrir aba=Marcenaria
\ Marcenaria: quantas mesas e cadeiras produzir?

Maximize
 lucro: 40 mesas + 30 cadeiras

Subject To
 marcenaria: 2 mesas + cadeiras <= 100
 acabamento: mesas + cadeiras <= 80
 demanda: mesas <= 40

End
```

Compare com o modelo do passo 2: é praticamente a mesma coisa. Linha por linha:

| Linha | O que significa |
|---|---|
| `\ Marcenaria: …` | Um **comentário**. Tudo depois de `\` é ignorado pelo solver. |
| `Maximize` | Começa a **função objetivo**. Para minimizar, use `Minimize`. |
| `lucro: 40 mesas + 30 cadeiras` | O objetivo. `lucro:` é só um nome (opcional). |
| `Subject To` | "Sujeito a": começam as **restrições**. |
| `marcenaria: 2 mesas + cadeiras <= 100` | Uma restrição: **nome**, dois-pontos, expressão, operador e número. |
| `End` | Fim do modelo. **Obrigatório.** |

Repare em três coisas:

- O `≤` vira `<=` (e o `≥` vira `>=`).
- O coeficiente 1 pode ser omitido: `cadeiras` é o mesmo que `1 cadeiras`.
- Não foi preciso escrever `mesas >= 0`: no formato LP **toda variável já começa com limite inferior 0**. Veja [Limites das variáveis](limites.md).

## 4. Resolva

1. Clique em **▶ Abrir no editor**, logo abaixo do modelo. Ele abre numa aba nova.
2. Clique em **▶ Resolver** (ou <kbd>Ctrl</kbd>+<kbd>Enter</kbd>).

## 5. Leia o resultado

O painel **Resultados** mostra:

- **Status:** `Ótimo`, ou seja, o solver encontrou a melhor solução.
- **Valor Objetivo:** `2600`, o lucro máximo.
- Aba **Variáveis:** `mesas = 20` e `cadeiras = 60`.
- Aba **Restrições:** quanto cada restrição usou (coluna `LHS`) e o **Valor Dual** (preço-sombra).

Confira: a marcenaria usa 2·20 + 60 = **100 h** (tudo) e o acabamento 20 + 60 = **80 h** (tudo). A demanda de mesas fica com folga: 20 de 40.

## 6. Para experimentar

- Mude o lucro da mesa para `70` e resolva de novo. A solução muda.
- Troque `80` por `90` no acabamento. O lucro sobe R$ 200, ou R$ 20 por hora a mais: é o valor dual da restrição `acabamento`.
- Apague a linha `End` e tente resolver, para ver como é uma mensagem de erro.

## Próximos passos

- [Estrutura de um arquivo LP](estrutura.md): todas as seções e a ordem delas.
- [Resumo rápido](resumo.md): a "cola" com tudo numa página.
- [Erros comuns](erros.md): o que fazer quando o modelo não roda.
