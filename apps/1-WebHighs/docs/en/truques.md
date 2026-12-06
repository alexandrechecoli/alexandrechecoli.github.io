# Common constraints in practice

Phrases that show up in every word problem, and how each one becomes a line of the LP file. The rule is always the same: **write the inequality on paper, move the variables to the left and leave a number on the right.**

## Proportions and percentages

> "Soy must be **at least 30%** of the mix."

On paper: soy ≥ 0.3 (corn + soy + wheat)

Expanding and moving everything to the left:

soy − 0.3 corn − 0.3 soy − 0.3 wheat ≥ 0 ⇒ **−0.3 corn + 0.7 soy − 0.3 wheat ≥ 0**

```lp
 min_soy: - 0.3 corn + 0.7 soy - 0.3 wheat >= 0
```

The variable's own coefficient becomes `1 − 0.3 = 0.7`. The others get `−0.3`.

If the total of the mix is a known number (100 kg, for example), it can be written more simply: `soy >= 30`.

## Ratios between variables

> "Corn must be **at most twice** the wheat."

corn ≤ 2 wheat ⇒ **corn − 2 wheat ≤ 0**

```lp
 ratio: corn - 2 wheat <= 0
```

| Phrase | Constraint |
|---|---|
| A at most twice B | `A - 2 B <= 0` |
| A at least three times B | `A - 3 B >= 0` |
| A and B in the same amount | `A - B = 0` |
| A/B ≤ 0.5 | `A - 0.5 B <= 0` |

> **Watch out:** never write the division. `A / B <= 0.5` is not linear and does not exist in LP format. Multiply both sides by B (which is ≥ 0).

### Full example: animal feed

```lp abrir aba=Feed
\ 100 kg of feed from corn, soy and wheat, at the lowest cost
Minimize
 cost: 0.80 corn + 1.50 soy + 1.00 wheat

Subject To
 total: corn + soy + wheat = 100
 \ soy >= 30% of the mix
 min_soy: - 0.3 corn + 0.7 soy - 0.3 wheat >= 0
 \ corn <= 2 x wheat
 ratio: corn - 2 wheat <= 0

End
```

Result: soy = 30 kg (exactly the minimum), corn ≈ 46.7 kg, wheat ≈ 23.3 kg (corn is exactly twice the wheat) and cost ≈ $105.67.

## Yes/no decisions (binary variables)

With binary variables (`Binary`), where 1 = yes and 0 = no:

| Phrase | Constraint |
|---|---|
| Pick **at most 2** of projects 1 to 4 | `p1 + p2 + p3 + p4 <= 2` |
| Pick **at least 1** | `p1 + p2 + p3 + p4 >= 1` |
| Pick **exactly 1** | `p1 + p2 + p3 + p4 = 1` |
| **Either** 1 **or** 2, never both | `p1 + p2 <= 1` |
| **If** 1 is done, **then** 2 is done | `p1 - p2 <= 0` (p1 ≤ p2) |
| 1 and 2: **both or neither** | `p1 - p2 = 0` |

## "Only produce if the machine is on" (big-M)

A continuous variable `x` (how much to produce) tied to a binary `y` (turn the machine on or not, with a fixed cost):

> "Production is only possible if the machine is turned on, and at most 100 units."

x ≤ 100 y ⇒ **x − 100 y ≤ 0**

- If `y = 0`: `x <= 0`, so nothing is produced.
- If `y = 1`: `x <= 100`, the normal capacity.

The number multiplying `y` (the "M") should be **the largest value `x` can really take**, not some huge arbitrary number. An M that is too big makes the model slow and numerically unstable.

> "If the machine is on, produce **at least** 30 (minimum lot)."

x ≥ 30 y ⇒ **x − 30 y ≥ 0**

```lp abrir aba=Big-M
\ Turning the machine on costs 200; each unit earns 12
Maximize
 profit: 12 x - 200 y

Subject To
 only_if_on: x - 100 y <= 0
 min_lot: x - 30 y >= 0
 market: x <= 80

Binary
 y

End
```

Result: the machine is turned on (`y = 1`), 80 units are made and the profit is 12·80 − 200 = **760**. Change the fixed cost to `2000` and watch the machine stay off.

## See also

- [Constraints](restricoes.md): the "variables on the left" rule.
- [Warehouse location](ex-facilidades.md): big-M in a full model.
