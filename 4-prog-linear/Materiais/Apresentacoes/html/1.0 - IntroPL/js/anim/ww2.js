/* Aula 1.0 (PO I) — WW2: do mundo ao modelo (item 6; frames 29–33, entrada de cada frame).
 *
 * <span class="anim ww2" data-anim="ww2" data-from="WW2_k" data-state="WW2_k+1">  envolve a <img> (ajustes_aula10.py, item 15).
 * Dados: js/anim/dados/ww2.js (ferramentas/figura_camadas.py sobre ../img/WW2_1…6.pdf; o texto "WWII" e a foto ficam
 * só na <img>). A <img> mostra a figura de partida; por cima, um SVG com a geometria do PDF faz a passagem:
 *   1→2 (29) as caixas vermelhas do maquinário se desenham uma a uma, da esquerda para a direita
 *   2→3 (30) os círculos azuis (pessoas) brotam
 *   3→4 (31) os triângulos (recursos naturais) caem no lugar
 *   4→5 e 5→6: não usados desde 2026-11-16 (os frames 32 e 33 viraram o tabuleiro de hexágonos: estados "mapa" e
 *        "rel", desenhados por js/anim/tabuleiro.js; o fim da animação deixa de ser igual ao PDF, a pedido do professor)
 * No fim a <img> passa a mostrar a figura de chegada (estado final = figura do PDF) e o SVG sai.
 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function sv(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  const css = `
  .anim.ww2 { display: block; position: relative; flex: none; line-height: 0; }
  .anim.ww2 > img { display: block; }
  .ww2-ov { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
  .ww2-fade { position: absolute; left: 0; top: 0; background: #fff; pointer-events: none; }
  .ww2-fade > img { display: block; }
  @media print { .ww2-ov, .ww2-fade { display: none !important; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  Anim.define('ww2', function (host) {
    const img = host.querySelector('img');
    const D = (Anim.figData || {}).ww2;
    if (!D) { console.warn('ww2: dados ausentes'); return { snap: function () {} }; }
    const W = D.W, H = D.H;
    const S = {};                                           // estado -> lista de itens (sem repetição, sem texto)
    Object.keys(D.states).forEach(function (k) {
      const seen = new Set();
      S[k] = D.states[k].filter(function (i) { if (seen.has(i) || D.items[i].t !== 'p') return false; seen.add(i); return true; });
    });
    let ov = null, fadeDiv = null;
    function setImg(state) { img.setAttribute('src', 'img/' + state + '.svg'); }
    function clear() { if (ov) { ov.remove(); ov = null; } if (fadeDiv) { fadeDiv.remove(); fadeDiv = null; } }
    function overlay() {
      ov = sv('svg', { class: 'ww2-ov', width: img.style.width, height: img.style.height, viewBox: '0 0 ' + W + ' ' + H }, host);
      return ov;
    }
    function draw(i, parent, noFill) {
      const it = D.items[i], e = sv('path', { d: it.d, fill: (!noFill && it.f) || 'none' }, parent);
      if (it.eo) e.setAttribute('fill-rule', 'evenodd');
      if (it.s) { e.setAttribute('stroke', it.s); e.setAttribute('stroke-width', it.w); }
      if (it.lj) e.setAttribute('stroke-linejoin', it.lj);
      if (it.lc) e.setAttribute('stroke-linecap', it.lc);
      return e;
    }
    const cx = function (i) { const b = D.items[i].b; return (b[0] + b[2]) / 2; };
    const cy = function (i) { const b = D.items[i].b; return (b[1] + b[3]) / 2; };
    const byX = function (L) { return L.slice().sort(function (a, b) { return cx(a) - cx(b); }); };
    const fresh = function (a, b) { const A = new Set(S[a]); return S[b].filter(function (i) { return !A.has(i); }); };
    const stag = function (h, L, gap, f) { return h.all(L.map(function (x, k) { return h.wait(k * gap).then(function () { return f(x, k); }); })); };

    // traço que se desenha (pathLength = 1)
    function trace(h, e, ms) {
      e.setAttribute('pathLength', 1); e.setAttribute('stroke-dasharray', '1 1'); e.setAttribute('stroke-dashoffset', 1);
      e.style.opacity = 1;
      return h.tween(ms, function (t) { e.setAttribute('stroke-dashoffset', 1 - t); }, Anim.ease.inOut)
        .then(function () { e.removeAttribute('stroke-dasharray'); e.removeAttribute('stroke-dashoffset'); });
    }
    function popAt(h, e, x, y, ms, from, dy) {
      e.style.transformBox = 'view-box'; e.style.transformOrigin = x + 'px ' + y + 'px';
      return h.tween(ms, function (t, r) {
        e.style.opacity = Math.min(1, r * 3);
        e.style.transform = 'translate(0,' + ((dy || 0) * (1 - t)) + 'px) scale(' + Anim.lerp(from, 1, t) + ')';
      }, Anim.ease.back);
    }

    const PLAY = {
      // as caixas do maquinário se desenham
      'WW2_1>WW2_2': function (h) {
        const g = overlay(), L = byX(fresh('WW2_1', 'WW2_2'));
        const E = L.map(function (i) { const e = draw(i, g); e.style.opacity = 0; return e; });
        return stag(h, E, 150, function (e) { return trace(h, e, 520); });
      },
      // as pessoas (círculos) brotam
      'WW2_2>WW2_3': function (h) {
        const g = overlay(), L = byX(fresh('WW2_2', 'WW2_3'));
        return stag(h, L, 70, function (i) { const e = draw(i, g); e.style.opacity = 0; return popAt(h, e, cx(i), cy(i), 420, 0.1); });
      },
      // os recursos (triângulos) caem
      'WW2_3>WW2_4': function (h) {
        const g = overlay(), L = byX(fresh('WW2_3', 'WW2_4'));
        return stag(h, L, 220, function (i) { const e = draw(i, g); e.style.opacity = 0; return popAt(h, e, cx(i), D.items[i].b[3], 480, 0.6, -22); });
      },
      // as formas ficam sólidas e a foto se dissolve
      'WW2_4>WW2_5': async function (h) {
        const g = overlay(), L = byX(S.WW2_5);
        const E = L.map(function (i) { const e = draw(i, g); e.style.opacity = 0; return e; });
        await h.wait(150);
        await stag(h, E, 35, function (e) { return h.tween(320, function (t) { e.style.opacity = t; }, Anim.ease.out); });
        await h.wait(250);
        fadeDiv = el('div', 'ww2-fade', host); fadeDiv.style.opacity = 0;
        const im = el('img', '', fadeDiv); im.src = 'img/WW2_5.svg'; im.style.width = img.style.width; im.style.height = img.style.height;
        await h.tween(1100, function (t) { fadeDiv.style.opacity = t; }, Anim.ease.inOut);
      },
      // as ligações se traçam
      'WW2_5>WW2_6': function (h) {
        const g = overlay(), L = fresh('WW2_5', 'WW2_6');
        L.sort(function (a, b) { return D.items[a].b[0] - D.items[b].b[0]; });
        const E = L.map(function (i) { const e = draw(i, g, true); e.style.opacity = 0; return e; });
        return stag(h, E, 55, function (e) { return trace(h, e, 420); });
      }
    };

    // frames 32–33: tabuleiro de hexágonos (js/anim/tabuleiro.js); a <img> fica oculta, só para manter o lugar
    let board = null;
    const isBoard = function (s) { return s === 'mapa' || s === 'rel'; };
    const getBoard = function () { if (!board && Anim.ww2Board) board = Anim.ww2Board(host, img, D); return board; };
    return {
      snap: function (s) {
        clear();
        if (isBoard(s) && getBoard()) { setImg('WW2_4'); img.style.visibility = 'hidden'; board.render(s); return; }
        if (board) board.remove();
        img.style.visibility = ''; setImg(s);
      },
      play: async function (a, b, h) {
        clear();
        if (isBoard(b) && getBoard()) {
          if (a === 'WW2_4' && b === 'mapa') { board.remove(); img.style.visibility = ''; setImg('WW2_4'); await board.toMap(h); }
          else if (a === 'mapa' && b === 'rel') { img.style.visibility = 'hidden'; await board.toRel(h); }
          return;                                     // o core chama snap(b) no fim e redesenha o estado final
        }
        setImg(a);
        const f = PLAY[a + '>' + b];
        if (f) await f(h);
        setImg(b);
        await h.wait(40);
        clear();
      }
    };
  });
})();
