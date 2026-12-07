/* Aula 1.0 (PO I) — frame 70 (Extra, GUSEK; numeração do PDF de 77 frames): o modelo da dieta em MathProg (item 9).
 *
 * <span class="anim gusek-host" data-anim="gusek" data-state="1">  no fim do .fc (ajustes_aula10.py, item 17).
 * SEM passo novo: clicar no bloco "Usar o programa" abre, por cima do slide, uma janela no estilo do GUSEK em que o
 * modelo do frame 60 é digitado em MathProg; o botão "Resolver" mostra a saída do glpsol (pré-calculada:
 * x = (285/34, 0, 0, 45/34), Z = 2692.5/34 = 79.1912). Clicar durante a digitação a completa. Fecha com ×, ao sair do
 * frame e na impressão.
 */
(function () {
  'use strict';
  const BLUE = '#0061a5';
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }

  const MODEL = [
    '/* Problema da dieta (aula 1.0) */',
    'var x1 >= 0;   /* banana (kg) */',
    'var x2 >= 0;   /* frango (kg) */',
    'var x3 >= 0;   /* arroz  (kg) */',
    'var x4 >= 0;   /* bolo   (kg) */',
    '',
    'minimize Z: 5.5*x1 + 24*x2 + 11*x3 + 25*x4;',
    '',
    's.t. proteina: 7*x1 + 14*x2 + 2*x3 +    x4 >= 60;',
    's.t. gordura:  2*x1 +  3*x2 + 3*x3 + 10*x4 >= 30;',
    '',
    'solve;',
    'display x1, x2, x3, x4, Z;',
    'end;'
  ].join('\n');
  const OUT = [
    ['GLPSOL: GLPK LP/MIP Solver', ''],
    ['Generating Z...', ''],
    ['Generating proteina...', ''],
    ['Generating gordura...', ''],
    ['Model has been successfully generated', ''],
    ['GLPK Simplex Optimizer', ''],
    ['OPTIMAL LP SOLUTION FOUND', 'ok'],
    ['x1.val = 8.38235', 'v'],
    ['x2.val = 0', 'v'],
    ['x3.val = 0', 'v'],
    ['x4.val = 1.32353', 'v'],
    ['Z.val = 79.1912', 'z']
  ];
  // realce simples de MathProg
  function hl(t) {
    const esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    return t.split('\n').map(function (line) {
      const c = line.indexOf('/*');
      let code = c >= 0 ? line.slice(0, c) : line, com = c >= 0 ? line.slice(c) : '';
      code = esc(code).replace(/\b(var|minimize|maximize|s\.t\.|solve|display|end)\b/g, '<b class="gk-kw">$1</b>')
        .replace(/(^|[^\w.])(\d+(?:\.\d+)?)/g, '$1<span class="gk-n">$2</span>');
      return code + (com ? '<span class="gk-c">' + esc(com) + '</span>' : '');
    }).join('\n');
  }

  const css = `
  .anim.gusek-host { position: absolute; left: 0; top: 0; width: 0; height: 0; }
  .gk-trig { cursor: pointer; }
  .gk-trig:hover { filter: brightness(0.97); }
  .gk-win { position: absolute; z-index: 6; left: 24pt; top: 26pt; width: 405pt; height: 206pt; background: #fff; display: none; flex-direction: column;
    box-shadow: 0 1.5pt 6pt rgba(0,0,0,.35), inset 0 0 0 0.6pt #8aa9c4; border-radius: 3pt; overflow: hidden; font: 400 7pt/1.3 "LM Sans", sans-serif; }
  .gk-bar { background: ${BLUE}; color: #fff; padding: 2.5pt 8pt; font-size: 8pt; display: flex; align-items: center; gap: 8pt; }
  .gk-bar span { flex: 1; }
  .gk-bar button { border: 0; background: none; color: #fff; font: 400 11pt "LM Sans", sans-serif; cursor: pointer; padding: 0 2pt; line-height: 1; }
  .gk-tool { display: flex; gap: 5pt; padding: 3pt 6pt; border-bottom: 0.5pt solid #ccd; background: #f3f5f8; align-items: center; }
  .gk-tool button { font: 400 7.5pt "LM Sans", sans-serif; border: 0.6pt solid #9bb4cb; background: #fff; color: ${BLUE}; border-radius: 2pt; padding: 1pt 6pt; cursor: pointer; }
  .gk-tool button:disabled { opacity: .45; cursor: default; }
  .gk-tool .gk-run:not(:disabled) { background: ${BLUE}; color: #fff; }
  .gk-tool small { color: #667; margin-left: auto; }
  .gk-body { flex: 1; display: flex; min-height: 0; }
  .gk-ed, .gk-out { margin: 0; padding: 4pt 6pt; font: 400 6.6pt/1.42 Consolas, "Courier New", monospace; white-space: pre; overflow: hidden; }
  .gk-ed { flex: 1.45; border-right: 0.5pt solid #ccd; color: #222; counter-reset: ln; }
  .gk-out { flex: 1; background: #fbfbfb; color: #333; }
  .gk-kw { color: ${BLUE}; } .gk-n { color: #9a3d00; } .gk-c { color: #4f8a4f; font-style: italic; }
  .gk-cur { display: inline-block; width: 0.5em; height: 1.05em; background: ${BLUE}; vertical-align: -0.15em; animation: gkb 1s steps(1) infinite; }
  @keyframes gkb { 50% { opacity: 0; } }
  .gk-out .ok { color: #1a7f37; font-weight: 700; } .gk-out .v { color: #000; } .gk-out .z { color: ${BLUE}; font-weight: 700; }
  .gk-out .gk-hint { color: #889; font-family: "LM Sans", sans-serif; white-space: normal; }
  @media print { .gk-win { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  Anim.define('gusek', function (host) {
    const frame = host.closest('section');
    const blocks = frame.querySelectorAll('.fc > .block');
    const trig = blocks[blocks.length - 1];
    let win = null, ed, out, run, gen = 0, typed = 0, typing = false;
    if (trig) {
      trig.classList.add('gk-trig'); trig.setAttribute('data-interactive', ''); trig.title = 'Ver o modelo da dieta no GUSEK';
      trig.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    }
    function build() {
      win = el('div', 'gk-win', frame); win.setAttribute('data-interactive', '');
      const bar = el('div', 'gk-bar', win); el('span', '', bar).textContent = 'GUSEK — dieta.mod';
      const x = el('button', '', bar); x.textContent = '×'; x.title = 'Fechar';
      x.addEventListener('click', function (e) { e.stopPropagation(); close(); });
      const tool = el('div', 'gk-tool', win);
      run = el('button', 'gk-run', tool); run.textContent = '▶ Resolver (F5)';
      run.addEventListener('click', function (e) { e.stopPropagation(); solve(); });
      const again = el('button', '', tool); again.textContent = '↺ Digitar de novo';
      again.addEventListener('click', function (e) { e.stopPropagation(); start(); });
      el('small', '', tool).textContent = 'GLPK / MathProg';
      const body = el('div', 'gk-body', win);
      ed = el('pre', 'gk-ed', body); out = el('pre', 'gk-out', body);
      ed.addEventListener('click', function () { if (typing) { gen++; typing = false; typed = MODEL.length; render(); run.disabled = false; } });
    }
    function render() {
      ed.innerHTML = hl(MODEL.slice(0, typed)) + (typed < MODEL.length ? '<span class="gk-cur"></span>' : '');
    }
    function start() {
      const g = ++gen; typed = 0; typing = true; run.disabled = true;
      out.innerHTML = '<span class="gk-hint">Saída do glpsol aparece aqui.</span>';
      render();
      let last = performance.now();
      (function step(now) {
        if (g !== gen) return;
        const n = Math.max(1, Math.round((now - last) / 6)); last = now;   // ~170 caracteres por segundo
        typed = Math.min(MODEL.length, typed + n); render();
        if (typed < MODEL.length) requestAnimationFrame(step); else { typing = false; run.disabled = false; }
      })(last);
    }
    function solve() {
      const g = ++gen; out.innerHTML = ''; let i = 0;
      (function next() {
        if (g !== gen || i >= OUT.length) return;
        const line = OUT[i++], s = el('span', line[1], out); s.textContent = line[0] + '\n';
        setTimeout(next, i < 6 ? 120 : 220);
      })();
    }
    function open() {
      if (!win) build();
      win.style.display = 'flex'; start();
    }
    function close() { gen++; typing = false; if (win) win.style.display = 'none'; }
    frame.addEventListener('leave', close);
    window.addEventListener('beforeprint', close);
    return { snap: function () { close(); } };
  });
})();
