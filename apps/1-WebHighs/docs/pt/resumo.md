# Resumo rápido (cola)

## Esqueleto

```lp
\ comentário
Maximize                  \ ou Minimize
 obj: 3 x + 2 y - 4 z

Subject To
 r1: x + y + z <= 10
 r2: x - y >= -2
 r3: 2 x + z = 6

Bounds
 y <= 8                   \ limite superior
 -5 <= z <= 5             \ intervalo (z pode ser negativo)
 w free                   \ sem limites

General
 x                        \ inteira

Binary
 b                        \ 0 ou 1

End
```

## Operadores

| Use | Significa | Não use |
|---|---|---|
| `<=` | menor ou igual (≤) | `<`, `=<`, `≤` |
| `>=` | maior ou igual (≥) | `>`, `=>`, `≥` |
| `=` | igual | `==` |

## Limites (seção Bounds)

| Escrita | Resultado |
|---|---|
| (nada) | `0 <= x < +∞`, o padrão |
| `x <= 10` | `0 <= x <= 10` |
| `x >= 2` | `2 <= x < +∞` |
| `2 <= x <= 10` | `2 <= x <= 10` |
| `x = 5` | `x` fixa em 5 |
| `x free` | `-∞ < x < +∞` |
| `x >= -inf` | sem limite inferior (o superior continua) |
| `-inf <= x <= 0` | `x` negativa ou zero |

## As regras de ouro

1. **Variáveis à esquerda, número à direita.** `x <= y` não funciona: escreva `x - y <= 0`.
2. **Nada de constante do lado esquerdo.** `x + 2 <= 6` é lido como `x <= 6`, **sem aviso**. Escreva `x <= 4`.
3. **Ponto decimal**, nunca vírgula: `0.5 x`, não `0,5 x`.
4. **Sem `*` e sem frações:** `3 x`, não `3*x`. `0.5 x`, não `1/2 x`.
5. **Espaço entre número e variável:** `2 e1`, não `2e1` (que é o número 20).
6. **Dois-pontos depois do nome:** `r1: x + y <= 4`. Sem eles, o nome vira uma variável.
7. **Toda variável começa com `>= 0`.** Para permitir valores negativos, use `Bounds`.
8. **Binária não vai em `Bounds`.** Um limite em `Bounds` substitui o 0–1 dela.
9. **Nomes sem espaço**, começando por letra: `x_1_2`, `mesas`, `y(3)`.
10. **`End` no final**, e nada depois dele.

## Páginas

[Estrutura](estrutura.md) · [Objetivo](objetivo.md) · [Restrições](restricoes.md) · [Limites](limites.md) · [Inteiras e binárias](inteiras.md) · [Nomes e números](escrita.md) · [Erros comuns](erros.md)
