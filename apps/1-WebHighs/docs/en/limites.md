# Variable bounds (Bounds)

The `Bounds` section says between which values each variable may lie. It comes **after** `Subject To`.

## The default: every variable is ≥ 0

If you write nothing, **every variable has lower bound 0 and no upper bound**: `0 <= x < +∞`. Non-negativity comes for free.

That is why these lines, common in exercises, are **not needed** (but do no harm either):

```lp
Bounds
 x1 >= 0
 x2 >= 0
```

## Kinds of bounds

```lp
Bounds
 x <= 10            \ upper:      0 <= x <= 10
 y >= 2             \ lower:      2 <= y
 2 <= z <= 8        \ range:      2 <= z <= 8
 w = 5              \ fixed:      w is exactly 5
 anything free      \ no bounds:  may be negative
 t >= -inf          \ removes the lower bound 0
```

| You write | Lower bound | Upper bound |
|---|---|---|
| (nothing) | 0 | +∞ |
| `x <= 10` | 0 (stays) | 10 |
| `x >= 2` | 2 | +∞ |
| `2 <= x <= 8` | 2 | 8 |
| `x = 5` | 5 | 5 |
| `x free` | −∞ | +∞ |
| `x >= -inf` | −∞ | +∞ (or whatever it already had) |
| `-inf <= x <= 0` | −∞ | 0 |

`inf` and `infinity` mean infinity. A variable can appear on more than one line. For example, `x >= -3` on one line and `x <= 7` on another give `-3 <= x <= 7`.

## Variables that may be negative

A variable for something that can be negative (a balance, a profit, a change in stock, a temperature…) needs an explicit lower bound:

```lp abrir aba=Negative_variable
\ $2000 available: whatever is not invested stays as cash.
\ Negative cash = a loan, allowed up to $1000.
Maximize
 return: 1.5 investment + 0.1 cash
Subject To
 money: investment + cash = 2000
 cap: investment <= 2800
Bounds
 cash >= -1000
End
```

The solution invests 2800 with `cash = -800`, that is, it borrows $800. Delete the `Bounds` section and solve again: with `cash` back to ≥ 0, the investment drops to 2000.

> **Watch out:** `x <= -2` **on its own** is not enough. The lower bound 0 still applies, and "0 <= x <= -2" is impossible: the model becomes **Infeasible**. For a negative variable, write both bounds: `-inf <= x <= -2`.

## Bound or constraint?

`x <= 10` can go in `Bounds` **or** in `Subject To`. The optimum is the same, but there are differences:

| | In `Bounds` | In `Subject To` |
|---|---|---|
| Accepts | Only **one** variable: `x <= 10` | Any expression: `x + y <= 10` |
| In the results | Shows in the `Lower` and `Upper` columns of the **Variables** tab | Becomes a row in the **Constraints** tab, with a dual value |
| For the solver | Lighter | One more constraint |

Rule of thumb: a bound on **one** variable goes in `Bounds`. If you want to see the **dual value** (shadow price) of that bound, put it in `Subject To` with a name.

> **Watch out:** `Bounds` only takes **one variable with no coefficient**. `2 x <= 10` or `x + y <= 10` are not bounds: they are constraints, and go in `Subject To`.

## See also

- [Integer and binary variables](inteiras.md): how `Bounds` combines with `General` and `Binary`.
- [Common mistakes](erros.md)
