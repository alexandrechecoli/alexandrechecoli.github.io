# Variáveis inteiras e binárias

Sem nenhuma indicação, toda variável é **contínua**: pode valer 2.35, 0.5, 17.8… Para exigir valores inteiros, liste as variáveis nas seções `General` ou `Binary`, depois de `Bounds` e antes de `End`.

## `General`: variáveis inteiras

```lp abrir aba=Inteiras
Maximize
 lucro: 5 x + 4 y
Subject To
 maquina: 6 x + 4 y <= 24
 mao_obra: x + 2 y <= 6
General
 x y
End
```

- Os nomes são separados por **espaço** ou por **quebra de linha**, sem vírgula.
- Os limites continuam os de sempre (`0` a `+∞`), a menos que você mude em `Bounds`.
- `Integer` e `Integers` também são aceitos no lugar de `General`.

Sem a seção `General`, este modelo dá `x = 3`, `y = 1.5` e lucro 21. Com ela, a melhor solução inteira é `x = 4`, `y = 0`, com lucro 20.

> **Repare:** a solução inteira **não** é o arredondamento da contínua. Arredondar `y = 1.5` para 2 deixaria `x = 3`, `y = 2`, que viola a restrição `maquina` (6·3 + 4·2 = 26 > 24). Por isso existe a programação inteira.

## `Binary`: variáveis 0 ou 1

Binárias são inteiras que só valem **0 ou 1**. Servem para decisões do tipo sim/não: abrir ou não uma fábrica, levar ou não um item, fazer ou não um projeto.

```lp abrir aba=Binárias
\ Quais projetos aprovar? Orçamento de 100.
Maximize
 retorno: 60 p1 + 45 p2 + 35 p3 + 30 p4
Subject To
 orcamento: 50 p1 + 40 p2 + 30 p3 + 20 p4 <= 100
Binary
 p1 p2 p3 p4
End
```

Não é preciso escrever `p1 <= 1` em `Bounds`: a seção `Binary` já define os limites 0 e 1. `Binaries` também é aceito.

## Combinando com `Bounds`

**Inteira com limites:** escreva o limite em `Bounds` normalmente, e a variável em `General`:

```lp
Bounds
 caminhoes <= 5
General
 caminhoes
```

Resultado: `caminhoes` ∈ {0, 1, 2, 3, 4, 5}.

> **Atenção:** **não** coloque uma variável binária em `Bounds`. Um limite em `Bounds` **substitui** o 0–1, e a variável vira uma inteira comum, **sem aviso**. Com `Bounds x <= 5` e `Binary x`, em qualquer ordem, `x` pode valer 0, 1, 2, 3, 4 ou 5.

## Misturando contínuas e inteiras

Um modelo pode ter variáveis contínuas, inteiras e binárias ao mesmo tempo (programação inteira **mista**). Só as listadas em `General` ou `Binary` são inteiras. As outras continuam contínuas:

```lp
General
 caminhoes
Binary
 abrir_cd_1 abrir_cd_2
```

## O que muda na hora de resolver

- O solver usa **branch-and-bound**. Ele pode demorar bem mais que um modelo contínuo do mesmo tamanho.
- A aba **Log** mostra a árvore de busca e o **gap**, a distância entre a melhor solução achada e o melhor limite possível. Gap 0% significa ótimo comprovado.
- Em ⚙️ **Opções** você pode limitar o tempo ou aceitar um gap maior, para modelos que demoram demais.
- A análise de sensibilidade (valores duais, faixas) não vale para modelos inteiros.

## Veja também

- [Restrições comuns na prática](truques.md): "no máximo k", "se… então…", big-M.
- Exemplos: [Mochila 0-1](ex-mochila.md) e [Localização de depósitos](ex-facilidades.md).
