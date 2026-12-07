/* Aula 1.0 (PO I) — "Por que linear?" (frame 57).
 *
 * data-anim="linear" (estados 1…5 = passos do frame; host vazio no fim do .fc, ligado pelo ajustes_aula10.py, item 13)
 *   - Ao avançar (passos 2–5): a linha nova da chave entra deslizando da esquerda, o rótulo aparece em seguida e,
 *     nas linhas não lineares, o termo vermelho (x₁², x₁x₂) pulsa.
 *   - SEM passo novo: clicar numa linha já visível abre, no lugar do bloco "Linearidade", o teste de
 *     proporcionalidade: todas as variáveis multiplicadas por k (controle deslizante), gráfico de f(k·x)/f(x) × k
 *     (as lineares ficam na diagonal, as não lineares se curvam) e tabela f(k·x) × k·f(x) com ✓/✗.
 *     Fechar (×), clicar de novo na mesma linha, mudar de passo/frame ou imprimir volta ao slide do PDF.
 *
 * As linhas são lidas do DOM do KaTeX: no array, cada coluna (.mtable > .col-align-l) tem um .vlist com um filho
 * por linha. As folhas só têm a visibilidade alterada (a cor do KaTeX fica inline nas folhas e não é tocada).
 */
(function () {
  'use strict';
  const BLUE = '#0061a5', RED = '#b6321d', PT = 453.543;
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  const NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  // as 4 linhas, com todas as variáveis = k (partindo de x = (1, …, 1))
  const ROWS = [
    { f: function (k) { return 24 * k; }, lin: true,
      msg: 'Linear: cada variável aparece só multiplicada por uma constante; multiplicar as variáveis por <i>k</i> multiplica o valor por <i>k</i>.' },
    { f: function (k) { return 2 * k * k + 16 * k; }, lin: false,
      msg: 'Não linear: o termo 2<i>x</i><sub>1</sub><sup>2</sup> cresce com <i>k</i><sup>2</sup>; dobrar as variáveis não dobra o valor.' },
    { f: function (k) { return k + k * k; }, lin: false,
      msg: 'Não linear: o produto <i>x</i><sub>1</sub><i>x</i><sub>2</sub> cresce com <i>k</i><sup>2</sup>; dobrar as variáveis não dobra o valor.' },
    { f: function (k) { return 5 * k; }, lin: true,
      msg: 'Linear: uma soma de variáveis (todos os coeficientes iguais a 1) é multiplicada por <i>k</i>.' }
  ];
  const KMAX = 2.5, YMAX = 4.5;

  const css = `
  .anim.lin-host { position: absolute; left: 0; top: 0; width: 0; height: 0; }
  .lin-gh { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; z-index: 5; }
  .lin-gh > div { position: absolute; left: 0; top: 0; width: 0; height: 0; will-change: transform, opacity; }
  .lin-gh > div > div { position: absolute; white-space: nowrap; line-height: normal; }
  .lin-hit { position: absolute; cursor: pointer; border-radius: 2pt; z-index: 4; }
  .lin-hit:hover, .lin-hit.on { background: rgba(0,97,165,.08); }
  .lin-pan { position: absolute; z-index: 6; background: #fff; box-shadow: inset 0 0 0 0.8pt #b7cde0; border-radius: 3pt;
    font: 400 8pt/1.25 "LM Sans", sans-serif; color: #000; display: flex; gap: 8pt; padding: 5pt 8pt 5pt 4pt; box-sizing: border-box; }
  .lin-pan svg { flex: none; overflow: visible; }
  .lin-pan svg text { font-family: "LM Sans", sans-serif; }
  .lin-pan .lp-r { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .lin-pan .lp-t { color: ${BLUE}; font-size: 8pt; margin-bottom: 1pt; padding-right: 8pt; white-space: nowrap; }
  .lin-pan .lp-k { display: flex; align-items: center; gap: 6pt; margin-bottom: 1pt; }
  .lin-pan .lp-k b { font-size: 10pt; color: ${BLUE}; min-width: 44pt; font-variant-numeric: tabular-nums; }
  .lin-pan .lp-k input { flex: 1; accent-color: ${BLUE}; height: 9pt; margin: 0; }
  .lin-pan table { border-collapse: collapse; font-variant-numeric: tabular-nums; font-size: 7.6pt; }
  .lin-pan th { font-weight: 400; color: #555; text-align: right; padding: 0 5pt 0.3pt; border-bottom: 0.5pt solid #ccc; line-height: 1.15; }
  .lin-pan td { text-align: right; padding: 0 5pt; line-height: 1.2; }
  .lin-pan th:first-child, .lin-pan td:first-child { text-align: left; padding-left: 2pt; }
  .lin-pan tr.sel td { background: #eef4f9; font-weight: 700; }
  .lin-pan td.ok { color: #1a7f37; } .lin-pan td.no { color: ${RED}; }
  .lin-pan .lp-b { display: flex; gap: 8pt; align-items: flex-start; }
  .lin-pan .lp-m { flex: 1; font-size: 7.6pt; line-height: 1.3; padding-top: 1pt; }
  .lin-pan .lp-x { position: absolute; right: 3pt; top: 1pt; border: 0; background: none; color: #777; font: 400 11pt "LM Sans", sans-serif;
    cursor: pointer; padding: 0 2pt; line-height: 1; }
  .lin-pan .lp-x:hover { color: ${BLUE}; }
  @media print { .lin-gh, .lin-hit, .lin-pan { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const txt = function (e) { return e.textContent.replace(/\s+/g, ''); };
  function leaves(root) {
    const L = [];
    root.querySelectorAll('span').forEach(function (s) { if (!s.children.length && txt(s)) L.push(s); });
    return L;
  }
  function union(els) {
    let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    els.forEach(function (e) { const q = e.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); });
    return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
  }
  const isRed = function (e) { return getComputedStyle(e).color.replace(/\s/g, '') === 'rgb(182,50,29)'; };
  const isBlack = function (e) { return /^rgb\(0,0,0\)$/.test(getComputedStyle(e).color.replace(/\s/g, '')); };

  Anim.define('linear', function (host) {
    const frame = host.closest('section');
    host.classList.add('lin-host');
    const kp = function () { return frame.getBoundingClientRect().width / PT; };
    function box(els) {
      const k = kp(), fr = frame.getBoundingClientRect(), u = union(els);
      return { l: (u.left - fr.left) / k, t: (u.top - fr.top) / k, w: u.width / k, h: u.height / k, cy: (u.top + u.height / 2 - fr.top) / k };
    }
    // fórmula visível (há uma alternativa data-only por passo) e as linhas dela: [{math, lab}]
    function curEq() {
      return Array.prototype.filter.call(frame.querySelectorAll('.eq'), function (e) { return e.getClientRects().length; })[0];
    }
    function rowsOf(eq) {
      if (!eq) return [];
      const cols = Array.prototype.map.call(eq.querySelectorAll('.mtable > .col-align-l'), function (c) {
        const v = c.querySelector('.vlist'); return v ? Array.prototype.slice.call(v.children) : [];
      });
      if (cols.length < 2) return [];
      return cols[0].map(function (c, r) {
        const mc = c.lastElementChild, lc = cols[1][r] ? cols[1][r].lastElementChild : null;
        const math = leaves(mc), lab = lc ? leaves(lc) : [];
        return { mc: mc, lc: lc, math: math, lab: lab, red: math.filter(isRed), word: lab.filter(function (e) { return !isBlack(e); }) };
      });
    }

    // ---------- fantasmas (cópias das folhas, numa camada do frame, em pt) ----------
    let layer = null; const hidden = new Set();
    function hide(els) { els.forEach(function (e) { e.style.visibility = 'hidden'; hidden.add(e); }); }
    function show(els) { els.forEach(function (e) { e.style.visibility = ''; hidden.delete(e); }); }
    // fantasma = clone da célula do KaTeX (mantém acentos, índices e limites exatamente no lugar); só as folhas
    // de keep ficam visíveis no clone. Origem da transformação: borda esquerda (ou centro) das folhas mantidas.
    function group(cell, keep, center) {
      if (!layer) layer = el('div', 'lin-gh', frame);
      const c = el('div', '', layer), k = kp();
      const w = el('span', 'katex', c); w.style.position = 'absolute'; w.style.whiteSpace = 'nowrap';
      w.style.fontSize = getComputedStyle(cell.closest('.katex')).fontSize;
      const cl = cell.cloneNode(true); w.appendChild(cl);
      const L0 = leaves(cell), L1 = leaves(cl);
      L1.forEach(function (e, i) { e.style.visibility = keep.indexOf(L0[i]) >= 0 ? 'visible' : 'hidden'; });
      const r = cell.getBoundingClientRect(), q = cl.getBoundingClientRect();
      w.style.left = ((r.left - q.left) / k) + 'pt'; w.style.top = ((r.top - q.top) / k) + 'pt';
      const b = box(keep);
      c.style.transformOrigin = (center ? b.l + b.w / 2 : b.l) + 'pt ' + b.cy + 'pt';
      return c;
    }
    function clearGhosts() {
      if (layer) { layer.remove(); layer = null; }
      hidden.forEach(function (e) { e.style.visibility = ''; }); hidden.clear();
    }
    // entra deslizando da esquerda (left) ou crescendo (pop)
    function reveal(h, cell, els, kind, ms) {
      if (!els.length) return Promise.resolve();
      const g = group(cell, els, kind === 'pop'); g.style.opacity = 0;
      return h.tween(ms, function (e, t) {
        g.style.opacity = Math.min(1, t * 2.5);
        g.style.transform = kind === 'pop' ? 'scale(' + Anim.lerp(0.4, 1, e) + ')' : 'translateX(' + Anim.lerp(-14, 0, e) + 'pt)';
      }, kind === 'pop' ? Anim.ease.back : Anim.ease.out).then(function () { g.remove(); show(els); });
    }
    // o termo não linear pulsa duas vezes
    function pulse(h, cell, els) {
      if (!els.length) return Promise.resolve();
      const g = group(cell, els, true); hide(els);
      return h.tween(1100, function (e, t) {
        const s = Math.sin(Math.PI * ((t * 2) % 1));
        g.style.transform = 'scale(' + (1 + 0.45 * s) + ')';
      }, Anim.ease.linear).then(function () { g.remove(); show(els); });
    }

    async function enterRow(h, r) {
      const R = rowsOf(curEq())[r]; if (!R) return;
      const word = R.word, rest = R.lab.filter(function (e) { return word.indexOf(e) < 0; });
      hide(R.math.concat(R.lab));
      await h.wait(120);
      await reveal(h, R.mc, R.math, 'left', 520);
      if (R.red.length) { await h.wait(120); await pulse(h, R.mc, R.red); }
      await h.wait(120);
      await reveal(h, R.lc, rest, 'left', 380);
      await reveal(h, R.lc, word, 'pop', 480);
      if (!R.lin && R.red.length) await h.wait(80);
    }

    // ---------- áreas clicáveis sobre as linhas visíveis ----------
    let hits = [], step = 1;
    function placeHits() {
      hits.forEach(function (x) { x.remove(); }); hits = [];
      if (!frame.classList.contains('active') && !frame.getClientRects().length) return;
      const rows = rowsOf(curEq());
      for (let r = 0; r < Math.min(step - 1, rows.length); r++) {
        const els = rows[r].math.concat(rows[r].lab); if (!els.length) continue;
        const b = box(els);
        const d = el('div', 'lin-hit', frame); d.setAttribute('data-interactive', '');
        d.style.left = (b.l - 3) + 'pt'; d.style.top = (b.t - 1) + 'pt';
        d.style.width = (b.w + 6) + 'pt'; d.style.height = (b.h + 2) + 'pt';
        d.title = 'Testar a proporcionalidade';
        d.addEventListener('click', function (e) { e.stopPropagation(); pick(r); });
        hits.push(d);
      }
      hits.forEach(function (d, i) { d.classList.toggle('on', open && i === sel); });
    }
    function later() { setTimeout(placeHits, 0); }
    frame.addEventListener('enter', function (e) { step = (e.detail && e.detail.step) || 1; later(); });
    frame.addEventListener('step', function (e) { step = (e.detail && e.detail.step) || 1; later(); });
    frame.addEventListener('leave', function () { closePanel(); hits.forEach(function (x) { x.remove(); }); hits = []; });
    window.addEventListener('resize', function () { if (hits.length) later(); });

    // ---------- painel do teste de proporcionalidade ----------
    let pan = null, open = false, sel = 0, k = 1, gen = 0, og = 0, svgEl, curves = [], dots = [], tags = [], mark, kLab, kIn, tbody, msg;
    const G = { x0: 20, x1: 142, y0: 82, y1: 12 };      // área do gráfico (pt)
    const gx = function (kk) { return G.x0 + (G.x1 - G.x0) * kk / KMAX; };
    const gy = function (v) { return G.y0 - (G.y0 - G.y1) * Math.min(v, YMAX + 0.3) / YMAX; };
    const fmt = function (v) { return v.toFixed(2); };
    function build() {
      pan = el('div', 'lin-pan', frame); pan.setAttribute('data-interactive', '');
      const W = 156, H = 96;
      svgEl = sv('svg', { width: W + 'pt', height: H + 'pt', viewBox: '0 0 ' + W + ' ' + H }, pan);
      // grade e eixos
      [1, 2].forEach(function (t) { sv('line', { x1: gx(t), x2: gx(t), y1: G.y0, y2: G.y1, stroke: '#e3e9ef', 'stroke-width': 0.5 }, svgEl); });
      [1, 2, 3, 4].forEach(function (t) { sv('line', { x1: G.x0, x2: G.x1, y1: gy(t), y2: gy(t), stroke: '#e3e9ef', 'stroke-width': 0.5 }, svgEl); });
      sv('line', { x1: G.x0, x2: G.x1 + 4, y1: G.y0, y2: G.y0, stroke: '#000', 'stroke-width': 0.6 }, svgEl);
      sv('line', { x1: G.x0, x2: G.x0, y1: G.y0, y2: G.y1 - 4, stroke: '#000', 'stroke-width': 0.6 }, svgEl);
      [0, 1, 2].forEach(function (t) { const e = sv('text', { x: gx(t), y: G.y0 + 7.5, 'font-size': 6.5, 'text-anchor': 'middle' }, svgEl); e.textContent = t; });
      [1, 2, 3, 4].forEach(function (t) { const e = sv('text', { x: G.x0 - 3, y: gy(t) + 2.2, 'font-size': 6.5, 'text-anchor': 'end' }, svgEl); e.textContent = t; });
      let e = sv('text', { x: G.x1 + 6, y: G.y0 + 2.5, 'font-size': 8, 'font-style': 'italic' }, svgEl); e.textContent = 'k';
      e = sv('text', { x: G.x0 - 2, y: G.y1 - 6, 'font-size': 6.8 }, svgEl);
      e.innerHTML = 'f(<tspan font-style="italic">k</tspan>·x) ÷ f(x)';
      mark = sv('line', { y1: G.y0, y2: G.y1 - 2, stroke: '#9aa', 'stroke-width': 0.6, 'stroke-dasharray': '2 1.5' }, svgEl);
      curves = ROWS.map(function (R, i) {
        let d = '';
        for (let s = 0; s <= 80; s++) { const kk = KMAX * s / 80; d += (s ? 'L' : 'M') + gx(kk).toFixed(2) + ' ' + gy(R.f(kk) / R.f(1)).toFixed(2); }
        return sv('path', { d: d, fill: 'none', stroke: R.lin ? BLUE : RED, 'stroke-width': 1, 'stroke-dasharray': i === 3 ? '3 2' : 'none' }, svgEl);
      });
      // rótulos no fim das curvas: as duas lineares coincidem (diagonal)
      const TAG = [['1ª e 4ª', KMAX, KMAX], ['2ª', KMAX, ROWS[1].f(KMAX) / ROWS[1].f(1)], ['3ª', 2.25, YMAX]];
      tags = TAG.map(function (t) {
        const x = sv('text', { x: gx(t[1]) + 2, y: gy(t[2]) + 2.2, 'font-size': 6.5 }, svgEl); x.textContent = t[0]; return x;
      });
      dots = ROWS.map(function (R) { return sv('circle', { r: 1.6, fill: R.lin ? BLUE : RED, stroke: '#fff', 'stroke-width': 0.5 }, svgEl); });

      const right = el('div', 'lp-r', pan);
      el('div', 'lp-t', right).innerHTML = '<b>Todas</b> as variáveis multiplicadas por <i>k</i>, a partir de <i>x</i> = (1, …, 1)';
      const kr = el('div', 'lp-k', right);
      kLab = el('b', '', kr);
      kIn = el('input', '', kr); kIn.type = 'range'; kIn.min = 0; kIn.max = KMAX; kIn.step = 0.05;
      kIn.addEventListener('input', function () { gen++; setK(+kIn.value); });
      kIn.addEventListener('change', function () { kIn.blur(); });
      kIn.addEventListener('pointerup', function () { kIn.blur(); });
      const bot = el('div', 'lp-b', right), tb = el('table', '', bot);
      el('thead', '', tb).innerHTML = '<tr><th>linha</th><th>f(<i>k</i>·x)</th><th><i>k</i>·f(x)</th><th></th></tr>';
      tbody = el('tbody', '', tb);
      msg = el('div', 'lp-m', bot);
      const x = el('button', 'lp-x', pan); x.textContent = '×'; x.title = 'Fechar';
      x.addEventListener('click', function () { closePanel(); });
    }
    function visRows() { return Math.min(step - 1, 4); }
    function setK(v) {
      k = v; kIn.value = v; kLab.innerHTML = '<i>k</i> = ' + fmt(v);
      mark.setAttribute('x1', gx(v)); mark.setAttribute('x2', gx(v));
      const n = visRows();
      ROWS.forEach(function (R, i) {
        const on = i < n;
        curves[i].style.display = dots[i].style.display = on ? '' : 'none';
        curves[i].setAttribute('stroke-width', i === sel ? 1.7 : 0.9);
        dots[i].setAttribute('cx', gx(v)); dots[i].setAttribute('cy', gy(R.f(v) / R.f(1)));
      });
      tags[0].textContent = n >= 4 ? '1ª e 4ª' : '1ª';
      tags[1].style.display = n >= 2 ? '' : 'none'; tags[2].style.display = n >= 3 ? '' : 'none';
      let html = '';
      for (let i = 0; i < n; i++) {
        const R = ROWS[i], a = R.f(v), b = v * R.f(1), ok = Math.abs(a - b) < 1e-9;
        html += '<tr' + (i === sel ? ' class="sel"' : '') + '><td>' + (i + 1) + 'ª</td><td>' + fmt(a) +
          '</td><td>' + fmt(b) + '</td><td class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✗') + '</td></tr>';
      }
      tbody.innerHTML = html;
    }
    function pick(r) {
      if (open && r === sel) { closePanel(); return; }
      sel = r;
      const block = frame.querySelector('.fc > .block');
      if (!open) {
        if (!pan) build();
        const eq = curEq(), eb = eq ? box(leaves(eq)) : null;
        const bb = block ? box([block]) : { l: 26, w: 412 };
        const top = 27, bottom = eb ? eb.t - 3 : 132;
        pan.style.left = bb.l + 'pt'; pan.style.width = bb.w + 'pt';
        pan.style.top = top + 'pt'; pan.style.height = Math.max(96, bottom - top) + 'pt';
        pan.style.display = 'flex'; open = true;
        msg.innerHTML = ROWS[r].msg;
        setK(1);
        // abre: o bloco some, o painel aparece e k vai de 1 a 2 ("dobrar as variáveis")
        const g = ++gen, o = ++og, t0 = performance.now();
        pan.style.opacity = 0;
        (function fadeIn(now) {
          if (o !== og) return;
          const t = Math.min(1, (now - t0) / 260);
          pan.style.opacity = t; if (block) block.style.opacity = 1 - t;
          if (t < 1) requestAnimationFrame(fadeIn);
          else { if (block) block.style.visibility = 'hidden'; animK(g, 2, 900, 250); }
        })(t0);
      } else {
        msg.innerHTML = ROWS[r].msg; setK(k);
        if (Math.abs(k - 1) < 1e-9 || k === 0) animK(++gen, 2, 700, 0);
      }
      hits.forEach(function (d, i) { d.classList.toggle('on', i === sel); });
    }
    function animK(g, to, ms, delay) {
      const from = k;
      setTimeout(function () {
        if (g !== gen || !open) return;
        const t0 = performance.now();
        (function f(now) {
          if (g !== gen || !open) return;
          const t = Math.min(1, (now - t0) / ms);
          setK(Math.round(Anim.lerp(from, to, Anim.ease.inOut(t)) * 100) / 100);
          if (t < 1) requestAnimationFrame(f);
        })(t0);
      }, delay);
    }
    function closePanel() {
      gen++; og++; open = false;
      if (pan) pan.style.display = 'none';
      const block = frame.querySelector('.fc > .block');
      if (block) { block.style.opacity = ''; block.style.visibility = ''; }
      hits.forEach(function (d) { d.classList.remove('on'); });
    }
    window.addEventListener('beforeprint', closePanel);

    return {
      snap: function () { clearGhosts(); closePanel(); },
      play: async function (a, b, h) {
        const na = +a, nb = +b;
        if (nb === na + 1 && nb >= 2) await enterRow(h, nb - 2);
      }
    };
  });
})();
