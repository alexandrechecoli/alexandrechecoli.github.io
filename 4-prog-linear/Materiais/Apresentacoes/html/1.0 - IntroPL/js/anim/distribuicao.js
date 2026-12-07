/* PO I — aula 1.0: o problema da distribuição (frames 9–14; mapa em TikZ do .tex de 2026-12-05).
 *
 * usa (span.anim em volta da <img> de img/tikz/mapa-N.svg; estados m0 = só o mapa, m1 = fábricas, m2 = + depósitos,
 *      m3 = + as 15 rotas, m4 = o programa)
 *   m0 -> m1 (entrada do 9):  as 3 fábricas caem no mapa, uma de cada vez, com a capacidade; a linha da legenda entra;
 *   m1 -> m2 (entrada do 10): os 5 depósitos caem (de oeste para leste) com a demanda; a 2ª linha da legenda entra;
 *   m2 -> m3 (entrada do 11): as rotas se traçam a partir de cada fábrica (as 5 de uma fábrica juntas);
 *   m3 -> m4 (entrada do 14): as 5 rotas do programa se traçam em azul, as outras se apagam, as quantidades aparecem
 *                             e latas percorrem as rotas do programa.
 *   Nos frames 12 e 13 a figura não muda (sem animação).
 * Recortes de img/tikz/mapa-itens.svg (fábricas, depósitos, números e legenda sem o mapa, fundo transparente) e
 * curvas desenhadas por cima; no fim a <img> mostra a figura do estado -> estado final = PDF.
 * Figuras auxiliares (mapa-0, mapa-itens): figmacros.EXTRAS, compiladas pelo tikz2svg.py.
 *
 * Geometria em pt da figura (251.09 × 123.86: a caixa do TeX, 239.09 de largura, mais 12 de folga para a legenda):
 * posições de \posicoes (x = (X − 8)·u, y = (Y − 169)·u, u = 0.038 cm) e curvas tiradas de ferramentas/tikz/mapa-3/4.pdf.
 */
