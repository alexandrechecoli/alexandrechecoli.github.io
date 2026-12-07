/* Testes do núcleo (sem navegador): node tests/run.js
   Refaz as soluções das aulas e confere as matrizes finais com as dos slides,
   e confere que as operações não elementares são recusadas. */
'use strict';
const { Fracao } = require('../js/fracao.js');
const P = require('../js/pivo.js');
const { EXERCICIOS } = require('../js/exercicios.js');

let falhas = 0, total = 0;
function ok(cond, msg) {
  total++;
  if (!cond) { falhas++; console.log('FALHOU:', msg); }
}
const F = x => (x instanceof Fracao ? x : Fracao.ler(String(x)));
const mat = A => A.map(l => l.map(F));
const txt = M => M.map(l => l.map(String).join(' ')).join(' ; ');
const ex = id => EXERCICIOS.find(e => e.id === id);

function resolve(id, passos) {
  const e = ex(id);
  let M = mat(e.M);
  let nops = 0;
  for (const p of passos) {
    const ops = P.lerPasso(p, M.length);
    nops += ops.length;
    M = P.aplicar(M, ops);
  }
  return { M, nops, e };
}

// --- soluções das aulas ---
const casos = [
  ['revA', ['L1 <- 1/2 L1', 'L2 <- L2 + 2L1'], [[0, 1, 1, 1, 5], [1, 0, 1, 3, 12]]],
  ['revB', ['L2 <- L2 - 3L1', 'L2 <- -1/8 L2', 'L1 <- L1 - 3L2'], [[1, 0, '3/2'], [0, 1, '3/2']]],
  ['revC', ['L2 <- L2 - 3L1; L3 <- L3 - L1', 'L2 <- L2/3', 'L1 <- L1 - L2; L3 <- L3 - 3L2',
            'L3 <- L3/4', 'L1 <- L1 - 5/3 L3; L2 <- L2 + 2/3 L3'],
   [[1, 0, 0, '5/6', 3], [0, 1, 0, '-1/3', -2], [0, 0, 1, '1/2', 5]]],
  ['revD', ['L2 <- L2 - 6L1; L3 <- L3 - 4L1', 'L2 <- L2/(-5)', 'L1 <- L1 - L2; L3 <- L3 + L2',
            'L3 <- L3/(-2)', 'L2 <- L2 - L3'],
   [['2/5', 1, 0, 0, '-4/5'], ['-3/5', 0, 1, 0, '16/5'], ['6/5', 0, 0, 1, '18/5']]],
];
for (const [id, passos, esperado] of casos) {
  const { M, nops, e } = resolve(id, passos);
  ok(txt(M) === txt(mat(esperado)), `${id}: final ${txt(M)} ≠ ${txt(mat(esperado))}`);
  ok(P.situacaoBase(M, e.base).completa, `${id}: deveria estar na forma canônica`);
  if (e.aula !== undefined) ok(nops === e.aula, `${id}: ${nops} operações, a aula diz ${e.aula}`);
  ok(P.baseInvertivel(mat(e.M), e.base), `${id}: base deveria ser invertível`);
}
// solução do exemplo C: (3, -2, 5), x4 = 0
{
  const { M, e } = resolve('revC', casos[2][1]);
  const x = P.solucao(M, e.base);
  ok([1, 2, 3, 4].map(j => String(x.get(j))).join(',') === '3,-2,5,0', 'revC: solução');
}

// --- grafias aceitas (todas equivalem a L2 ← L2 − 3L1 ou a L2 ← −1/8 L2) ---
const aceitas = {
  'L2 <- L2 - 3L1': 'soma 2 1 -3', 'L2 ← L2 − 3L1': 'soma 2 1 -3', 'L2 = L2 - 3*L1': 'soma 2 1 -3',
  'l2<-l2-3l1': 'soma 2 1 -3', 'L2 := -3L1 + L2': 'soma 2 1 -3', 'L_2 <- L_2 - 3 L_1': 'soma 2 1 -3',
  'L2 <- L2 + (-3)L1': 'soma 2 1 -3', 'L2 <- L2 - 6/2 L1': 'soma 2 1 -3',
  'L2 <- -1/8 L2': 'escala 2 -1/8', 'L2 <- L2/(-8)': 'escala 2 -1/8', 'L2 <- -L2/8': 'escala 2 -1/8',
  'L2 <- -0,125L2': 'escala 2 -1/8', 'L2 <- (1/8)(-L2)': 'escala 2 -1/8', 'L2 <- -L2': 'escala 2 -1',
  'L1 <- L1 - L2/2': 'soma 1 2 -1/2', 'L1 <- L1 + 0.5L2': 'soma 1 2 1/2',
  'L1 <-> L2': 'troca 1 2', 'L1 ↔ L2': 'troca 1 2', 'l3<->l1': 'troca 3 1', 'L_2 <=> L_3': 'troca 2 3',
  'L₁ ⟷ L₃': 'troca 1 3',
};
for (const [s, esp] of Object.entries(aceitas)) {
  let r;
  try {
    const op = P.lerOperacao(s, 3);
    r = op.tipo === 'soma' ? `soma ${op.t} ${op.i} ${op.k}`
      : op.tipo === 'troca' ? `troca ${op.t} ${op.i}` : `escala ${op.t} ${op.k}`;
  } catch (e) { r = 'ERRO: ' + e.message; }
  ok(r === esp, `aceitar "${s}": ${r} (esperado ${esp})`);
}

