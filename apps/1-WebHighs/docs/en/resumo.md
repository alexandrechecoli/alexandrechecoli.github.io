# Quick reference (cheat sheet)

## Skeleton

```lp
\ comment
Maximize                  \ or Minimize
 obj: 3 x + 2 y - 4 z

Subject To
 r1: x + y + z <= 10
 r2: x - y >= -2
 r3: 2 x + z = 6

Bounds
 y <= 8                   \ upper bound
 -5 <= z <= 5             \ range (z may be negative)
 w free                   \ no bounds

General
 x                        \ integer

Binary
 b                        \ 0 or 1

End
```

## Operators

| Use | Meaning | Do not use |
|---|---|---|
| `<=` | less than or equal (≤) | `<`, `=<`, `≤` |
| `>=` | greater than or equal (≥) | `>`, `=>`, `≥` |
| `=` | equal | `==` |

## Bounds (Bounds section)

| You write | Result |
|---|---|
| (nothing) | `0 <= x < +∞`, the default |
| `x <= 10` | `0 <= x <= 10` |
| `x >= 2` | `2 <= x < +∞` |
| `2 <= x <= 10` | `2 <= x <= 10` |
| `x = 5` | `x` fixed at 5 |
| `x free` | `-∞ < x < +∞` |
| `x >= -inf` | no lower bound (the upper one stays) |
| `-inf <= x <= 0` | `x` negative or zero |

## The golden rules

1. **Variables on the left, a number on the right.** `x <= y` does not work: write `x - y <= 0`.
2. **No constant on the left-hand side.** `x + 2 <= 6` is read as `x <= 6`, **with no warning**. Write `x <= 4`.
3. **Decimal point**, never a comma: `0.5 x`, not `0,5 x`.
4. **No `*` and no fractions:** `3 x`, not `3*x`. `0.5 x`, not `1/2 x`.
5. **A space between number and variable:** `2 e1`, not `2e1` (which is the number 20).
6. **A colon after the name:** `r1: x + y <= 4`. Without it, the name becomes a variable.
7. **Every variable starts at `>= 0`.** To allow negative values, use `Bounds`.
8. **A binary does not go in `Bounds`.** A bound in `Bounds` replaces its 0–1.
9. **Names without spaces**, starting with a letter: `x_1_2`, `tables`, `y(3)`.
10. **`End` at the end**, and nothing after it.

## Pages

[Structure](estrutura.md) · [Objective](objetivo.md) · [Constraints](restricoes.md) · [Bounds](limites.md) · [Integer and binary](inteiras.md) · [Names and numbers](escrita.md) · [Common mistakes](erros.md)
