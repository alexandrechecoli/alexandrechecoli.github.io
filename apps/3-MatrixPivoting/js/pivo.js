/* Núcleo do pivoteamento: leitura das operações que o aluno digita, validação
   (só as duas operações elementares), aplicação na matriz aumentada e leitura
   de sistemas digitados. Não decide nenhuma operação: só confere e calcula.
   Carregado pelo index.html (global Pivo) e pelos testes no Node (require). */
(function (raiz) {
  'use strict';

  const Fracao = (typeof module !== 'undefined' && module.exports)
    ? require('./fracao.js').Fracao
    : raiz.Fracao;

  class ErroOp extends Error {}

  const SUBSCRITOS = '₀₁₂₃₄₅₆₇₈₉';

  function normalizar(s) {
    return String(s)
      .replace(/[₀-₉]/g, c => String(SUBSCRITOS.indexOf(c)))
      .replace(/[−–—]/g, '-')
      .replace(/[×·∙]/g, '*')
      .replace(/÷/g, '/')
      .replace(/[↔⟷⇄⇆]|<=>/g, '<->')
      .replace(/[⟵←]/g, '<-')
      .replace(/:=/g, '<-')
      .replace(/ /g, ' ');
  }

  /* ---------- expressão do lado direito: combinação linear de linhas ---------- */

  function tokens(s) {
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const resto = s.slice(i);
      let m;
      if ((m = resto.match(/^[Ll]_?\{?(\d+)\}?/))) {
        out.push({ t: 'L', v: parseInt(m[1], 10) });
        i += m[0].length;
        continue;
      }
      if ((m = resto.match(/^\d+(?:[.,]\d+)?/))) {
        out.push({ t: 'n', v: Fracao.ler(m[0]) });
        i += m[0].length;
        continue;
      }
      if ('+-*/()'.includes(c)) { out.push({ t: c }); i++; continue; }
      throw new ErroOp(`Não entendi o símbolo “${c}”. Use linhas (L1, L2…), números, frações (1/2) e + − * / ( ).`);
    }
    return out;
  }

  // Uma forma linear: c (constante solta) + soma de k·L_i, guardada em l (Map i → k).
  const fConst = f => ({ c: f, l: new Map() });
  const fLinha = i => ({ c: Fracao.ZERO, l: new Map([[i, Fracao.UM]]) });

  function somaF(a, b, sinal) {
    const l = new Map(a.l);
    for (const [i, k] of b.l) {
      const kk = sinal < 0 ? k.neg() : k;
      l.set(i, (l.get(i) || Fracao.ZERO).soma(kk));
    }
    return { c: sinal < 0 ? a.c.sub(b.c) : a.c.soma(b.c), l };
  }

  function escalaF(a, k) {
    const l = new Map();
    for (const [i, v] of a.l) l.set(i, v.mul(k));
    return { c: a.c.mul(k), l };
  }

  function ehConst(a) {
    for (const v of a.l.values()) if (!v.zero) return false;
    return true;
  }

  function analisar(toks) {
    let p = 0;
    const olha = () => toks[p];
    const pega = () => toks[p++];

    function expr() {
      let a = termo();
      while (olha() && (olha().t === '+' || olha().t === '-')) {
        const op = pega().t;
        a = somaF(a, termo(), op === '-' ? -1 : 1);
      }
      return a;
    }
    function termo() {
      let a = unario();
      for (;;) {
        const t = olha();
        if (!t) break;
        if (t.t === '*') { pega(); a = mult(a, unario()); }
        else if (t.t === '/') { pega(); a = divi(a, unario()); }
        else if (t.t === 'n' || t.t === 'L' || t.t === '(') a = mult(a, unario()); // 3L1, 1/2(…)
        else break;
      }
      return a;
    }
    function unario() {
      const t = olha();
      if (!t) throw new ErroOp('A expressão terminou no meio: falta uma linha ou um número.');
      if (t.t === '-') { pega(); return escalaF(unario(), Fracao.MENOS_UM); }
      if (t.t === '+') { pega(); return unario(); }
      return primario();
    }
    function primario() {
      const t = pega();
      if (t.t === 'n') return fConst(t.v);
      if (t.t === 'L') return fLinha(t.v);
      if (t.t === '(') {
        const a = expr();
        if (!olha() || olha().t !== ')') throw new ErroOp('Falta fechar o parêntese.');
        pega();
        return a;
      }
      if (t.t === ')') throw new ErroOp('Há um “)” sem o “(” correspondente.');
      throw new ErroOp(`O “${t.t}” está fora do lugar.`);
    }
    function mult(a, b) {
      if (ehConst(a)) return escalaF(b, a.c);
      if (ehConst(b)) return escalaF(a, b.c);
      throw new ErroOp('Não dá para multiplicar uma linha por outra linha.');
    }
    function divi(a, b) {
      if (!ehConst(b)) throw new ErroOp('Só dá para dividir por um número.');
      if (b.c.zero) throw new ErroOp('Divisão por zero.');
      return escalaF(a, Fracao.UM.div(b.c));
    }

    const r = expr();
    if (p < toks.length) {
      throw new ErroOp(toks[p].t === ')' ? 'Há um “)” a mais.' : 'Sobrou alguma coisa no fim da expressão.');
    }
    return r;
  }

  function verificaLinha(i, m) {
    if (i < 1 || i > m) {
      throw new ErroOp(m === 1 ? 'O sistema só tem a linha L1.' : `O sistema tem só ${m} linhas (L1 ${m === 2 ? 'e' : 'a'} L${m}): não existe L${i}.`);
    }
  }

  /* ---------- uma operação: "L2 <- L2 - 3L1" ---------- */

  /* "L1 <-> L2" (ou ↔): troca as duas linhas de lugar. */
  function lerTroca(s, m) {
    const partes = s.split('<->');
    if (partes.length !== 2) throw new ErroOp('Para trocar duas linhas de lugar, escreva só as duas, com uma seta dupla: L1 <-> L2.');
    const re = /^[Ll]_?\{?(\d+)\}?$/;
    const a = partes[0].trim().match(re);
    const b = partes[1].trim().match(re);
    if (!a || !b) throw new ErroOp('Na troca vão só os nomes das duas linhas, sem números multiplicando: L1 <-> L2.');
    const t = parseInt(a[1], 10), i = parseInt(b[1], 10);
    verificaLinha(t, m);
    verificaLinha(i, m);
    if (t === i) throw new ErroOp(`Trocar L${t} com ela mesma não muda nada.`);
    return { t, tipo: 'troca', i };
  }

  /* Devolve { t, tipo: 'escala', k } para L_t ← kL_t,
     { t, tipo: 'soma', i, k } para L_t ← L_t + kL_i,
     ou { t, tipo: 'troca', i } para L_t ↔ L_i. Qualquer outra coisa é recusada. */
  function lerOperacao(texto, m) {
    const s = normalizar(texto).trim();
    if (s.includes('<->')) return lerTroca(s, m);
    let esq, dir;
    if (s.includes('<-')) {
      const k = s.indexOf('<-');
      esq = s.slice(0, k);
      dir = s.slice(k + 2);
      if (dir.includes('<-')) throw new ErroOp('Há mais de uma seta. Para fazer duas operações no mesmo passo, separe-as com “;”.');
    } else if (s.includes('=')) {
      const k = s.indexOf('=');
      esq = s.slice(0, k);
      dir = s.slice(k + 1);
      if (dir.includes('=')) throw new ErroOp('Há mais de um “=”. Para fazer duas operações no mesmo passo, separe-as com “;”.');
    } else {
      throw new ErroOp('Falta a seta: escreva, por exemplo, L2 <- L2 - 3L1.');
    }

    const me = esq.trim().match(/^[Ll]_?\{?(\d+)\}?$/);
    if (!me) throw new ErroOp('Do lado esquerdo da seta vai só a linha que muda, por exemplo “L2”.');
    const t = parseInt(me[1], 10);
    verificaLinha(t, m);
    if (!dir.trim()) throw new ErroOp('Falta o lado direito da operação.');

    const f = analisar(tokens(dir));
    for (const i of f.l.keys()) verificaLinha(i, m);
    if (!f.c.zero) throw new ErroOp('Há um número sozinho, sem linha (como em “L2 + 3”). Cada número deve multiplicar uma linha.');

    const termos = [...f.l].filter(([, k]) => !k.zero);
    const kt = f.l.get(t);
    const outras = termos.filter(([i]) => i !== t);

    if (termos.length === 0) {
      throw new ErroOp(`O lado direito dá a linha nula, e a equação L${t} seria perdida. Em L${t} ← kL${t}, o k precisa ser diferente de 0.`);
    }
    if (!kt || kt.zero) {
      const troca = outras.length === 1 && outras[0][1].um
        ? ` Para trocar L${t} e L${outras[0][0]} de lugar, escreva L${t} <-> L${outras[0][0]}.` : '';
      throw new ErroOp(`L${t} precisa aparecer do lado direito. Sem ela, a equação L${t} seria perdida e o sistema deixaria de ser equivalente. As operações permitidas são L${t} ← kL${t} (k ≠ 0), L${t} ← L${t} + kLi e L${t} ↔ Li.${troca}`);
    }
    if (outras.length === 0) {
      if (kt.um) throw new ErroOp(`L${t} ← L${t} não muda nada.`);
      return { t, tipo: 'escala', k: kt };
    }
    if (outras.length > 1) {
      throw new ErroOp(`Uma operação soma só uma outra linha (L${t} ← L${t} + kLi). Para fazer mais de uma no mesmo passo, separe-as com “;”.`);
    }
    if (!kt.um) {
      throw new ErroOp(`Isso junta as duas operações elementares: multiplicar L${t} e somar outra linha a ela. Faça uma de cada vez, em passos separados.`);
    }
    return { t, tipo: 'soma', i: outras[0][0], k: outras[0][1] };
  }

  /* ---------- um passo: uma ou mais operações separadas por ";" ---------- */

  function lerPasso(texto, m) {
    const partes = normalizar(texto).split(/[;\n]/).map(x => x.trim()).filter(Boolean);
    if (!partes.length) throw new ErroOp('Digite uma operação, por exemplo L2 <- L2 - 3L1.');
    const ops = [];
    const mudadas = new Set();
    partes.forEach((p, idx) => {
      let op;
      try {
        op = lerOperacao(p, m);
      } catch (e) {
        if (partes.length > 1 && e instanceof ErroOp) e.message = `Na ${idx + 1}ª operação: ${e.message}`;
        throw e;
      }
      const usadas = op.tipo === 'escala' ? [op.t] : [op.t, op.i];
      for (const u of usadas) {
        if (mudadas.has(u)) {
          throw new ErroOp(`Na ${idx + 1}ª operação: L${u} já foi alterada neste passo. No mesmo passo, cada operação só pode usar linhas que ainda não mudaram; faça esta num passo novo.`);
        }
      }
      mudadas.add(op.t);
      if (op.tipo === 'troca') mudadas.add(op.i);
      ops.push(op);
    });
    return ops;
  }

  /* ---------- matriz aumentada [A | b]: m linhas × (n + 1) colunas de Fracao ---------- */

  function aplicar(M, ops) {
    const R = M.map(l => l.slice());
    for (const op of ops) {
      const lt = R[op.t - 1];
      if (op.tipo === 'escala') R[op.t - 1] = lt.map(v => v.mul(op.k));
      else if (op.tipo === 'troca') { R[op.t - 1] = R[op.i - 1]; R[op.i - 1] = lt; }
      else {
        const li = R[op.i - 1];
        R[op.t - 1] = lt.map((v, j) => v.soma(op.k.mul(li[j])));
      }
    }
    return R;
  }

  /* Se a coluna j (0-based) é a coluna r da identidade, devolve r; senão, −1. */
  function colunaUnitaria(M, j) {
    let r = -1;
    for (let i = 0; i < M.length; i++) {
      const v = M[i][j];
      if (v.zero) continue;
      if (!v.um || r >= 0) return -1;
      r = i;
    }
    return r;
  }

  /* base: índices 1-based das variáveis. feitas: Map j → linha (0-based) das colunas já unitárias. */
  function situacaoBase(M, base) {
    const feitas = new Map();
    for (const j of base) {
      const r = colunaUnitaria(M, j - 1);
      if (r >= 0) feitas.set(j, r);
    }
    const linhas = new Set(feitas.values());
    return { feitas, completa: feitas.size === base.length && linhas.size === base.length };
  }

  function linhaNula(M, i) {
    return M[i].slice(0, -1).every(v => v.zero);
  }

  /* As colunas da base formam uma matriz invertível? (senão, não há forma canônica nessa base) */
  function baseInvertivel(M, base) {
    const m = M.length;
    if (base.length !== m) return false;
    let A = M.map(l => base.map(j => l[j - 1]));
    for (let c = 0; c < m; c++) {
      let p = c;
      while (p < m && A[p][c].zero) p++;
      if (p === m) return false;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = c + 1; r < m; r++) {
        if (A[r][c].zero) continue;
        const f = A[r][c].div(A[c][c]);
        A[r] = A[r].map((v, k) => v.sub(f.mul(A[c][k])));
      }
    }
    return true;
  }

  /* Solução com x_N = 0, quando a forma canônica foi atingida: Map j → valor. */
  function solucao(M, base) {
    const { feitas, completa } = situacaoBase(M, base);
    if (!completa) return null;
    const n = M[0].length - 1;
    const x = new Map();
    for (let j = 1; j <= n; j++) x.set(j, Fracao.ZERO);
    for (const [j, r] of feitas) x.set(j, M[r][n]);
    return x;
  }

  /* ---------- sistema digitado pelo professor/aluno ---------- */

  const MAX_LINHAS = 8;
  const MAX_VARS = 10;

  function lerEquacao(l, k) {
    const partes = l.split('=');
    if (partes.length !== 2) throw new ErroOp(`Equação ${k}: precisa ter exatamente um “=”.`);
    const b = Fracao.ler(partes[1]);
    if (!b) throw new ErroOp(`Equação ${k}: o lado direito deve ser um número.`);
    const s = partes[0].replace(/\s+/g, '').replace(/\*/g, '');
    if (!s) throw new ErroOp(`Equação ${k}: falta o lado esquerdo.`);
    const re = /([+-]?)(\d+(?:[.,]\d+)?(?:\/\d+)?)?[xX]_?\{?(\d+)\}?/y;
    const coef = new Map();
    let pos = 0;
    while (pos < s.length) {
      re.lastIndex = pos;
      const m = re.exec(s);
      if (!m || (pos > 0 && !m[1])) {
        throw new ErroOp(`Equação ${k}: não entendi “${s.slice(pos)}”. Use termos como 2x1, -x2, 1/2x3.`);
      }
      const c = m[2] ? Fracao.ler(m[2]) : Fracao.UM;
      if (!c) throw new ErroOp(`Equação ${k}: o coeficiente “${m[2]}” não é um número.`);
      const j = parseInt(m[3], 10);
      if (j < 1) throw new ErroOp(`Equação ${k}: as variáveis começam em x1.`);
      coef.set(j, (coef.get(j) || Fracao.ZERO).soma(m[1] === '-' ? c.neg() : c));
      pos = re.lastIndex;
    }
    return { coef, b };
  }

  /* Uma equação por linha: "x1 + 3x2 = 6" ou só os números "1 3 | 6" (o último é o b). */
  function lerSistema(texto) {
    const linhas = normalizar(texto).split('\n').map(s => s.trim()).filter(Boolean);
    if (!linhas.length) throw new ErroOp('Digite ao menos uma equação.');
    if (linhas.length > MAX_LINHAS) throw new ErroOp(`No máximo ${MAX_LINHAS} equações.`);
    let M;
    if (linhas.some(l => /x/i.test(l))) {
      const eqs = linhas.map((l, k) => lerEquacao(l, k + 1));
      const n = Math.max(...eqs.map(e => Math.max(0, ...e.coef.keys())));
      M = eqs.map(e => {
        const r = [];
        for (let j = 1; j <= n; j++) r.push(e.coef.get(j) || Fracao.ZERO);
        r.push(e.b);
        return r;
      });
    } else {
      M = linhas.map((l, k) => {
        const partes = l.replace('|', ' ').split(/[\s;]+/).filter(Boolean);
        return partes.map(p => {
          const f = Fracao.ler(p);
          if (!f) throw new ErroOp(`Linha ${k + 1}: “${p}” não é um número.`);
          return f;
        });
      });
      const tam = M[0].length;
      if (M.some(r => r.length !== tam)) throw new ErroOp('Todas as linhas devem ter a mesma quantidade de números.');
      if (tam < 2) throw new ErroOp('Cada linha precisa de ao menos um coeficiente e o lado direito.');
    }
    if (M[0].length - 1 > MAX_VARS) throw new ErroOp(`No máximo ${MAX_VARS} variáveis.`);
    return M;
  }

  const Pivo = {
    ErroOp, normalizar, lerOperacao, lerPasso, aplicar, colunaUnitaria, situacaoBase,
    linhaNula, baseInvertivel, solucao, lerSistema, MAX_LINHAS, MAX_VARS,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Pivo;
  else raiz.Pivo = Pivo;
})(this);