// --- operações recusadas ---
const recusadas = [
  'L2 <- 3L1',              // perde L2
  'L1 <- L2 - L2',          // erro do livro
  'L2 <- 0L2',              // k = 0
  'L2 <- L2',               // não muda nada
  'L1 <- 1/4(L1 - 2L2)',    // combinada
  'L1 <- 2L1 + L2',         // combinada
  'L3 <- L3 - L1 - L2',     // duas outras linhas
  'L2 <- L2 + 3',           // número solto
  'L4 <- L4 - L1',          // linha inexistente
  'L2 <- L2 - L5',          // linha inexistente
  'L2 L2 - L1',             // sem seta
  '2L2 <- L2 - L1',         // lado esquerdo
  'L2 <- L2 * L1',          // linha × linha
  'L2 <- L2 / L1',          // divisão por linha
  'L2 <- L2/0',             // divisão por zero
  'L2 <- L2 - (3L1',        // parêntese
  'L2 <- L2 - 3L1)',        // parêntese
  'L2 <- L2 - 3x1',         // símbolo
  'L2 <-',                  // vazio
  'L1 <-> L1',              // troca com ela mesma
  'L1 <-> 2L2',             // troca com número
  'L1 <-> L4',              // troca com linha inexistente
  'L1 <-> L2 <-> L3',       // troca de três
  'L1 <-> L2 + L3',         // troca com soma
  '<-> L2',                 // troca sem a 1ª linha
];
for (const s of recusadas) {
  let recusou = false;
  try { P.lerOperacao(s, 3); } catch (e) { recusou = e instanceof P.ErroOp; if (!recusou) console.log(e); }
  ok(recusou, `recusar "${s}"`);
}
// no mesmo passo, não usar linha já alterada
for (const s of ['L2 <- L2 - L1; L3 <- L3 - L2', 'L1 <- 2L1; L1 <- L1 + L2', 'L2 <- L2 - L1; L2 <- L2/2',
                 'L1 <-> L2; L2 <- L2 - L3', 'L1 <-> L2; L3 <- L3 - L1', 'L1 <- L1/2; L1 <-> L3']) {
  let recusou = false;
  try { P.lerPasso(s, 3); } catch (e) { recusou = e instanceof P.ErroOp; }
  ok(recusou, `recusar passo "${s}"`);
}
ok(P.lerPasso('L2 <- L2 - 3L1; L3 <- L3 - L1', 3).length === 2, 'passo com duas operações');
ok(P.lerPasso('L2 <- L2 - 3L1; L1 <- L1/2', 3).length === 2, 'alterar depois uma linha usada antes');
ok(P.lerPasso('L1 <-> L2; L3 <- 2L3', 3).length === 2, 'troca e outra operação no mesmo passo');

// --- troca de linhas ---
{
  const M0 = mat([[0, 2, 2, 2, 10], [1, -2, -1, 1, 2]]);
  const M1 = P.aplicar(M0, P.lerPasso('L1 <-> L2', 2));
  ok(txt(M1) === '1 -2 -1 1 2 ; 0 2 2 2 10', 'troca: ' + txt(M1));
  ok(txt(M0) === '0 2 2 2 10 ; 1 -2 -1 1 2', 'troca não altera a matriz anterior');
  // exemplo A com a troca: a solução fica com as linhas na ordem da base
  const { M } = resolve('revA', ['L1 <- 1/2 L1', 'L2 <- L2 + 2L1', 'L1 <-> L2']);
  ok(txt(M) === txt(mat([[1, 0, 1, 3, 12], [0, 1, 1, 1, 5]])), 'revA com troca: ' + txt(M));
  ok(P.situacaoBase(M, [1, 2]).completa, 'revA com troca: forma canônica');
  ok(String(P.solucao(M, [1, 2]).get(1)) === '12', 'revA com troca: x1 = 12');
}
// L2 <- L1 é recusada, mas a mensagem sugere a troca
try { P.lerOperacao('L2 <- L1', 2); ok(false, 'recusar L2 <- L1'); }
catch (e) { ok(/L2 <-> L1/.test(e.message), 'L2 <- L1 sugere a troca: ' + e.message); }

