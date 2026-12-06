# Your first model, step by step

The **LP** format lets you write an optimization model almost as you would on paper: one line for the objective, one line per constraint. This page goes from the word problem to the solved model.

## 1. The problem

A furniture shop makes **tables** and **chairs** and wants to know how many of each to make for the highest profit.

| | Table | Chair | Available |
|---|---|---|---|
| Profit per unit | $40 | $30 | |
| Carpentry hours | 2 | 1 | 100 h |
| Finishing hours | 1 | 1 | 80 h |
| Maximum demand | 40 | no limit | |

## 2. The math model

- **Decision variables:** `tables` and `chairs`, the quantities made.
- **Objective:** maximize profit, `40 tables + 30 chairs`.
- **Constraints:**
  - carpentry: `2 tables + 1 chairs ≤ 100`
  - finishing: `1 tables + 1 chairs ≤ 80`
  - demand: `tables ≤ 40`
- **Non-negativity:** `tables, chairs ≥ 0`.

## 3. The same model in LP format

```lp abrir aba=Furniture
\ Furniture shop: how many tables and chairs?

Maximize
 profit: 40 tables + 30 chairs

Subject To
 carpentry: 2 tables + chairs <= 100
 finishing: tables + chairs <= 80
 demand: tables <= 40

End
```

Compare it with step 2: it is practically the same thing. Line by line:

| Line | Meaning |
|---|---|
| `\ Furniture shop: …` | A **comment**. Everything after `\` is ignored by the solver. |
| `Maximize` | Starts the **objective function**. To minimize, use `Minimize`. |
| `profit: 40 tables + 30 chairs` | The objective. `profit:` is just a name (optional). |
| `Subject To` | Starts the **constraints**. |
| `carpentry: 2 tables + chairs <= 100` | A constraint: **name**, colon, expression, operator and number. |
| `End` | End of the model. **Required.** |

Notice three things:

- `≤` becomes `<=` (and `≥` becomes `>=`).
- A coefficient of 1 can be left out: `chairs` is the same as `1 chairs`.
- There was no need to write `tables >= 0`: in LP format **every variable already has lower bound 0**. See [Variable bounds](limites.md).

## 4. Solve it

1. Click **▶ Open in editor**, right below the model. It opens in a new tab.
2. Click **▶ Solve** (or <kbd>Ctrl</kbd>+<kbd>Enter</kbd>).

## 5. Read the result

The **Results** panel shows:

- **Status:** `Optimal`, meaning the solver found the best solution.
- **Objective Value:** `2600`, the maximum profit.
- **Variables** tab: `tables = 20` and `chairs = 60`.
- **Constraints** tab: how much each constraint used (the `LHS` column) and the **Dual Value** (shadow price).

Check it: carpentry uses 2·20 + 60 = **100 h** (all of it) and finishing 20 + 60 = **80 h** (all of it). The table demand has slack: 20 out of 40.

## 6. Try this

- Change the table profit to `70` and solve again. The solution changes.
- Change `80` to `90` in finishing. Profit goes up by $200, or $20 per extra hour: that is the dual value of the `finishing` constraint.
- Delete the `End` line and try to solve, to see what an error message looks like.

## Next steps

- [Structure of an LP file](estrutura.md): all the sections and their order.
- [Quick reference](resumo.md): the "cheat sheet" with everything on one page.
- [Common mistakes](erros.md): what to do when the model does not run.
