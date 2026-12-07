/* Aula 1.0 (PO I) — figuras ilustrativas (item 9): a figura nova é revelada por recortes animados sobre a antiga.
 *
 * <span class="anim rv" data-anim="revela" data-rv="CENA" data-from=".." data-state="..">  envolve a <img> do frame.
 * Recorte = div com overflow:hidden na região (unidades da figura × escala) com a figura inteira dentro, deslocada;
 * o recorte é animado (cresce, desliza, varre com clip-path, carimbo). No fim os recortes saem e fica só a <img>
 * do PDF, então o estado final é sempre a figura original.
 *
 * Cenas (ligadas pelo ajustes_aula10.py, item 13; numeração do PDF de 77 frames):
 *   modelagem (frame 7, entrada)   o "Sistema do mundo" brota, a seta é traçada, os rótulos caem, a caixa da
 *                                  representação brota e a OBS (agora texto, fora da figura) aparece; a figura está
 *                                  recortada (span.igc, só a parte de cima), o host fica dentro do recorte
 *   gwh       (frame 37, passo 2)  o círculo se desenha em volta de Dantzig, a seta é traçada, o nome entra palavra a palavra
 *   cartao    (frame 46, entrada)  o cartão em branco (img/tikz/cartao-vazio.svg, figmacros.EXTRAS) é perfurado coluna a
 *                                  coluna, com o caractere impresso na borda de cima
 * confronto (componente à parte, frame 45: foto, "VS" e a grade da designação em HTML/SVG, sem figura única)
 *   x -> a (entrada)   o "VS" cai como carimbo e a foto e a grade tremem
 *   a -> b (passo 2)   as lágrimas escorrem (a foto do passo 2 varre de cima para baixo sobre a do passo 1) e o texto
 *                      azul é escrito linha a linha
 */
