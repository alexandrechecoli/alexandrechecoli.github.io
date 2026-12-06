# Erros comuns (e como corrigir)

Há três tipos de problema:

1. **Erros de leitura:** o HiGHS não entende o arquivo e mostra **✗ Erro**.
2. **Erros silenciosos:** o arquivo é lido, o modelo roda, mas **não é o modelo que você quis escrever**. São os piores.
3. **Status inesperado:** o modelo está escrito certo, mas sai **Inviável** ou **Ilimitado**.

## 1. Erros de leitura

A mensagem costuma ser genérica (algo como *Unable to read LP model* ou *Parser error*) e nem sempre diz a linha. Procure nesta lista:

| Errado | Certo | Problema |
|---|---|---|
| (sem `End`) | `End` na última linha | O `End` é obrigatório |
| texto depois do `End` | só comentários depois do `End` | Nada pode vir após o `End` |
| restrições sem `Subject To` | `Subject To` antes delas | Falta o cabeçalho da seção |
| `x <= 2 y` | `x - 2 y <= 0` | Variável no lado direito |
| `6 >= x + y` | `x + y <= 6` | Número antes da expressão |
| `x + y < 4` | `x + y <= 4` | Só `<=`, `>=` e `=` |
| `x + y =< 4`, `=>`, `==` | `<=`, `>=`, `=` | Operador escrito ao contrário ou dobrado |
| `0,5 x` | `0.5 x` | Vírgula decimal |
| `3*x` | `3 x` | Não existe `*` |
| `1/2 x` | `0.5 x` | Não existe fração |
| `x + y <= 2 + 2` | `x + y <= 4` | Conta no lado direito |
| `2 <= x + y <= 10` | duas restrições | Restrição dupla: só em `Bounds`, com uma variável |
| `x[1]` | `x_1` ou `x(1)` | Colchetes no nome |
| `minha restricao: …` | `minha_restricao: …` | Espaço no nome |
| `free + y` | `livre + y` | Palavra-chave usada como nome |
| `Int` | `General` | Seção com nome não reconhecido |

### Estratégia para achar o erro

Se a lista não ajudou, **divida para conquistar**: transforme metade das restrições em comentário, pondo `\` no começo de cada linha, e resolva. Se o erro sumiu, ele está na metade comentada. Repita até achar a linha.

## 2. Erros silenciosos

O modelo roda sem reclamar, mas a resposta está errada. **Desconfie destes:**

| Você escreveu | O HiGHS entendeu | Corrija para |
|---|---|---|
| `r: x + y + 2 <= 6` | `x + y <= 6` (o `+ 2` some) | `r: x + y <= 4` |
| `Maximise` / `Minimise` (com "s") | nenhum objetivo: o valor sai 0 | `Maximize` / `Minimize` |
| `r x + y <= 6` (sem `:`) | uma variável nova chamada `r` | `r: x + y <= 6` |
| `Mesas` aqui, `mesas` ali | duas variáveis diferentes | o mesmo nome nos dois lugares |
| `2e1 + y` | o número 20, mais `y` | `2 e1 + y` |
| `2 x y` | outra expressão | `2 x + y` |
| `x 3 + y` | outra expressão | `3 x + y` |
| `Binary x` e `Bounds x <= 5` | `x` inteira de 0 a 5 | tire `x` de `Bounds` |
| `Bounds x <= -2` | modelo inviável (`0 <= x <= -2`) | `-inf <= x <= -2` |

### A dica de ouro: confira a aba Variáveis

Depois de resolver, abra a aba **Variáveis** dos resultados e confira se a lista tem **exatamente** as variáveis do seu modelo. Uma variável a mais, como `r`, `Mesas` ou `x3` no lugar de `x_3`, denuncia um erro de digitação.

Confira também a aba **Restrições**: o número de linhas e o lado direito de cada uma.

## 3. Status inesperado

### ✗ Inviável

Nenhum ponto satisfaz todas as restrições ao mesmo tempo. Verifique:

- **Sentido das desigualdades:** um `<=` que deveria ser `>=`.
- **Números do lado direito:** uma demanda maior que toda a oferta, por exemplo.
- **Limites:** `x <= -2` sem `-inf` (veja acima), ou uma variável negativa sem `Bounds`.
- **Igualdades** (`=`) demais: elas restringem muito.

O botão **🔍 Diagnosticar inviabilidade**, que aparece no resultado, procura o **menor conjunto** de restrições e limites que já entram em conflito entre si (o IIS). Normalmente o erro está ali.

### ∞ Ilimitado

O objetivo pode melhorar para sempre. Quase sempre é:

- **Uma restrição esquecida** que limitaria a variável.
- **`Maximize` no lugar de `Minimize`** (ou o contrário).
- **Sinal trocado** num coeficiente do objetivo.
- Uma variável com `free` ou `-inf` que deveria ser ≥ 0.

**Truque para achar a variável "solta":** dê a todas as variáveis um limite superior bem grande, só para testar (por exemplo, `x <= 1000000` em `Bounds`), e resolva de novo. Agora o modelo tem solução. As variáveis que ficarem **exatamente** em 1000000 são as que nada segura: é para elas que falta uma restrição.

## Veja também

- [Resumo rápido](resumo.md): as regras de ouro numa página.
- [Restrições](restricoes.md) e [Nomes, números e coeficientes](escrita.md).
