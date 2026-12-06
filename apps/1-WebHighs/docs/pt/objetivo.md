# Função objetivo

É a primeira seção do arquivo: diz **o que** otimizar e **em que sentido**.

## `Maximize` e `Minimize`

```lp
Maximize
 lucro: 40 mesas + 30 cadeiras
```

```lp
Minimize
 custo: 0.60 arroz + 0.90 feijao + 1.20 leite
```

- `Maximize` para lucro, receita, produção…
- `Minimize` para custo, distância, tempo, desperdício…

A palavra-chave fica sozinha na linha, e a expressão vem na linha de baixo.

## O nome do objetivo (opcional)

O `lucro:` antes da expressão é um rótulo. Pode ser qualquer nome válido (`obj:`, `z:`, `custo_total:`) ou nenhum:

```lp
Maximize
 40 mesas + 30 cadeiras
```

Se usar, não esqueça os **dois-pontos**. Sem eles, `lucro 40 mesas` seria lido como uma variável chamada `lucro` somada ao resto.

## Como escrever a expressão

Cada termo é **coeficiente, espaço, variável**, e os termos são ligados por `+` ou `-`:

```lp
Maximize
 obj: 3 x + 2.5 y - 4 z + w
```

- O coeficiente 1 pode ser omitido: `w` é o mesmo que `1 w`.
- Coeficiente negativo: use `-`, como em `- 4 z`.
- Decimais usam **ponto**: `2.5`, não `2,5`.
- Não há `*`: `3 x`, não `3*x`.
- Expressões longas podem continuar nas linhas seguintes:

```lp
Minimize
 custo: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
      + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c
```

Detalhes sobre nomes e números: [Nomes, números e coeficientes](escrita.md).

## Constante no objetivo

O objetivo pode ter um termo constante. Ele não muda a solução, só soma ao valor final:

```lp abrir aba=Objetivo_com_constante
Maximize
 obj: 40 mesas + 30 cadeiras - 500
Subject To
 marcenaria: 2 mesas + cadeiras <= 100
 acabamento: mesas + cadeiras <= 80
End
```

O resultado é o mesmo da marcenaria (20 mesas e 60 cadeiras), com valor objetivo `2600 - 500 = 2100`. Isso é útil para incluir um custo fixo.

> **Atenção:** isso vale **só para o objetivo**. Numa restrição, a constante do lado esquerdo é ignorada sem aviso. Veja [Restrições](restricoes.md#constantes-ficam-a-direita).

## Só quero uma solução viável

Se não há nada para otimizar e você quer apenas **qualquer** ponto que satisfaça as restrições, deixe o objetivo vazio:

```lp abrir aba=Só_viabilidade
Minimize
Subject To
 r1: x + y >= 4
 r2: x - y <= 1
End
```

O valor objetivo sai 0, e as variáveis trazem uma solução viável.
