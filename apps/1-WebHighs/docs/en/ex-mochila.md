# 0-1 Knapsack (MILP)

## The problem

For a camping trip, you can carry at most **10 kg**. Each item has a weight and a "value" (usefulness). Which items should you take for the highest total value? Each item goes **whole or not at all**.

| Item | Weight (kg) | Value |
|---|---|---|
| Tent | 5 | 40 |
| Stove | 3 | 30 |
| Flashlight | 1 | 25 |
| Sleeping bag | 4 | 50 |
| Book | 1 | 15 |
| Camera | 2 | 20 |

## The model

```lp abrir aba=Knapsack
\ 0-1 Knapsack: 1 = take the item, 0 = leave it
Maximize
 value: 40 tent + 30 stove + 25 flashlight + 50 sleeping_bag
      + 15 book + 20 camera

Subject To
 weight: 5 tent + 3 stove + 1 flashlight + 4 sleeping_bag
       + 1 book + 2 camera <= 10

Binary
 tent stove flashlight sleeping_bag book camera

End
```

## Piece by piece

- **One variable per item**, named after the item. `sleeping_bag` uses `_` because names cannot have spaces.
- **`Binary`**: each variable can only be 0 (leave it) or 1 (take it). Names are separated by spaces and may wrap onto several lines.
- **No `Bounds`**: `Binary` already sets bounds 0 and 1. Do **not** put these items in `Bounds`. See the warning in [Integer and binary variables](inteiras.md#combining-with-bounds).

## The result

Take the **stove, flashlight, sleeping bag and camera**: weight 3 + 1 + 4 + 2 = **10 kg** and value **125**.

The tent, which has the second highest value, is left out: it weighs too much for what it offers.

In the **Log** tab you can see the *branch-and-bound* lines and the gap, which reaches 0%. See [Integer variables](inteiras.md#what-changes-when-solving).

## Try this

- Delete the `Binary` section (and add `Bounds` with each item `<= 1`). The model becomes an LP and the solution now has **fractions** of items: it is the "linear relaxation".
- Raise the capacity to 12 kg. Does the tent get in?
- Add a rule: "if you take the stove, take the flashlight", which is `stove - flashlight <= 0`. See [Common constraints](truques.md#yes-no-decisions-binary-variables).
