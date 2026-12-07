/* PO I — aula 1.0: problema da dieta. Numeração de 2026-12-05 (77 frames): tabela em cima nos frames 18–21,
 * tabela embaixo (\tabDietaBaixo) nos 51, 53, 56, 57 e 59; fórmulas que se montam nos 54, 55 e 60.
 * (as fórmulas que se montam — dietasol, dietaconta, dietamodelo — estão no fim do arquivo)
 *
 * As tabelas são as do .tex (LaTeX + ícones em TikZ), compiladas à parte pelo tikz2svg.py: img/tikz/dieta-N.svg
 * (em cima, \tabDieta{N}{1.3cm}) e img/tikz/dietab-N.svg (embaixo, \footnotesize). Geometria (grade e números) medida
 * nos PDFs de ferramentas/tikz/ (TAB, abaixo). data-tab="baixo" escolhe a tabela de baixo.
 *
 * dieta  (span.anim em volta da <img>; estados vazio, d1…d5, d5r)
 *   - montagem da tabela: a figura do estado novo surge por pedaços (células recortadas do próprio SVG da figura,
 *     por cima da figura anterior); no fim a <img> passa a mostrar a figura nova -> estado final = PDF.
 *       vazio→d1 (16): os 4 alimentos brotam;  d1→d2 (17): rótulos Proteína/Gordura entram e os valores brotam
 *       coluna a coluna;  d2→d3 (18): linha R$/kg;  d3→d4 (19): coluna Demanda;  d4→d5 (49): rótulos x1…x4 caem.
 *   - d5→d5r (data-fly="rel" no 52, "res" no 53, "obj" no 55): no passo em que a fórmula aparece, cada coeficiente
 *     sai da célula da tabela e voa até o lugar dele na fórmula (KaTeX); o coeficiente 1 implícito de x4 voa até o
 *     x4 e some nele; no 53, "≥ 60" e "≥ 30" saem da coluna Demanda; no 55, "5.50" vira "5.5" no caminho.
 * dietacalc (frame 60, SEM passo novo): clicar no modelo (caixa azul, passos 2 e 3) abre a calculadora no lugar do
 *   conteúdo — controles x1…x4 (kg), proteína e gordura contra os mínimos, custo Z, factibilidade, melhor dieta
 *   factível encontrada e o botão "Mostrar o ótimo" (8.38, 0, 0, 1.32; Z = 79.19); o × (ou clicar fora do painel)
 *   fecha. Ao entrar no frame ela começa fechada.
 */
