# Common mistakes (and how to fix them)

There are three kinds of problem:

1. **Read errors:** HiGHS cannot understand the file and shows **✗ Error**.
2. **Silent errors:** the file is read and the model runs, but **it is not the model you meant to write**. These are the worst.
3. **Unexpected status:** the model is written correctly, but comes out **Infeasible** or **Unbounded**.

## 1. Read errors

The message is usually generic (something like *Unable to read LP model* or *Parser error*) and does not always give the line. Look through this list:

| Wrong | Right | Problem |
|---|---|---|
| (no `End`) | `End` on the last line | `End` is required |
| text after `End` | only comments after `End` | Nothing may follow `End` |
| constraints without `Subject To` | `Subject To` before them | The section header is missing |
| `x <= 2 y` | `x - 2 y <= 0` | Variable on the right-hand side |
| `6 >= x + y` | `x + y <= 6` | Number before the expression |
| `x + y < 4` | `x + y <= 4` | Only `<=`, `>=` and `=` |
| `x + y =< 4`, `=>`, `==` | `<=`, `>=`, `=` | Operator reversed or doubled |
| `0,5 x` | `0.5 x` | Decimal comma |
| `3*x` | `3 x` | There is no `*` |
| `1/2 x` | `0.5 x` | There are no fractions |
| `x + y <= 2 + 2` | `x + y <= 4` | Arithmetic on the right-hand side |
| `2 <= x + y <= 10` | two constraints | Double inequality: only in `Bounds`, with one variable |
| `x[1]` | `x_1` or `x(1)` | Brackets in the name |
| `my constraint: …` | `my_constraint: …` | A space in the name |
| `free + y` | `freedom + y` | A keyword used as a name |
| `Int` | `General` | Section name not recognized |

### How to find the error

If the list did not help, **divide and conquer**: turn half of the constraints into comments, by putting `\` at the start of each line, and solve. If the error goes away, it is in the commented half. Repeat until you find the line.

## 2. Silent errors

The model runs without complaint, but the answer is wrong. **Be suspicious of these:**

| You wrote | HiGHS understood | Fix it to |
|---|---|---|
| `r: x + y + 2 <= 6` | `x + y <= 6` (the `+ 2` vanishes) | `r: x + y <= 4` |
| `Maximise` / `Minimise` (with "s") | no objective: the value is 0 | `Maximize` / `Minimize` |
| `r x + y <= 6` (no `:`) | a new variable called `r` | `r: x + y <= 6` |
| `Tables` here, `tables` there | two different variables | the same name in both places |
| `2e1 + y` | the number 20, plus `y` | `2 e1 + y` |
| `2 x y` | a different expression | `2 x + y` |
| `x 3 + y` | a different expression | `3 x + y` |
| `Binary x` and `Bounds x <= 5` | `x` integer from 0 to 5 | take `x` out of `Bounds` |
| `Bounds x <= -2` | infeasible model (`0 <= x <= -2`) | `-inf <= x <= -2` |

### The golden tip: check the Variables tab

After solving, open the **Variables** tab of the results and check that the list has **exactly** the variables of your model. An extra variable, such as `r`, `Tables` or `x3` instead of `x_3`, gives away a typo.

Also check the **Constraints** tab: the number of rows and the right-hand side of each one.

## 3. Unexpected status

### ✗ Infeasible

No point satisfies all the constraints at the same time. Check:

- **Direction of the inequalities:** a `<=` that should be `>=`.
- **Right-hand side numbers:** a demand larger than all the supply, for example.
- **Bounds:** `x <= -2` without `-inf` (see above), or a negative variable without `Bounds`.
- **Too many equalities** (`=`): they are very restrictive.

The **🔍 Diagnose infeasibility** button, shown in the result, looks for the **smallest set** of constraints and bounds that already conflict with each other (the IIS). The mistake is usually there.

### ∞ Unbounded

The objective can improve forever. It is almost always:

- **A forgotten constraint** that would limit the variable.
- **`Maximize` instead of `Minimize`** (or the other way round).
- **A flipped sign** on an objective coefficient.
- A variable with `free` or `-inf` that should be ≥ 0.

**Trick to find the "loose" variable:** give every variable a very large upper bound, just as a test (for example, `x <= 1000000` in `Bounds`), and solve again. Now the model has a solution. The variables that end up **exactly** at 1000000 are the ones nothing holds back: those are the ones missing a constraint.

## See also

- [Quick reference](resumo.md): the golden rules on one page.
- [Constraints](restricoes.md) and [Names, numbers and coefficients](escrita.md).
