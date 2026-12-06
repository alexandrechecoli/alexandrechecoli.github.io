# Objective function

It is the first section of the file: it says **what** to optimize and **in which direction**.

## `Maximize` and `Minimize`

```lp
Maximize
 profit: 40 tables + 30 chairs
```

```lp
Minimize
 cost: 0.60 rice + 0.90 beans + 1.20 milk
```

- `Maximize` for profit, revenue, output…
- `Minimize` for cost, distance, time, waste…

The keyword stands alone on its line, and the expression comes on the line below.

## The objective's name (optional)

The `profit:` before the expression is a label. It can be any valid name (`obj:`, `z:`, `total_cost:`) or none at all:

```lp
Maximize
 40 tables + 30 chairs
```

If you use one, do not forget the **colon**. Without it, `profit 40 tables` would be read as a variable called `profit` added to the rest.

## How to write the expression

Each term is **coefficient, space, variable**, and terms are joined by `+` or `-`:

```lp
Maximize
 obj: 3 x + 2.5 y - 4 z + w
```

- A coefficient of 1 can be left out: `w` is the same as `1 w`.
- Negative coefficient: use `-`, as in `- 4 z`.
- Decimals use a **point**: `2.5`, not `2,5`.
- There is no `*`: `3 x`, not `3*x`.
- Long expressions can continue on the following lines:

```lp
Minimize
 cost: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
     + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c
```

Details on names and numbers: [Names, numbers and coefficients](escrita.md).

## A constant in the objective

The objective may have a constant term. It does not change the solution, it only adds to the final value:

```lp abrir aba=Objective_with_constant
Maximize
 obj: 40 tables + 30 chairs - 500
Subject To
 carpentry: 2 tables + chairs <= 100
 finishing: tables + chairs <= 80
End
```

The result is the same as the furniture shop (20 tables and 60 chairs), with objective value `2600 - 500 = 2100`. This is handy for including a fixed cost.

> **Watch out:** this works **only in the objective**. In a constraint, a constant on the left-hand side is ignored with no warning. See [Constraints](restricoes.md#constants-go-on-the-right).

## I just want a feasible solution

If there is nothing to optimize and you only want **any** point that satisfies the constraints, leave the objective empty:

```lp abrir aba=Feasibility_only
Minimize
Subject To
 r1: x + y >= 4
 r2: x - y <= 1
End
```

The objective value is 0, and the variables hold a feasible solution.
