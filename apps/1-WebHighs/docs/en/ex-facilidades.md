# Warehouse location (MILP)

## The problem

A company can open warehouses in three cities (A, B and C) to serve four customers (1 to 4). Each open warehouse has a **fixed cost** and room for 150 units. Which warehouses should open, and who serves whom, at the lowest total cost (fixed + freight)?

| Freight per unit | Customer 1 | Customer 2 | Customer 3 | Customer 4 | Fixed cost |
|---|---|---|---|---|---|
| Warehouse A | 4 | 6 | 9 | 5 | 500 |
| Warehouse B | 7 | 3 | 4 | 8 | 400 |
| Warehouse C | 6 | 8 | 3 | 2 | 450 |
| **Demand** | 80 | 60 | 70 | 50 | |

## The variables

- `y_a`, `y_b`, `y_c`: **binary**. 1 if the warehouse opens, 0 if it does not.
- `x_a_1`, …, `x_c_4`: **continuous**, the amount shipped from the warehouse to the customer (3 × 4 = 12 variables).

## The model

```lp abrir aba=Warehouses
\ Warehouse location with fixed cost
Minimize
 cost: 500 y_a + 400 y_b + 450 y_c
     + 4 x_a_1 + 6 x_a_2 + 9 x_a_3 + 5 x_a_4
     + 7 x_b_1 + 3 x_b_2 + 4 x_b_3 + 8 x_b_4
     + 6 x_c_1 + 8 x_c_2 + 3 x_c_3 + 2 x_c_4

Subject To
 \ each customer receives all of its demand
 demand_1: x_a_1 + x_b_1 + x_c_1 = 80
 demand_2: x_a_2 + x_b_2 + x_c_2 = 60
 demand_3: x_a_3 + x_b_3 + x_c_3 = 70
 demand_4: x_a_4 + x_b_4 + x_c_4 = 50
 \ ship only from an open warehouse, up to 150 (big-M: x <= 150 y)
 capacity_a: x_a_1 + x_a_2 + x_a_3 + x_a_4 - 150 y_a <= 0
 capacity_b: x_b_1 + x_b_2 + x_b_3 + x_b_4 - 150 y_b <= 0
 capacity_c: x_c_1 + x_c_2 + x_c_3 + x_c_4 - 150 y_c <= 0

Binary
 y_a y_b y_c

End
```

## Piece by piece

- **Objective:** the first line has the fixed costs (only paid when `y = 1`). The other three have the freight, one line per warehouse.
- **Demand:** one `=` constraint per customer, adding up what arrives from each warehouse.
- **Capacity:** on paper, ∑ⱼ xᵢⱼ ≤ 150 yᵢ. Since **variables go on the left**, `150 y_a` moves to the left with its sign flipped: `… - 150 y_a <= 0`. That single constraint does two jobs:
  - closed warehouse (`y_a = 0`): sum ≤ 0, nothing leaves A;
  - open warehouse (`y_a = 1`): sum ≤ 150, the capacity.
- **`Binary`** only for the `y`. The `x` stay continuous: it is a **mixed** model.

The technique of tying a continuous variable to a binary one is explained in [Common constraints: big-M](truques.md#only-produce-if-the-machine-is-on-big-m).

## The result

Open **B and C** (A stays closed):

| From → To | 1 | 2 | 3 | 4 | Total |
|---|---|---|---|---|---|
| B | 0 | 60 | 50 | 0 | 110 |
| C | 80 | 0 | 20 | 50 | 150 (full) |

**Total cost: 1870** = 850 in fixed costs + 1020 in freight.

## Try this

- Lower A's fixed cost to `100`. Does A open now?
- Require that **at most one** warehouse opens: `max_one: y_a + y_b + y_c <= 1`. Is the model still feasible? (Total demand is 260 and each warehouse holds 150.)