(function () {
  'use strict';
  const BLUE = '#0061a5';
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }

  const css = `
  .anim.rv { display: block; position: relative; flex: none; line-height: 0; }
  .anim.rv > img { display: block; }
  .rv-ov { position: absolute; overflow: hidden; pointer-events: none; will-change: transform, opacity, clip-path; }
  .rv-ov > img { position: absolute; display: block; max-width: none; }
  .rv-cov { position: absolute; background: #fff; pointer-events: none; }
  .rv-head { position: absolute; width: 0.9pt; background: rgba(0,97,165,.75); box-shadow: 0 0 3pt rgba(0,97,165,.6); pointer-events: none; }
  @media print { .rv-ov, .rv-cov, .rv-head { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // cenas: W, H = tamanho natural da figura (unidades em que as regiões são dadas); a escala vem da largura da <img>
  const SC = {
    modelagem: { W: 247.4, H: 100.036 },
    gwh: { W: 310, H: 163.93, prev: { src: 'img/good_will_hunting1.svg', W: 310, H: 163 } },
    cartao: { W: 265.90, H: 117.40, prev: { src: 'img/tikz/cartao-vazio.svg', W: 265.90, H: 117.40 } }
  };
  // círculo em volta de Dantzig (ajustado nos pixels brancos da figura 2, unidades = pt da figura)
  const RING = { cx: 100.24, cy: 26.86, r: 27.42, band: 3.2 };

  Anim.define('revela', function (host) {
    const img = host.querySelector('img'), name = host.dataset.rv, C = SC[name];
    const s = function () { return parseFloat(img.style.width) / C.W; };    // pt por unidade
    let ovs = [], touched = [];
    function clear() {
      ovs.forEach(function (o) { o.remove(); }); ovs = []; img.style.visibility = ''; host.style.transform = '';
      touched.forEach(function (e) { e.style.opacity = ''; e.style.transform = ''; }); touched = [];
    }
    // recorte da figura src (W×H unidades) na região r = [x0, y0, x1, y1]
    function crop(r, src, W, H) {
      const k = s(), d = el('div', 'rv-ov', host), im = el('img', '', d);
      im.src = src || img.getAttribute('src');
      im.style.width = ((W || C.W) * k) + 'pt'; im.style.height = ((H || C.H) * k) + 'pt';
      d.style.left = (r[0] * k) + 'pt'; d.style.top = (r[1] * k) + 'pt';
      d.style.width = ((r[2] - r[0]) * k) + 'pt'; d.style.height = ((r[3] - r[1]) * k) + 'pt';
      im.style.left = (-r[0] * k) + 'pt'; im.style.top = (-r[1] * k) + 'pt';
      ovs.push(d); return d;
    }
    function cover(r) {
      const k = s(), d = el('div', 'rv-cov', host);
      d.style.left = (r[0] * k) + 'pt'; d.style.top = (r[1] * k) + 'pt';
      d.style.width = ((r[2] - r[0]) * k) + 'pt'; d.style.height = ((r[3] - r[1]) * k) + 'pt';
      ovs.push(d); return d;
    }
    // a figura anterior inteira por cima (passo novo: a <img> do passo já é a figura nova)
    function prevOver() { const P = C.prev; return crop([0, 0, P.W, P.H], P.src, P.W, P.H); }
    const hid = function (d) { d.style.opacity = 0; return d; };

    // efeitos
    function pop(h, d, ms, from) {
      d.style.transformOrigin = '50% 50%';
      return h.tween(ms || 450, function (e, t) {
        d.style.opacity = Math.min(1, t * 3); d.style.transform = 'scale(' + Anim.lerp(from || 0.4, 1, e) + ')';
      }, Anim.ease.back);
    }
    function fade(h, d, ms, dy) {
      return h.tween(ms || 400, function (e, t) {
        d.style.opacity = t; if (dy) d.style.transform = 'translateY(' + (dy * (1 - e)) + 'pt)';
      }, Anim.ease.out);
    }
    function wipe(h, d, ms, dir) {                          // dir: 'r' (esquerda→direita) ou 'd' (cima→baixo)
      d.style.opacity = 1;
      return h.tween(ms || 400, function (e) {
        const p = (100 * (1 - e)).toFixed(2) + '%';
        d.style.clipPath = dir === 'd' ? 'inset(0 0 ' + p + ' 0)' : 'inset(0 ' + p + ' 0 0)';
      }, Anim.ease.inOut);
    }
    // anel: setor de coroa circular que gira a partir do topo (clip-path em px do recorte)
    function ring(h, d, ms) {
      const k = s() * 4 / 3, R = RING, x0 = R.cx - R.r - R.band - 1, y0 = R.cy - R.r - R.band - 1;
      const cx = (R.cx - x0) * k, cy = (R.cy - y0) * k, r1 = (R.r - R.band) * k, r2 = (R.r + R.band) * k;
      const P = function (r, a) { return (cx + r * Math.sin(a)).toFixed(2) + ' ' + (cy - r * Math.cos(a)).toFixed(2); };
      d.style.opacity = 1;
      return h.tween(ms || 800, function (e) {
        // arco em duas metades (cada uma ≤ 180°): na volta completa um arco único degenera e o anel some
        const a = Math.max(0.002, e * 2 * Math.PI), A2 = r2.toFixed(2) + ' ' + r2.toFixed(2) + ' 0 0 ', A1 = r1.toFixed(2) + ' ' + r1.toFixed(2) + ' 0 0 ';
        d.style.clipPath = 'path("M' + P(r2, 0) + ' A' + A2 + '1 ' + P(r2, a / 2) + ' A' + A2 + '1 ' + P(r2, a) +
          ' L' + P(r1, a) + ' A' + A1 + '0 ' + P(r1, a / 2) + ' A' + A1 + '0 ' + P(r1, 0) + ' Z")';
      }, Anim.ease.inOut);
    }
    const at = function (h, ms, f) { return h.wait(ms).then(f); };

    const PLAY = {
      // frame 7: a figura se monta
      modelagem: async function (h) {
        img.style.visibility = 'hidden';
        const blob = hid(crop([-1, -1.5, 58.5, 44])), arrow = hid(crop([62, 19.3, 119.6, 26.6]));
        const lt = hid(crop([61.5, 6, 114.5, 18.6])), lb = hid(crop([61.5, 26.6, 115, 38.5]));
        const box = hid(crop([122, 10.2, 247.4, 39.6]));
        // a OBS é texto (minipage depois da figura), não está mais na figura
        const obs = host.closest('section').querySelector('.minipage') || el('div', '', null);
        obs.style.opacity = 0; touched.push(obs);
        await h.all([
          at(h, 150, function () { return pop(h, blob, 520, 0.3); }),
          at(h, 650, function () { return wipe(h, arrow, 500); }),
          at(h, 800, function () { return fade(h, lt, 380, -5); }),
          at(h, 900, function () { return fade(h, lb, 380, 5); }),
          at(h, 1200, function () { return pop(h, box, 520, 0.5); }),
          at(h, 1900, function () { return fade(h, obs, 700); })
        ]);
      },
      // frame 35, passo 2: círculo, seta e nome
      gwh: async function (h) {
        img.style.visibility = 'hidden';
        prevOver();
        const R = RING, rg = hid(crop([R.cx - R.r - R.band - 1, R.cy - R.r - R.band - 1, R.cx + R.r + R.band + 1, R.cy + R.r + R.band + 1]));
        // a faixa do anel alcança o começo da seta (x = 128.66): um pedaço da figura 1 o cobre até a seta ser traçada
        const P = C.prev; crop([128.7, 24.4, 131.6, 31.2], P.src, P.W, P.H);
        const arrow = hid(crop([128.2, 24.4, 145, 31.2]));
        const words = [[146.5, 18.5, 201.5, 38], [206.5, 18.5, 219.8, 38], [223.4, 18.5, 280, 38]].map(function (r) { return hid(crop(r)); });
        await h.wait(200);
        await ring(h, rg, 900);
        await wipe(h, arrow, 280);
        for (let i = 0; i < words.length; i++) { await wipe(h, words[i], i === 1 ? 120 : 300); await h.wait(60); }
      },
      // frame 46, entrada: o cartão em branco é perfurado coluna a coluna (as 34 colunas do texto; as outras ficam em branco)
      cartao: async function (h) {
        const blank = prevOver();
        const head = el('div', 'rv-head', host); ovs.push(head);
        head.style.top = '0'; head.style.height = C.H + 'pt'; head.style.opacity = 0;
        // centro da coluna c (pt da figura): 0.2 (meia linha da borda) + 36 * (0.251 + 0.087 (c - 1)) (escala 0.5 in)
        const xc = function (c) { return 0.2 + 36 * (0.251 + 0.087 * (c - 1)); }, N = 34;
        await h.wait(300);
        head.style.opacity = 1;
        await h.tween(2300, function (e, t) {
          const c = Math.min(N, Math.floor(t * N) + 1), x = t >= 1 ? xc(N) + 1.6 : xc(c) - 1.6 + 3.13 * (t * N - c + 1);
          const cut = Math.max(0, xc(Math.floor(t * N) + 1) - 1.6);
          blank.style.clipPath = 'inset(0 0 0 ' + (t >= 1 ? xc(N) + 1.6 : cut).toFixed(2) + 'pt)';
          head.style.left = x.toFixed(2) + 'pt';
        }, Anim.ease.linear);
        await h.tween(250, function (e) { head.style.opacity = 1 - e; blank.style.opacity = 1 - e; }, Anim.ease.linear);
      }
    };

    return {
      snap: function () { clear(); },
      play: async function (a, b, h) {
        clear();
        if (a === b || !PLAY[name]) return;
        await PLAY[name](h);
      }
    };
  });

  // ---------- frame 45: o confronto ----------
  Anim.define('confronto', function (host) {
    const sec = host.closest('section'), box = sec.querySelector('.confronto');
    let tmp = [], touched = [];
    function clear() {
      tmp.forEach(function (e) { e.remove(); }); tmp = [];
      touched.forEach(function (e) { e.style.opacity = ''; e.style.transform = ''; e.style.clipPath = ''; e.style.display = ''; });
      touched = [];
    }
    const T = function (e) { touched.push(e); return e; };
    return {
      snap: clear,
      play: async function (a, b, h) {
        clear();
        if (!box) return;
        if (a === 'x' && b === 'a') {
          const vs = T(box.querySelector('.cf-vs')), shake = [box.querySelector('.cf-foto[data-only="1"]'), box.querySelector('.cf-desig')].filter(Boolean).map(T);
          vs.style.opacity = 0; vs.style.transformOrigin = '50% 55%';
          await h.wait(350);
          await h.tween(420, function (e, t) {
            vs.style.opacity = Math.min(1, t * 3);
            vs.style.transform = 'scale(' + Anim.lerp(2.6, 1, e) + ') rotate(' + Anim.lerp(-12, 0, e) + 'deg)';
          }, Anim.ease.out);
          await h.tween(260, function (e, t) {
            shake.forEach(function (d) { d.style.transform = 'translateX(' + (2.2 * Math.sin(t * Math.PI * 5) * (1 - t)).toFixed(2) + 'pt)'; });
          }, Anim.ease.linear);
        } else if (a === 'a' && b === 'b') {
          const f1 = box.querySelector('.cf-foto[data-only="1"]'), f2 = T(box.querySelector('.cf-foto[data-only="2"]'));
          const lines = Array.prototype.slice.call(box.querySelectorAll('.cf-txt > span')).map(T);
          // a foto do passo 1 fica por baixo enquanto a do passo 2 (com as lágrimas) varre de cima para baixo
          const c = f1.cloneNode(true); c.removeAttribute('data-only'); c.style.visibility = 'visible'; c.style.display = '';
          c.classList.remove('ov-gone'); f2.parentNode.insertBefore(c, f2); tmp.push(c);
          lines.forEach(function (l) { l.style.clipPath = 'inset(0 100% 0 0)'; });
          f2.style.clipPath = 'inset(0 0 100% 0)';
          await h.wait(200);
          await h.tween(1000, function (e) { f2.style.clipPath = 'inset(0 0 ' + (100 * (1 - e)).toFixed(2) + '% 0)'; }, Anim.ease.inOut);
          await h.wait(150);
          for (let i = 0; i < lines.length; i++) {
            const l = lines[i];
            await h.tween(420, function (e) { l.style.clipPath = 'inset(0 ' + (100 * (1 - e)).toFixed(2) + '% 0 0)'; }, Anim.ease.inOut);
          }
        }
        clear();
      }
    };
  });
})();
