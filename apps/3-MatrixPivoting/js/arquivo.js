/* Sistemas em arquivo (.json) e no cache do navegador: mesmo formato nos dois.
   Sem interface: o app.js chama, e os testes no Node também (require).

   Formato (legível e editável à mão):
   {
     "app": "Pivoteamento", "versao": 1,
     "sistemas": [
       { "titulo": "Exemplo",
         "M": [["1", "3", "6"], ["3", "1", "6"]],      matriz aumentada [A | b], números ou frações em texto
         "base": [1, 2],                                variáveis da forma canônica (1 = x1)
         "passos": ["L2 <- L2 - 3L1", "L2 <- -1/8 L2"]  opcional; operações de um passo separadas por ";"
       }
     ]
   }
   Também aceita um sistema sozinho, sem o envelope ({ "M": …, "base": … }). */
(function (raiz) {
  'use strict';

  const noNode = typeof module !== 'undefined' && module.exports;
  const Fracao = noNode ? require('./fracao.js').Fracao : raiz.Fracao;
  const Pivo = noNode ? require('./pivo.js') : raiz.Pivo;

  const MAX_TITULO = 80;

  /* ---------- operações em texto (o inverso do Pivo.lerOperacao) ---------- */

  /* número na frente de uma linha: "3L1", mas "2/3 L1" (espaço só depois de fração, para ler melhor) */
  const coef = k => (k.inteiro ? `${k}` : `${k} `);

  function opTexto(op) {
    if (op.tipo === 'troca') return `L${op.t} <-> L${op.i}`;
    if (op.tipo === 'escala') {
      const k = op.k.igual(Fracao.MENOS_UM) ? '-' : coef(op.k);
      return `L${op.t} <- ${k}L${op.t}`;
    }
    const a = op.k.abs();
    return `L${op.t} <- L${op.t} ${op.k.sinal() < 0 ? '-' : '+'} ${a.um ? '' : coef(a)}L${op.i}`;
  }
  const passoTexto = ops => ops.map(opTexto).join('; ');

  /* ---------- validação de um sistema lido (arquivo, cache ou link) ---------- */

  /* Devolve { nome, M (Fracao[][]), base } ou lança Error com a explicação. */
  function exDeDados(d) {
    if (!d || typeof d !== 'object') throw new Error('não é um sistema.');
    if (!Array.isArray(d.M) || !d.M.length || !d.M.every(Array.isArray)) {
      throw new Error('falta a matriz "M" (uma lista de linhas).');
    }
    const M = d.M.map((l, r) => l.map(v => {
      const f = Fracao.ler(String(v));
      if (!f) throw new Error(`na linha ${r + 1} da matriz, “${v}” não é um número.`);
      return f;
    }));
    const n = M[0].length - 1;
    if (n < 1) throw new Error('cada linha da matriz precisa de ao menos um coeficiente e o lado direito.');
    if (M.some(l => l.length !== n + 1)) throw new Error('as linhas da matriz têm tamanhos diferentes.');
    if (M.length > Pivo.MAX_LINHAS) throw new Error(`no máximo ${Pivo.MAX_LINHAS} equações.`);
    if (n > Pivo.MAX_VARS) throw new Error(`no máximo ${Pivo.MAX_VARS} variáveis.`);
    if (!Array.isArray(d.base)) throw new Error('falta a "base" (as variáveis da forma canônica).');
    const base = [...new Set(d.base.map(Number))].sort((a, b) => a - b);
    if (base.some(j => !Number.isInteger(j) || j < 1 || j > n)) throw new Error(`a base só pode ter variáveis de x1 a x${n}.`);
    if (base.length !== M.length) throw new Error(`a base precisa de ${M.length} variáveis (uma por equação).`);
    if (!Pivo.baseInvertivel(M, base)) throw new Error('com essa base não existe forma canônica (colunas linearmente dependentes).');
    const nome = typeof d.titulo === 'string' ? d.titulo.trim().slice(0, MAX_TITULO) : '';
    return { nome, M, base };
  }

  /* Refaz os passos guardados. Para no primeiro inválido e diz qual foi. */
  function reproduz(M, passosTexto) {
    const passos = [];
    let atual = M;
    const lista = Array.isArray(passosTexto) ? passosTexto : [];
    for (let k = 0; k < lista.length; k++) {
      try {
        const ops = Pivo.lerPasso(String(lista[k]), M.length);
        const novo = Pivo.aplicar(atual, ops);
        passos.push({ ops, antes: atual, M: novo });
        atual = novo;
      } catch (e) {
        if (!(e instanceof Pivo.ErroOp)) throw e;
        return { passos, erro: { passo: k + 1, msg: e.message } };
      }
    }
    return { passos, erro: null };
  }

  /* ---------- arquivo ---------- */

  function sistemaDados(nome, M, base, passos) {
    const d = { titulo: nome, M: M.map(l => l.map(String)), base: base.slice() };
    if (passos && passos.length) d.passos = passos.map(p => passoTexto(p.ops));
    return d;
  }

  /* JSON com as listas curtas numa linha só (as linhas da matriz ficam legíveis). */
  function paraTexto(sistemas) {
    const s = JSON.stringify({ app: 'Pivoteamento', versao: 1, sistemas }, null, 2);
    return s.replace(/\[\s*([^\[\]{}]*?)\s*\]/g, (_, dentro) => '[' + dentro.replace(/\s*\n\s*/g, ' ') + ']') + '\n';
  }

  /* Devolve a lista de sistemas (ainda não validados). */
  function lerTexto(texto) {
    let d;
    try { d = JSON.parse(texto); } catch (e) { throw new Error('o arquivo não é um JSON válido.'); }
    if (d && Array.isArray(d.sistemas)) return d.sistemas;
    if (d && d.M) return [d];
    throw new Error('o arquivo não tem sistemas do Pivoteamento.');
  }

  const Arquivo = { opTexto, passoTexto, exDeDados, reproduz, sistemaDados, paraTexto, lerTexto, MAX_TITULO };

  if (noNode) module.exports = Arquivo;
  else raiz.Arquivo = Arquivo;
})(this);
