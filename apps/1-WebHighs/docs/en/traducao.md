# From the math model to LP

On paper, a model uses **sets, indices, sums (∑) and "for all" (∀)**. The LP format has none of that: every variable, every term and every constraint must be written **out in full**. The translation follows two rules:

> **∑ (sum)** → becomes a **sum of terms**, one for each element of the set.
>
> **∀ (for all)** → becomes **several constraints**, one for each element of the set.

## The example: transportation

Two plants (Curitiba and Joinville) supply three customers (A, B and C).

**Data:**

| Cost per unit | Customer A | Customer B | Customer C | Supply |
|---|---|---|---|---|
| Curitiba (`cwb`) | 8 | 6 | 10 | 300 |
| Joinville (`jve`) | 9 | 12 | 7 | 200 |
| **Demand** | 150 | 200 | 100 | |

**Model on paper:**

- Sets: plants I = {cwb, jve}, customers J = {a, b, c}
- Variable: xᵢⱼ = amount shipped from plant i to customer j
- Objective: min ∑ᵢ ∑ⱼ cᵢⱼ xᵢⱼ
- Supply: ∑ⱼ xᵢⱼ ≤ Sᵢ, ∀ i ∈ I
- Demand: ∑ᵢ xᵢⱼ = Dⱼ, ∀ j ∈ J

## Step 1: name the variables

One variable for each combination of indices (2 × 3 = 6), with the indices built into the name:

| | a | b | c |
|---|---|---|---|
| cwb | `x_cwb_a` | `x_cwb_b` | `x_cwb_c` |
| jve | `x_jve_a` | `x_jve_b` | `x_jve_c` |

## Step 2: expand the objective (∑)

∑ᵢ ∑ⱼ cᵢⱼ xᵢⱼ has one term for each cell of the cost table:

```lp
Minimize
 cost: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
     + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c
```

## Step 3: expand each ∀ into several constraints

**Supply**, ∀ i ∈ {cwb, jve}: that is **2 constraints**, one per plant. In each one, ∑ⱼ runs along the plant's **row**:

```lp
 supply_cwb: x_cwb_a + x_cwb_b + x_cwb_c <= 300
 supply_jve: x_jve_a + x_jve_b + x_jve_c <= 200
```

**Demand**, ∀ j ∈ {a, b, c}: that is **3 constraints**, one per customer. ∑ᵢ runs down the customer's **column**:

```lp
 demand_a: x_cwb_a + x_jve_a = 150
 demand_b: x_cwb_b + x_jve_b = 200
 demand_c: x_cwb_c + x_jve_c = 100
```

## The full model

```lp abrir aba=Transportation
\ Transportation: 2 plants x 3 customers
Minimize
 cost: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
     + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c

Subject To
 \ supply: for each plant i, sum over j <= supply
 supply_cwb: x_cwb_a + x_cwb_b + x_cwb_c <= 300
 supply_jve: x_jve_a + x_jve_b + x_jve_c <= 200
 \ demand: for each customer j, sum over i = demand
 demand_a: x_cwb_a + x_jve_a = 150
 demand_b: x_cwb_b + x_jve_b = 200
 demand_c: x_cwb_c + x_jve_c = 100

End
```

Minimum cost: **3150**. The solution is explained in [Transportation (LP)](ex-transporte.md).

## Checking the translation

Before solving, count:

| | Formula | In this example |
|---|---|---|
| Variables | \|I\| × \|J\| | 2 × 3 = **6** |
| Terms in the objective | \|I\| × \|J\| | **6** |
| Supply constraints | \|I\| | **2**, each with \|J\| = 3 terms |
| Demand constraints | \|J\| | **3**, each with \|I\| = 2 terms |

After solving, check the same numbers in the **Variables** and **Constraints** tabs.

## And when the model is large?

With 20 plants and 50 customers, that would be 1000 variables written by hand. In such cases:

- **MathProg:** in the editor, switch the tab's format from `LP (CPLEX)` to **`MathProg (GLPK)`**. In that language you write the sets, the ∑ and the ∀ as on paper, and the app generates the LP file for you. See the **Transportation (MathProg)** example in the **Examples…** menu.
- **Generate the file:** write a program (in Python or a spreadsheet) that builds the LP text from the data.

The LP format is still great for **learning** and for **checking** a model: everything is explicit, term by term.
