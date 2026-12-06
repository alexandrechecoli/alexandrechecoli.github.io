# Structure of an LP file

An LP file is split into **sections**. Each section starts with a keyword on its own line and runs until the next keyword.

## The sections, in order

```lp
\ Comments can appear anywhere

Maximize            \ 1. objective function (or Minimize)
 obj: ...

Subject To          \ 2. constraints
 r1: ...
 r2: ...

Bounds              \ 3. variable bounds              (optional)
 ...

General             \ 4. integer variables            (optional)
 ...

Binary              \ 5. binary variables (0 or 1)    (optional)
 ...

End                 \ 6. end of file                  (required)
```

| Section | What it is for | Needed? | Page |
|---|---|---|---|
| `Maximize` / `Minimize` | The objective function | Yes | [Objective function](objetivo.md) |
| `Subject To` | The constraints | Yes, if there are constraints (almost always) | [Constraints](restricoes.md) |
| `Bounds` | Bounds on each variable (e.g. `x <= 10`) | No | [Bounds](limites.md) |
| `General` | Which variables are integer | No | [Integer and binary](inteiras.md) |
| `Binary` | Which variables are binary (0 or 1) | No | [Integer and binary](inteiras.md) |
| `End` | Marks the end of the model | **Yes** | |

> **Watch out:** keep the order objective → `Subject To` → `Bounds` → `General` → `Binary` → `End`. It is the order every LP reader understands, including other solvers (CPLEX, Gurobi, GLPK).

## The smallest model

The smallest useful model has an objective, constraints and `End`:

```lp abrir aba=Smallest_model
Maximize
 3 x + 2 y
Subject To
 x + y <= 4
End
```

## Keywords: upper case, lower case and synonyms

Keywords are **not** case-sensitive: `Maximize`, `MAXIMIZE` and `maximize` are the same. There are also alternative forms:

| Recommended form | Also accepted |
|---|---|
| `Maximize` | `Maximum`, `Max` |
| `Minimize` | `Minimum`, `Min` |
| `Subject To` | `Such That`, `st`, `s.t.` |
| `Bounds` | `Bound` |
| `General` | `Generals`, `Integer`, `Integers`, `Gen` |
| `Binary` | `Binaries`, `Bin` |

Prefer the forms in the first column: they are the most readable and the ones the editor highlights.

> **Watch out:** the British spelling with "s" (`Maximise`, `Minimise`) is **not** recognized, and HiGHS gives **no error**: the model runs as if it had no objective, and the objective value is 0. Spell it with "z".

## Comments

A backslash `\` starts a comment, which runs to the end of the line. Use comments freely to explain the model:

```lp
\ Furniture shop — Problem set 2, exercise 3
Maximize
 profit: 40 tables + 30 chairs      \ profit in $
Subject To
 \ hours available per week
 carpentry: 2 tables + chairs <= 100
 finishing: tables + chairs <= 80
End
```

> **Watch out:** it is the **back**slash (`\`), not the forward slash (`/`). There are no comments with `#`, `//` or `%`.

## Lines, spaces and End

- **Blank lines** and **extra spaces** are ignored. Use them to make the model readable.
- Indentation (spaces at the start of a line) is only cosmetic.
- A long expression can continue on the next line. The constraint only ends at the number after `<=`, `>=` or `=`:

```lp
Subject To
 big: 2 x1 + 3 x2 + 4 x3 + 5 x4
    + 6 x5 + 7 x6 + 8 x7 <= 100
```

- `End` is **required**, and **nothing** may come after it except blank lines and comments.

## See also

- [Quick reference](resumo.md)
- [Names, numbers and coefficients](escrita.md)
