# Names, numbers and coefficients

## Variable and constraint names

A valid name:

- **starts with a letter**;
- continues with letters, digits and a few symbols: `_` `.` `(` `)` `,` `#`;
- **has no spaces**.

| Valid | Invalid | Why |
|---|---|---|
| `x1`, `x_1_2`, `tables` | `1x` | Starts with a digit: becomes "1 times x" |
| `x(1,2)`, `x.1.2` | `x[1]` | Brackets are not accepted |
| `total_cost` | `total cost` | A space splits it into two names |
| `output_jan` | `output-jan` | The `-` is read as subtraction |
| `final_stock` | `free`, `inf`, `st` | They are keywords of the format |

**Upper and lower case are different:** `X` and `x` are two distinct variables. A typo, such as `Tables` in one place and `tables` in another, creates a new variable **with no warning**.

Accented letters (`produção`) do work in HiGHS, but other programs may reject them. Prefer names without accents.

### Names with indices

The LP format has no indices like `x[i,j]`. The convention is to **build the indices into the name**:

| On paper | In LP |
|---|---|
| x₁, x₂, x₃ | `x1 x2 x3` or `x_1 x_2 x_3` |
| x₁₂ (origin 1, destination 2) | `x_1_2` or `x(1,2)` |
| x_{NY,LA} | `x_ny_la` |

Use a separator (`_`) when indices can go beyond 9: `x_1_12` and `x_11_2` are different, but without a separator both become `x112`.

## Numbers

- **Decimal point**, never a comma: `0.75`, not `0,75`. A comma is a read error.
- No thousands separator: `1500000`, not `1,500,000` or `1.500.000`.
- Scientific notation is accepted: `1.5e6` = 1,500,000, `2e-3` = 0.002.
- No fractions or arithmetic: `0.5`, not `1/2`. `12`, not `3*4`.

## Coefficients

A term is **number, space, variable**:

```lp
 obj: 3 x + 2.5 y - 0.75 z + w
```

- **No `*`**: `3 x`, not `3*x`. The `*` is a read error.
- A coefficient of **1** can be left out: `w` = `1 w`, and `- w` = `-1 w`.
- The number goes **before** the variable: `x 3` is not "3x" and is silently misread.
- If the same variable appears twice, the coefficients are added up: `x + y + x` becomes `2 x + y`.

### Always a space between number and variable

HiGHS does accept `3x`, with no space. But there is a trap with names starting with `e` or `E`:

```lp errado
 obj: 2e1 + y
```

Here `2e1` is read as the **number 20** (scientific notation), not as "2 times the variable `e1`". The objective becomes `20 + y`. With a space there is no doubt:

```lp certo
 obj: 2 e1 + y
```

Safe habit: **always** a space between the coefficient and the variable.

### A missing operator

In `2 x y` the `+` between `x` and `y` is missing. HiGHS raises no error and reads something else. Check the signs, especially in long constraints that wrap onto several lines.
