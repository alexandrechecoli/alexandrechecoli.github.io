/* PO I — aula 1.0: o problema da designação, 4 soldados × 4 atividades (frames 39–42; desenho em TikZ do .tex de
 * 2026-12-05, \designacao{passo} → img/tikz/desig-1…4.svg).
 *
 * desig (span.anim em volta da <img>; estados g0 = vazio, g1 = soldados e atividades, g2 = + grade, g3 = + aptidões,
 *        g4 = + plano marcado)
 *   g0 -> g1 (passo 1 do 39): os 4 soldados entram marchando pela esquerda, um depois do outro;
 *   g1 -> g2 (passo 2 do 39): as linhas da grade se traçam;
 *   g2 -> g3 (entrada do 40): as aptidões aparecem linha a linha;
 *   g3 -> g4 (entrada do 41): as células do plano se pintam de verde, uma por linha.
 *   Frame 42 (data-troca): interação opcional, sem passo novo. Clicar numa célula põe aquele soldado naquela atividade
 *   (o soldado que a fazia fica com a atividade antiga do primeiro: continua um plano); as células verdes deslizam e,
 *   à esquerda, sob o texto, aparece um quadro com a soma do plano, a melhor soma encontrada e quantos dos 24 planos
 *   já foram vistos (no ótimo, 20, um aviso). Enquanto ninguém clica, o slide é a figura do PDF; ao voltar ao frame, o
 *   plano do PDF volta.
 * respostas (antigo frame 44, SEM USO desde 2026-12-05: a força bruta virou os frames 44-49, forcabruta.js): as
 * respostas em vermelho (NÃO!, Ainda não..., ...não, Talvez!) entravam como um carimbo.
 * No fim de cada passo a <img> mostra a figura do estado -> estado final = PDF.
 *
 * Geometria (pt da figura, 187.09 × 164.41), tirada de ferramentas/tikz/desig-2/4.pdf: colunas X (soldados | AT1…AT4),
 * linhas Y (cabeçalho | S1…S4); grade solGrade (90,90,90), 0.5 pt; plano solPlano (214,228,200), pintado ANTES da grade
 * (aqui: div com mix-blend-mode multiply sobre a desig-3, que escurece o número e quase nada a linha).
 */
