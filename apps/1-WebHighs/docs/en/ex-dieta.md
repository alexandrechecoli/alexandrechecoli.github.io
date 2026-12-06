# Diet (LP, minimization)

## The problem

Build the **cheapest** daily menu that meets the minimum needs for calories, protein and calcium. Each food has a maximum number of servings.

| Per serving | Rice | Beans | Milk | Egg | Bread | Minimum |
|---|---|---|---|---|---|---|
| Cost ($) | 0.60 | 0.90 | 1.20 | 0.50 | 0.80 | |
| Calories | 160 | 130 | 120 | 80 | 140 | 2000 |
| Protein (g) | 3 | 8 | 6 | 6 | 4 | 60 |
| Calcium (mg) | 10 | 40 | 240 | 25 | 30 | 800 |
| Max. servings | 6 | 4 | 4 | 3 | 5 | |

## The model

```lp abrir aba=Diet
\ Diet: cheapest menu that meets the minimums
Minimize
 cost: 0.60 rice + 0.90 beans + 1.20 milk + 0.50 egg + 0.80 bread

Subject To
 calories: 160 rice + 130 beans + 120 milk + 80 egg + 140 bread >= 2000
 protein: 3 rice + 8 beans + 6 milk + 6 egg + 4 bread >= 60
 calcium: 10 rice + 40 beans + 240 milk + 25 egg + 30 bread >= 800

Bounds
 rice <= 6
 beans <= 4
 milk <= 4
 egg <= 3
 bread <= 5

End
```

## Piece by piece

- **`Minimize`**: the objective is the total cost. Each term is price × servings.
- **`>=` constraints**: they are nutritional **minimums**. Each row of the table becomes a constraint, and each column a term.
- **`Bounds`**: the maximum servings of each food is a bound on **one** variable, so it goes in `Bounds`, not in `Subject To`. See [Bounds](limites.md#bound-or-constraint).

## The result

| Food | Servings |
|---|---|
| Rice | 6 (the maximum) |
| Beans | 0 |
| Milk | ≈ 2.35 |
| Egg | ≈ 1.68 |
| Bread | ≈ 4.45 |

**Minimum cost ≈ $10.82.**

Notice the result has **fractions** of a serving. In an LP model that is normal: variables are continuous. If only whole servings made sense, it would be enough to add a `General` section with the five variables. See [Integer variables](inteiras.md).

## Try this

- In the **Constraints** tab, see which nutrients ended up **exactly** at the minimum (LHS equal to the right-hand side). Their dual values tell how much the cost rises per extra unit required.
- Add `General` with `rice beans milk egg bread` before `End` and compare the cost.
- Remove the rice bound (`rice <= 6`) and see how the menu changes.
