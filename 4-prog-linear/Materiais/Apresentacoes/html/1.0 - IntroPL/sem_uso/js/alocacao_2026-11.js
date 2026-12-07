/* PO I — aula 1.0: alocação de 4 soldados a 4 atividades (frames 39, 40) e respostas do frame 41.
 *
 * aloc (span.anim em volta da <img> de img/alocacaoN.svg; estados a1, a2, a3)
 *   a1 -> a2 (entrada do 39): cada soldado sai da coluna da esquerda e desliza pela linha até a atividade dele;
 *   a2 -> a3 (entrada do 40): os círculos vermelhos das aptidões se desenham um a um.
 *   No fim a <img> passa a mostrar a figura do PDF -> estado final = PDF.
 *   Frame 40 (data-troca): interação opcional, sem passo novo. Clicar num soldado e depois em outro troca as
 *   atividades dos dois (cada soldado fica na linha dele); aparece um painel com a soma das aptidões, a melhor soma
 *   encontrada e quantos dos 24 planos já foram vistos. Enquanto ninguém clica, o slide é a figura do PDF.
 * respostas (frame 41): as respostas em vermelho (NÃO!, Ainda não..., ...não, Talvez!) entram como um carimbo.
 *
 * Geometria das figuras alocacao*.pdf (unidades da figura; no slide × 0.8):
 *   grade: colunas x = 0.4 | 48.4 | 96.4 | 144.4 | 192.4 | 240.4 (soldados, AT1…AT4); linhas y = 48.4 + 48 i;
 *   soldado (40.96 × 40.96) em x = 3.92 + 48 c (c = 0 coluna da esquerda, 1…4 = AT1…AT4), y = 51.92 + 48 i;
 *   aptidão da célula (i, j) com origem em (88.45 + 48 j, 59.93 + 48 i); círculos: raio 5.66, traço 0.8, #8b0000.
 */
