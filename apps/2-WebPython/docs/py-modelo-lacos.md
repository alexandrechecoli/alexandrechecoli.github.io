# Montar o modelo com laços for

Todo modelo com o `highspy` pode ser escrito só com laços `for` comuns, um comando por linha, como se faria no VBA: as variáveis são guardadas uma a uma em um dicionário, e cada somatório é **acumulado** em uma variável do Python, parcela por parcela. É mais comprido do que as [compreensões](py-compreensoes.md), mas cada passo fica à vista, e é por aqui que vale a pena começar.

Os exemplos desta página usam o problema de transporte: fábricas `i` enviam a centros `j`, com `oferta[i]`, `demanda[j]` e `custo[i, j]`. `h` é o modelo criado com `h = highspy.Highs()`.

```python
fabricas = ["Curitiba", "Joinville", "Londrina"]
centros = ["SP", "RJ", "BH", "POA"]
```

## Variáveis

### Um índice: *x*<sub>j</sub>, para *j* ∈ *J*

Crie um dicionário vazio e, dentro do laço, guarde uma variável em cada chave:

```python
envio = {}                                   # dicionário vazio
for j in centros:
    envio[j] = h.addVariable(lb=0, name=f"envio_{j}")
```

Depois do laço, `envio["SP"]` é a variável do centro SP. O `name` com f-string dá a cada variável um nome diferente (`envio_SP`, `envio_RJ`, …), que aparece se o modelo for [exportado](exportar.md).

### Dois índices: *x*<sub>ij</sub>, para *i* ∈ *I*, *j* ∈ *J*

