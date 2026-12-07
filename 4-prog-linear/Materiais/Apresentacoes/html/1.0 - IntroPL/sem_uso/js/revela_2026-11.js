/* Aula 1.0 (PO I) — figuras ilustrativas (item 9): a figura nova é revelada por recortes animados sobre a antiga.
 *
 * <span class="anim rv" data-anim="revela" data-rv="CENA" data-from=".." data-state="..">  envolve a <img> do frame.
 * Recorte = div com overflow:hidden na região (unidades da figura × escala) com a figura inteira dentro, deslocada;
 * o recorte é animado (cresce, desliza, varre com clip-path, carimbo). No fim os recortes saem e fica só a <img>
 * do PDF, então o estado final é sempre a figura original.
 *
 * Cenas (ligadas pelo ajustes_aula10.py, item 14):
 *   modelagem (frame 7, entrada)   o "Sistema do mundo" brota, a seta é traçada, os rótulos caem, a caixa da
 *                                  representação brota e a OBS aparece
 *   gwh       (frame 35, passo 2)  o círculo se desenha em volta de Dantzig, a seta é traçada, o nome entra palavra a palavra
 *   vs1       (frame 42, entrada)  o "VS" cai como carimbo e a figura treme
 *   vs2       (frame 42, passo 2)  as lágrimas escorrem e o texto azul é escrito linha a linha
 *   punch     (frame 43, entrada)  o cartão em branco (img/punch_vazio.png, gerada pelo ajustes) é perfurado coluna a coluna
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
    vs1: { W: 1299, H: 687 },
    vs2: { W: 1299, H: 687, prev: { src: 'img/dantzig_vs_assigment_1.png', W: 1299, H: 687 } },
    punch: { W: 300, H: 131 }
  };
  // círculo em volta de Dantzig (ajustado nos pixels brancos da figura 2, unidades = pt da figura)
  const RING = { cx: 100.24, cy: 26.86, r: 27.42, band: 3.2 };

  Anim.define('revela', function (host) {
    const img = host.querySelector('img'), name = host.dataset.rv, C = SC[name];
    const s = function () { return parseFloat(img.style.width) / C.W; };    // pt por unidade
    let ovs = [];
    function clear() { ovs.forEach(function (o) { o.remove(); }); ovs = []; img.style.visibility = ''; host.style.transform = ''; }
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
        const box = hid(crop([122, 10.2, 247.4, 39.6])), obs = hid(crop([52.5, 58, 141.5, 100.036]));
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
      // frame 42, entrada: carimbo do VS
      vs1: async function (h) {
        const r = [543, 247, 716, 357];
        cover(r); const vs = hid(crop(r)); vs.style.transformOrigin = '50% 55%';
        await h.wait(350);
        await h.tween(420, function (e, t) {
          vs.style.opacity = Math.min(1, t * 3);
          vs.style.transform = 'scale(' + Anim.lerp(2.6, 1, e) + ') rotate(' + Anim.lerp(-12, 0, e) + 'deg)';
        }, Anim.ease.out);
        await h.tween(260, function (e, t) { host.style.transform = 'translateX(' + (2.2 * Math.sin(t * Math.PI * 5) * (1 - t)) + 'pt)'; }, Anim.ease.linear);
        host.style.transform = '';
      },
      // frame 42, passo 2: lágrimas e texto
      vs2: async function (h) {
        img.style.visibility = 'hidden';
        prevOver();
        const tears = [[236, 290, 267, 362], [320, 280, 365, 342]].map(function (r) { return hid(crop(r)); });
        const lines = [[116, 524, 484, 563], [116, 561, 484, 598], [116, 596, 484, 633], [116, 630, 484, 668]].map(function (r) { return hid(crop(r)); });
        await h.wait(200);
        await h.all(tears.map(function (d, i) { return at(h, i * 180, function () { return wipe(h, d, 900, 'd'); }); }));
        await h.wait(150);
        for (let i = 0; i < lines.length; i++) await wipe(h, lines[i], 480);
      },
      // frame 43, entrada: o cartão é perfurado coluna a coluna
      punch: async function (h) {
        const k = s(), blank = crop([0, 0, C.W, C.H], 'img/punch_vazio.png');
        const head = el('div', 'rv-head', host); ovs.push(head);
        head.style.top = '0'; head.style.height = (C.H * k) + 'pt'; head.style.opacity = 0;
        const X0 = 4, X1 = 296, N = 80, dx = (X1 - X0) / N;
        await h.wait(300);
        head.style.opacity = 1;
        await h.tween(2600, function (e, t) {
          const x = t >= 1 ? C.W : X0 + dx * Math.floor(t * (N + 1));
          blank.style.clipPath = 'inset(0 0 0 ' + (x * k).toFixed(2) + 'pt)';
          head.style.left = (Math.min(x, C.W) * k) + 'pt';
        }, Anim.ease.linear);
        await h.tween(250, function (e) { head.style.opacity = 1 - e; }, Anim.ease.linear);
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
})();
