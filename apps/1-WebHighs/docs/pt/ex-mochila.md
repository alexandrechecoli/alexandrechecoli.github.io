# Mochila 0-1 (PLI)

## O problema

Para um acampamento, você pode levar no máximo **10 kg**. Cada item tem um peso e um "valor" (utilidade). Quais itens levar para ter o maior valor total? Cada item vai **inteiro ou não vai**.

| Item | Peso (kg) | Valor |
|---|---|---|
| Barraca | 5 | 40 |
| Fogareiro | 3 | 30 |
| Lanterna | 1 | 25 |
| Saco de dormir | 4 | 50 |
| Livro | 1 | 15 |
| Câmera | 2 | 20 |

## O modelo

```lp abrir aba=Mochila
\ Mochila 0-1: 1 = leva o item, 0 = não leva
Maximize
 valor: 40 barraca + 30 fogareiro + 25 lanterna + 50 saco_dormir
      + 15 livro + 20 camera

Subject To
 peso: 5 barraca + 3 fogareiro + 1 lanterna + 4 saco_dormir
     + 1 livro + 2 camera <= 10

Binary
 barraca fogareiro lanterna saco_dormir livro camera

End
```

## Parte por parte

- **Uma variável por item**, com o nome do próprio item. `saco_dormir` usa `_` porque nomes não podem ter espaço.
- **`Binary`**: cada variável só pode valer 0 (não leva) ou 1 (leva). Os nomes são separados por espaço e podem quebrar de linha.
- **Sem `Bounds`**: o `Binary` já define os limites 0 e 1. **Não** coloque esses itens em `Bounds`. Veja o aviso em [Variáveis inteiras e binárias](inteiras.md#combinando-com-bounds).

## O resultado

Levar **fogareiro, lanterna, saco de dormir e câmera**: peso 3 + 1 + 4 + 2 = **10 kg** e valor **125**.

A barraca, que tem o segundo maior valor, fica de fora: ela pesa demais para o que oferece.

Na aba **Log**, aparecem as linhas do *branch-and-bound* e o gap, que chega a 0%. Veja [Variáveis inteiras](inteiras.md#o-que-muda-na-hora-de-resolver).

## Para experimentar

- Apague a seção `Binary` (e acrescente `Bounds` com cada item `<= 1`). O modelo vira PL e a solução passa a ter **frações** de item: é a "relaxação linear".
- Aumente a capacidade para 12 kg. A barraca entra?
- Acrescente uma regra: "se levar o fogareiro, leve a lanterna", que é `fogareiro - lanterna <= 0`. Veja [Restrições comuns](truques.md#decisoes-sim-nao-variaveis-binarias).
