# Localização de depósitos (PLI)

## O problema

Uma empresa pode abrir depósitos em três cidades (A, B e C) para atender quatro clientes (1 a 4). Cada depósito aberto tem um **custo fixo** e capacidade para 150 unidades. Quais depósitos abrir, e quem atende quem, ao menor custo total (fixo + frete)?

| Frete por unidade | Cliente 1 | Cliente 2 | Cliente 3 | Cliente 4 | Custo fixo |
|---|---|---|---|---|---|
| Depósito A | 4 | 6 | 9 | 5 | 500 |
| Depósito B | 7 | 3 | 4 | 8 | 400 |
| Depósito C | 6 | 8 | 3 | 2 | 450 |
| **Demanda** | 80 | 60 | 70 | 50 | |

## As variáveis

- `y_a`, `y_b`, `y_c`: **binárias**. Vale 1 se o depósito abre e 0 se não abre.
- `x_a_1`, …, `x_c_4`: **contínuas**, a quantidade enviada do depósito ao cliente (3 × 4 = 12 variáveis).

## O modelo

```lp abrir aba=Depósitos
\ Localização de depósitos com custo fixo
Minimize
 custo: 500 y_a + 400 y_b + 450 y_c
      + 4 x_a_1 + 6 x_a_2 + 9 x_a_3 + 5 x_a_4
      + 7 x_b_1 + 3 x_b_2 + 4 x_b_3 + 8 x_b_4
      + 6 x_c_1 + 8 x_c_2 + 3 x_c_3 + 2 x_c_4

Subject To
 \ cada cliente recebe toda a sua demanda
 demanda_1: x_a_1 + x_b_1 + x_c_1 = 80
 demanda_2: x_a_2 + x_b_2 + x_c_2 = 60
 demanda_3: x_a_3 + x_b_3 + x_c_3 = 70
 demanda_4: x_a_4 + x_b_4 + x_c_4 = 50
 \ só envia de um depósito aberto, até 150 (big-M: x <= 150 y)
 capacidade_a: x_a_1 + x_a_2 + x_a_3 + x_a_4 - 150 y_a <= 0
 capacidade_b: x_b_1 + x_b_2 + x_b_3 + x_b_4 - 150 y_b <= 0
 capacidade_c: x_c_1 + x_c_2 + x_c_3 + x_c_4 - 150 y_c <= 0

Binary
 y_a y_b y_c

End
```

## Parte por parte

- **Objetivo:** a primeira linha tem os custos fixos (só pagos se `y = 1`). As outras três têm o frete, uma linha por depósito.
- **Demanda:** uma restrição `=` por cliente, somando o que chega de cada depósito.
- **Capacidade:** no papel, ∑ⱼ xᵢⱼ ≤ 150 yᵢ. Como **variáveis ficam à esquerda**, o `150 y_a` passa para o lado esquerdo com sinal trocado: `… - 150 y_a <= 0`. Essa uma restrição faz dois papéis:
  - depósito fechado (`y_a = 0`): soma ≤ 0, nada sai de A;
  - depósito aberto (`y_a = 1`): soma ≤ 150, a capacidade.
- **`Binary`** só para os `y`. Os `x` continuam contínuos: é um modelo **misto**.

A técnica de ligar uma variável contínua a uma binária está explicada em [Restrições comuns: big-M](truques.md#so-produz-se-ligar-a-maquina-big-m).

## O resultado

Abrir **B e C** (A fica fechado):

| De → Para | 1 | 2 | 3 | 4 | Total |
|---|---|---|---|---|---|
| B | 0 | 60 | 50 | 0 | 110 |
| C | 80 | 0 | 20 | 50 | 150 (cheio) |

**Custo total: 1870** = 850 de custos fixos + 1020 de frete.

## Para experimentar

- Reduza o custo fixo de A para `100`. A passa a abrir?
- Exija que **no máximo um** depósito abra: `max_um: y_a + y_b + y_c <= 1`. O modelo continua viável? (A demanda total é 260 e cada depósito suporta 150.)
