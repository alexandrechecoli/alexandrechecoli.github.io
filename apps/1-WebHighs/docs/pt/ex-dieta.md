# Dieta (PL, minimização)

## O problema

Montar o cardápio do dia **mais barato** que atenda às necessidades mínimas de calorias, proteína e cálcio. Cada alimento tem um limite de porções.

| Por porção | Arroz | Feijão | Leite | Ovo | Pão | Mínimo |
|---|---|---|---|---|---|---|
| Custo (R$) | 0,60 | 0,90 | 1,20 | 0,50 | 0,80 | |
| Calorias | 160 | 130 | 120 | 80 | 140 | 2000 |
| Proteína (g) | 3 | 8 | 6 | 6 | 4 | 60 |
| Cálcio (mg) | 10 | 40 | 240 | 25 | 30 | 800 |
| Máx. porções | 6 | 4 | 4 | 3 | 5 | |

## O modelo

```lp abrir aba=Dieta
\ Dieta: cardápio mais barato que atende aos mínimos
Minimize
 custo: 0.60 arroz + 0.90 feijao + 1.20 leite + 0.50 ovo + 0.80 pao

Subject To
 calorias: 160 arroz + 130 feijao + 120 leite + 80 ovo + 140 pao >= 2000
 proteina: 3 arroz + 8 feijao + 6 leite + 6 ovo + 4 pao >= 60
 calcio: 10 arroz + 40 feijao + 240 leite + 25 ovo + 30 pao >= 800

Bounds
 arroz <= 6
 feijao <= 4
 leite <= 4
 ovo <= 3
 pao <= 5

End
```

## Parte por parte

- **`Minimize`**: o objetivo é o custo total. Cada termo é preço × porções.
- **Restrições `>=`**: são **mínimos** nutricionais. Cada linha da tabela vira uma restrição, e cada coluna, um termo.
- **`Bounds`**: o máximo de porções de cada alimento é um limite de **uma** variável, então vai em `Bounds`, e não em `Subject To`. Veja [Limites](limites.md#limite-ou-restricao).
- Os nomes `feijao` e `calcio` estão **sem acento**, por segurança. Veja [Nomes](escrita.md).

## O resultado

| Alimento | Porções |
|---|---|
| Arroz | 6 (o máximo) |
| Feijão | 0 |
| Leite | ≈ 2,35 |
| Ovo | ≈ 1,68 |
| Pão | ≈ 4,45 |

**Custo mínimo ≈ R$ 10,82.**

Repare que o resultado tem **frações** de porção. Num modelo de PL isso é normal: as variáveis são contínuas. Se só fizessem sentido porções inteiras, bastaria acrescentar uma seção `General` com as cinco variáveis. Veja [Variáveis inteiras](inteiras.md).

## Para experimentar

- Na aba **Restrições**, veja quais nutrientes ficaram **exatamente** no mínimo (LHS igual ao lado direito). Os valores duais deles dizem quanto o custo sobe por unidade a mais exigida.
- Acrescente `General` com `arroz feijao leite ovo pao` antes do `End` e compare o custo.
- Tire o limite do arroz (`arroz <= 6`) e veja como o cardápio muda.