(function () {
  'use strict';
  // W0: largura natural da figura (pt); X: colunas (rótulo, 4 alimentos, demanda); Y: linhas (alimentos, proteína,
  // gordura, custo); FS: corpo dos números; LX/LY/LFS: rótulos x1…x4 (início do x, linha de base, corpo);
  // N: números de cada linha [x do início, texto] e a linha de base deles (voos tabela -> fórmula)
  const TAB = {
    cima: { W0: 360.43, X: [0.2, 81.56, 136.85, 192.14, 247.44, 302.73, 360.23], Y: [0.2, 63.6, 80.54, 97.48, 114.41],
      SRC: { d1: 'img/tikz/dieta-1.svg', d2: 'img/tikz/dieta-2.svg', d3: 'img/tikz/dieta-3.svg', d4: 'img/tikz/dieta-4.svg' },
      FS: 10.91 },
    baixo: { W0: 274.07, X: [0.2, 71.2, 109.17, 147.14, 185.11, 223.08, 273.88], Y: [0.2, 44.23, 57.93, 71.63, 85.32],
      SRC: { d4: 'img/tikz/dietab-4.svg', d5: 'img/tikz/dietab-5.svg', d5r: 'img/tikz/dietab-5.svg' },
      FS: 8.97, LX: [85.49, 123.46, 161.43, 199.4], LY: 11.74, LFS: 8.97,
      prot: { y: 55.36, x: [87.88, 123.54, 163.82, 201.79], rel: 239.0 },
      gord: { y: 69.06, x: [87.88, 125.85, 163.82, 199.48], rel: 239.0 },
      cost: { y: 82.75, x: [81.99, 117.66, 155.63, 193.6] } }
  };
  const BLUE = '#0061a5';
  const PT = 453.543;

  function cell(T, c, r) { return [T.X[c], T.Y[r], T.X[c + 1], T.Y[r + 1]]; }
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }

  // ---- estilos (componente autocontido) ----
  const css = `
  .anim.dieta { display: block; position: relative; flex: none; line-height: 0; }
  .anim.dieta > img { display: block; }
  .dieta-pc { position: absolute; overflow: hidden; background: #fff; will-change: transform, opacity; }
  .dieta-pc > img { position: absolute; display: block; max-width: none; }
  .dieta-hl { position: absolute; background: ${BLUE}; opacity: 0; pointer-events: none; }
  .dieta-fly { position: absolute; z-index: 30; pointer-events: none; }
  .dieta-fly > span { position: absolute; left: 0; top: 0; white-space: nowrap; font-family: KaTeX_Main, serif; line-height: 1;
    transform-origin: 50% 50%; color: ${BLUE}; }
  .dc-host { position: absolute; inset: 0; display: none; }
  .frame.calc-on .fc > :not(.dc-host) { visibility: hidden !important; }
  .dc { position: absolute; inset: 2pt 0 0 0; display: flex; gap: 14pt; font: 400 9.96pt/1.25 "LM Sans", sans-serif; color: #000; }
  .dc-left { width: 178pt; display: flex; flex-direction: column; justify-content: center; gap: 4pt; }
  .dc-row { display: flex; align-items: center; gap: 6pt; height: 40pt; }
  .dc-ico { position: relative; width: 31pt; height: 33pt; overflow: hidden; flex: none; border: 0.5pt solid #000; background: #fff; }
  .dc-ico > img { position: absolute; display: block; max-width: none; }
  .dc-lab { width: 16pt; font-family: KaTeX_Math; font-style: italic; font-size: 12pt; }
  .dc-lab sub { font-family: KaTeX_Main; font-style: normal; font-size: 8pt; }
  .dc-row input[type=range] { width: 82pt; accent-color: ${BLUE}; cursor: pointer; margin: 0; }
  .dc-val { width: 36pt; text-align: right; font-variant-numeric: tabular-nums; }
  .dc-right { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 7pt; }
  .dc-meas .dc-t { display: flex; justify-content: space-between; margin-bottom: 2pt; }
  .dc-meas .dc-t b { font-variant-numeric: tabular-nums; }
  .dc-track { position: relative; height: 8pt; background: #e6eff6; border-radius: 1.5pt; overflow: visible; }
  .dc-fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 1.5pt; background: #b6321d; transition: width .18s, background-color .25s; }
  .dc-fill.ok { background: #1a7f37; }
  .dc-min { position: absolute; top: -2.5pt; bottom: -2.5pt; width: 0.9pt; background: #000; }
  .dc-min::after { content: attr(data-l); position: absolute; top: 9.5pt; left: -10pt; width: 20pt; text-align: center; font-size: 6.5pt; color: #444; }
  .dc-cost { font-size: 11.5pt; margin-top: 6pt; }
  .dc-cost b { color: ${BLUE}; font-variant-numeric: tabular-nums; }
  .dc-status { font-weight: 700; min-height: 13pt; }
  .dc-status.ok { color: #1a7f37; } .dc-status.bad { color: #b6321d; }
  .dc-best { font-size: 8.97pt; color: #333; }
  .dc-best b { font-variant-numeric: tabular-nums; }
  .dc-opt { font-size: 8.97pt; color: ${BLUE}; min-height: 11pt; }
  .dc-btns { display: flex; gap: 6pt; }
  .dc-btns button { font: 400 8.5pt "LM Sans", sans-serif; color: ${BLUE}; background: #fff; border: 0.6pt solid #b7cde0;
    border-radius: 2pt; padding: 1.5pt 6pt; cursor: pointer; }
  .dc-btns button:hover { background: #eef4f9; }
  .dc-close { position: absolute; right: 2pt; top: 0; font: 400 13pt/1 "LM Sans", sans-serif; color: #555; background: none;
    border: none; cursor: pointer; padding: 0 3pt; }
  .dc-close:hover { color: ${BLUE}; }
  @media print { .dc-host { display: none !important; } .frame.calc-on .fc > * { visibility: visible !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- montagem da tabela ----------
  // pedaços de cada transição: [retângulo na figura, atraso (ms), tipo]
  function plan(T, a, b) {
    const P = [], pad = 0.9;
    const R = function (r) { return [r[0] - pad, r[1] - pad, r[2] + pad, r[3] + pad]; };
    if (a === 'vazio' && b === 'd1') {
      for (let c = 1; c <= 4; c++) P.push([R(cell(T, c, 0)), (c - 1) * 170, 'pop']);
    } else if (a === 'd1' && b === 'd2') {
      P.push([R(cell(T, 0, 1)), 0, 'left']); P.push([R(cell(T, 0, 2)), 120, 'left']);
      for (let c = 1; c <= 4; c++) { P.push([R(cell(T, c, 1)), 380 + (c - 1) * 190, 'pop']); P.push([R(cell(T, c, 2)), 470 + (c - 1) * 190, 'pop']); }
    } else if (a === 'd2' && b === 'd3') {
      P.push([R(cell(T, 0, 3)), 0, 'left']);
      for (let c = 1; c <= 4; c++) P.push([R(cell(T, c, 3)), 300 + (c - 1) * 170, 'pop']);
    } else if (a === 'd3' && b === 'd4') {
      P.push([R(cell(T, 5, 0)), 0, 'down']);
      P.push([R(cell(T, 5, 1)), 330, 'pop']); P.push([R(cell(T, 5, 2)), 480, 'pop']);
    } else if (a === 'd4' && b === 'd5') {
    }
    return P;
  }
  // linha/coluna que pisca depois de entrar
  function flash(T, a, b) {
    const X = T.X, Y = T.Y;
    if (a === 'd2' && b === 'd3') return [[X[0], Y[3], X[5], Y[4]]];
    if (a === 'd3' && b === 'd4') return [[X[5], Y[0], X[6], Y[3]]];
    if (a === 'd1' && b === 'd2') return [[X[0], Y[1], X[5], Y[3]]];
    return [];
  }

  // ---------- voos tabela -> fórmula ----------
  const FLY = {
    rel: function (T) {
      const P = T.prot, G = T.gord;
      return [
        { src: '7', x: P.x[0], y: P.y, tok: 0 }, { src: '14', x: P.x[1], y: P.y, tok: 1 },
        { src: '2', x: P.x[2], y: P.y, tok: 2 }, { src: '1', x: P.x[3], y: P.y, xvar: 3 },
        { src: '2', x: G.x[0], y: G.y, tok: 3 }, { src: '3', x: G.x[1], y: G.y, tok: 4 },
        { src: '3', x: G.x[2], y: G.y, tok: 5 }, { src: '10', x: G.x[3], y: G.y, tok: 6 }];
    },
    res: function (T) {
      const P = T.prot, G = T.gord;
      return [
        { src: '7', x: P.x[0], y: P.y, tok: 0 }, { src: '14', x: P.x[1], y: P.y, tok: 1 },
        { src: '2', x: P.x[2], y: P.y, tok: 2 }, { src: '1', x: P.x[3], y: P.y, xvar: 3 },
        { src: '≥ 60', x: P.rel, y: P.y, tok: 3, rel: true },
        { src: '2', x: G.x[0], y: G.y, tok: 4 }, { src: '3', x: G.x[1], y: G.y, tok: 5 },
        { src: '3', x: G.x[2], y: G.y, tok: 6 }, { src: '10', x: G.x[3], y: G.y, tok: 7 },
        { src: '≥ 30', x: G.rel, y: G.y, tok: 8, rel: true }];
    },
    obj: function (T) {
      const C = T.cost;
      return [
        { src: '5.50', to: '5.5', x: C.x[0], y: C.y, tok: 0 }, { src: '24.00', to: '24', x: C.x[1], y: C.y, tok: 1 },
        { src: '11.00', to: '11', x: C.x[2], y: C.y, tok: 2 }, { src: '25.00', to: '25', x: C.x[3], y: C.y, tok: 3 }];
    }
  };
  // folhas do KaTeX (fora de índices), números agrupados em tokens, as letras x e os ≥
  function katexParts(eq) {
    const leaves = [];
    eq.querySelectorAll('.katex-html span').forEach(function (s) {
      if (s.children.length || !s.textContent.trim() || s.closest('.msupsub')) return;
      leaves.push(s);
    });
    const toks = [], xs = [];
    let cur = null, lastRel = null;
    leaves.forEach(function (s, i) {
      const t = s.textContent;
      if (/^[\d.]+$/.test(t)) {
        // junta só folhas irmãs ("60" no fim de uma linha do cases e "2" no começo da outra são vizinhas na lista)
        if (cur && cur.last === i - 1 && cur.els[cur.els.length - 1].nextElementSibling === s) { cur.els.push(s); cur.last = i; }
        else { cur = { els: [s], last: i, rel: lastRel }; toks.push(cur); lastRel = null; }
      } else {
        cur = null;
        if (t === 'x') xs.push(s);
        if (t.indexOf('≥') >= 0) lastRel = s;            // o ≥ que vem logo antes do próximo número
        else if (t.trim()) lastRel = null;
      }
    });
    return { toks: toks.map(function (t) { return t.els; }), rels: toks.map(function (t) { return t.rel; }), xs: xs };
  }
  function unionRect(els) {
    let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    els.forEach(function (e) { const q = e.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); });
    return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
  }

  Anim.define('dieta', function (host) {
    const img = host.querySelector('img');
    const frame = host.closest('section');
    const flyKind = host.dataset.fly || null;
    const T = TAB[host.dataset.tab || 'cima'], W0 = T.W0, SRC = T.SRC, X = T.X, FS = T.FS;
    let layer = null, hidden = [], eqEl = null;

    function k() { return img.getBoundingClientRect().width / W0; }            // px por unidade da figura
    function kf() { return frame.getBoundingClientRect().width / PT; }        // px por pt do slide
    function clear() {
      host.querySelectorAll('.dieta-pc,.dieta-hl').forEach(function (e) { e.remove(); });
      if (layer) { layer.remove(); layer = null; }
      hidden.forEach(function (e) { e.style.visibility = ''; e.style.color = ''; e.style.transition = ''; });
      hidden = [];
      if (eqEl) { eqEl.style.opacity = ''; eqEl = null; }
    }
    function snap(s) {
      clear();
      if (s === 'vazio') { img.style.visibility = 'hidden'; return; }
      img.style.visibility = '';
      const src = SRC[s];
      if (src && img.getAttribute('src') !== src) img.setAttribute('src', src);
    }

    // pedaço recortado da figura nova, em unidades da figura (o host tem a largura da figura em pt)
    function piece(r, src) {
      const s = parseFloat(img.style.width) / W0;                              // pt por unidade
      const d = el('div', 'dieta-pc', host);
      d.style.left = (r[0] * s) + 'pt'; d.style.top = (r[1] * s) + 'pt';
      d.style.width = ((r[2] - r[0]) * s) + 'pt'; d.style.height = ((r[3] - r[1]) * s) + 'pt';
      const im = el('img', '', d); im.src = src;
      im.style.width = img.style.width; im.style.height = img.style.height;
      im.style.left = (-r[0] * s) + 'pt'; im.style.top = (-r[1] * s) + 'pt';
      d.style.opacity = 0;
      return d;
    }
    function hl(r, s) {
      const d = el('div', 'dieta-hl', host);
      d.style.left = (r[0] * s) + 'pt'; d.style.top = (r[1] * s) + 'pt';
      d.style.width = ((r[2] - r[0]) * s) + 'pt'; d.style.height = ((r[3] - r[1]) * s) + 'pt';
      return d;
    }

    // d4 -> d5: os rótulos x1…x4 caem (KaTeX, na posição e na linha de base do PDF: T.LX, T.LY, corpo T.LFS)
    async function labels(h) {
      const s = parseFloat(img.style.width) / W0, kp = kf();
      const hr = host.getBoundingClientRect();
      const L = [];
      for (let c = 1; c <= 4; c++) {
        const sp = el('span', 'dieta-pc', host);
        sp.style.background = 'transparent'; sp.style.overflow = 'visible'; sp.style.lineHeight = 'normal';
        sp.style.fontSize = (T.LFS * s) + 'pt';
        window.katex.render('x_' + c, sp, { throwOnError: false });
        const mk = el('span', '', sp); mk.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
        const x = sp.querySelector('.mathnormal') || sp;
        const xr = x.getBoundingClientRect(), mr = mk.getBoundingClientRect(), sr = sp.getBoundingClientRect();
        sp.style.left = (T.LX[c - 1] * s - (xr.left - sr.left) / kp) + 'pt';
        sp.style.top = (T.LY * s - (mr.top - sr.top) / kp) + 'pt';
        L.push(sp);
      }
      await h.all(L.map(function (sp, i) {
        return h.wait(i * 170).then(function () {
          return h.tween(560, function (e, t) {
            sp.style.opacity = Math.min(1, t * 2.5);
            sp.style.transform = 'translateY(' + Anim.lerp(-18, 0, e) + 'pt)';
            sp.style.color = Anim.mix(BLUE, '#000000', Math.max(0, (t - 0.6) / 0.4));
          }, Anim.ease.back);
        });
      }));
      img.setAttribute('src', SRC.d5);
      await h.wait(40);
      L.forEach(function (sp) { sp.remove(); });
    }

    async function build(a, b, h) {
      if (a === 'd4' && b === 'd5') { await labels(h); return; }
      const P = plan(T, a, b), src = SRC[b];
      if (!P.length) return;
      const pcs = P.map(function (p) { return { d: piece(p[0], src), at: p[1], kind: p[2] }; });
      await h.all(pcs.map(function (p) {
        return h.wait(p.at).then(function () {
          const dir = p.kind;
          return h.tween(dir === 'left' ? 420 : dir === 'drop' ? 520 : 460, function (e) {
            p.d.style.opacity = Math.min(1, e * 1.6);
            if (dir === 'pop') p.d.style.transform = 'scale(' + Anim.lerp(0.55, 1, e) + ')';
            else if (dir === 'left') p.d.style.transform = 'translateX(' + Anim.lerp(-14, 0, e) + 'pt)';
            else if (dir === 'down') p.d.style.transform = 'translateY(' + Anim.lerp(-12, 0, e) + 'pt)';
            else if (dir === 'drop') p.d.style.transform = 'translateY(' + Anim.lerp(-16, 0, e) + 'pt)';
          }, dir === 'left' ? Anim.ease.out : Anim.ease.back);
        });
      }));
      // a figura nova passa a ser a <img>; os pedaços saem
      img.setAttribute('src', src); img.style.visibility = '';
      await h.wait(30);
      host.querySelectorAll('.dieta-pc').forEach(function (e) { e.remove(); });
      const s = parseFloat(img.style.width) / W0;
      const F = flash(T, a, b).map(function (r) { return hl(r, s); });
      if (F.length) await h.tween(700, function (e, t) { F.forEach(function (d) { d.style.opacity = 0.22 * Math.sin(Math.PI * t); }); }, Anim.ease.linear);
    }

    async function fly(h) {
      const eq = frame.querySelector('.eq');
      if (!eq || !FLY[flyKind]) return;
      const parts = katexParts(eq), list = FLY[flyKind](T);
      eqEl = eq;
      const fr = frame.getBoundingClientRect(), kp = kf(), kk = k(), ir = img.getBoundingClientRect();
      layer = el('div', 'dieta-fly', frame); layer.style.left = 0; layer.style.top = 0;
      // alvos escondidos até o coeficiente chegar
      const items = list.map(function (it) {
        let tgt;
        if (it.xvar != null) tgt = [parts.xs[it.xvar]];
        else {
          tgt = parts.toks[it.tok] ? parts.toks[it.tok].slice() : null;
          if (tgt && it.rel) { const r = parts.rels[it.tok]; if (r) tgt.unshift(r); }
        }
        if (!tgt || tgt.some(function (e) { return !e; })) return null;
        if (it.xvar == null) tgt.forEach(function (e) { e.style.visibility = 'hidden'; hidden.push(e); });
        else hidden.push(tgt[0]);
        return { it: it, tgt: tgt };
      }).filter(Boolean);
      // a fórmula aparece (sem os coeficientes)
      eq.style.opacity = 0;
      await h.tween(320, function (e) { eq.style.opacity = e; });
      const fsS = FS * kk / kp;                                                // pt do número na tabela
      await h.all(items.map(function (o, i) {
        return h.wait(i * 210).then(function () {
          const it = o.it;
          const sp = el('span', '', layer); sp.textContent = it.src; sp.style.fontSize = fsS + 'pt';
          // posição inicial: linha de base do número na tabela
          const mk = el('span', '', sp); mk.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
          const r0 = sp.getBoundingClientRect(), mb = mk.getBoundingClientRect();
          const bx = ir.left + it.x * kk, by = ir.top + it.y * kk;               // origem do texto no PDF (px)
          const L0 = (bx - fr.left) / kp, T0 = (by - fr.top - (mb.top - r0.top)) / kp;
          sp.style.left = L0 + 'pt'; sp.style.top = T0 + 'pt';
          const w0 = r0.width / kp, h0 = r0.height / kp;
          const tr = unionRect(o.tgt);
          const tfs = parseFloat(getComputedStyle(o.tgt[o.tgt.length - 1]).fontSize) / kp;
          const sc = tfs / fsS;
          const cx1 = (tr.left + tr.width / 2 - fr.left) / kp, cy1 = (tr.top + tr.height / 2 - fr.top) / kp;
          const cx0 = L0 + w0 / 2, cy0 = T0 + h0 / 2;
          const arc = -Math.min(26, 8 + Math.abs(cx1 - cx0) * 0.08);
          let swapped = false;
          return h.tween(760, function (e, t) {
            const x = Anim.lerp(cx0, cx1, e) - cx0, y = Anim.lerp(cy0, cy1, e) - cy0 + arc * Math.sin(Math.PI * e);
            // cresce no meio do caminho (o número da tabela tem só ~10pt) para a turma acompanhar
            sp.style.transform = 'translate(' + x + 'pt,' + y + 'pt) scale(' + (Anim.lerp(1, sc, e) * (1 + 0.6 * Math.sin(Math.PI * e))) + ')';
            if (it.to && !swapped && t > 0.55) { sp.firstChild.textContent = it.to; swapped = true; }
            if (it.xvar != null) sp.style.opacity = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
          }).then(function () {
            sp.remove();
            o.tgt.forEach(function (e) { e.style.visibility = ''; e.style.color = BLUE; });
            return h.wait(380).then(function () {
              o.tgt.forEach(function (e) { e.style.transition = 'color .5s'; e.style.color = ''; });
            });
          });
        });
      }));
      await h.wait(500);
    }

    return {
      snap: snap,
      play: async function (a, b, h) {
        if (b === 'd5r') { snap('d5'); await fly(h); return; }
        await build(a, b, h);
      }
    };
  });

  // ---------- calculadora (frame 56, passo extra) ----------
  const PROT = [7, 14, 2, 1], GORD = [2, 3, 3, 10], COST = [5.5, 24, 11, 25];
  // ótimo exato: as duas restrições ativas, 7x1 + x4 = 60 e 2x1 + 10x4 = 30 -> x1 = 285/34, x4 = 45/34 (Z = 79.19)
  const OPT = [285 / 34, 0, 0, 45 / 34];
  const fmt = function (v, d) { return v.toFixed(d == null ? 2 : d); };

  Anim.define('dietacalc', function (host) {
    const frame = host.closest('section');
    host.classList.add('dc-host');
    const box = el('div', 'dc', host); box.setAttribute('data-interactive', '');
    const left = el('div', 'dc-left', box), right = el('div', 'dc-right', box);
    // valores exatos (o controle deslizante tem passo 0.01 e arredondaria o ótimo 8.3824 -> 8.38, que é infactível)
    const inputs = [], vals = [], xv = [1, 0, 0.5, 0];
    for (let c = 1; c <= 4; c++) {
      const row = el('div', 'dc-row', left);
      const ico = el('div', 'dc-ico', row), im = el('img', '', ico);
      // ícone recortado da tabela de cima (img/tikz/dieta-1.svg: célula do alimento c, com o nome)
      const TC = TAB.cima, s = 0.5; im.src = TC.SRC.d1; im.style.width = (TC.W0 * s) + 'pt';
      im.style.left = (-(TC.X[c] - 3.4) * s) + 'pt'; im.style.top = (-(TC.Y[0] + 2) * s) + 'pt';
      const lab = el('div', 'dc-lab', row); lab.innerHTML = 'x<sub>' + c + '</sub>';
      const inp = el('input', '', row); inp.type = 'range'; inp.min = 0; inp.max = 12; inp.step = 0.01; inp.value = 0;
      inp.addEventListener('input', function () { anim++; xv[c - 1] = +inp.value; update(); });
      inp.addEventListener('pointerup', function () { inp.blur(); });     // setas voltam a navegar nos slides
      inp.addEventListener('change', function () { inp.blur(); });
      const v = el('div', 'dc-val', row);
      inputs.push(inp); vals.push(v);
    }
    function meas(name, min, max) {
      const m = el('div', 'dc-meas', right);
      const t = el('div', 'dc-t', m); t.innerHTML = '<span>' + name + ' <span class="dc-sum"></span></span><b></b>';
      const tr = el('div', 'dc-track', m), fill = el('div', 'dc-fill', tr), mk = el('div', 'dc-min', tr);
      mk.style.left = (100 * min / max) + '%'; mk.setAttribute('data-l', 'mín. ' + min);
      return { b: t.querySelector('b'), fill: fill, min: min, max: max };
    }
    const MP = meas('Proteína', 60, 120), MG = meas('Gordura', 30, 60);
    const cost = el('div', 'dc-cost', right);
    const status = el('div', 'dc-status', right);
    const best = el('div', 'dc-best', right);
    const opt = el('div', 'dc-opt', right);
    const btns = el('div', 'dc-btns', right);
    const b0 = el('button', '', btns); b0.textContent = 'Exemplo (1, 0, 0.5, 0)';
    const b1 = el('button', '', btns); b1.textContent = 'Mostrar o ótimo';
    let bestZ = null, anim = 0;

    function x() { return xv.slice(); }
    function dot(a, v) { return a.reduce(function (s, c, i) { return s + c * v[i]; }, 0); }
    function update() {
      const v = x(), p = dot(PROT, v), g = dot(GORD, v), z = dot(COST, v);
      v.forEach(function (xi, i) { vals[i].textContent = fmt(xi) + ' kg'; });
      [[MP, p], [MG, g]].forEach(function (q) {
        const M = q[0], val = q[1];
        M.b.textContent = fmt(val, 1) + (val >= M.min - 1e-9 ? ' ≥ ' : ' < ') + M.min;
        M.fill.style.width = Math.min(100, 100 * val / M.max) + '%';
        M.fill.classList.toggle('ok', val >= M.min - 1e-9);
      });
      cost.innerHTML = 'Custo: Z = <b>R$ ' + fmt(z) + '</b>';
      const ok = p >= 60 - 1e-9 && g >= 30 - 1e-9;
      if (ok) {
        status.className = 'dc-status ok'; status.textContent = '✓ Dieta factível';
        if (bestZ == null || z < bestZ - 1e-9) bestZ = z;
      } else {
        const f = [];
        if (p < 60) f.push('proteína (' + fmt(60 - p, 1) + ')');
        if (g < 30) f.push('gordura (' + fmt(30 - g, 1) + ')');
        status.className = 'dc-status bad'; status.textContent = '✗ Falta ' + f.join(' e ');
      }
      best.innerHTML = 'Melhor dieta factível até agora: ' + (bestZ == null ? '—' : '<b>R$ ' + fmt(bestZ) + '</b>');
    }
    function setX(v, ms) {
      const a = x(), id = ++anim, t0 = performance.now();
      (function step(now) {
        if (id !== anim) return;
        const t = Math.min(1, (now - t0) / ms), e = Anim.ease.inOut(t);
        inputs.forEach(function (inp, i) { xv[i] = t < 1 ? Anim.lerp(a[i], v[i], e) : v[i]; inp.value = xv[i]; });
        update();
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    }
    b0.addEventListener('click', function () { opt.textContent = ''; setX([1, 0, 0.5, 0], 600); });
    b1.addEventListener('click', function () {
      setX(OPT, 1100);
      opt.textContent = 'Ótimo: 8.38 kg de banana + 1.32 kg de bolo, Z = R$ 79.19 (o Simplex encontra isso — próximas aulas)';
    });

    function reset() { anim++; bestZ = null; opt.textContent = ''; inputs.forEach(function (i, k) { xv[k] = [1, 0, 0.5, 0][k]; i.value = xv[k]; }); update(); }
    // abre e fecha por clique (sem passo novo): clique no modelo abre; o × ou um clique fora do painel fecha
    const xb = el('button', 'dc-close', box); xb.textContent = '×'; xb.title = 'Fechar a calculadora';
    function show(on) {
      host.style.display = on ? 'block' : 'none'; host.style.opacity = '';
      frame.classList.toggle('calc-on', on);
      if (!on) reset();
    }
    function open() {
      if (frame.classList.contains('calc-on')) return;
      show(true); reset(); host.style.opacity = 0;
      const t0 = performance.now();
      (function fade(now) { const t = Math.min(1, (now - t0) / 380); host.style.opacity = Anim.ease.out(t); if (t < 1) requestAnimationFrame(fade); })(t0);
    }
    xb.addEventListener('click', function (ev) { ev.stopPropagation(); show(false); });
    host.setAttribute('data-interactive', '');
    host.addEventListener('click', function (ev) { if (!box.contains(ev.target)) show(false); });
    const trig = frame.querySelector('.fc .tcb');
    if (trig) {
      trig.setAttribute('data-interactive', ''); trig.style.cursor = 'pointer';
      trig.title = 'Clique para abrir a calculadora da dieta';
      trig.addEventListener('click', function () { open(); });
    }
    return {
      snap: function () { show(false); },
      play: async function () { show(false); }
    };
  });

  /* ---------- fórmulas que se montam (frames 50, 51 e 56) ----------
   * As folhas do KaTeX ficam escondidas (visibility) e "fantasmas" (cópias com a mesma fonte, no mesmo lugar)
   * fazem o movimento; no fim cada folha volta a aparecer no lugar dela -> o estado final é o do PDF.
   * Linhas da fórmula: agrupadas pela altura (no alignedat o DOM do KaTeX vem por coluna, não por linha).
   *
   * dietasol    (frame 50; z -> s): as linhas x1 = 1, x2 = 0… caem uma a uma (o 1 fica em azul).
   * dietaconta  (frame 51; z, a, b):
   *   z -> a (entrada): a conta é escrita termo a termo (7·(1), + 0, + 0, + 0, = 7), nas duas linhas;
   *   a -> b (passo 3): a 1ª conta é copiada para a 2ª caixa, o termo novo do arroz 2·(0.5) entra em azul e
   *                     o resultado 7 -> 8 (2 -> 3.5) desce da 1ª caixa trocando de valor;
   * dietamodelo (frame 56; m0 -> m1, passo 2): o modelo se monta linha a linha, com o qualificador vazio, e o
   *   "minimizar" em negrito do texto voa até o lugar dele.
   */
  const css2 = `
  .dieta-host { position: absolute; width: 0; height: 0; }
  .dieta-gh { position: absolute; left: 0; top: 0; width: 0; height: 0; z-index: 31; pointer-events: none; }
  .dieta-gh > div { position: absolute; left: 0; top: 0; width: 0; height: 0; will-change: transform, opacity; }
  .dieta-gh > div > div { position: absolute; white-space: nowrap; line-height: normal; }
  @media print { .dieta-gh { display: none !important; } }
  `;
  const st2 = document.createElement('style'); st2.textContent = css2; document.head.appendChild(st2);

  const txt = function (e) { return e.textContent.replace(/\s+/g, ''); };
  const str = function (els) { return els.map(txt).join(''); };
  function eqLeaves(eq) {
    const L = [];
    eq.querySelectorAll('.katex-html span').forEach(function (s) {
      if (s.children.length || !txt(s) || s.closest('.delimsizing,.delimcenter') || /^[{}⎧⎨⎩⎪]$/.test(txt(s))) return;
      L.push(s);
    });
    return L;
  }
  function rowsOf(leaves, kp) {
    const a = leaves.map(function (s) { const r = s.getBoundingClientRect(); return { s: s, x: r.left, y: (r.top + r.bottom) / 2 }; })
      .sort(function (p, q) { return p.y - q.y; });
    const rows = []; let cur = null, py = 0;
    a.forEach(function (p) { if (!cur || p.y - py > 6 * kp) { cur = []; rows.push(cur); } cur.push(p); py = p.y; });
    return rows.map(function (r) { return r.sort(function (p, q) { return p.x - q.x; }).map(function (p) { return p.s; }); });
  }
  // "Proteína = 7·(1) + 0 + 0 + 0 = 7" -> rótulo, termos, sinais +, = final e resultado
  function terms(row) {
    let i0 = -1, iL = -1;
    row.forEach(function (s, i) { if (txt(s) === '=') { if (i0 < 0) i0 = i; iL = i; } });
    const T = [[]], seps = [];
    for (let i = i0 + 1; i < iL; i++) {
      if (txt(row[i]) === '+') { seps.push(row[i]); T.push([]); } else T[T.length - 1].push(row[i]);
    }
    return { label: row.slice(0, i0 + 1), T: T, seps: seps, eq: row[iL], res: row.slice(iL + 1) };
  }

  // fantasmas: cópias das folhas, numa camada do frame (coordenadas em pt do slide)
  function Ghosts(frame) {
    let layer = null; const touched = new Set();
    const kp = function () { return frame.getBoundingClientRect().width / PT; };
    const G = {
      kp: kp,
      box: function (els) {                                     // retângulo (pt) de um grupo de elementos
        const k = kp(), fr = frame.getBoundingClientRect(), u = unionRect(els);
        return { l: (u.left - fr.left) / k, t: (u.top - fr.top) / k, w: u.width / k, h: u.height / k,
          r: (u.right - fr.left) / k, cy: (u.top + u.height / 2 - fr.top) / k };
      },
      hide: function (els) { els.forEach(function (e) { e.style.visibility = 'hidden'; touched.add(e); }); },
      show: function (els, color) {
        els.forEach(function (e) { e.style.visibility = ''; e.style.transition = ''; e.style.color = color || ''; touched.add(e); });
      },
      // cor por tween em JS (não transição CSS: uma transição interrompida pelo estado final pode ficar presa na cor)
      fade: function (h, els, ms) { return G.tint(h, els, BLUE, '#000000', ms || 500, true); },
      tint: function (h, els, c0, c1, ms, clearEnd) {
        els.forEach(function (e) { touched.add(e); });
        return h.tween(ms || 300, function (e) { els.forEach(function (x) { x.style.color = Anim.mix(c0, c1, e); }); }, Anim.ease.linear)
          .then(function () { if (clearEnd) els.forEach(function (x) { x.style.color = ''; }); }, function () {});
      },
      // grupo de fantasmas das folhas els (texto opcional por folha), com origem da transformação à esquerda, no meio
      group: function (els, texts) {
        if (!layer) layer = el('div', 'dieta-gh', frame);
        const c = el('div', '', layer), k = kp();
        els.forEach(function (e, i) {
          const cs = getComputedStyle(e), g = el('div', '', c), sp = el('span', '', g);
          sp.textContent = texts ? texts[i] : e.textContent;
          ['fontFamily', 'fontSize', 'fontStyle', 'fontWeight'].forEach(function (p) { g.style[p] = cs[p]; });
          const r = e.getBoundingClientRect(), q = sp.getBoundingClientRect();
          g.style.left = ((r.left - q.left) / k) + 'pt'; g.style.top = ((r.top - q.top) / k) + 'pt';
        });
        const b = G.box(els);
        c.style.transformOrigin = b.l + 'pt ' + b.cy + 'pt';
        return { c: c, b: b };
      },
      clear: function () {
        if (layer) { layer.remove(); layer = null; }
        touched.forEach(function (e) { e.style.visibility = ''; e.style.color = ''; e.style.transition = ''; });
        touched.clear();
      }
    };
    return G;
  }

  // aparece no lugar: cresce (pop), cai de cima (drop) ou desliza da esquerda (left); chega azul
  function reveal(G, h, els, kind, ms, keepBlue) {
    if (!els.length) return Promise.resolve();
    const g = G.group(els); g.c.style.color = BLUE; g.c.style.opacity = 0;
    return h.tween(ms || 420, function (e, t) {
      g.c.style.opacity = Math.min(1, t * 2.5);
      if (kind === 'pop') g.c.style.transform = 'scale(' + Anim.lerp(0.5, 1, e) + ')';
      else if (kind === 'drop') g.c.style.transform = 'translateY(' + Anim.lerp(-11, 0, e) + 'pt)';
      else g.c.style.transform = 'translateX(' + Anim.lerp(-12, 0, e) + 'pt)';
    }, kind === 'left' ? Anim.ease.out : Anim.ease.back).then(function () {
      g.c.remove(); G.show(els, BLUE);
      if (!keepBlue) return h.wait(260).then(function () { return G.fade(h, els, 500); });
    });
  }
  // voa das folhas A (que continuam no lugar) até as folhas B; texts = texto do fantasma (padrão: o de A)
  function flyTo(G, h, A, B, ms, opts) {
    opts = opts || {};
    const g = G.group(A), a = g.b, b = G.box(B);
    const dx = b.l - a.l, dy = b.cy - a.cy, sc = opts.scale || 1, arc = opts.arc == null ? -10 : opts.arc;
    g.c.style.color = opts.color || '';
    let swapped = false;
    return h.tween(ms || 650, function (e, t) {
      g.c.style.transform = 'translate(' + (dx * e) + 'pt,' + (dy * e + arc * Math.sin(Math.PI * e)) + 'pt) scale(' + Anim.lerp(1, sc, e) + ')';
      if (opts.to && !swapped && t > 0.5) {               // troca de valor no meio do caminho (7 -> 8)
        swapped = true;
        const sp = g.c.querySelector('span'); sp.textContent = opts.to;
        g.c.querySelectorAll('div').forEach(function (d, i) { if (i) d.remove(); });
      }
    }).then(function () { g.c.remove(); G.show(B, opts.arrive || ''); });
  }

  Anim.define('dietasol', function (host) {
    const frame = host.closest('section'), G = Ghosts(frame);
    host.classList.add('dieta-host');
    return {
      snap: function () { G.clear(); },
      play: async function (a, b, h) {
        if (b !== 's') return;
        const eq = frame.querySelector('.eq'); if (!eq) return;
        const rows = rowsOf(eqLeaves(eq), G.kp());
        rows.forEach(function (r) { G.hide(r); });
        await h.wait(150);
        await h.all(rows.map(function (r, i) {
          return h.wait(i * 300).then(function () {
            if (i) return reveal(G, h, r, 'drop', 460);
            // x1 = 1: o 1 fica azul um pouco mais (é a única variável com valor)
            return reveal(G, h, r, 'drop', 460, true).then(function () {
              G.fade(h, r.slice(0, -1), 500); return h.wait(1300).then(function () { return G.fade(h, r.slice(-1), 600); });
            });
          });
        }));
      }
    };
  });

  Anim.define('dietaconta', function (host) {
    const frame = host.closest('section'), G = Ghosts(frame);
    host.classList.add('dieta-host');
    function parse() {
      const kp = G.kp();
      return Array.prototype.map.call(frame.querySelectorAll('.tcb .eq'), function (eq) { return rowsOf(eqLeaves(eq), kp).map(terms); });
    }
    async function write(h) {                              // z -> a: a conta escrita termo a termo
      const R = parse()[0];
      R.forEach(function (p) { G.hide(p.T.flat().concat(p.seps, [p.eq], p.res)); });
      await h.wait(200);
      await h.all(R.map(function (p, r) {
        const units = p.T.map(function (t, k) { return (k ? [p.seps[k - 1]] : []).concat(t); });
        units.push([p.eq].concat(p.res));
        return h.all(units.map(function (u, k) {
          return h.wait(r * 150 + k * 380).then(function () { return reveal(G, h, u, 'pop', 400); });
        }));
      }));
    }
    async function copy(h) {                               // a -> b: copia a 1ª conta e troca o que mudou
      const E = parse(); if (E.length < 2) return;
      const P1 = E[0], P2 = E[1];
      P2.forEach(function (p) { G.hide(p.label.concat(p.T.flat(), p.seps, [p.eq], p.res)); });
      await h.wait(200);
      const fresh = [], same = [];
      P2.forEach(function (q, r) {
        const p = P1[r]; if (!p) { fresh.push(q.label.concat(q.T.flat(), q.seps, [q.eq], q.res)); return; }
        same.push([p.label, q.label], [[p.eq], [q.eq]]);
        q.seps.forEach(function (s, k) { if (p.seps[k]) same.push([[p.seps[k]], [s]]); else fresh.push([s]); });
        q.T.forEach(function (t, k) {
          if (p.T[k] && str(p.T[k]) === str(t)) same.push([p.T[k], t]); else fresh.push(t);
        });
      });
      // 1) o que não mudou desce da 1ª caixa
      await h.all(same.map(function (m, i) { return h.wait((i % 2) * 60).then(function () { return flyTo(G, h, m[0], m[1], 700, { arc: -6 }); }); }));
      // 2) o termo novo (arroz) entra em azul
      await h.wait(150);
      await h.all(fresh.map(function (t, i) { return h.wait(i * 160).then(function () { return reveal(G, h, t, 'pop', 450, true); }); }));
      // 3) o resultado desce trocando de valor (7 -> 8, 2 -> 3.5)
      await h.wait(250);
      await h.all(P2.map(function (q, r) {
        const p = P1[r]; if (!p) return reveal(G, h, q.res, 'pop', 400, true);
        return h.wait(r * 200).then(function () {
          return flyTo(G, h, p.res, q.res, 750, { to: str(q.res), color: BLUE, arrive: BLUE, arc: -6 });
        });
      }));
      await h.wait(900);
      await h.all(P2.map(function (q) { return G.fade(h, q.T.flat().concat(q.res), 700); }));
    }
    return {
      snap: function () { G.clear(); },
      play: async function (a, b, h) {
        if (b === 'a' && a === 'z') await write(h);
        else if (b === 'b' && a === 'a') await copy(h);
      }
    };
  });

  Anim.define('dietamodelo', function (host) {
    const frame = host.closest('section'), G = Ghosts(frame);
    host.classList.add('dieta-host');
    return {
      snap: function () { G.clear(); },
      play: async function (a, b, h) {
        if (b !== 'm1' || a !== 'm0') return;
        const eq = frame.querySelector('.tcb .eq'); if (!eq) return;
        const rows = rowsOf(eqLeaves(eq), G.kp());
        const qual = rows[0].filter(function (s) { return /^min/.test(txt(s)); });   // "min" (o .tex de 2026-12-05 usa min Z)
        const src = Array.prototype.filter.call(frame.querySelectorAll('.fc > p b'), function (e) { return txt(e) === 'minimizar'; })[0];
        rows.forEach(function (r) { G.hide(r); });
        await h.wait(200);
        // 1) o modelo se monta linha a linha, sem o qualificador
        await h.all(rows.map(function (r, i) {
          const u = i ? r : r.filter(function (s) { return qual.indexOf(s) < 0; });
          return h.wait(i * 280).then(function () { return reveal(G, h, u, 'left', 480); });
        }));
        if (!qual.length) return;
        if (!src) { await reveal(G, h, qual, 'pop', 450); return; }
        // 2) "minimizar" (negrito, no texto) acende em azul e o "min" do modelo surge no lugar vazio, também em azul
        await h.wait(250);
        await G.tint(h, [src], '#000000', BLUE, 350);
        await h.wait(250);
        await reveal(G, h, qual, 'pop', 500);
        G.tint(h, qual, BLUE, '#000000', 900);
        await G.tint(h, [src], BLUE, '#000000', 900);
      }
    };
  });
})();
