# Do modelo matemático ao LP

No papel, um modelo usa **conjuntos, índices, somatórios (∑) e "para todo" (∀)**. O formato LP não tem nada disso: cada variável, cada termo e cada restrição precisa ser escrito **por extenso**. A tradução segue duas regras:

> **∑ (somatório)** → vira uma **soma de termos**, um para cada elemento do conjunto.
>
> **∀ (para todo)** → vira **várias restrições**, uma para cada elemento do conjunto.

## O exemplo: transporte

Duas fábricas (Curitiba e Joinville) abastecem três clientes (A, B e C).

**Dados:**

| Custo por unidade | Cliente A | Cliente B | Cliente C | Oferta |
|---|---|---|---|---|
| Curitiba (`cwb`) | 8 | 6 | 10 | 300 |
| Joinville (`jve`) | 9 | 12 | 7 | 200 |
| **Demanda** | 150 | 200 | 100 | |

**Modelo no papel:**

- Conjuntos: fábricas I = {cwb, jve}, clientes J = {a, b, c}
- Variável: xᵢⱼ = quantidade enviada da fábrica i ao cliente j
- Objetivo: min ∑ᵢ ∑ⱼ cᵢⱼ xᵢⱼ
- Oferta: ∑ⱼ xᵢⱼ ≤ Oᵢ, ∀ i ∈ I
- Demanda: ∑ᵢ xᵢⱼ = Dⱼ, ∀ j ∈ J

## Passo 1: dê nome às variáveis

Uma variável para cada combinação de índices (2 × 3 = 6), com os índices embutidos no nome:

| | a | b | c |
|---|---|---|---|
| cwb | `x_cwb_a` | `x_cwb_b` | `x_cwb_c` |
| jve | `x_jve_a` | `x_jve_b` | `x_jve_c` |

## Passo 2: expanda o objetivo (∑)

∑ᵢ ∑ⱼ cᵢⱼ xᵢⱼ tem um termo para cada célula da tabela de custos:

```lp
Minimize
 custo: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
      + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c
```

## Passo 3: expanda cada ∀ em várias restrições

**Oferta**, ∀ i ∈ {cwb, jve}: são **2 restrições**, uma por fábrica. Em cada uma, o ∑ⱼ percorre a **linha** da fábrica:

```lp
 oferta_cwb: x_cwb_a + x_cwb_b + x_cwb_c <= 300
 oferta_jve: x_jve_a + x_jve_b + x_jve_c <= 200
```

**Demanda**, ∀ j ∈ {a, b, c}: são **3 restrições**, uma por cliente. O ∑ᵢ percorre a **coluna** do cliente:

```lp
 demanda_a: x_cwb_a + x_jve_a = 150
 demanda_b: x_cwb_b + x_jve_b = 200
 demanda_c: x_cwb_c + x_jve_c = 100
```

## O modelo completo

```lp abrir aba=Transporte
\ Transporte: 2 fábricas x 3 clientes
Minimize
 custo: 8 x_cwb_a + 6 x_cwb_b + 10 x_cwb_c
      + 9 x_jve_a + 12 x_jve_b + 7 x_jve_c

Subject To
 \ oferta: para cada fábrica i, soma em j <= oferta
 oferta_cwb: x_cwb_a + x_cwb_b + x_cwb_c <= 300
 oferta_jve: x_jve_a + x_jve_b + x_jve_c <= 200
 \ demanda: para cada cliente j, soma em i = demanda
 demanda_a: x_cwb_a + x_jve_a = 150
 demanda_b: x_cwb_b + x_jve_b = 200
 demanda_c: x_cwb_c + x_jve_c = 100

End
```

Custo mínimo: **3150**. A explicação da solução está em [Transporte (PL)](ex-transporte.md).

## Conferindo a tradução

Antes de resolver, conte:

| | Fórmula | Neste exemplo |
|---|---|---|
| Variáveis | \|I\| × \|J\| | 2 × 3 = **6** |
| Termos no objetivo | \|I\| × \|J\| | **6** |
| Restrições de oferta | \|I\| | **2**, cada uma com \|J\| = 3 termos |
| Restrições de demanda | \|J\| | **3**, cada uma com \|I\| = 2 termos |

Depois de resolver, confira os mesmos números nas abas **Variáveis** e **Restrições**.

## E quando o modelo é grande?

Com 20 fábricas e 50 clientes, seriam 1000 variáveis escritas à mão. Nesses casos:

- **MathProg:** no editor, troque o formato da aba de `LP (CPLEX)` para **`MathProg (GLPK)`**. Nessa linguagem você escreve os conjuntos, os ∑ e os ∀ como no papel, e o app gera o arquivo LP sozinho. Veja o exemplo **Transporte (MathProg)** no menu **Exemplos…**.
- **Gerar o arquivo:** escreva um programa (em Python ou numa planilha) que monte o texto LP a partir dos dados.

O formato LP continua sendo ótimo para **aprender** e para **conferir** um modelo: tudo fica explícito, termo a termo.