(function () {
  'use strict';
  const W = 187.09, H = 164.41;
  const X = [1.42, 38.27, 75.12, 111.97, 148.82, 185.67];
  const Y = [12.76, 32.6, 65.2, 97.8, 130.39, 162.99];
  const SRC = { g1: 'img/tikz/desig-1.svg', g2: 'img/tikz/desig-2.svg', g3: 'img/tikz/desig-3.svg', g4: 'img/tikz/desig-4.svg' };
  SRC.g0 = SRC.g1;
  Object.keys(SRC).forEach(function (k) { const im = new Image(); im.src = SRC[k]; });
  const A = [[3, 2, 3, 7], [4, 3, 3, 5], [1, 7, 3, 3], [3, 5, 1, 3]];   // aptidão do soldado i na atividade j
  const PLAN0 = [1, 0, 2, 3];                                          // plano do slide: 2 + 4 + 3 + 3 = 12
  const OPT = 20;
  const GREEN = 'rgb(214,228,200)', GRID = '#5a5a5a', BLUE = '#0061a5';
  const NS = 'http://www.w3.org/2000/svg';
  // segmentos da grade, na ordem em que se traçam (verticais de cima para baixo, horizontais da esquerda para a direita)
  const SEGS = [[X[1], Y[0], X[5], Y[0]], [X[0], Y[1], X[5], Y[1]], [X[0], Y[2], X[5], Y[2]], [X[0], Y[3], X[5], Y[3]],
                [X[0], Y[4], X[5], Y[4]], [X[0], Y[5], X[5], Y[5]],
                [X[0], Y[1], X[0], Y[5]], [X[1], Y[0], X[1], Y[5]], [X[2], Y[0], X[2], Y[5]], [X[3], Y[0], X[3], Y[5]],
                [X[4], Y[0], X[4], Y[5]], [X[5], Y[0], X[5], Y[5]]];
  const sum = function (p) { return p.reduce(function (s, j, i) { return s + A[i][j]; }, 0); };
  const cellR = function (i, j) { return [X[j + 1], Y[i + 1], X[j + 2], Y[i + 2]]; };

  const css = `
  .anim.desig { display: inline-block; position: relative; line-height: 0; flex: none; }
  .anim.desig > img { display: block; }
  .dg-pc { position: absolute; overflow: hidden; pointer-events: none; will-change: transform, opacity; }
  .dg-pc > img { position: absolute; display: block; max-width: none; }
  .dg-mask { position: absolute; background: #fff; pointer-events: none; }
  .dg-svg { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
  .dg-pl { position: absolute; background: ${GREEN}; mix-blend-mode: multiply; pointer-events: none; will-change: transform; }
  .dg-hit { position: absolute; cursor: pointer; }
  .dg-hit:hover { background: rgba(0,97,165,.08); }
  .dg-pan { position: absolute; width: 176pt; line-height: 1.3; font: 400 8.97pt/1.3 "LM Sans", sans-serif; color: #000;
    border: 0.6pt solid #b7cde0; border-radius: 2pt; padding: 3pt 6pt; background: #fff; }
  .dg-pan .dg-sum { font-size: 9.96pt; color: ${BLUE}; font-variant-numeric: tabular-nums; margin-bottom: 2pt; }
  .dg-pan b { font-variant-numeric: tabular-nums; }
  .dg-pan .dg-msg:empty { display: none; }
  .dg-pan .dg-msg { margin-top: 2pt; color: #1a7f37; font-weight: 700; }
  .dg-pan button { display: block; margin-top: 2pt; font: 400 7.5pt "LM Sans", sans-serif; color: ${BLUE}; background: #fff;
    border: 0.6pt solid #b7cde0; border-radius: 2pt; padding: 1pt 6pt; cursor: pointer; }
  .dg-pan button:hover { background: #eef4f9; }
  @media print { .dg-pc, .dg-mask, .dg-svg, .dg-pl, .dg-hit, .dg-pan { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function sv(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function box(e, r) {
    e.style.left = r[0] + 'pt'; e.style.top = r[1] + 'pt';
    e.style.width = (r[2] - r[0]) + 'pt'; e.style.height = (r[3] - r[1]) + 'pt';
  }

  Anim.define('desig', function (host) {
    const img = host.querySelector('img');
    const troca = host.hasAttribute('data-troca');
    let layer = [];
    function clear() { layer.forEach(function (e) { e.remove(); }); layer = []; }
    function add(e) { layer.push(e); return e; }
    function setImg(s) { const src = SRC[s]; if (src && img.getAttribute('src') !== src) img.setAttribute('src', src); }
    // recorte de uma figura na caixa r
    function piece(src, r) {
      const d = add(el('div', 'dg-pc', host)); box(d, r);
      const im = el('img', '', d); im.src = src; im.style.width = W + 'pt'; im.style.height = H + 'pt';
      im.style.left = -r[0] + 'pt'; im.style.top = -r[1] + 'pt';
      return d;
    }
    function green(i, j) {
      const d = add(el('div', 'dg-pl', host)); const r = cellR(i, j);
      box(d, [r[0] + 0.25, r[1] + 0.25, r[2] - 0.25, r[3] - 0.25]);
      return d;
    }

    // ---------- frame 42: trocas por clique ----------
    let plan = PLAN0.slice(), seen = new Set([PLAN0.join()]), best = sum(PLAN0), cells = null, pan = null, hits = [], busy = false;
    function resetTroca() {
      plan = PLAN0.slice(); seen = new Set([PLAN0.join()]); best = sum(PLAN0); cells = null; pan = null; hits = []; busy = false;
    }
    function panel() {
      if (pan) return;
      // à esquerda da figura, sob o texto da coluna da esquerda
      const col = host.closest('.column'), cols = col && col.parentElement;
      const hb = host.getBoundingClientRect(), k = hb.width / W;              // px por pt da figura (com a escala do slide)
      pan = add(el('div', 'dg-pan', host)); pan.setAttribute('data-interactive', '');
      let left = -205, top = 98;
      if (cols && cols.firstElementChild && cols.firstElementChild !== col) {
        const lb = cols.firstElementChild.getBoundingClientRect();
        left = (lb.left - hb.left) / k;
        const last = cols.firstElementChild.lastElementChild;
        if (last) top = (last.getBoundingClientRect().bottom - hb.top) / k + 12;
      }
      pan.style.left = left.toFixed(2) + 'pt'; pan.style.top = top.toFixed(2) + 'pt';
      pan.innerHTML = '<div class="dg-sum"></div><div>Melhor soma encontrada: <b class="dg-best"></b></div>' +
        '<div>Planos vistos: <b class="dg-seen"></b> de 24</div>' +
        '<div class="dg-msg"></div><button type="button">voltar ao plano do slide</button>';
      pan.querySelector('button').addEventListener('click', function (e) {
        e.stopPropagation(); if (busy) return; move(PLAN0.slice());
      });
    }
    function refresh() {
      panel();
      pan.querySelector('.dg-sum').textContent = 'Este plano: ' +
        plan.map(function (j, i) { return A[i][j]; }).join(' + ') + ' = ' + sum(plan);
      pan.querySelector('.dg-best').textContent = best;
      pan.querySelector('.dg-seen').textContent = seen.size;
      pan.querySelector('.dg-msg').textContent = best >= OPT ? 'Nenhum dos 24 planos passa de ' + OPT + '!' : '';
    }
    function hitAreas() {
      hits.forEach(function (x) { x.remove(); }); hits = [];
      if (!troca) return;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const d = add(el('div', 'dg-hit', host)); box(d, cellR(i, j)); d.setAttribute('data-interactive', '');
        d.title = 'S' + (i + 1) + ' na atividade ' + (j + 1);
        d.addEventListener('click', function (e) {
          e.stopPropagation();
          if (busy || plan[i] === j) return;
          const p = plan.slice(), k = p.indexOf(j); p[k] = p[i]; p[i] = j;
          move(p);
        });
        hits.push(d);
      }
    }
    // as células verdes deslizam pela linha até a nova coluna
    function move(p) {
      if (!cells) {                                          // 1º clique: a figura passa à desig-3 + células verdes
        setImg('g3'); cells = plan.map(function (j, i) { return green(i, j); });
      }
      const from = plan.slice(); plan = p; busy = true;
      const t0 = performance.now(), dur = 420;
      (function frame(now) {
        if (!cells) { busy = false; return; }                  // saiu do frame no meio
        const t = Math.min(1, (now - t0) / dur), e = Anim.ease.inOut(t);
        cells.forEach(function (c, i) {
          const dx = (X[p[i] + 1] - X[from[i] + 1]) * e;
          c.style.transform = 'translateX(' + dx.toFixed(2) + 'pt)';
        });
        if (t < 1) { requestAnimationFrame(frame); return; }
        cells.forEach(function (c, i) {
          const r = cellR(i, p[i]); c.style.transform = ''; c.style.left = (r[0] + 0.25) + 'pt';
        });
        seen.add(p.join()); best = Math.max(best, sum(p)); busy = false; refresh();
      })(t0);
    }

    function snap(s) {
      clear(); resetTroca(); setImg(s);
      if (troca && s === 'g4') hitAreas();
    }

    return {
      snap: snap,
      play: async function (a, b, h) {
        clear(); resetTroca();
        if (a === 'g0' && b === 'g1') {
          setImg('g1');
          const mask = add(el('div', 'dg-mask', host)); box(mask, [0, Y[1] - 1, X[1] + 1, H]);
          const head = add(el('div', 'dg-mask', host)); box(head, [X[1], 0, W, Y[1]]);
          const P = [0, 1, 2, 3].map(function (i) { const d = piece(SRC.g1, [X[0] - 1, Y[i + 1], X[1], Y[i + 2]]); d.style.opacity = 0; return d; });
          await h.all([h.tween(450, function (e) { head.style.opacity = 1 - e; })].concat(P.map(function (d, i) {
            return h.wait(120 + i * 170).then(function () {
              return h.tween(520, function (e, t) {
                d.style.opacity = Math.min(1, t * 2.5);
                d.style.transform = 'translateX(' + Anim.lerp(-26, 0, e) + 'pt) translateY(' +
                  (-1.2 * Math.abs(Math.sin(t * Math.PI * 3))).toFixed(2) + 'pt)';
              }, Anim.ease.out);
            });
          })));
        } else if (a === 'g1' && b === 'g2') {
          setImg('g1');
          const svg = add(sv('svg', { class: 'dg-svg', viewBox: '0 0 ' + W + ' ' + H, width: W + 'pt', height: H + 'pt' }, host));
          const L = SEGS.map(function (q) {
            const l = sv('line', { x1: q[0], y1: q[1], x2: q[2], y2: q[3], stroke: GRID, 'stroke-width': 0.5 }, svg);
            const n = Math.hypot(q[2] - q[0], q[3] - q[1]); l.style.strokeDasharray = n; l.style.strokeDashoffset = n; l._n = n;
            return l;
          });
          await h.tween(900, function (e, t) {
            L.forEach(function (l, k) {
              const u = Math.max(0, Math.min(1, (t - k * 0.035) / 0.6));
              l.style.strokeDashoffset = l._n * (1 - Anim.ease.inOut(u));
            });
          }, Anim.ease.linear);
          setImg('g2');
        } else if (a === 'g2' && b === 'g3') {
          setImg('g2');
          const P = [];
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            const r = cellR(i, j), d = piece(SRC.g3, [r[0] + 0.6, r[1] + 0.6, r[2] - 0.6, r[3] - 0.6]);
            d.style.opacity = 0; P.push({ d: d, k: i * 4 + j, i: i });
          }
          await h.all(P.map(function (o) {
            return h.wait(o.i * 260 + (o.k % 4) * 70).then(function () {
              return h.tween(380, function (e, t) {
                o.d.style.opacity = Math.min(1, t * 2.5); o.d.style.transform = 'scale(' + Anim.lerp(0.4, 1, e) + ')';
              }, Anim.ease.back);
            });
          }));
          setImg('g3');
        } else if (a === 'g3' && b === 'g4') {
          setImg('g3');
          const G = PLAN0.map(function (j, i) { const g = green(i, j); g.style.opacity = 0; return g; });
          await h.all(G.map(function (g, i) {
            return h.wait(150 + i * 280).then(function () {
              return h.tween(420, function (e, t) {
                g.style.opacity = Math.min(1, t * 3); g.style.transform = 'scale(' + Anim.lerp(0.2, 1, e) + ')';
              }, Anim.ease.back);
            });
          }));
          setImg('g4');
        }
        clear();
        snap(b);
      }
    };
  });

  // ---------- antigo frame 44 (sem uso desde 2026-12-05): as respostas entram como um carimbo ----------
  Anim.define('respostas', function (host) {
    const frame = host.closest('section');
    function reds(step) {
      return Array.prototype.filter.call(frame.querySelectorAll('.fc li[data-on] .c-brickred'), function (s) {
        return s.closest('li[data-on]').dataset.on === step + '-';
      });
    }
    const touched = [];
    function clear() { touched.forEach(function (s) { s.style.display = ''; s.style.transform = ''; s.style.opacity = ''; }); touched.length = 0; }
    return {
      snap: clear,
      play: async function (a, b, h) {
        const L = reds(+b); if (!L.length) return;
        L.forEach(function (s) { s.style.display = 'inline-block'; s.style.transformOrigin = '30% 60%'; s.style.opacity = 0; touched.push(s); });
        await h.tween(480, function (e, t) {
          L.forEach(function (s) {
            s.style.opacity = Math.min(1, t * 3);
            s.style.transform = 'scale(' + Anim.lerp(2.4, 1, e) + ') rotate(' + Anim.lerp(-8, 0, e) + 'deg)';
          });
        }, Anim.ease.back);
        clear();
      }
    };
  });
})();
