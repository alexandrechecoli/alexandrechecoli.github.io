# Integer and binary variables

With no indication, every variable is **continuous**: it can be 2.35, 0.5, 17.8… To require integer values, list the variables in the `General` or `Binary` sections, after `Bounds` and before `End`.

## `General`: integer variables

```lp abrir aba=Integers
Maximize
 profit: 5 x + 4 y
Subject To
 machine: 6 x + 4 y <= 24
 labor: x + 2 y <= 6
General
 x y
End
```

- Names are separated by **spaces** or **line breaks**, with no commas.
- The bounds are the usual ones (`0` to `+∞`) unless you change them in `Bounds`.
- `Integer` and `Integers` are also accepted instead of `General`.

Without the `General` section, this model gives `x = 3`, `y = 1.5` and profit 21. With it, the best integer solution is `x = 4`, `y = 0`, with profit 20.

> **Notice:** the integer solution is **not** the rounded continuous one. Rounding `y = 1.5` up to 2 would give `x = 3`, `y = 2`, which breaks the `machine` constraint (6·3 + 4·2 = 26 > 24). That is why integer programming exists.

## `Binary`: 0 or 1 variables

Binaries are integers that can only be **0 or 1**. They model yes/no decisions: open a plant or not, take an item or not, do a project or not.

```lp abrir aba=Binaries
\ Which projects to approve? Budget of 100.
Maximize
 return: 60 p1 + 45 p2 + 35 p3 + 30 p4
Subject To
 budget: 50 p1 + 40 p2 + 30 p3 + 20 p4 <= 100
Binary
 p1 p2 p3 p4
End
```

No need to write `p1 <= 1` in `Bounds`: the `Binary` section already sets bounds 0 and 1. `Binaries` is also accepted.

## Combining with `Bounds`

**Integer with bounds:** write the bound in `Bounds` as usual, and the variable in `General`:

```lp
Bounds
 trucks <= 5
General
 trucks
```

Result: `trucks` ∈ {0, 1, 2, 3, 4, 5}.

> **Watch out:** do **not** put a binary variable in `Bounds`. A bound in `Bounds` **replaces** the 0–1, and the variable becomes an ordinary integer, **with no warning**. With `Bounds x <= 5` and `Binary x`, in any order, `x` can be 0, 1, 2, 3, 4 or 5.

## Mixing continuous and integer

A model can have continuous, integer and binary variables at the same time (**mixed** integer programming). Only those listed in `General` or `Binary` are integer. The others stay continuous:

```lp
General
 trucks
Binary
 open_dc_1 open_dc_2
```

## What changes when solving

- The solver uses **branch-and-bound**. It can take much longer than a continuous model of the same size.
- The **Log** tab shows the search tree and the **gap**, the distance between the best solution found and the best possible bound. A 0% gap means proven optimal.
- In ⚙️ **Options** you can limit the time or accept a larger gap, for models that take too long.
- Sensitivity analysis (dual values, ranges) does not apply to integer models.

## See also

- [Common constraints in practice](truques.md): "at most k", "if… then…", big-M.
- Examples: [0-1 Knapsack](ex-mochila.md) and [Warehouse location](ex-facilidades.md).