(function () {
  'use strict';
  const W = 251.09, H = 123.86, BLUE = '#0061a5', GRAY = '#a6a6a6';
  const NS = 'http://www.w3.org/2000/svg';
  const SRC = { m0: 'img/tikz/mapa-0.svg', m1: 'img/tikz/mapa-1.svg', m2: 'img/tikz/mapa-2.svg', m3: 'img/tikz/mapa-3.svg',
                m4: 'img/tikz/mapa-4.svg', it: 'img/tikz/mapa-itens.svg' };
  Object.keys(SRC).forEach(function (k) { const im = new Image(); im.src = SRC[k]; });   // trocas sem piscar

  // recortes [x0, y0, x1, y1]: ícone + número
  const FAB = [[21, 18.5, 36, 40], [158, 16, 173, 38], [42, 84, 57, 106]];                 // NO, NE, S
  const DEP = [[8.5, 59.5, 37.5, 74.5], [88.5, 61.7, 102.6, 83], [107.8, 36.5, 121.9, 57],  // oeste, centro, noroeste
               [110.5, 88.8, 139, 103], [149, 40.8, 163, 62]];                              // sul, nordeste
  const LEG = [[188, 52, 251, 66], [188, 69.5, 251, 83]];                                  // legenda: fábrica, depósito
  // rotas (Bézier cúbica do PDF), agrupadas pela fábrica de origem; plan = rota do programa
  const R = function (a, b, c, d, plan) { return { p: [a, b, c, d], plan: !!plan }; };
  const ROTAS = [
    [R([29.42, 39.37], [30.37, 45.86], [30.68, 53.44], [30.42, 57.57], 1), R([35.21, 33.26], [62.64, 35.8], [82.01, 39.66], [106.0, 47.13], 1),
     R([34.73, 35.21], [55.97, 43.91], [70.94, 51.96], [87.9, 63.52]), R([35.24, 32.73], [78.55, 33.33], [107.08, 36.73], [146.95, 45.78]),
     R([34.36, 35.97], [65.65, 53.58], [85.45, 67.63], [110.58, 89.76])],
    [R([159.08, 32.82], [114.28, 50.04], [83.95, 58.18], [38.95, 65.33]), R([159.37, 33.47], [146.53, 40.03], [135.31, 44.35], [123.72, 47.47]),
     R([159.84, 34.25], [139.85, 48.12], [124.24, 56.68], [104.04, 65.15], 1), R([162.83, 36.66], [162.45, 37.55], [160.35, 41.42], [161.18, 40.22], 1),
     R([162.01, 36.25], [149.48, 57.77], [138.8, 72.37], [123.7, 89.02])],
    [R([44.67, 86.59], [40.82, 82.67], [36.44, 77.15], [34.79, 74.56]), R([54.76, 87.21], [73.19, 72.58], [87.65, 63.38], [106.55, 53.98]),
     R([55.19, 87.81], [66.42, 80.73], [76.69, 75.67], [86.87, 71.91]), R([55.43, 88.22], [89.11, 70.11], [112.71, 60.44], [147.09, 50.41]),
     R([56.23, 91.17], [76.06, 90.38], [91.24, 91.36], [108.4, 94.3], 1)]
  ];
  const dOf = function (p) { return 'M' + p[0] + ' C' + p[1] + ' ' + p[2] + ' ' + p[3]; };

  const css = `
  .anim.usa { display: inline-block; position: relative; line-height: 0; flex: none; }
  .anim.usa > img { display: block; }
  .usa-pc { position: absolute; overflow: hidden; will-change: transform, opacity; pointer-events: none; }
  .usa-pc > img { position: absolute; display: block; max-width: none; }
  .usa-svg { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
  @media print { .usa-pc, .usa-svg { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function sv(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  Anim.define('usa', function (host) {
    const img = host.querySelector('img');
    let layer = [];
    function clear() { layer.forEach(function (e) { e.remove(); }); layer = []; }
    function snap(s) { clear(); const src = SRC[s]; if (src && img.getAttribute('src') !== src) img.setAttribute('src', src); }
    // recorte de mapa-itens.svg na caixa r (pt da figura)
    function piece(r) {
      const d = el('div', 'usa-pc', host); layer.push(d);
      d.style.left = r[0] + 'pt'; d.style.top = r[1] + 'pt';
      d.style.width = (r[2] - r[0]) + 'pt'; d.style.height = (r[3] - r[1]) + 'pt';
      const im = el('img', '', d); im.src = SRC.it; im.style.width = W + 'pt'; im.style.height = H + 'pt';
      im.style.left = -r[0] + 'pt'; im.style.top = -r[1] + 'pt';
      d.style.opacity = 0;
      return d;
    }
    function overlay() {
      const s = sv('svg', { class: 'usa-svg', viewBox: '0 0 ' + W + ' ' + H, width: W + 'pt', height: H + 'pt' }, host);
      layer.push(s); return s;
    }
    // itens caindo, um de cada vez
    async function drop(h, rects, legend, gap) {
      const P = rects.map(piece), L = piece(legend);
      await h.all(P.map(function (d, i) {
        return h.wait(i * gap).then(function () {
          return h.tween(520, function (e, t) {
            d.style.opacity = Math.min(1, t * 2.2);
            d.style.transform = 'translateY(' + Anim.lerp(-16, 0, e) + 'pt)';
          }, Anim.ease.back);
        });
      }).concat([h.wait(rects.length * gap * 0.6).then(function () {
        return h.tween(450, function (e) { L.style.opacity = e; L.style.transform = 'translateX(' + Anim.lerp(-8, 0, e) + 'pt)'; }, Anim.ease.out);
      })]));
    }
    // curvas se traçando (stroke-dashoffset); devolve os <path>
    function paths(svg, list, color, width) {
      return list.map(function (r) {
        const p = sv('path', { d: dOf(r.p), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, svg);
        const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p._L = L;
        return p;
      });
    }
    async function trace(h, ps, ms) {
      await h.tween(ms, function (e) { ps.forEach(function (p) { p.style.strokeDashoffset = p._L * (1 - e); }); }, Anim.ease.inOut);
    }

    return {
      snap: snap,
      play: async function (a, b, h) {
        clear();
        if (a === 'm0' && b === 'm1') {
          snap('m0'); await h.wait(150);
          await drop(h, FAB, LEG[0], 380);
          img.setAttribute('src', SRC.m1);
        } else if (a === 'm1' && b === 'm2') {
          snap('m1'); await h.wait(150);
          await drop(h, DEP, LEG[1], 260);
          img.setAttribute('src', SRC.m2);
        } else if (a === 'm2' && b === 'm3') {
          snap('m2'); await h.wait(150);
          const svg = overlay();
          for (let f = 0; f < 3; f++) await trace(h, paths(svg, ROTAS[f], GRAY, 0.4), 650);
          img.setAttribute('src', SRC.m3);
        } else if (a === 'm3' && b === 'm4') {
          snap('m3'); await h.wait(150);
          const svg = overlay();
          const plan = [].concat.apply([], ROTAS).filter(function (r) { return r.plan; });
          // 1) as rotas do programa se traçam em azul, grossas
          const ps = paths(svg, plan, BLUE, 1.2);
          for (let i = 0; i < ps.length; i++) await trace(h, [ps[i]], 330);
          // 2) a figura passa à do programa (as outras rotas se apagam, as quantidades aparecem)
          const im2 = el('img', '', host); layer.push(im2); im2.src = SRC.m4;
          im2.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'pt;height:' + H + 'pt;opacity:0';
          await h.tween(700, function (e) { im2.style.opacity = e; svg.style.opacity = 1 - e; });
          img.setAttribute('src', SRC.m4); im2.remove(); svg.remove();
          // 3) latas percorrem as rotas do programa (duas por rota)
          const sv2 = overlay();
          const g = plan.map(function (r) { return sv('path', { d: dOf(r.p), fill: 'none', stroke: 'none' }, sv2); });
          const cans = [];
          g.forEach(function (p) {
            for (let k = 0; k < 2; k++) {
              const c = sv('g', { opacity: 0 }, sv2);
              sv('rect', { x: -2.1, y: -2.6, width: 4.2, height: 5.2, rx: 0.9, fill: '#e8eef4', stroke: BLUE, 'stroke-width': 0.5 }, c);
              sv('rect', { x: -2.1, y: -1.0, width: 4.2, height: 2.0, fill: BLUE }, c);
              cans.push({ c: c, p: p, L: p.getTotalLength(), k: k });
            }
          });
          await h.tween(2200, function (e, t) {
            cans.forEach(function (o) {
              const u = Math.max(0, Math.min(1, (t - o.k * 0.3) / 0.7));
              if (o.L < 8) { o.c.setAttribute('opacity', 0); return; }        // rota curtinha (nordeste -> depósito nordeste)
              const q = o.p.getPointAtLength(o.L * u);
              o.c.setAttribute('transform', 'translate(' + q.x.toFixed(2) + ',' + q.y.toFixed(2) + ')');
              o.c.setAttribute('opacity', u <= 0 || u >= 1 ? 0 : Math.min(1, Math.min(u, 1 - u) * 8));
            });
          }, Anim.ease.linear);
        }
        clear();
        snap(b);
      }
    };
  });
})();
