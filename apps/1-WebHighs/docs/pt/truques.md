# Restrições comuns na prática

Frases que aparecem em todo enunciado, e como cada uma vira uma linha do arquivo LP. A regra é sempre a mesma: **monte a desigualdade no papel, passe as variáveis para a esquerda e deixe um número à direita.**

## Proporções e porcentagens

> "A soja deve ser **pelo menos 30%** da mistura."

No papel: soja ≥ 0,3 (milho + soja + trigo)

Distribuindo e passando tudo para a esquerda:

soja − 0,3 milho − 0,3 soja − 0,3 trigo ≥ 0 ⇒ **−0,3 milho + 0,7 soja − 0,3 trigo ≥ 0**

```lp
 min_soja: - 0.3 milho + 0.7 soja - 0.3 trigo >= 0
```

O coeficiente da própria variável fica `1 − 0,3 = 0,7`. As outras recebem `−0,3`.

Se o total da mistura é um número conhecido (100 kg, por exemplo), dá para escrever mais simples: `soja >= 30`.

## Razões entre variáveis

> "A produção de milho deve ser **no máximo o dobro** da de trigo."

milho ≤ 2 trigo ⇒ **milho − 2 trigo ≤ 0**

```lp
 razao: milho - 2 trigo <= 0
```

| Frase | Restrição |
|---|---|
| A no máximo o dobro de B | `A - 2 B <= 0` |
| A pelo menos o triplo de B | `A - 3 B >= 0` |
| A e B na mesma quantidade | `A - B = 0` |
| A/B ≤ 0,5 | `A - 0.5 B <= 0` |

> **Atenção:** nunca escreva a divisão. `A / B <= 0.5` não é linear e não existe no formato LP. Multiplique dos dois lados por B (que é ≥ 0).

### Exemplo completo: ração

```lp abrir aba=Ração
\ 100 kg de ração de milho, soja e trigo, ao menor custo
Minimize
 custo: 0.80 milho + 1.50 soja + 1.00 trigo

Subject To
 total: milho + soja + trigo = 100
 \ soja >= 30% da mistura
 min_soja: - 0.3 milho + 0.7 soja - 0.3 trigo >= 0
 \ milho <= 2 x trigo
 razao: milho - 2 trigo <= 0

End
```

Resultado: soja = 30 kg (exatamente o mínimo), milho ≈ 46,7 kg, trigo ≈ 23,3 kg (o milho é exatamente o dobro do trigo) e custo ≈ R$ 105,67.

## Decisões sim/não (variáveis binárias)

Com variáveis binárias (`Binary`), em que 1 = sim e 0 = não:

| Frase | Restrição |
|---|---|
| Escolher **no máximo 2** dos projetos 1 a 4 | `p1 + p2 + p3 + p4 <= 2` |
| Escolher **pelo menos 1** | `p1 + p2 + p3 + p4 >= 1` |
| Escolher **exatamente 1** | `p1 + p2 + p3 + p4 = 1` |
| **Ou** o 1 **ou** o 2, nunca os dois | `p1 + p2 <= 1` |
| **Se** fizer o 1, **então** faz o 2 | `p1 - p2 <= 0` (p1 ≤ p2) |
| O 1 e o 2: **os dois ou nenhum** | `p1 - p2 = 0` |

## "Só produz se ligar a máquina" (big-M)

Uma variável contínua `x` (quanto produzir) ligada a uma binária `y` (ligar ou não a máquina, com custo fixo):

> "Só é possível produzir se a máquina for ligada, e no máximo 100 unidades."

x ≤ 100 y ⇒ **x − 100 y ≤ 0**

- Se `y = 0`: `x <= 0`, ou seja, não produz.
- Se `y = 1`: `x <= 100`, a capacidade normal.

O número que multiplica `y` (o "M") deve ser **o maior valor que `x` pode ter de verdade**, e não um número gigante qualquer. Um M grande demais deixa o modelo lento e numericamente instável.

> "Se ligar a máquina, produzir **pelo menos** 30 (lote mínimo)."

x ≥ 30 y ⇒ **x − 30 y ≥ 0**

```lp abrir aba=Big-M
\ Ligar a máquina custa 200; cada unidade dá lucro 12
Maximize
 lucro: 12 x - 200 y

Subject To
 so_se_ligar: x - 100 y <= 0
 lote_minimo: x - 30 y >= 0
 mercado: x <= 80

Binary
 y

End
```

Resultado: liga a máquina (`y = 1`), produz 80 e o lucro é 12·80 − 200 = **760**. Mude o custo fixo para `2000` e veja a máquina ficar desligada.

## Veja também

- [Restrições](restricoes.md): a regra "variáveis à esquerda".
- [Localização de depósitos](ex-facilidades.md): big-M num modelo completo.
