# Limites das variáveis (Bounds)

A seção `Bounds` diz entre quais valores cada variável pode ficar. Ela vem **depois** de `Subject To`.

## O padrão: toda variável é ≥ 0

Se você não escrever nada, **toda variável tem limite inferior 0 e nenhum limite superior**: `0 <= x < +∞`. A não negatividade já vem de graça.

Por isso estas linhas, comuns em exercícios, **não são necessárias** (mas também não atrapalham):

```lp
Bounds
 x1 >= 0
 x2 >= 0
```

## Os tipos de limite

```lp
Bounds
 x <= 10            \ superior:   0 <= x <= 10
 y >= 2             \ inferior:   2 <= y
 2 <= z <= 8        \ intervalo:  2 <= z <= 8
 w = 5              \ fixa:       w vale exatamente 5
 livre free         \ sem limites: pode ser negativa
 t >= -inf          \ tira o limite inferior 0
```

| Escrita | Limite inferior | Limite superior |
|---|---|---|
| (nada) | 0 | +∞ |
| `x <= 10` | 0 (continua) | 10 |
| `x >= 2` | 2 | +∞ |
| `2 <= x <= 8` | 2 | 8 |
| `x = 5` | 5 | 5 |
| `x free` | −∞ | +∞ |
| `x >= -inf` | −∞ | +∞ (ou o que já havia) |
| `-inf <= x <= 0` | −∞ | 0 |

`inf` e `infinity` significam infinito. Uma variável pode aparecer em mais de uma linha. Por exemplo, `x >= -3` numa linha e `x <= 7` em outra dão `-3 <= x <= 7`.

## Variáveis que podem ser negativas

Uma variável que representa algo que pode ser negativo (saldo, lucro, variação de estoque, temperatura…) precisa de um limite inferior explícito:

```lp abrir aba=Variável_negativa
\ R$ 2000 disponíveis: o que não for investido fica em caixa.
\ Caixa negativo = empréstimo, permitido até R$ 1000.
Maximize
 retorno: 1.5 investimento + 0.1 caixa
Subject To
 dinheiro: investimento + caixa = 2000
 teto: investimento <= 2800
Bounds
 caixa >= -1000
End
```

A solução investe 2800 com `caixa = -800`, ou seja, toma R$ 800 emprestados. Apague a seção `Bounds` e resolva de novo: como `caixa` volta a ser ≥ 0, o investimento cai para 2000.

> **Atenção:** `x <= -2` **sozinho** não basta. O limite inferior 0 continua valendo, e "0 <= x <= -2" é impossível: o modelo fica **Inviável**. Para uma variável negativa, escreva os dois limites: `-inf <= x <= -2`.

## Limite ou restrição?

`x <= 10` pode ir em `Bounds` **ou** em `Subject To`. O resultado ótimo é o mesmo, mas há diferenças:

| | Em `Bounds` | Em `Subject To` |
|---|---|---|
| Aceita | Só **uma** variável: `x <= 10` | Qualquer expressão: `x + y <= 10` |
| Nos resultados | Aparece nas colunas `Inf.` e `Sup.` da aba **Variáveis** | Vira uma linha na aba **Restrições**, com valor dual |
| Para o solver | Mais leve | Uma restrição a mais |

Regra prática: limite de **uma** variável vai em `Bounds`. Se você quer ver o **valor dual** (preço-sombra) desse limite, coloque em `Subject To` com um nome.

> **Atenção:** em `Bounds` só cabe **uma variável sem coeficiente**. `2 x <= 10` ou `x + y <= 10` não são limites: são restrições, e vão em `Subject To`.

## Veja também

- [Variáveis inteiras e binárias](inteiras.md): como `Bounds` se combina com `General` e `Binary`.
- [Erros comuns](erros.md)