Um laço dentro do outro, e a chave é o par `(i, j)`, uma [tupla](py-dicionarios.md#tuplas-indices-com-mais-de-uma-posicao):

```python
x = {}
for i in fabricas:
    for j in centros:
        x[i, j] = h.addVariable(lb=0, name=f"x_{i}_{j}")
```

São 3 × 4 = 12 variáveis, e `x["Curitiba", "SP"]` é a da rota Curitiba → SP. Com três índices, são três laços e a chave `x[i, j, t]`.

O tipo da variável muda só a função chamada dentro do laço: `h.addBinary(...)` para binárias, `h.addIntegral(...)` para inteiras (veja [Variáveis de decisão](variaveis.md)).

### Só algumas combinações

Um `if` dentro do laço deixa de fora as combinações que não existem. Por exemplo, sem a rota Joinville → BH:

```python
x = {}
for i in fabricas:
    for j in centros:
        if (i, j) != ("Joinville", "BH"):
            x[i, j] = h.addVariable(lb=0, name=f"x_{i}_{j}")
```

Nesse caso, os somatórios precisam testar a mesma condição (ou `(i, j) in x`), senão pedem uma chave que não existe e dão `KeyError`.

### Em uma lista

Se os elementos são numerados (0, 1, 2, …), uma lista também serve: comece vazia e acrescente com `append`.

```python
pesos = [5, 3, 8, 2]
leva = []
for k in range(len(pesos)):
    leva.append(h.addBinary(name=f"leva_{k}"))
```

> **Se você vem do VBA:** é o mesmo que preencher um vetor ou um `Scripting.Dictionary` dentro de um `For`:
>
> ```vb
> For i = 1 To nFabricas
>     For j = 1 To nCentros
>         Set x(i, j) = ...   ' uma variável por par (i, j)
>     Next j
> Next i
> ```
>
> No Python não é preciso declarar o tamanho antes (`ReDim`): o dicionário cresce a cada chave nova.

## Somatórios: acumular a expressão

O ∑ é feito como uma soma de números no VBA: uma variável começa em **zero** e, a cada volta do laço, recebe mais uma parcela.

∑<sub>j ∈ J</sub> *x*<sub>ij</sub>, para a fábrica Curitiba:

```python
saida = 0
for j in centros:
    saida = saida + x["Curitiba", j]
```

Depois do laço, `saida` não é um número: é a **expressão** `x_Curitiba_SP + x_Curitiba_RJ + x_Curitiba_BH + x_Curitiba_POA`, pronta para entrar em uma restrição ou no objetivo. O `0` inicial só serve de ponto de partida; somado à primeira variável, vira expressão.

`saida += x["Curitiba", j]` é a forma curta de `saida = saida + x["Curitiba", j]`; as duas funcionam.

Com coeficientes, multiplique a parcela antes de acumular:

```python
peso_total = 0
for k in range(len(pesos)):
    peso_total = peso_total + pesos[k] * leva[k]
```

Um somatório duplo, ∑<sub>i</sub> ∑<sub>j</sub> *c*<sub>ij</sub> *x*<sub>ij</sub>, são dois laços acumulando na mesma variável:

```python
custo_total = 0
for i in fabricas:
    for j in centros:
        custo_total = custo_total + custo[i, j] * x[i, j]
```

> **Se você vem do VBA:** é o acumulador de sempre.
>
> ```vb
> total = 0
> For j = 1 To nCentros
>     total = total + x(1, j)
> Next j
> ```
>
> A diferença é que, no `highspy`, o que se acumula são variáveis do modelo, e o resultado é uma expressão, não um número.

## Restrições

### Uma restrição para cada *i* (∀ *i* ∈ *I*)

O laço de fora é o ∀: cada volta cria uma restrição. Dentro dele, o acumulador é **zerado**, o laço de dentro faz o ∑, e só então, de volta no recuo do laço de fora, vem o `addConstr`.

∑<sub>j ∈ J</sub> *x*<sub>ij</sub> ≤ oferta<sub>i</sub>, ∀ *i* ∈ *I*:

```python
for i in fabricas:                    # ∀ i
    saida = 0                         # zera para cada fábrica
    for j in centros:                 # ∑ em j
        saida = saida + x[i, j]
    h.addConstr(saida <= oferta[i], name=f"oferta_{i}")   # fora do laço de j
```

Observe os recuos: `saida = 0` e `h.addConstr` estão no nível do `for i`; só a soma está no nível do `for j`. São 3 restrições, uma por fábrica.

∑<sub>i ∈ I</sub> *x*<sub>ij</sub> ≥ demanda<sub>j</sub>, ∀ *j* ∈ *J*: agora o ∀ é em *j* e o ∑ é em *i*, então os laços trocam de lugar.

```python
for j in centros:                     # ∀ j
    chegada = 0
    for i in fabricas:                # ∑ em i
        chegada = chegada + x[i, j]
    h.addConstr(chegada >= demanda[j], name=f"demanda_{j}")
```

### Uma restrição para cada par (∀ *i*, ∀ *j*)

Quando não há ∑, não há acumulador: os dois laços são o ∀, e o `addConstr` fica no laço de dentro. Por exemplo, cada rota leva no máximo 200 unidades:

```python
for i in fabricas:
    for j in centros:
        h.addConstr(x[i, j] <= 200, name=f"limite_{i}_{j}")
```

São 3 × 4 = 12 restrições. Uma condição como "para todo *i* ≠ *j*" é um `if` antes do `addConstr`.

### Uma restrição só (sem ∀)

Sem ∀ não há laço de fora: acumule e adicione uma vez.

```python
total_enviado = 0
for i in fabricas:
    for j in centros:
        total_enviado = total_enviado + x[i, j]
h.addConstr(total_enviado <= 1000, name="frota")
```

## Objetivo

O objetivo também é um acumulador, passado a `minimize` ou `maximize` depois do laço:

```python
custo_total = 0
for i in fabricas:
    for j in centros:
        custo_total = custo_total + custo[i, j] * x[i, j]

h.minimize(custo_total)
```

## Ler os resultados

Depois de resolver, `h.val` dá o valor de cada variável. Os mesmos laços percorrem a solução:

```python
for i in fabricas:
    for j in centros:
        quantidade = h.val(x[i, j])
        if quantidade > 1e-6:
            print(f"{i} -> {j}: {quantidade:.0f}")
```

O teste `> 1e-6`, e não `> 0`, ignora valores como `1e-12`, que são zero com erro de arredondamento (veja [Lendo os resultados](resultados.md)).

## Exemplo completo: transporte só com laços

É o [problema de transporte](ex-transporte.md) dos exemplos, sem nenhuma compreensão e sem `sum`. O resultado é o mesmo: custo 8600.

```python abrir
import highspy

# ---------- Dados ----------
fabricas = ["Curitiba", "Joinville", "Londrina"]
centros = ["SP", "RJ", "BH", "POA"]

oferta = {"Curitiba": 350, "Joinville": 250, "Londrina": 300}
demanda = {"SP": 300, "RJ": 200, "BH": 150, "POA": 250}

custo = {
    ("Curitiba", "SP"): 8,   ("Curitiba", "RJ"): 14,  ("Curitiba", "BH"): 16,  ("Curitiba", "POA"): 10,
    ("Joinville", "SP"): 10, ("Joinville", "RJ"): 16, ("Joinville", "BH"): 18, ("Joinville", "POA"): 7,
    ("Londrina", "SP"): 7,   ("Londrina", "RJ"): 13,  ("Londrina", "BH"): 12,  ("Londrina", "POA"): 15,
}

h = highspy.Highs()
h.setOptionValue("output_flag", False)   # oculta o log do solver

# ---------- Variáveis: x[i, j] >= 0 ----------
x = {}
for i in fabricas:
    for j in centros:
        x[i, j] = h.addVariable(lb=0, name=f"x_{i}_{j}")

# ---------- Oferta: soma em j de x[i, j] <= oferta[i], para todo i ----------
for i in fabricas:
    saida = 0
    for j in centros:
        saida = saida + x[i, j]
    h.addConstr(saida <= oferta[i], name=f"oferta_{i}")

# ---------- Demanda: soma em i de x[i, j] >= demanda[j], para todo j ----------
for j in centros:
    chegada = 0
    for i in fabricas:
        chegada = chegada + x[i, j]
    h.addConstr(chegada >= demanda[j], name=f"demanda_{j}")

# ---------- Objetivo: soma de custo[i, j] * x[i, j] ----------
custo_total = 0
for i in fabricas:
    for j in centros:
        custo_total = custo_total + custo[i, j] * x[i, j]

h.minimize(custo_total)

# ---------- Resultados ----------
print("Status:", h.modelStatusToString(h.getModelStatus()))
print("Custo total:", h.getInfo().objective_function_value)
print()
for i in fabricas:
    for j in centros:
        quantidade = h.val(x[i, j])
        if quantidade > 1e-6:
            print(f"{i:>10} -> {j:<4} {quantidade:6.0f}")
```

## O mesmo com compreensões

Cada laço desta página tem uma forma curta, de uma linha. Em cada par abaixo, as duas formas fazem exatamente o mesmo; use a que achar mais clara.

Variáveis:

```python
x = {}
for i in fabricas:
    for j in centros:
        x[i, j] = h.addVariable(lb=0)
```

```python
x = {(i, j): h.addVariable(lb=0) for i in fabricas for j in centros}
```

Um somatório dentro de uma família de restrições:

```python
for i in fabricas:
    saida = 0
    for j in centros:
        saida = saida + x[i, j]
    h.addConstr(saida <= oferta[i])
```

```python
for i in fabricas:
    h.addConstr(sum(x[i, j] for j in centros) <= oferta[i])
```

O objetivo:

```python
custo_total = 0
for i in fabricas:
    for j in centros:
        custo_total = custo_total + custo[i, j] * x[i, j]
h.minimize(custo_total)
```

```python
h.minimize(sum(custo[i, j] * x[i, j] for i in fabricas for j in centros))
```

Na forma curta, o `sum(... for ...)` faz o papel do acumulador: começa em zero e soma as parcelas sozinho. Veja [Compreensões de listas e dicionários](py-compreensoes.md) e [Do modelo matemático ao código](py-papel-codigo.md).

## Erros frequentes

### Zerar o acumulador fora do laço de fora

```python
# Errado: saida = 0 uma vez só, antes de todas as fábricas
saida = 0
for i in fabricas:
    for j in centros:
        saida = saida + x[i, j]
    h.addConstr(saida <= oferta[i], name=f"oferta_{i}")
```

O programa roda **sem erro**, mas o modelo está errado: a restrição de Joinville soma também as rotas de Curitiba, e a de Londrina soma as três fábricas. O acumulador tem de ser zerado **dentro** do laço do ∀, logo no começo de cada volta. Para conferir as restrições, grave o modelo em `.lp` e leia (veja [Exportar o modelo](exportar.md)).

### `addConstr` recuado demais

```python
# Errado: o addConstr ficou dentro do laço de j
for i in fabricas:
    saida = 0
    for j in centros:
        saida = saida + x[i, j]
        h.addConstr(saida <= oferta[i], name=f"oferta_{i}")
```

Também roda sem erro, mas cria uma restrição a cada parcela (12 em vez de 3), cada uma com a soma pela metade. No Python o recuo decide o que está dentro de cada laço (veja [Laços e condições](py-lacos.md)): o `addConstr` tem de ficar alinhado com o `for j`, não abaixo dele.

### Esquecer o `= 0`

Sem a linha `saida = 0`, a primeira volta tenta ler `saida` antes de ela existir e dá `NameError: name 'saida' is not defined`.

### Somatório sem nenhuma parcela

Se o laço de dentro não roda nenhuma vez (lista vazia, ou um `if` que deixa tudo de fora), o acumulador continua valendo `0`, e `0 <= oferta[i]` é só uma comparação entre números, que dá `True`. O `addConstr` recebe `True` em vez de uma restrição e acusa `AttributeError: 'bool' object has no attribute 'bounds'`. Confira se o laço de dentro percorre o que deveria.
