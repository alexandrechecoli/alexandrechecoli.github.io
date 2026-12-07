/* PO I — aula 1.0: o problema da distribuição (frames 9–14, figuras img/USA1…5.svg).
 *
 * usa (span.anim em volta da <img>; estados u1 = só o mapa, u2 = portos, u3 = depósitos, u4 = rotas, u5 = um plano)
 *   u1 -> u2 (entrada do 9):  os 3 portos chegam nadando, um de cada vez, e a capacidade aparece em seguida;
 *   u2 -> u3 (entrada do 10): os 5 depósitos caem no mapa (de oeste para leste) e a demanda aparece em seguida;
 *   u3 -> u4 (entrada do 11): as rotas se traçam a partir de cada porto (as 4 de um porto juntas) e a ponta da seta
 *                             aparece quando a linha chega ao depósito;
 *   u4 -> u5 (entrada do 14): as rotas fora do plano ficam cinza e somem; depois, latas percorrem as 7 rotas do plano.
 *   Nos frames 12 e 13 a figura não muda (sem animação).
 * Durante a animação a <img> mostra a figura de partida e, por cima, ficam recortes de img/USA3-itens.svg (a USA3 sem
 * o mapa: portos, depósitos e números iguais aos do PDF, com fundo transparente) ou as linhas das rotas
 * (desenhadas com a geometria exata do PDF). No fim a <img> passa a mostrar a figura de chegada -> estado final = PDF.
 *
 * Geometria (unidades da figura, 466.48 × 307.47; no slide × 0.4), tirada de figura_camadas.py USA2…5.pdf.
 */
