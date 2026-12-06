# Nomes, números e coeficientes

## Nomes de variáveis e restrições

Um nome válido:

- **começa com uma letra**;
- continua com letras, dígitos e alguns símbolos: `_` `.` `(` `)` `,` `#`;
- **não tem espaços**.

| Válido | Inválido | Por quê |
|---|---|---|
| `x1`, `x_1_2`, `mesas` | `1x` | Começa com dígito: vira "1 vezes x" |
| `x(1,2)`, `x.1.2` | `x[1]` | Colchetes não são aceitos |
| `custo_total` | `custo total` | Espaço separa dois nomes |
| `producao_jan` | `producao-jan` | O `-` é lido como subtração |
| `estoque_final` | `free`, `inf`, `st` | São palavras-chave do formato |

**Maiúsculas e minúsculas são diferentes:** `X` e `x` são duas variáveis distintas. Um erro de digitação, como `Mesas` num lugar e `mesas` em outro, cria uma variável nova **sem aviso**.

Letras acentuadas (`produção`) até funcionam no HiGHS, mas outros programas podem recusá-las. Prefira nomes sem acento: `producao`.

### Nomes com índices

O formato LP não tem índices como `x[i,j]`. A convenção é **embutir os índices no nome**:

| No papel | No LP |
|---|---|
| x₁, x₂, x₃ | `x1 x2 x3` ou `x_1 x_2 x_3` |
| x₁₂ (origem 1, destino 2) | `x_1_2` ou `x(1,2)` |
| x_{SP,RJ} | `x_sp_rj` |

Use um separador (`_`) quando os índices puderem passar de 9: `x_1_12` e `x_11_2` são diferentes, mas sem separador ambos viram `x112`.

## Números

- **Ponto decimal**, nunca vírgula: `0.75`, não `0,75`. A vírgula dá erro de leitura.
- Sem separador de milhar: `1500000`, não `1.500.000` nem `1,500,000`.
- Notação científica é aceita: `1.5e6` = 1 500 000, `2e-3` = 0,002.
- Sem frações nem contas: `0.5`, não `1/2`. `12`, não `3*4`.

## Coeficientes

Um termo é **número, espaço, variável**:

```lp
 obj: 3 x + 2.5 y - 0.75 z + w
```

- **Sem `*`**: `3 x`, não `3*x`. O `*` dá erro de leitura.
- O coeficiente **1** pode ser omitido: `w` = `1 w`, e `- w` = `-1 w`.
- O número fica **antes** da variável: `x 3` não é "3x" e é lido errado sem aviso.
- Se a mesma variável aparece duas vezes, os coeficientes são somados: `x + y + x` vira `2 x + y`.

### Sempre um espaço entre o número e a variável

O HiGHS até aceita `3x`, sem espaço. Mas há uma armadilha com nomes que começam por `e` ou `E`:

```lp errado
 obj: 2e1 + y
```

Aqui `2e1` é lido como o **número 20** (notação científica), e não como "2 vezes a variável `e1`". O objetivo vira `20 + y`. Com espaço, não há dúvida:

```lp certo
 obj: 2 e1 + y
```

Hábito seguro: **sempre** um espaço entre o coeficiente e a variável.

### Faltou um operador

Em `2 x y` falta o `+` entre `x` e `y`. O HiGHS não acusa erro e lê outra coisa. Confira os sinais, principalmente em restrições longas que quebram de linha.
