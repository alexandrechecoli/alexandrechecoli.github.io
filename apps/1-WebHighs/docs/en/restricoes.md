# Constraints (Subject To)

Constraints go in the `Subject To` section, **one per line**.

## Anatomy of a constraint

```lp
Subject To
 carpentry: 2 tables + chairs <= 100
```

| Part | In the example | Note |
|---|---|---|
| Name | `carpentry` | Optional but recommended: it shows up in the **Constraints** tab of the results |
| Colon | `:` | Required if there is a name |
| Expression | `2 tables + chairs` | **Only** terms with variables |
| Operator | `<=` | `<=`, `>=` or `=` |
| Right-hand side | `100` | **Only** a number |

Without a name, HiGHS makes up automatic names (such as `HiGHS_R0`, `HiGHS_R1`…), and it gets hard to tell which is which in the results. Give names that say what the constraint means: `carpentry`, `demand_a`, `budget`.

## The three operators

```lp
Subject To
 capacity: x + y <= 100       \ at most
 minimum: x + y >= 20         \ at least
 balance: x - y = 0           \ exactly
```

Only these three. `<`, `>`, `=<`, `=>`, `==`, `≤` and `≥` are **not** accepted. Linear programming has no strict inequality (`<`), only `<=`.

## Variables go on the left

The right-hand side must be **a single number**. If the constraint has variables on both sides, move everything to the left, flipping the sign:

```lp errado
 r: x <= 2 y
```

```lp certo
 r: x - 2 y <= 0
```

It is the same algebra you would do on paper: `x ≤ 2y` ⇔ `x − 2y ≤ 0`.

More examples:

| On paper | In LP format |
|---|---|
| `x ≥ y` | `x - y >= 0` |
| `x + y ≤ z + 10` | `x + y - z <= 10` |
| `3a = 2b` | `3 a - 2 b = 0` |
| `x ≤ 0.4 (x + y + z)` | `0.6 x - 0.4 y - 0.4 z <= 0` |

The last one is a percentage, one of the most common kinds in exercises. See [Common constraints in practice](truques.md).

## Constants go on the right

This is the trickiest mistake in the LP format:

```lp errado
 r: x + y + 2 <= 6
```

HiGHS gives **no error**: it simply **ignores** the `+ 2` and solves as if it were `x + y <= 6`. The model runs and the answer is wrong.

Move the constant to the right-hand side yourself:

```lp certo
 r: x + y <= 4
```

Also, do not write the number first: `6 >= x + y` is a read error. Write `x + y <= 6`.

## Right-hand side: a single number

No arithmetic on the right-hand side. Do the math first:

```lp errado
 r: x + y <= 2 + 2
```

```lp certo
 r: x + y <= 4
```

Negative numbers are fine: `x - y >= -2`.

## "Between" two values: two constraints

`20 ≤ x + y ≤ 100` cannot be written on one line (it is an error). Use two constraints:

```lp certo
 min_total: x + y >= 20
 max_total: x + y <= 100
```

If it is a **single variable**, like `20 ≤ x ≤ 100`, do not use constraints: use a bound in the [Bounds](limites.md) section, where `20 <= x <= 100` is allowed.

## Long constraints

A constraint can span several lines. It ends at the number after the operator:

```lp
 supply: x_1_1 + x_1_2 + x_1_3 + x_1_4
       + x_1_5 + x_1_6 + x_1_7 + x_1_8 <= 500
```

A comment line between constraints is also fine.

## See also

- [Variable bounds](limites.md): when to use `Bounds` instead of a constraint.
- [From the math model to LP](traducao.md): how to write ∑ and ∀.
- [Common mistakes](erros.md)
