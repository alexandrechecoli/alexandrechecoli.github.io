# Estrutura de um arquivo LP

Um arquivo LP é dividido em **seções**. Cada seção começa com uma palavra-chave numa linha própria e vai até a próxima palavra-chave.

## As seções, na ordem

```lp
\ Comentários podem aparecer em qualquer lugar

Maximize            \ 1. função objetivo (ou Minimize)
 obj: ...

Subject To          \ 2. restrições
 r1: ...
 r2: ...

Bounds              \ 3. limites das variáveis          (opcional)
 ...

General             \ 4. variáveis inteiras             (opcional)
 ...

Binary              \ 5. variáveis binárias (0 ou 1)    (opcional)
 ...

End                 \ 6. fim do arquivo                 (obrigatório)
```

| Seção | Para que serve | Precisa? | Página |
|---|---|---|---|
| `Maximize` / `Minimize` | A função objetivo | Sim | [Função objetivo](objetivo.md) |
| `Subject To` | As restrições | Sim, se houver restrições (quase sempre) | [Restrições](restricoes.md) |
| `Bounds` | Limites de cada variável (ex.: `x <= 10`) | Não | [Limites](limites.md) |
| `General` | Quais variáveis são inteiras | Não | [Inteiras e binárias](inteiras.md) |
| `Binary` | Quais variáveis são binárias (0 ou 1) | Não | [Inteiras e binárias](inteiras.md) |
| `End` | Marca o fim do modelo | **Sim** | |

> **Atenção:** mantenha a ordem objetivo → `Subject To` → `Bounds` → `General` → `Binary` → `End`. É a ordem que todo leitor de arquivo LP entende, inclusive outros solvers (CPLEX, Gurobi, GLPK).

## O modelo mínimo

O menor modelo útil tem objetivo, restrições e `End`:

```lp abrir aba=Modelo_mínimo
Maximize
 3 x + 2 y
Subject To
 x + y <= 4
End
```

## Palavras-chave: maiúsculas, minúsculas e sinônimos

As palavras-chave **não** diferenciam maiúsculas de minúsculas: `Maximize`, `MAXIMIZE` e `maximize` são iguais. Também existem formas alternativas:

| Forma recomendada | Também aceitas |
|---|---|
| `Maximize` | `Maximum`, `Max` |
| `Minimize` | `Minimum`, `Min` |
| `Subject To` | `Such That`, `st`, `s.t.` |
| `Bounds` | `Bound` |
| `General` | `Generals`, `Integer`, `Integers`, `Gen` |
| `Binary` | `Binaries`, `Bin` |

Prefira as formas da primeira coluna: são as mais legíveis e as que o editor destaca com cor.

> **Atenção:** a grafia britânica, com "s" (`Maximise`, `Minimise`), **não** é reconhecida, e o HiGHS **não dá erro**: o modelo roda como se não tivesse objetivo, e o valor objetivo sai 0. Escreva com "z".

## Comentários

A barra invertida `\` começa um comentário, que vai até o fim da linha. Use à vontade para explicar o modelo:

```lp
\ Problema da marcenaria — Lista 2, exercício 3
Maximize
 lucro: 40 mesas + 30 cadeiras      \ lucro em R$
Subject To
 \ horas disponíveis por semana
 marcenaria: 2 mesas + cadeiras <= 100
 acabamento: mesas + cadeiras <= 80
End
```

> **Atenção:** a barra é a **invertida** (`\`), não a normal (`/`). Também não existe comentário com `#`, `//` ou `%`.

## Linhas, espaços e o End

- **Linhas em branco** e **espaços extras** são ignorados. Use-os para deixar o modelo legível.
- O recuo (espaço no começo da linha) é só estética.
- Uma expressão longa pode continuar na linha seguinte. A restrição só acaba no número depois do `<=`, `>=` ou `=`:

```lp
Subject To
 grande: 2 x1 + 3 x2 + 4 x3 + 5 x4
       + 6 x5 + 7 x6 + 8 x7 <= 100
```

- O `End` é **obrigatório**, e **nada** pode vir depois dele, exceto linhas em branco e comentários.

## Veja também

- [Resumo rápido](resumo.md)
- [Nomes, números e coeficientes](escrita.md)
