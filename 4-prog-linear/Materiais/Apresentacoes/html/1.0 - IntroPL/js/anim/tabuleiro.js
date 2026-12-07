/* Aula 1.0 (PO I) — WW2 como tabuleiro de hexágonos (frames 32 e 33; usado pelo ww2.js nos estados "mapa" e "rel").
 *
 * Pedido do professor (2026-11-16): nos frames 32–33 o fim da animação NÃO precisa ser igual ao PDF. A foto vira um
 * tabuleiro de wargame genérico (hexágonos; nada do jogo War): o mosaico vem da própria foto (dados/ww2mapa.js, gerado
 * por ferramentas/ww2_mapa.py) e as caixas/círculos/triângulos da figura viram peças nos hexágonos mais próximos.
 *   32 (WW2_4 → mapa): grade sobre a foto → mosaico cinza (cor média de cada hexágono) → terrenos (mar, praia, terra,
 *      floresta) → cada forma desliza até o hexágono dela e vira peça (navio, lancha, avião, tanque, tropa, recurso).
 *   33 (mapa → rel): território inimigo, setas de fluxo com as variáveis, cartas de restrição e a carta-objetivo.
 * Depois de gerado no tamanho da foto, o tabuleiro SE EXPANDE até ocupar o slide inteiro acima do rodapé (cobre o título do
 * frame); hexágonos novos (fora da foto) surgem nas laterais. Embaixo, dentro do tabuleiro, uma barra com a legenda
 * (parâmetro × variável) e o texto do slide (o parágrafo do frame fica oculto, só para manter o layout).
 * Clique numa peça (sem passo novo): ficha (balão ao lado da peça) com os PARÂMETROS (dados, azul) e as VARIÁVEIS
 * (decisões, vermelho, "?"). A ficha e a dica não são impressas; o tabuleiro e a barra sim.
 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const W = 488.4, H = 304.4;
  const BLUE = '#0061a5', RED = '#b6321d', DARKRED = '#8b0000';
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function sv(tag, attrs, parent) { const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  const hex2 = function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); };
  const gray = function (g) { return '#' + hex2(g) + hex2(g) + hex2(g); };
  function shade(c, k) {
    const n = parseInt(c.slice(1), 16);
    return '#' + hex2((n >> 16) * (1 + k)) + hex2(((n >> 8) & 255) * (1 + k)) + hex2((n & 255) * (1 + k));
  }
  const TER = { m: '#8fb3c9', p: '#e8d7a5', t: '#b7c58b', f: '#7e9a5a' };
  const TERNOME = { m: 'mar', p: 'praia', t: 'terra', f: 'floresta' };
  // tabuleiro expandido: o slide inteiro acima do rodapé (y = 242.72), com a barra (30 pt) embaixo; o mapa (a região da
  // foto, 488.4 × 304.4 unidades) fica centrado e com a altura toda; as laterais são hexágonos "extra" (fora da foto)
  const PW = 453.543, PH = 255.118;
  const BIG = { x0: 0, x1: PW, y0: 0, y1: 242.72, bar: 30 };
  BIG.k = (BIG.y1 - BIG.bar - BIG.y0) / H;
  BIG.tx = (PW - W * BIG.k) / 2; BIG.ty = BIG.y0;
  BIG.clip = [(BIG.x0 - BIG.tx) / BIG.k, 0, (BIG.x1 - BIG.tx) / BIG.k, H];
  BIG.border = [BIG.x0 + 0.45, BIG.y0 + 0.45, BIG.x1 - 0.45, BIG.y1 - 0.45]; BIG.rx = 0;
  const lerpG = function (a, b, t) {
    const L4 = function (u, v) { return u.map(function (x, i) { return Anim.lerp(x, v[i], t); }); };
    return { k: Anim.lerp(a.k, b.k, t), tx: Anim.lerp(a.tx, b.tx, t), ty: Anim.lerp(a.ty, b.ty, t), clip: L4(a.clip, b.clip),
      border: L4(a.border, b.border), rx: Anim.lerp(a.rx, b.rx, t) };
  };

  const css = `
  .ww2-board { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; z-index: 4; }
  .ww2-board .ww2-tok { pointer-events: auto; cursor: pointer; }
  .ww2-board .ww2-tok:hover .tk-hi { stroke-opacity: .55; }
  .ww2-bar { position: absolute; z-index: 5; display: flex; align-items: center; gap: 8pt; box-sizing: border-box; padding: 0 8pt;
    background: #f4ecd4; box-shadow: inset 0 0.8pt 0 #5b5b4f; font: 400 8.6pt/1.22 "LM Sans", sans-serif; color: #000; text-align: left; }
  .ww2-bar .br-leg { flex: none; display: flex; flex-direction: column; gap: 2pt; font-size: 7pt; padding-right: 8pt; box-shadow: 0.6pt 0 0 #c8bb98; }
  .ww2-bar .lg-r { display: flex; align-items: center; gap: 3pt; }
  .ww2-bar .br-txt { flex: 1 1 0; min-width: 0; }
  .ww2-bar .br-h { flex: none; width: 64pt; color: #666; font-style: italic; font-size: 6.8pt; }
  .ww2-chip { display: inline-block; border-radius: 2pt; padding: 0.3pt 3pt; font-size: 7pt; line-height: 1.3; }
  .ww2-chip.p { background: #dbe8f3; color: ${BLUE}; box-shadow: inset 0 0 0 0.5pt #9cbad6; }
  .ww2-chip.v { background: #f7dfdb; color: ${RED}; box-shadow: inset 0 0 0 0.5pt #e0a99f; }
  .ww2-card { position: absolute; z-index: 6; text-align: left; width: 92pt; line-height: 1.25; font: 400 7.2pt/1.25 "LM Sans", sans-serif; color: #000; background: #fffdf6; border-radius: 3pt; padding: 4pt 5pt 5pt; box-sizing: border-box; display: none;
    box-shadow: 0 1pt 4pt rgba(0,0,0,.28), inset 0 0 0 0.6pt #b9ad8c; pointer-events: auto; }
  .ww2-card .cd-t { font-weight: 700; font-size: 8pt; padding-right: 10pt; }
  .ww2-card .cd-s { color: #666; font-size: 6.6pt; margin-bottom: 2pt; }
  .ww2-card .cd-h { font-size: 6.6pt; margin: 3pt 0 1pt; font-weight: 700; }
  .ww2-card .cd-h.p { color: ${BLUE}; } .ww2-card .cd-h.v { color: ${RED}; }
  .ww2-card .cd-i { margin: 0 0 1.5pt; }
  .ww2-card .cd-i .ww2-chip { margin-right: 2pt; }
  .ww2-card .cd-i .katex { font-size: 1.02em; }
  .ww2-card .cd-x { position: absolute; right: 2pt; top: 0; border: 0; background: none; color: #777; font: 400 10pt "LM Sans", sans-serif; cursor: pointer; padding: 0 2pt; }
  @media print { .ww2-card, .ww2-bar .br-h { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const K = function (tex) {
    try { return window.katex ? katex.renderToString(tex, { throwOnError: false }) : tex; } catch (e) { return tex; }
  };

  // ---------- peças (a partir das formas da figura: índice do item em dados/ww2.js) ----------
  // tipo, item, dados da ficha
  const PIECES = [
    { k: 'navio', i: 93, nome: 'N₁', cap: 300 }, { k: 'navio', i: 94, nome: 'N₂', cap: 200 }, { k: 'lancha', i: 90, cap: 40 },
    { k: 'aviao', i: 91 }, { k: 'aviao', i: 92 },
    { k: 'tanque', i: 88 }, { k: 'tanque', i: 89 }, { k: 'tanque', i: 80 }, { k: 'tanque', i: 81 }, { k: 'tanque', i: 82 },
    { k: 'tanque', i: 83 }, { k: 'tanque', i: 84 }, { k: 'tanque', i: 85 }, { k: 'tanque', i: 86 }, { k: 'tanque', i: 87 },
    { k: 'tropa', i: 97, b: 12, nome: 'T₁' }, { k: 'tropa', i: 98, b: 15 }, { k: 'tropa', i: 96, b: 10 }, { k: 'tropa', i: 95, b: 8 }
  ];
  for (let i = 99; i <= 116; i++) PIECES.push({ k: 'patrulha', i: i, b: 3 });
  PIECES.push({ k: 'ferro', i: 121, q: 50, nome: 'F₁' }, { k: 'ferro', i: 117, q: 35 }, { k: 'madeira', i: 118, q: 80 },
    { k: 'madeira', i: 122, q: 60 }, { k: 'agua', i: 119, q: 200 }, { k: 'agua', i: 120, q: 150 });
  const RES = { ferro: 1, madeira: 1, agua: 1 };

  function ficha(p) {
    const dij = ['d_{ij}', 'distância entre os hexágonos i e j'];
    switch (p.k) {
      case 'navio': return { t: 'Navio de desembarque ' + (p.nome || ''), P: [['c_i = ' + p.cap + '\\,\\text{t}', 'capacidade'], dij],
        V: [['x_{ij}', 'carga levada do hexágono i ao j (t)']] };
      case 'lancha': return { t: 'Lancha de desembarque', P: [['c_i = ' + p.cap + '\\,\\text{t}', 'capacidade'], dij],
        V: [['x_{ij}', 'carga levada do hexágono i ao j (t)']] };
      case 'aviao': return { t: 'Avião', P: [['a = 8', 'alcance (hexágonos)'], dij], V: [['x_{ij}', 'missões enviadas do hexágono i ao j']] };
      case 'tanque': return { t: 'Tanque', P: [['m_t', 'custo de movimento no terreno t (praia 2, floresta 3)'], dij],
        V: [['x_{ij}', 'tanques movidos do hexágono i ao j']] };
      case 'tropa': return { t: 'Tropa ' + (p.nome || ''), P: [['b_i = ' + p.b, 'tropas disponíveis'], dij],
        V: [['x_{ij}', 'soldados enviados do hexágono i ao j']] };
      case 'patrulha': return { t: 'Patrulha', P: [['b_i = ' + p.b, 'tropas disponíveis'], dij], V: [['x_{ij}', 'soldados enviados do hexágono i ao j']] };
      case 'ferro': return { t: 'Ferro ' + (p.nome || ''), P: [['f_r = ' + p.q + '\\,\\text{t}', 'ferro disponível no hexágono'], ['8\\,\\text{t}', 'ferro gasto por tanque']],
        V: [['y_k', 'tanques produzidos com este ferro']] };
      case 'madeira': return { t: 'Madeira', P: [['m_r = ' + p.q + '\\,\\text{t}', 'madeira disponível'], dij], V: [['z_j', 'madeira usada em pontes no hexágono j (t)']] };
      case 'agua': return { t: 'Água', P: [['w_r = ' + p.q + '\\,\\text{mil L}', 'água disponível'], dij], V: [['u_j', 'água enviada ao hexágono j (mil L)']] };
    }
    return { t: p.k, P: [], V: [] };
  }

  // ---------- ícones (centrados em 0,0; unidades da figura) ----------
  function icon(k, g, b) {
    const ink = '#3b4652';
    if (k === 'navio' || k === 'lancha') {
      const s = k === 'navio' ? 1 : 0.75;
      sv('path', { d: 'M' + (-10 * s) + ' 0L' + (10 * s) + ' 0L' + (7 * s) + ' ' + (4.5 * s) + 'L' + (-7 * s) + ' ' + (4.5 * s) + 'Z', fill: ink }, g);
      sv('rect', { x: -3.5 * s, y: -4.5 * s, width: 7 * s, height: 4.5 * s, fill: ink }, g);
      if (k === 'navio') sv('line', { x1: 1, y1: -4.5, x2: 1, y2: -8, stroke: ink, 'stroke-width': 1 }, g);
    } else if (k === 'aviao') {
      sv('path', { d: 'M0 -8L0 7M-8.5 -1L8.5 -1M-3.5 6L3.5 6', stroke: ink, 'stroke-width': 2.2, 'stroke-linecap': 'round', fill: 'none' }, g);
    } else if (k === 'tanque') {
      sv('rect', { x: -7.5, y: -0.5, width: 15, height: 5.5, rx: 2.2, fill: '#4b5320' }, g);
      sv('rect', { x: -3.8, y: -4.6, width: 7.6, height: 4.4, rx: 1.6, fill: '#4b5320' }, g);
      sv('line', { x1: 3.5, y1: -2.6, x2: 9, y2: -2.6, stroke: '#4b5320', 'stroke-width': 1.4 }, g);
      sv('line', { x1: -5.5, y1: 2.3, x2: 5.5, y2: 2.3, stroke: '#9aa271', 'stroke-width': 0.8, 'stroke-dasharray': '1.2 1' }, g);
    } else if (k === 'tropa' || k === 'patrulha') {
      const big = k === 'tropa', w = big ? 12 : 9, h = big ? 7.5 : 6, y = big ? -6.5 : -3;
      sv('rect', { x: -w / 2, y: y, width: w, height: h, fill: 'none', stroke: '#1f3a5f', 'stroke-width': 1 }, g);
      sv('path', { d: 'M' + (-w / 2) + ' ' + y + 'L' + (w / 2) + ' ' + (y + h) + 'M' + (w / 2) + ' ' + y + 'L' + (-w / 2) + ' ' + (y + h), stroke: '#1f3a5f', 'stroke-width': 0.8 }, g);
      if (big) { const t = sv('text', { x: 0, y: 7.6, 'text-anchor': 'middle', 'font-size': 7.5, 'font-weight': 700, fill: '#1f3a5f', 'font-family': 'LM Sans, sans-serif' }, g); t.textContent = b; }
    } else if (k === 'ferro') {
      sv('path', { d: 'M-7 4L7 4L5 0L-5 0Z', fill: '#7d838b', stroke: '#4b4f55', 'stroke-width': 0.6 }, g);
      sv('path', { d: 'M-4 0L4 0L2.5 -3.5L-2.5 -3.5Z', fill: '#9aa0a8', stroke: '#4b4f55', 'stroke-width': 0.6 }, g);
    } else if (k === 'madeira') {
      [[-4, 0.6], [4, 1]].forEach(function (p) {
        sv('path', { d: 'M' + p[0] + ' -7L' + (p[0] + 4.5) + ' 2L' + (p[0] - 4.5) + ' 2Z', fill: '#2f5d24' }, g);
        sv('rect', { x: p[0] - 0.8, y: 2, width: 1.6, height: 3, fill: '#5b3a1e' }, g);
      });
    } else if (k === 'agua') {
      sv('path', { d: 'M0 -7C3.5 -2.5 5.5 0.5 5.5 3A5.5 5.5 0 0 1 -5.5 3C-5.5 0.5 -3.5 -2.5 0 -7Z', fill: '#2a6fb0' }, g);
    }
  }

  Anim.ww2Board = function (host, img, D) {
    const M = (Anim.figData || {}).ww2mapa;
    if (!M) { console.warn('ww2: dados do tabuleiro ausentes'); return null; }
    const R = M.R, HX = M.hexes;
    const hexPts = function (cx, cy, r) {
      let s = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; s += (k ? ' ' : '') + (cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2); }
      return s;
    };
    const ctr = function (i) { const b = D.items[i].b; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
    // hexágono de cada peça: o mais próximo ainda livre (ordem de PIECES: navios primeiro)
    const used = new Set(), P = PIECES.map(function (p) {
      const c = ctr(p.i); let best = -1, bd = Infinity;
      HX.forEach(function (h, j) { if (used.has(j)) return; const d = (h[0] - c[0]) * (h[0] - c[0]) + (h[1] - c[1]) * (h[1] - c[1]); if (d < bd) { bd = d; best = j; } });
      used.add(best);
      return Object.assign({ h: best, x: HX[best][0], y: HX[best][1], c: c }, p);
    });
    const byNome = function (n) { return P.filter(function (p) { return p.nome === n; })[0]; };
    const nearHex = function (x, y, ok) {
      let best = -1, bd = Infinity;
      HX.forEach(function (h, j) { if (used.has(j) || (ok && !ok(h))) return; const d = (h[0] - x) * (h[0] - x) + (h[1] - y) * (h[1] - y); if (d < bd) { bd = d; best = j; } });
      return best;
    };
    // relações do frame 33 (hexágonos fixos, calculados uma vez)
    const N1 = byNome('N₁'), T1 = byNome('T₁'), F1 = byNome('F₁');
    const A1 = nearHex(330, 172, function (h) { return h[3] === 'p'; }); used.add(A1);
    const A2 = nearHex(392, 182, function (h) { return h[3] === 'p'; }); used.add(A2);
    const ENEMY = []; HX.forEach(function (h, j) { if (h[1] > 252 && h[0] > 270 && h[0] < 380 && !used.has(j)) ENEMY.push(j); });
    const closest = function (L, x, y) { return L.reduce(function (a, j) { return Math.hypot(HX[j][0] - x, HX[j][1] - y) < Math.hypot(HX[a][0] - x, HX[a][1] - y) ? j : a; }, L[0]); };
    const E1 = closest(ENEMY, 296, 282), E2 = closest(ENEMY, 352, 290);
    const PROD = nearHex(448, 250, function (h) { return h[3] === 't' || h[3] === 'f'; });

    const frame = host.closest('section'), para = frame.querySelector('.fc > p');
    let svg = null, bar = null, card = null, sel = null, L = {};
    function remove() {
      if (svg) { svg.remove(); svg = null; }
      if (bar) { bar.remove(); bar = null; }
      if (card) { card.remove(); card = null; }
      if (para) { para.style.visibility = ''; para.style.opacity = ''; }
      sel = null; L = {};
    }
    // texto do parágrafo sem as linhas congeladas pelo texbreak (span.tl com largura fixa): volta a quebrar na barra
    function plainHTML(p) {
      const c = p.cloneNode(true);
      c.querySelectorAll('.tl').forEach(function (t) {
        const f = document.createDocumentFragment();
        while (t.firstChild) f.appendChild(t.firstChild);
        f.appendChild(document.createTextNode(' ')); t.replaceWith(f);
      });
      c.querySelectorAll('[style]').forEach(function (e) { e.removeAttribute('style'); });
      c.querySelectorAll('br, .tsp').forEach(function (e) { e.remove(); });
      return c.innerHTML.replace(/\s+/g, ' ').trim();
    }
    // geometria pequena: a da <img> (região da foto no lugar dela, em pt do slide)
    function smallG() {
      const fr = frame.getBoundingClientRect(), kp = fr.width / PW, r = img.getBoundingClientRect();
      const x = (r.left - fr.left) / kp, y = (r.top - fr.top) / kp, w = r.width / kp, k = w / W;
      return { k: k, tx: x, ty: y, clip: [0, 0, W, H], border: [x + 0.45, y + 0.45, x + w - 0.45, y + H * k - 0.45], rx: 4 };
    }
    function setGeom(G) {
      L.root.setAttribute('transform', 'translate(' + G.tx.toFixed(3) + ',' + G.ty.toFixed(3) + ') scale(' + G.k.toFixed(5) + ')');
      L.clip.setAttribute('x', G.clip[0]); L.clip.setAttribute('y', G.clip[1]);
      L.clip.setAttribute('width', G.clip[2] - G.clip[0]); L.clip.setAttribute('height', G.clip[3] - G.clip[1]);
      L.border.setAttribute('x', G.border[0]); L.border.setAttribute('y', G.border[1]);
      L.border.setAttribute('width', G.border[2] - G.border[0]); L.border.setAttribute('height', G.border[3] - G.border[1]);
      L.border.setAttribute('rx', G.rx);
    }
    function build(state, G0) {
      remove();
      svg = sv('svg', { class: 'ww2-board', width: PW + 'pt', height: PH + 'pt', viewBox: '0 0 ' + PW + ' ' + PH }, frame);
      const defs = sv('defs', null, svg), cid = 'ww2clip' + Math.random().toString(36).slice(2, 7);
      L.clip = sv('rect', { x: 0, y: 0, width: W, height: H }, sv('clipPath', { id: cid }, defs));
      const mk = sv('marker', { id: cid + 'a', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
      sv('path', { d: 'M0 0L10 5L0 10Z', fill: '#2b2b2b' }, mk);
      L.marker = 'url(#' + cid + 'a)';
      L.root = sv('g', null, svg);
      const root = sv('g', { 'clip-path': 'url(#' + cid + ')' }, L.root);
      L.hex = sv('g', null, root); L.res = sv('g', null, root); L.enemy = sv('g', null, root);
      L.arrows = sv('g', null, root); L.tok = sv('g', null, root); L.cards = sv('g', null, root); L.morph = sv('g', null, root);
      // hexágonos (terreno); os "extra" (fora da foto) só aparecem no tabuleiro expandido
      L.EX = [];
      L.H = HX.map(function (h) {
        const p = sv('polygon', { points: hexPts(h[0], h[1], R + 0.25), fill: shade(TER[h[3]], (h[2] - 128) / 255 * 0.25), stroke: '#ffffff', 'stroke-width': 0.7, 'stroke-opacity': 0.55 }, L.hex);
        if (h[4]) L.EX.push(p);
        return p;
      });
      // título "WWII" (mesmo lugar e fonte da figura), com halo claro
      const T = D.items[123];
      L.title = sv('text', { x: T.x, y: T.y, 'font-family': 'KaTeX_Main, serif', 'font-size': T.fs, fill: T.c, stroke: '#ffffff', 'stroke-width': 3.2,
        'stroke-opacity': 0.85, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, root);
      L.title.textContent = T.tx;
      L.border = sv('rect', { fill: 'none', stroke: '#5b5b4f', 'stroke-width': 0.9 }, svg);
      // peças
      L.T = P.map(function (p) { return token(p); });
      // barra de baixo: legenda, texto do slide e dica
      bar = el('div', 'ww2-bar', frame);
      bar.style.left = BIG.x0 + 'pt'; bar.style.top = (BIG.y1 - BIG.bar) + 'pt';
      bar.style.width = (BIG.x1 - BIG.x0) + 'pt'; bar.style.height = BIG.bar + 'pt';
      bar.innerHTML = '<div class="br-leg"><div class="lg-r"><span class="ww2-chip p">parâmetro</span> dado</div>' +
        '<div class="lg-r"><span class="ww2-chip v">variável ?</span> decisão</div></div>' +
        '<div class="br-txt">' + (para ? plainHTML(para) : '') + '</div><div class="br-h">Clique numa peça para ver os termos dela.</div>';
      card = el('div', 'ww2-card', frame); card.setAttribute('data-interactive', '');
      if (state === 'rel') buildRel(false);
      setGeom(G0 || BIG);
      if (!G0 && para) para.style.visibility = 'hidden';
    }
    function token(p) {
      const o = sv('g', { class: 'ww2-tok', transform: 'translate(' + p.x + ',' + p.y + ')' }, RES[p.k] ? L.res : L.tok);
      o.setAttribute('data-interactive', '');
      const g = sv('g', null, o);
      if (RES[p.k]) {
        sv('polygon', { points: hexPts(0, 0, R - 0.6), fill: p.k === 'agua' ? '#b7d9ee' : p.k === 'ferro' ? '#d6d1c8' : '#a9c486',
          stroke: '#4b4f55', 'stroke-width': 0.8 }, g);
      } else {
        const big = p.k === 'navio', w = big ? 25 : p.k === 'patrulha' ? 14 : 19, h = p.k === 'patrulha' ? 12 : 19;
        sv('rect', { x: -w / 2 + 0.9, y: -h / 2 + 1.1, width: w, height: h, rx: 2.2, fill: 'rgba(0,0,0,.28)' }, g);
        sv('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 2.2, fill: '#f3ecd6', stroke: '#4a4a3a', 'stroke-width': 0.8 }, g);
      }
      icon(p.k, g, p.b);
      const hi = sv('polygon', { class: 'tk-hi', points: hexPts(0, 0, R - 0.2), fill: 'none', stroke: BLUE, 'stroke-width': 1.6, 'stroke-opacity': 0 }, g);
      o.addEventListener('click', function (e) { e.stopPropagation(); pick(p, hi); });
      p.hi = hi;
      return g;
    }
    function pick(p, hi) {
      if (sel === p) { closeCard(); return; }
      if (sel) sel.hi.setAttribute('stroke-opacity', 0);
      sel = p; hi.setAttribute('stroke-opacity', 1);
      const f = ficha(p), h = HX[p.h];
      const item = function (it, c) { return '<div class="cd-i"><span class="ww2-chip ' + c + '">' + K(it[0]) + (c === 'v' ? ' ?' : '') + '</span>' + it[1] + '</div>'; };
      card.innerHTML = '<button class="cd-x" title="Fechar">×</button><div class="cd-t">' + f.t + '</div>' +
        '<div class="cd-s">hexágono i = (' + Math.round(h[0] / (1.5 * R)) + ', ' + Math.round((h[1] - (Math.round(h[0] / (1.5 * R)) % 2 ? Math.sqrt(3) * R / 2 : 0)) / (Math.sqrt(3) * R)) + '), ' + TERNOME[h[3]] + '</div>' +
        '<div class="cd-h p">Parâmetros (dados)</div>' + f.P.map(function (it) { return item(it, 'p'); }).join('') +
        '<div class="cd-h v">Variáveis (decisões)</div>' + f.V.map(function (it) { return item(it, 'v'); }).join('');
      card.querySelector('.cd-x').addEventListener('click', function (e) { e.stopPropagation(); closeCard(); });
      card.style.display = 'block';
      const px = BIG.tx + BIG.k * p.x, py = BIG.ty + BIG.k * p.y;
      const cw = card.offsetWidth * 0.75, ch = card.offsetHeight * 0.75;              // px CSS -> pt
      let left = px + 11; if (left + cw > PW - 4) left = px - 11 - cw;
      const top = Math.max(BIG.y0 + 4, Math.min(py - ch / 2, BIG.y1 - BIG.bar - ch - 4));
      card.style.left = left + 'pt'; card.style.top = top + 'pt';
    }
    function closeCard() { if (sel) sel.hi.setAttribute('stroke-opacity', 0); sel = null; if (card) card.style.display = 'none'; }

    // ---------- relações (frame 33) ----------
    function curve(a, b, bend) {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
      const cx = mx - dy / n * bend, cy = my + dx / n * bend;
      // encurta as pontas (para não cobrir as peças)
      const sh = function (p, q, d) { const ux = q[0] - p[0], uy = q[1] - p[1], m = Math.hypot(ux, uy) || 1; return [p[0] + ux / m * d, p[1] + uy / m * d]; };
      const s = sh(a, [cx, cy], 10), e = sh(b, [cx, cy], 10);
      return { d: 'M' + s[0].toFixed(1) + ' ' + s[1].toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + e[0].toFixed(1) + ' ' + e[1].toFixed(1),
        lx: (s[0] + 2 * cx + e[0]) / 4, ly: (s[1] + 2 * cy + e[1]) / 4 };
    }
    function mathText(parent, x, y, parts, size, color) {        // parts: [texto, 'i'(itálico)|'s'(índice)|'']
      const t = sv('text', { x: x, y: y, 'text-anchor': 'middle', 'font-size': size, fill: color || '#000', stroke: '#fff', 'stroke-width': 2.6,
        'stroke-opacity': 0.9, 'paint-order': 'stroke', 'stroke-linejoin': 'round', 'font-family': 'KaTeX_Main, serif' }, parent);
      parts.forEach(function (p) {
        const s = sv('tspan', null, t); s.textContent = p[0];
        if (p[1] === 'i') { s.setAttribute('font-family', 'KaTeX_Math, serif'); s.setAttribute('font-style', 'italic'); }
        if (p[1] === 's') { s.setAttribute('font-size', size * 0.7); s.setAttribute('baseline-shift', 'sub'); }
      });
      return t;
    }
    function cardBox(parent, x, y, w, h, lines, title) {
      const g = sv('g', null, sv('g', { transform: 'translate(' + x + ',' + y + ')' }, parent));
      sv('rect', { x: 1, y: 1.3, width: w, height: h, rx: 3, fill: 'rgba(0,0,0,.25)' }, g);
      sv('rect', { x: 0, y: 0, width: w, height: h, rx: 3, fill: '#fffdf6', stroke: '#6b604a', 'stroke-width': 0.8 }, g);
      let yy = 10.5;
      if (title) {
        const t = sv('text', { x: 5, y: 9.5, 'font-size': 8, 'font-weight': 700, fill: DARKRED, 'font-family': 'LM Sans, sans-serif' }, g); t.textContent = title; yy = 21;
      }
      lines.forEach(function (ln) { const t = mathText(g, w / 2, yy, ln, 10.5); t.setAttribute('stroke-width', 0); yy += 12; });
      return g;
    }
    function buildRel(hidden) {
      const R2 = {};
      // território inimigo
      R2.enemy = ENEMY.map(function (j) {
        const h = HX[j];
        return sv('polygon', { points: hexPts(h[0], h[1], R - 0.4), fill: '#b23a2a', 'fill-opacity': 0.42, stroke: DARKRED, 'stroke-width': 0.9 }, L.enemy);
      });
      R2.foes = [E1, E2].map(function (j) {
        const h = HX[j], g = sv('g', null, sv('g', { transform: 'translate(' + h[0] + ',' + h[1] + ')' }, L.enemy));
        sv('rect', { x: -8, y: -8, width: 16, height: 16, rx: 2, fill: DARKRED, stroke: '#3a0000', 'stroke-width': 0.7 }, g);
        sv('path', { d: 'M-4 -4L4 4M4 -4L-4 4', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g);
        return g;
      });
      const at = function (j) { return [HX[j][0], HX[j][1]]; }, pc = function (p) { return [p.x, p.y]; };
      const AR = [
        [pc(N1), at(A1), 14, [['x', 'i'], ['1', 's']]],
        [pc(N1), at(A2), -14, [['x', 'i'], ['2', 's']]],
        [pc(T1), at(E1), 16, [['x', 'i'], ['3', 's']]],
        [pc(T1), at(E2), -12, [['x', 'i'], ['4', 's']]],
        [pc(F1), at(PROD), -12, [['y', 'i']]]
      ];
      R2.arrows = AR.map(function (a) {
        const c = curve(a[0], a[1], a[2]);
        const path = sv('path', { d: c.d, fill: 'none', stroke: '#2b2b2b', 'stroke-width': 1.3, 'marker-end': L.marker }, L.arrows);
        const lab = mathText(L.arrows, c.lx, c.ly + 4, a[3], 14.5, RED);
        return { path: path, lab: lab };
      });
      // tanque a produzir (tracejado) no fim da seta do ferro
      const ph = at(PROD), pg = sv('g', { opacity: 0.85 }, sv('g', { transform: 'translate(' + ph[0] + ',' + ph[1] + ')' }, L.arrows));
      sv('rect', { x: -9.5, y: -9.5, width: 19, height: 19, rx: 2.2, fill: '#f3ecd6', 'fill-opacity': 0.6, stroke: '#4a4a3a', 'stroke-width': 0.8, 'stroke-dasharray': '2 1.5' }, pg);
      icon('tanque', pg); R2.prod = pg;
      // cartas de restrição e objetivo
      R2.cards = [
        cardBox(L.cards, N1.x - 92, N1.y - 26, 70, 17, [[['x', 'i'], ['1', 's'], [' + ', ''], ['x', 'i'], ['2', 's'], [' ≤ 300', '']]]),
        cardBox(L.cards, T1.x - 40, T1.y - 44, 70, 17, [[['x', 'i'], ['3', 's'], [' + ', ''], ['x', 'i'], ['4', 's'], [' ≤ 12', '']]]),
        cardBox(L.cards, F1.x + 14, F1.y - 6, 46, 17, [[['8', ''], ['y', 'i'], [' ≤ 50', '']]])
      ];
      R2.obj = cardBox(L.cards, BIG.clip[0] + 6, 6, 118, 45, [[['max  Σ hexágonos', '']], [['inimigos tomados', '']]], 'Objetivo');
      if (hidden) {
        R2.enemy.concat(R2.foes, R2.cards, [R2.obj, R2.prod]).forEach(function (e) { e.style.opacity = 0; });
        R2.arrows.forEach(function (a) { a.path.style.opacity = 0; a.lab.style.opacity = 0; });
      }
      L.R2 = R2;
      return R2;
    }

    const stag = function (h, list, gap, f) { return h.all(list.map(function (x, k) { return h.wait(k * gap).then(function () { return f(x, k); }); })); };

    // ---------- 32: a foto vira tabuleiro ----------
    async function toMap(h) {
      const G0 = smallG();
      build('mapa', G0);
      bar.style.opacity = 0;
      L.EX.forEach(function (p) { p.setAttribute('opacity', 0); });
      // começa transparente: só a grade sobre a foto; o título por cima
      L.H.forEach(function (p) { p.setAttribute('fill-opacity', 0); p.setAttribute('stroke-opacity', 0); });
      L.title.setAttribute('stroke-opacity', 0);
      L.T.forEach(function (g) { g.style.opacity = 0; });
      // contornos da figura 4 por cima (caixas, círculos, triângulos), que depois viram peças
      const SH = P.map(function (p) {
        const it = D.items[p.i], e = sv('path', { d: it.d, fill: 'none', stroke: it.s, 'stroke-width': it.w || 0.8 }, L.morph);
        return e;
      });
      await h.tween(450, function (t) { L.H.forEach(function (p) { p.setAttribute('stroke-opacity', 0.75 * t); }); });
      // mosaico: cada hexágono pega a cor média da foto (varredura da esquerda para a direita)
      L.H.forEach(function (p, j) { p.setAttribute('fill', gray(HX[j][2])); });
      const order = HX.map(function (x, j) { return j; }).sort(function (a, b) { return HX[a][0] - HX[b][0]; });
      await h.tween(1000, function (t) {
        const x = Anim.lerp(-30, W + 30, t);
        order.forEach(function (j) { const v = Math.max(0, Math.min(1, (x - HX[j][0]) / 40)); L.H[j].setAttribute('fill-opacity', v); });
      }, Anim.ease.linear);
      img.style.visibility = 'hidden';
      // cinza -> terreno (de cima para baixo)
      await h.wait(150);
      await h.tween(900, function (t) {
        const y = Anim.lerp(-30, H + 30, t);
        HX.forEach(function (x, j) {
          const v = Math.max(0, Math.min(1, (y - x[1]) / 50));
          L.H[j].setAttribute('fill', Anim.mix(gray(x[2]), shade(TER[x[3]], (x[2] - 128) / 255 * 0.25), v));
          L.H[j].setAttribute('stroke-opacity', 0.75 - 0.2 * v);
        });
        L.title.setAttribute('stroke-opacity', 0.85 * t);
      }, Anim.ease.linear);
      // cada forma desliza até o seu hexágono e vira peça (navios e aviões, tanques, tropas, recursos)
      const grp = function (k) { return P.map(function (p, n) { return n; }).filter(function (n) { const q = P[n].k; return k.indexOf(q) >= 0; }); };
      const seq = [].concat(grp(['navio', 'lancha', 'aviao']), grp(['tanque']), grp(['tropa', 'patrulha']), grp(['ferro', 'madeira', 'agua']));
      await stag(h, seq, 36, function (n) {
        const p = P[n], e = SH[n], tk = L.T[n], dx = p.x - p.c[0], dy = p.y - p.c[1];
        e.style.transformBox = 'view-box'; e.style.transformOrigin = p.c[0] + 'px ' + p.c[1] + 'px';
        return h.tween(340, function (t) {
          e.style.transform = 'translate(' + (dx * t) + 'px,' + (dy * t) + 'px) scale(' + Anim.lerp(1, 0.4, t) + ')';
          e.style.opacity = 1 - t;
        }).then(function () {
          tk.style.transformBox = 'fill-box'; tk.style.transformOrigin = 'center';
          return h.tween(260, function (t, r) { tk.style.opacity = Math.min(1, r * 3); tk.style.transform = 'scale(' + Anim.lerp(0.3, 1, t) + ')'; }, Anim.ease.back);
        });
      });
      // o tabuleiro se expande até ocupar o slide; os hexágonos de fora da foto surgem nas laterais
      await h.wait(250);
      await h.tween(1400, function (t, r) {
        setGeom(lerpG(G0, BIG, t));
        L.EX.forEach(function (p) { p.setAttribute('opacity', Math.min(1, r * 1.6)); });
        if (para) para.style.opacity = Math.max(0, 1 - r * 2.5);
      }, Anim.ease.inOut);
      if (para) para.style.visibility = 'hidden';
      await h.tween(400, function (t) { bar.style.opacity = t; });
    }

    // ---------- 33: as relações ----------
    async function toRel(h) {
      build('mapa');
      const R2 = buildRel(true);
      await h.wait(200);
      await stag(h, R2.enemy, 40, function (e) { return h.tween(300, function (t) { e.style.opacity = t; }); });
      await stag(h, R2.foes, 150, function (g) {
        g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
        return h.tween(380, function (t, r) { g.style.opacity = Math.min(1, r * 3); g.style.transform = 'scale(' + Anim.lerp(0.3, 1, t) + ')'; }, Anim.ease.back);
      });
      for (let i = 0; i < R2.arrows.length; i++) {
        const a = R2.arrows[i], len = a.path.getTotalLength();
        a.path.style.opacity = 1; a.path.setAttribute('stroke-dasharray', len + ' ' + len);
        await h.tween(420, function (t) { a.path.setAttribute('stroke-dashoffset', len * (1 - t)); });
        a.path.removeAttribute('stroke-dasharray'); a.path.removeAttribute('stroke-dashoffset');
        if (i === R2.arrows.length - 1) h.tween(300, function (t) { R2.prod.style.opacity = t; });
        await h.tween(260, function (t) { a.lab.style.opacity = t; });
      }
      await h.wait(150);
      await stag(h, R2.cards, 220, function (g) { return h.tween(380, function (t) { g.style.opacity = t; }); });
      await h.wait(150);
      await h.tween(480, function (t) { R2.obj.style.opacity = t; R2.obj.style.transform = 'translateY(' + (-10 * (1 - t)) + 'px)'; }, Anim.ease.back);
    }

    return {
      render: function (state) { build(state); },
      remove: remove,
      toMap: toMap,
      toRel: toRel
    };
  };
})();
