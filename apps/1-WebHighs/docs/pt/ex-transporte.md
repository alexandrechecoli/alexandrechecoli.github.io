# Transporte (PL)

## O problema

Duas fábricas, em Curitiba (`cwb`) e Joinville (`jve`), abastecem três clientes (A, B e C). Quanto enviar de cada fábrica para cada cliente, ao menor custo de frete?

| Custo por unidade | Cliente A | Cliente B | Cliente C | Oferta |
|---|---|---|---|---|
| Curitiba | 8 | 6 | 10 | 300 |
| Joinville | 9 | 12 | 7 | 200 |
| **Demanda** | 150 | 200 | 100 | |

A oferta total (500) é maior que a demanda total (450). Por isso a oferta usa `<=` (pode sobrar) e a demanda usa `=` (tem que ser atendida exatamente).

## O modelo

```lp abrir aba=Transporte
\ Transporte: 2 fábricas x 3 clientes
Minimize
 custo: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
      + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c

Subject To
 oferta_cwb: x_cwb_a + x_cwb_b + x_cwb_c <= 300
 oferta_jve: x_jve_a + x_jve_b + x_jve_c <= 200
 demanda_a: x_cwb_a + x_jve_a = 150
 demanda_b: x_cwb_b + x_jve_b = 200
 demanda_c: x_cwb_c + x_jve_c = 100

End
```

## Parte por parte

- **Variáveis com dois índices:** `x_cwb_a` = quanto vai de Curitiba para A. O padrão `x_<origem>_<destino>` deixa claro o que é cada uma.
- **Objetivo quebrado em duas linhas:** uma linha por fábrica, para ficar parecido com a tabela.
- **Oferta:** uma restrição por fábrica, somando a **linha** da tabela.
- **Demanda:** uma restrição por cliente, somando a **coluna** da tabela.
- Não há `Bounds`: as quantidades já são ≥ 0 por padrão.

A página [Do modelo matemático ao LP](traducao.md) mostra como chegar neste arquivo a partir do modelo com ∑ e ∀.

## O resultado

| De → Para | A | B | C | Total enviado |
|---|---|---|---|---|
| Curitiba | 100 | 200 | 0 | 300 (toda a oferta) |
| Joinville | 50 | 0 | 100 | 150 (sobram 50) |

**Custo mínimo: 3150.**

Na aba **Restrições**, a restrição `oferta_jve` tem folga (150 de 200). Por isso o valor dual dela é 0: mais capacidade em Joinville não reduziria o custo.

## Para experimentar

- Aumente a demanda de B para 260. A demanda total passa a 510, mais que a oferta (500), e o modelo fica **Inviável**. Experimente o botão 🔍 **Diagnosticar inviabilidade**.
- Troque `=` por `>=` nas demandas: a solução muda?