(function () {
  'use strict';
  const S = 0.4, W = 466.484, H = 307.47;
  const SRC = {}; ['u1', 'u2', 'u3', 'u4', 'u5'].forEach(function (k, i) { SRC[k] = 'img/USA' + (i + 1) + '.svg'; });
  // portos, depósitos e números sem o mapa (gerada pelo ajustes_aula10.py): os recortes animados vêm dela, porque o
  // mapa é translúcido e um recorte com o mapa, por cima do mapa, escureceria o fundo
  SRC.it = 'img/USA3-itens.svg';
  // pré-carrega: as trocas de figura no meio da animação não podem piscar
  Object.keys(SRC).forEach(function (k) { const im = new Image(); im.src = SRC[k]; });

  // caixas [x0, y0, x1, y1]
  const PORTS = [                      // peixe (corpo + cabeça), capacidade
    { fish: [43.72, 71.75, 80.19, 79.97], num: [52.98, 53.29, 77.71, 69.05] },     // noroeste, 250
    { fish: [404.35, 65.99, 440.82, 74.21], num: [414.19, 50.14, 438.92, 65.9] },  // nordeste, 150
    { fish: [99.19, 226.64, 135.67, 234.86], num: [110.85, 234.56, 135.58, 250.32] } // sul, 200
  ];
  const DEPOTS = [                     // galpão, demanda (de oeste para leste)
    { box: [54.63, 152.67, 73.88, 170.57], num: [27.2, 154.65, 51.93, 170.41] },     // 100
    { box: [227.34, 157.94, 246.59, 175.84], num: [226.55, 144.4, 243.04, 160.16] }, // 50
    { box: [278.27, 108.18, 297.52, 126.08], num: [275.36, 87.61, 300.09, 103.37] }, // 150
    { box: [285.3, 229.36, 304.55, 247.27], num: [283.26, 214.66, 307.99, 230.41] }, // 200
    { box: [386.59, 102.91, 405.84, 120.81], num: [389.31, 122.74, 405.8, 138.5] }   // 80
  ];
  // pontas das setas (preenchidas, regra par-ímpar, traço 0.8)
  const HEAD = {
    24: 'M67.01 143.63L64.41 140.27L66.05 151.08L70.37 141.04L67.01 143.63',
    25: 'M217.08 155.55L213.04 156.86L223.78 158.95L215.77 151.5L217.08 155.55',
    27: 'M265.29 116.32L261.82 118.76L272.68 117.6L262.85 112.85L265.29 116.32',
    28: 'M371.77 111.05L368.5 113.75L379.23 111.75L369.06 107.78L371.77 111.05',
    30: 'M73.53 179.05L77.77 178.96L68.12 173.85L73.62 183.29L73.53 179.05',
    32: 'M216.56 178.24L215.09 182.22L223.36 175.09L212.57 176.77L216.56 178.24',
    33: 'M273.86 238.89L270.57 241.56L281.32 239.68L271.2 235.59L273.86 238.89',
    35: 'M381.92 126.78L380.15 130.63L388.96 124.18L378.07 125L381.92 126.78',
    37: 'M85.76 156.76L87.96 153.14L78.47 158.53L89.38 158.96L85.76 156.76',
    38: 'M309.14 112.29L311.04 108.5L302.02 114.65L312.93 114.19L309.14 112.29',
    40: 'M256.14 158.06L257.47 154.02L249.45 161.43L260.17 159.38L256.14 158.06',
    41: 'M406.21 94.93L405.56 90.74L401.79 100.99L410.41 94.28L406.21 94.93'
  };
  // rotas: porto (0 = noroeste, 1 = nordeste, 2 = sul), origem, destino, ponta, polilinha do PDF e se fica no plano (USA5)
  // (no PDF as rotas são polilinhas de 2 segmentos com o vértice no porto; aqui cada segmento é uma rota)
  const ROUTES = [
    { p: 0, a: [74.75, 83.19], b: [66.05, 151.08], head: 24, w: 0.751, plan: false },
    { p: 0, a: [74.75, 83.19], b: [223.78, 158.95], head: 25, w: 0.751, plan: false },
    { p: 0, a: [74.21, 83.06], b: [272.68, 117.6], head: 27, w: 0.75, plan: true },
    { p: 0, a: [74.21, 83.06], b: [379.23, 111.75], head: 28, w: 0.75, plan: true },
    { p: 1, a: [421.66, 74.91], b: [78.47, 158.54], head: 37, w: 0.75, plan: false },
    { p: 1, a: [421.66, 74.91], b: [302.02, 114.65], head: 38, w: 0.75, plan: false },
    { p: 1, a: [420.84, 74.91], b: [249.45, 161.43], head: 40, w: 0.75, plan: true },
    { p: 1, a: [420.84, 74.91], b: [401.79, 100.99], head: 41, w: 0.75, plan: true },
    { p: 2, a: [119.87, 223.53], b: [68.12, 173.85], head: 30, w: 0.75, plan: true },
    { p: 2, a: [120.29, 222.7], b: [223.36, 175.09], head: 32, w: 0.75, plan: true },
    { p: 2, a: [120.29, 222.7], b: [281.32, 239.68], head: 33, w: 0.75, plan: true },
    { p: 2, a: [120.29, 223.53], b: [388.96, 124.18], head: 35, w: 0.75, plan: false }
  ];
  const CAN = '#534f8c';               // cor dos peixes da figura

  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function sv(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  const pt = function (v) { return (v * S) + 'pt'; };

  const css = `
  .anim.usa { display: block; position: relative; flex: none; line-height: 0; }
  .anim.usa > img { display: block; }
  .us-ov { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
  .us-w { position: absolute; overflow: hidden; will-change: transform, opacity; }
  .us-w > img { position: absolute; display: block; max-width: none; }
  .us-svg { position: absolute; left: 0; top: 0; overflow: visible; }
  @media print { .us-ov { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  Anim.define('usa', function (host) {
    const img = host.querySelector('img');
    host.style.width = img.style.width;
    let ov = null, svg = null;

    function setImg(s) { if (img.getAttribute('src') !== SRC[s]) img.setAttribute('src', SRC[s]); }
    function overlay() {
      if (ov) return ov;
      ov = el('div', 'us-ov', host);
      svg = sv('svg', { class: 'us-svg', width: pt(W), height: pt(H), viewBox: '0 0 ' + W + ' ' + H }, ov);
      return ov;
    }
    function clearOv() { if (ov) { ov.remove(); ov = null; svg = null; } }
    // recorte da figura `s` (sem o mapa) na caixa b (com folga de 1.2 unidade), num div que pode ser movido/escalado
    function piece(s, b) {
      const pad = 1.2, x = b[0] - pad, y = b[1] - pad;
      const d = el('div', 'us-w', overlay());
      d.style.left = pt(x); d.style.top = pt(y);
      d.style.width = pt(b[2] - b[0] + 2 * pad); d.style.height = pt(b[3] - b[1] + 2 * pad);
      const im = el('img', '', d); im.src = SRC[s];
      im.style.width = pt(W); im.style.height = pt(H); im.style.left = pt(-x); im.style.top = pt(-y);
      d.style.opacity = 0;
      return d;
    }
    async function finish(h, s) { setImg(s); await h.wait(40); clearOv(); }

    // número que aparece: cresce do centro com um pequeno exagero
    function pop(h, d, ms) {
      d.style.transformOrigin = '50% 60%';
      return h.tween(ms || 420, function (e, t) {
        d.style.opacity = Math.min(1, t * 2.5);
        d.style.transform = 'scale(' + Anim.lerp(0.25, 1, e) + ')';
      }, Anim.ease.back);
    }

    // u1 -> u2: portos
    async function ports(h) {
      setImg('u1');
      const L = PORTS.map(function (p) { return { f: piece('it', p.fish), n: piece('it', p.num) }; });
      await h.wait(250);
      for (let i = 0; i < L.length; i++) {
        const f = L[i].f;
        await h.tween(650, function (e, t) {          // chega nadando (da esquerda), balançando de leve
          f.style.opacity = Math.min(1, t * 2);
          f.style.transform = 'translate(' + pt(-22 * (1 - e)) + ',' + pt(1.6 * Math.sin(t * Math.PI * 3) * (1 - t)) + ')';
        }, Anim.ease.out);
        await pop(h, L[i].n);
        await h.wait(160);
      }
      await finish(h, 'u2');
    }

    // u2 -> u3: depósitos
    async function depots(h) {
      setImg('u2');
      const L = DEPOTS.map(function (p) { return { g: piece('it', p.box), n: piece('it', p.num) }; });
      await h.wait(250);
      await h.all(L.map(function (o, i) {
        return h.wait(i * 330).then(function () {
          o.g.style.transformOrigin = '50% 100%';
          return h.tween(520, function (e, t) {        // cai e assenta (achata um pouco no impacto)
            const k = Math.min(1, t / 0.7), y = -18 * (1 - k * k);
            const sq = t > 0.7 ? Math.sin((t - 0.7) / 0.3 * Math.PI) * 0.12 : 0;
            o.g.style.opacity = Math.min(1, t * 3);
            o.g.style.transform = 'translateY(' + pt(y) + ') scale(' + (1 + sq) + ',' + (1 - sq) + ')';
          }, Anim.ease.linear).then(function () { return pop(h, o.n, 380); });
        });
      }));
      await finish(h, 'u3');
    }

    function line(r) {
      return sv('line', { x1: r.a[0], y1: r.a[1], x2: r.b[0], y2: r.b[1], stroke: '#000', 'stroke-width': r.w }, svg);
    }
    function head(r) { return sv('path', { d: HEAD[r.head], fill: '#000', 'fill-rule': 'evenodd', stroke: '#000', 'stroke-width': 0.8 }, svg); }

    // u3 -> u4: rotas se traçam a partir de cada porto
    async function routes(h) {
      setImg('u3'); overlay();
      const L = ROUTES.map(function (r) {
        const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
        const l = line(r), hd = head(r);
        l.setAttribute('stroke-dasharray', len); l.setAttribute('stroke-dashoffset', len);
        hd.style.opacity = 0;
        return { r: r, l: l, hd: hd, len: len };
      });
      await h.wait(250);
      for (let p = 0; p < 3; p++) {
        await h.all(L.filter(function (o) { return o.r.p === p; }).map(function (o) {
          const ms = 260 + o.len * 2.2;                  // velocidade constante: rota longa demora mais
          return h.tween(ms, function (e) {
            o.l.setAttribute('stroke-dashoffset', o.len * (1 - e));
          }, Anim.ease.inOut).then(function () {
            return h.tween(160, function (e) { o.hd.style.opacity = e; });
          });
        }));
        await h.wait(200);
      }
      await finish(h, 'u4');
    }

    // u4 -> u5: rotas fora do plano somem; latas percorrem as do plano
    async function plan(h) {
      setImg('u5'); overlay();
      const G = sv('g', {}, svg);
      ROUTES.filter(function (r) { return !r.plan; }).forEach(function (r) {
        G.appendChild(line(r)); G.appendChild(head(r));
      });
      await h.wait(350);
      await h.tween(450, function (e) {                 // ficam cinza...
        const c = Anim.mix('#000000', '#b4b4b4', e);
        Array.prototype.forEach.call(G.children, function (x) { x.setAttribute('stroke', c); if (x.tagName === 'path') x.setAttribute('fill', c); });
      });
      await h.tween(500, function (e) { G.setAttribute('opacity', 1 - e); });   // ...e somem
      G.remove();
      await h.wait(200);
      // latas: 3 por rota, saem do porto e chegam ao depósito
      const kept = ROUTES.filter(function (r) { return r.plan; });
      const cans = [];
      kept.forEach(function (r) {
        for (let k = 0; k < 3; k++) cans.push({ r: r, k: k, c: sv('rect', { width: 10, height: 6.4, rx: 2, fill: CAN, stroke: '#fff', 'stroke-width': 0.6, opacity: 0 }, svg) });
      });
      const ang = function (r) { return Math.atan2(r.b[1] - r.a[1], r.b[0] - r.a[0]) * 180 / Math.PI; };
      await h.tween(1900, function (e, t) {
        cans.forEach(function (o) {
          const u = Math.max(0, Math.min(1, (t - o.k * 0.16) / 0.68));   // cada lata leva 68% do tempo
          const s = Anim.ease.inOut(u), r = o.r;
          const x = Anim.lerp(r.a[0], r.b[0], s), y = Anim.lerp(r.a[1], r.b[1], s);
          o.c.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + ang(r) + ') translate(-5 -3.2)');
          o.c.setAttribute('opacity', u <= 0 || u >= 1 ? 0 : Math.min(1, u * 8, (1 - u) * 6));
        });
      }, Anim.ease.linear);
      await finish(h, 'u5');
    }

    return {
      snap: function (s) { clearOv(); setImg(s); },
      play: async function (a, b, h) {
        if (a === 'u1' && b === 'u2') await ports(h);
        else if (a === 'u2' && b === 'u3') await depots(h);
        else if (a === 'u3' && b === 'u4') await routes(h);
        else if (a === 'u4' && b === 'u5') await plan(h);
      }
    };
  });
})();