// --- leitura de sistemas ---
const S1 = P.lerSistema('x1 + 3x2 = 6\n3x1 + x2 = 6');
ok(txt(S1) === '1 3 6 ; 3 1 6', 'sistema por equações: ' + txt(S1));
const S2 = P.lerSistema('2x2 + 2x3 + 2x4 = 10\nx1 - 2x2 - x3 + x4 = 2');
ok(txt(S2) === '0 2 2 2 10 ; 1 -2 -1 1 2', 'sistema com variável faltando: ' + txt(S2));
const S3 = P.lerSistema('1 3 | 6\n3 1 | 6');
ok(txt(S3) === '1 3 6 ; 3 1 6', 'sistema por números: ' + txt(S3));
const S4 = P.lerSistema('-x1 + 1/2x2 = -3/4\n0,5x1 - x2 = 1');
ok(txt(S4) === '-1 1/2 -3/4 ; 1/2 -1 1', 'sistema com frações: ' + txt(S4));
for (const s of ['x1 + = 3', 'x1 + x2', '1 2 3\n1 2', 'x1 + y = 2']) {
  let recusou = false;
  try { P.lerSistema(s); } catch (e) { recusou = e instanceof P.ErroOp; }
  ok(recusou, `recusar sistema "${s}"`);
}
ok(!P.baseInvertivel(mat([[1, 2, 3], [2, 4, 6]]), [1, 2]), 'base singular');

// --- arquivo e cache (js/arquivo.js) ---
const A = require('../js/arquivo.js');
// cada operação vira texto e volta igual
for (const s of ['L2 <- L2 - 3L1', 'L2 <- -1/8 L2', 'L2 <- -L2', 'L1 <- L1 + 2/3 L3', 'L3 <- L3 - L1',
                 'L1 <-> L3', 'L2 <- 5 L2', 'L1 <- L1 + L2']) {
  const op = P.lerOperacao(s, 3);
  const volta = P.lerOperacao(A.opTexto(op), 3);
  ok(JSON.stringify([op.t, op.tipo, op.i, String(op.k)]) === JSON.stringify([volta.t, volta.tipo, volta.i, String(volta.k)]),
     `ida e volta de "${s}" (texto: "${A.opTexto(op)}")`);
}
{
  // solução do exemplo C salva e reaberta: mesmo resultado
  const e = ex('revC');
  const { M: Mfinal } = resolve('revC', casos[2][1]);
  const r1 = A.reproduz(mat(e.M), casos[2][1]);
  const txtArq = A.paraTexto([A.sistemaDados('Exemplo C', mat(e.M), e.base, r1.passos)]);
  ok(/\["1", "1", "1", "1", "6"\]/.test(txtArq), 'linhas da matriz numa linha só no arquivo');
  const lidos = A.lerTexto(txtArq);
  ok(lidos.length === 1 && lidos[0].titulo === 'Exemplo C', 'arquivo relido');
  const exl = A.exDeDados(lidos[0]);
  const r2 = A.reproduz(exl.M, lidos[0].passos);
  ok(!r2.erro && txt(r2.passos[r2.passos.length - 1].M) === txt(Mfinal), 'passos refeitos dão o mesmo final');
  ok(r2.passos.length === 5 && r2.passos[0].ops.length === 2, 'passos com ";" preservados');
  // sem passos
  const semPassos = A.lerTexto(A.paraTexto([A.sistemaDados('X', mat(e.M), e.base, null)]))[0];
  ok(semPassos.passos === undefined, 'arquivo sem passos');
  // sistema sozinho, sem envelope, escrito à mão
  const solto = A.lerTexto('{"M": [[1, 3, 6], [3, 1, 6]], "base": [1, 2]}');
  ok(solto.length === 1 && txt(A.exDeDados(solto[0]).M) === '1 3 6 ; 3 1 6', 'sistema sem envelope');
  // passo inválido: para nele
  const r3 = A.reproduz(mat([[1, 3, 6], [3, 1, 6]]), ['L2 <- L2 - 3L1', 'L2 <- 3L1', 'L1 <- L1/2']);
  ok(r3.passos.length === 1 && r3.erro && r3.erro.passo === 2, 'para no passo inválido');
}
for (const [d, nome] of [
  [{ M: [[1, 2], [3]], base: [1, 2] }, 'linhas de tamanhos diferentes'],
  [{ M: [[1, 2, 3], [2, 4, 6]], base: [1, 2] }, 'base singular'],
  [{ M: [[1, 'a', 3]], base: [1] }, 'número inválido'],
  [{ M: [[1, 2, 3], [4, 5, 6]], base: [1] }, 'base curta'],
  [{ M: [[1, 2, 3], [4, 5, 6]], base: [1, 7] }, 'variável inexistente na base'],
  [{ M: [[1, 2, 3]] }, 'sem base'],
  [{ base: [1] }, 'sem matriz'],
]) {
  let recusou = false;
  try { A.exDeDados(d); } catch (e) { recusou = true; }
  ok(recusou, `recusar arquivo: ${nome}`);
}
for (const s of ['não é json', '{"outra": 1}', '[]']) {
  let recusou = false;
  try { A.lerTexto(s); } catch (e) { recusou = true; }
  ok(recusou, `recusar texto de arquivo "${s}"`);
}

console.log(`${total - falhas}/${total} testes ok`);
process.exit(falhas ? 1 : 0);
