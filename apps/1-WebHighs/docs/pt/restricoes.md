# Restrições (Subject To)

As restrições ficam na seção `Subject To` ("sujeito a"), **uma por linha**.

## A anatomia de uma restrição

```lp
Subject To
 marcenaria: 2 mesas + cadeiras <= 100
```

| Parte | No exemplo | Observação |
|---|---|---|
| Nome | `marcenaria` | Opcional, mas recomendado: aparece na aba **Restrições** dos resultados |
| Dois-pontos | `:` | Obrigatório se houver nome |
| Expressão | `2 mesas + cadeiras` | **Só** termos com variáveis |
| Operador | `<=` | `<=`, `>=` ou `=` |
| Lado direito | `100` | **Só** um número |

Sem nome, o HiGHS cria nomes automáticos (como `HiGHS_R0`, `HiGHS_R1`…), e fica difícil saber quem é quem nos resultados. Dê nomes que lembrem o significado: `marcenaria`, `demanda_a`, `orcamento`.

## Os três operadores

```lp
Subject To
 capacidade: x + y <= 100      \ no máximo
 minimo: x + y >= 20           \ no mínimo
 balanco: x - y = 0            \ exatamente
```

Só esses três. **Não** são aceitos `<`, `>`, `=<`, `=>`, `==`, `≤` ou `≥`. Em programação linear não existe desigualdade estrita (`<`), só `<=`.

## Variáveis ficam à esquerda

O lado direito precisa ser **um número só**. Se a restrição tem variável dos dois lados, passe tudo para a esquerda, trocando o sinal:

```lp errado
 r: x <= 2 y
```

```lp certo
 r: x - 2 y <= 0
```

É a mesma conta que se faz no papel: `x ≤ 2y` ⇔ `x − 2y ≤ 0`.

Mais exemplos:

| No papel | No formato LP |
|---|---|
| `x ≥ y` | `x - y >= 0` |
| `x + y ≤ z + 10` | `x + y - z <= 10` |
| `3a = 2b` | `3 a - 2 b = 0` |
| `x ≤ 0,4 (x + y + z)` | `0.6 x - 0.4 y - 0.4 z <= 0` |

O último caso é uma porcentagem, um dos tipos mais comuns em exercícios. Veja [Restrições comuns na prática](truques.md).

## Constantes ficam à direita

Este é o erro mais traiçoeiro do formato LP:

```lp errado
 r: x + y + 2 <= 6
```

O HiGHS **não dá erro**: ele simplesmente **ignora** o `+ 2` e resolve como se fosse `x + y <= 6`. O modelo roda e a resposta sai errada.

Passe a constante para o lado direito você mesmo:

```lp certo
 r: x + y <= 4
```

Também não escreva o número primeiro: `6 >= x + y` dá erro de leitura. Escreva `x + y <= 6`.

## Lado direito: só um número

Nada de contas no lado direito. Faça a conta antes:

```lp errado
 r: x + y <= 2 + 2
```

```lp certo
 r: x + y <= 4
```

Números negativos são aceitos normalmente: `x - y >= -2`.

## "Entre" dois valores: duas restrições

`20 ≤ x + y ≤ 100` não pode ser escrito numa linha só (dá erro). Use duas restrições:

```lp certo
 min_total: x + y >= 20
 max_total: x + y <= 100
```

Se for **uma variável só**, como `20 ≤ x ≤ 100`, não use restrições: use um limite na seção [Bounds](limites.md), onde `20 <= x <= 100` é permitido.

## Restrições longas

Uma restrição pode ocupar várias linhas. Ela termina no número depois do operador:

```lp
 oferta: x_1_1 + x_1_2 + x_1_3 + x_1_4
       + x_1_5 + x_1_6 + x_1_7 + x_1_8 <= 500
```

Uma linha de comentário no meio das restrições também é aceita.

## Veja também

- [Limites das variáveis](limites.md): quando usar `Bounds` em vez de uma restrição.
- [Do modelo matemático ao LP](traducao.md): como escrever ∑ e ∀.
- [Erros comuns](erros.md)