(function () {
  'use strict';
  const BLUE = '#0061a5', RED = '#8b0000';
  const S = 0.8;                                         // pt do slide por unidade da figura (192.64 / 240.8)
  const W12 = 240.8, W3 = 241.77, H = 244.802;           // larguras naturais (a 3 é mais larga: círculo da AT4)
  const SRC = { a1: 'img/alocacao1.svg', a2: 'img/alocacao2.svg', a3: 'img/alocacao3.svg' };
  const A = [[3, 2, 3, 7], [4, 3, 3, 5], [1, 7, 3, 3], [3, 5, 1, 3]];   // aptidão do soldado i na atividade j
  const PLAN = [1, 0, 2, 3];                             // plano do slide: soldado i -> AT(PLAN[i] + 1); soma 12
  const SZ = 40.96;
  // centros dos 4 círculos do PDF (desenhados à mão no Ipe); nas outras células, a média dos desvios
  const CIRC = { '0,1': [139.31, 57.33], '1,0': [91.6, 105.2], '2,2': [187.34, 152.435], '3,3': [235.215, 200.625] };
  const R = 5.66;
  function circ(i, j) { return CIRC[i + ',' + j] || [88.45 + 48 * j + 2.91, 59.93 + 48 * i - 3.04]; }
  const sx = function (c) { return 3.92 + 48 * c; }, sy = function (i) { return 51.92 + 48 * i; };
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  const NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  const sum = function (p) { return p.reduce(function (s, j, i) { return s + A[i][j]; }, 0); };

  const css = `
  .anim.aloc { display: block; position: relative; flex: none; line-height: 0; }
  .anim.aloc > img { display: block; }
  .al-ov { position: absolute; left: 0; top: 0; pointer-events: none; }
  .al-sd { position: absolute; overflow: hidden; will-change: transform; border-radius: 2pt; }
  .al-sd > img { position: absolute; display: block; max-width: none; }
  .al-sd.sel { box-shadow: 0 0 0 1.2pt ${BLUE}, 0 0 6pt 1pt rgba(0,97,165,.45); background: rgba(0,97,165,.06); }
  .al-svg { position: absolute; left: 0; top: 0; overflow: visible; }
  .al-hit { position: absolute; cursor: pointer; pointer-events: auto; border-radius: 2pt; }
  .al-hit:hover { background: rgba(0,97,165,.07); }
  .al-pan { position: absolute; top: ${(48.4 * S).toFixed(2)}pt; width: 100pt; line-height: 1.25; pointer-events: auto;
    font: 400 8.97pt/1.3 "LM Sans", sans-serif; color: #000; display: none; }
  .al-pan .al-lab { color: #444; }
  .al-pan .al-sum { font-size: 22pt; line-height: 1.1; color: ${BLUE}; font-variant-numeric: tabular-nums; margin-bottom: 4pt; }
  .al-pan .al-l { margin-top: 2pt; } .al-pan b { font-variant-numeric: tabular-nums; }
  .al-pan .al-msg { margin-top: 5pt; min-height: 23pt; color: #1a7f37; font-weight: 700; }
  .al-pan button { margin-top: 4pt; font: 400 8pt "LM Sans", sans-serif; color: ${BLUE}; background: #fff; border: 0.6pt solid #b7cde0;
    border-radius: 2pt; padding: 1.5pt 6pt; cursor: pointer; }
  .al-pan button:hover { background: #eef4f9; }
  @media print { .al-ov, .al-pan { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  Anim.define('aloc', function (host) {
    const img = host.querySelector('img');
    const frame = host.closest('section');
    const troca = host.hasAttribute('data-troca');
    host.style.width = img.style.width;                  // largura fixa: a figura 3 é 0.78 pt mais larga que a 1 e a 2
    let ov = null, svg = null, cur = null;

    function setImg(s) {
      img.setAttribute('src', SRC[s]);
      img.style.width = ((s === 'a3' ? W3 : W12) * S) + 'pt';
      img.style.height = (H * S) + 'pt';
    }
    function overlay() {
      if (ov) return ov;
      ov = el('div', 'al-ov', host);
      svg = sv('svg', { class: 'al-svg', width: (W3 * S) + 'pt', height: (H * S) + 'pt', viewBox: '0 0 ' + W3 + ' ' + H }, ov);
      return ov;
    }
    function clearOv() { if (ov) { ov.remove(); ov = null; svg = null; } }
    // soldado (recorte da coluna da esquerda da figura 1) na coluna c (0 = esquerda, 1…4 = AT1…AT4) da linha i
    function soldier(i, c) {
      const d = el('div', 'al-sd', overlay());
      d.style.left = (sx(c) * S) + 'pt'; d.style.top = (sy(i) * S) + 'pt';
      d.style.width = d.style.height = (SZ * S) + 'pt';
      const im = el('img', '', d); im.src = SRC.a1;
      im.style.width = (W12 * S) + 'pt'; im.style.height = (H * S) + 'pt';
      im.style.left = (-sx(0) * S) + 'pt'; im.style.top = (-sy(i) * S) + 'pt';
      return d;
    }
    function circle(i, j) {
      overlay(); const c = circ(i, j);
      return sv('circle', { cx: c[0], cy: c[1], r: R, fill: 'none', stroke: RED, 'stroke-width': 0.8 }, svg);
    }

    // a1 -> a2: os soldados entram nas células
    async function enter(h) {
      setImg('a1');
      const L = PLAN.map(function (j, i) { const d = soldier(i, 0); d.style.opacity = 0; return { d: d, dx: (sx(j + 1) - sx(0)) * S }; });
      await h.wait(200);
      await h.all(L.map(function (o, i) {
        return h.wait(i * 420).then(function () {
          o.d.style.opacity = 1;
          return h.tween(700, function (e, t) {
            o.d.style.transform = 'translate(' + (o.dx * e) + 'pt,' + (-7 * Math.sin(Math.PI * t)) + 'pt)';
          }, Anim.ease.inOut);
        });
      }));
      setImg('a2'); await h.wait(40); clearOv();
    }
    // a2 -> a3: os círculos se desenham
    async function draw(h) {
      setImg('a2');
      const order = [0, 1, 2, 3];
      const C = order.map(function (i) {
        const c = circle(i, PLAN[i]), len = 2 * Math.PI * R;
        c.setAttribute('stroke-dasharray', len); c.setAttribute('stroke-dashoffset', len);
        return { c: c, len: len };
      });
      await h.wait(250);
      await h.all(C.map(function (o, k) {
        return h.wait(k * 380).then(function () {
          return h.tween(520, function (e) {
            o.c.setAttribute('stroke-dashoffset', o.len * (1 - e));
            o.c.setAttribute('stroke-width', Anim.lerp(2.2, 0.8, e));
          }, Anim.ease.out);
        });
      }));
      setImg('a3'); await h.wait(40); clearOv();
    }

    // ---------- interação do frame 40: trocar soldados ----------
    let live = false, plan = PLAN.slice(), sel = null, seen = null, best = 0, busy = false, hits = [], S_ = [], C_ = [], gen = 0;
    let pan = null, pSum, pBest, pSeen, pMsg;
    function panel() {
      if (pan) return;
      pan = el('div', 'al-pan', host); pan.setAttribute('data-interactive', '');
      pan.style.left = (W3 * S + 12) + 'pt';
      el('div', 'al-lab', pan).textContent = 'Soma das aptidões';
      pSum = el('div', 'al-sum', pan);
      pBest = el('div', 'al-l', pan); pSeen = el('div', 'al-l', pan); pMsg = el('div', 'al-msg', pan);
      const b = el('button', '', pan); b.textContent = 'Voltar ao plano do slide';
      b.addEventListener('click', function () { reset(); });
    }
    function refresh() {
      const s = sum(plan);
      pSum.textContent = s;
      best = Math.max(best, s);
      pBest.innerHTML = 'Melhor até agora: <b>' + best + '</b>';
      pSeen.innerHTML = 'Planos vistos: <b>' + seen.size + '</b> de 24';
      pMsg.textContent = s === 20 ? 'Nenhum dos 24 planos passa de 20!' : '';
    }
    function hitAreas() {
      hits.forEach(function (x) { x.remove(); }); hits = [];
      if (!troca) return;
      for (let i = 0; i < 4; i++) {
        const d = el('div', 'al-hit', host); d.setAttribute('data-interactive', '');
        d.style.left = (sx(plan[i] + 1) * S) + 'pt'; d.style.top = (sy(i) * S) + 'pt';
        d.style.width = d.style.height = (SZ * S) + 'pt';
        d.addEventListener('click', function (e) { e.stopPropagation(); pick(i); });
        hits.push(d);
      }
    }
    function goLive() {                                   // figura 1 + soldados e círculos desenhados por cima
      live = true; setImg('a1'); clearOv();
      S_ = plan.map(function (j, i) { return soldier(i, j + 1); });
      C_ = plan.map(function (j, i) { return circle(i, j); });
      panel(); pan.style.display = 'block'; refresh();
    }
    function pick(i) {
      if (busy) return;
      if (!live) { seen = new Set([plan.join()]); best = 0; goLive(); }
      if (sel === null) { sel = i; S_[i].classList.add('sel'); return; }
      if (sel === i) { S_[i].classList.remove('sel'); sel = null; return; }
      const a = sel, b = i; sel = null;
      S_[a].classList.remove('sel');
      swap(a, b);
    }
    function swap(a, b) {
      busy = true;
      const g = gen, sa = S_[a], sb = S_[b], cA = C_[a], cB = C_[b];
      const ja = plan[a], jb = plan[b];
      const da = (jb - ja) * 48 * S, db = (ja - jb) * 48 * S;
      const ca0 = circ(a, ja), ca1 = circ(a, jb), cb0 = circ(b, jb), cb1 = circ(b, ja);
      const t0 = performance.now(), ms = 650;
      (function step(now) {
        if (g !== gen) return;                          // saiu do frame (ou voltou ao slide) no meio da troca
        const t = Math.min(1, (now - t0) / ms), e = Anim.ease.inOut(t), hop = -6 * Math.sin(Math.PI * t);
        sa.style.transform = 'translate(' + (da * e) + 'pt,' + hop + 'pt)';
        sb.style.transform = 'translate(' + (db * e) + 'pt,' + hop + 'pt)';
        cA.setAttribute('cx', Anim.lerp(ca0[0], ca1[0], e)); cA.setAttribute('cy', Anim.lerp(ca0[1], ca1[1], e));
        cB.setAttribute('cx', Anim.lerp(cb0[0], cb1[0], e)); cB.setAttribute('cy', Anim.lerp(cb0[1], cb1[1], e));
        if (t < 1) { requestAnimationFrame(step); return; }
        plan[a] = jb; plan[b] = ja;
        [a, b].forEach(function (i) {                     // fixa a posição nova sem transform
          S_[i].style.transform = ''; S_[i].style.left = (sx(plan[i] + 1) * S) + 'pt';
        });
        seen.add(plan.join()); refresh(); hitAreas(); busy = false;
      })(t0);
    }
    function reset() {
      gen++; live = false; sel = null; busy = false; plan = PLAN.slice(); S_ = []; C_ = [];
      clearOv(); if (pan) pan.style.display = 'none';
      setImg('a3'); hitAreas();
    }
    if (troca) window.addEventListener('beforeprint', reset);

    return {
      snap: function (s) {
        clearOv();
        if (troca) { reset(); if (s !== 'a3') { setImg(s); hits.forEach(function (x) { x.remove(); }); hits = []; } }
        else setImg(s);
        cur = s;
      },
      play: async function (a, b, h) {
        hits.forEach(function (x) { x.remove(); }); hits = [];
        if (a === 'a1' && b === 'a2') await enter(h);
        else if (a === 'a2' && b === 'a3') await draw(h);
        if (troca && b === 'a3') hitAreas();
      }
    };
  });

  // ---------- frame 41: as respostas entram como um carimbo ----------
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
