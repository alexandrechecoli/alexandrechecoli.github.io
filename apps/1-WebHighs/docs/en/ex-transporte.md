# Transportation (LP)

## The problem

Two plants, in Curitiba (`cwb`) and Joinville (`jve`), supply three customers (A, B and C). How much should each plant send to each customer, at the lowest freight cost?

| Cost per unit | Customer A | Customer B | Customer C | Supply |
|---|---|---|---|---|
| Curitiba | 8 | 6 | 10 | 300 |
| Joinville | 9 | 12 | 7 | 200 |
| **Demand** | 150 | 200 | 100 | |

Total supply (500) is larger than total demand (450). That is why supply uses `<=` (some may be left over) and demand uses `=` (it must be met exactly).

## The model

```lp abrir aba=Transportation
\ Transportation: 2 plants x 3 customers
Minimize
 cost: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
     + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c

Subject To
 supply_cwb: x_cwb_a + x_cwb_b + x_cwb_c <= 300
 supply_jve: x_jve_a + x_jve_b + x_jve_c <= 200
 demand_a: x_cwb_a + x_jve_a = 150
 demand_b: x_cwb_b + x_jve_b = 200
 demand_c: x_cwb_c + x_jve_c = 100

End
```

## Piece by piece

- **Two-index variables:** `x_cwb_a` = how much goes from Curitiba to A. The `x_<origin>_<destination>` pattern makes each one clear.
- **Objective split over two lines:** one line per plant, to look like the table.
- **Supply:** one constraint per plant, adding up the table's **row**.
- **Demand:** one constraint per customer, adding up the table's **column**.
- There is no `Bounds`: amounts are already ≥ 0 by default.

The page [From the math model to LP](traducao.md) shows how to get to this file from the model with ∑ and ∀.

## The result

| From → To | A | B | C | Total shipped |
|---|---|---|---|---|
| Curitiba | 100 | 200 | 0 | 300 (all its supply) |
| Joinville | 50 | 0 | 100 | 150 (50 left over) |

**Minimum cost: 3150.**

In the **Constraints** tab, `supply_jve` has slack (150 of 200). That is why its dual value is 0: more capacity in Joinville would not lower the cost.

## Try this

- Raise B's demand to 260. Total demand becomes 510, more than the supply (500), and the model turns **Infeasible**. Try the 🔍 **Diagnose infeasibility** button.
- Change `=` to `>=` in the demands: does the solution change?
