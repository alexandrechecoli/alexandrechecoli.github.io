/* Aula 1.0 (PO I) — a força bruta do 70! (frames 45-48: um caso por frame, em duas colunas; 49: a régua do resumo).
 * Ligado pelo ajustes_aula10.py (fb_host), sem passo novo.
 *
 * Os desenhos vêm de js/anim/dados/forcabruta_cenas.js (window.FB_CENAS), gerado por ferramentas/forcabruta_cenas.py, o
 * mesmo código que gera o TikZ do PDF: o fim de cada animação é o desenho do PDF. O componente desenha por cima da
 * figura do PDF (as <img> ficam embaixo, para a impressão).
 *
 * fbcena  (data-caso 1..4, estados 0,1,2; data-from="0")
 *   entrada (0 -> 1): a cena se monta. 1-2: o computador sobe, bobinas girando e luzes piscando (2: traços de
 *   velocidade e o selo ×1000); 3: a Terra aparece e é coberta de computadores da esquerda para a direita; 4: a Terra
 *   coberta, o gomo cortado mostra que ela é cheia por dentro, e o zoom para trás revela as outras Terras.
 *   passo 2 (1 -> 2): o relógio corre do big bang até hoje (com os anos sobre o ponto), o contador de alocações sobe,
 *   a barra "verificadas / 70!" enche (só no caso 4 dá para ver: 39%) e a porcentagem aparece.
 * fbregua (estados 0,1; data-from="0"): a trilha azul corre pela régua e cada cenário brota quando ela passa por ele.
 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const D = window.FB_CENAS;
  if (!D) { console.warn('forcabruta: falta FB_CENAS'); return; }
  const ANOS = 13.8e9;

  function sv(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function sci(x) {
    if (x < 1e4) return String(Math.round(x));
    let e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e);
    if (Math.round(m * 10) / 10 >= 10) { m /= 10; e++; }
    return m.toFixed(1) + ' × 10^' + e;
  }
  // texto com "10^n" -> tspans (expoente menor e elevado), como o \textsuperscript do PDF
  function setTexto(t, s, size) {
    while (t.firstChild) t.removeChild(t.firstChild);
    s.split(/(10\^−?\d+)/).forEach(function (p) {
      const m = /^10\^(−?\d+)$/.exec(p);
      if (m) {
        t.appendChild(document.createTextNode('10'));
        const sup = sv('tspan', { dy: -0.36 * size, 'font-size': 0.7 * size }, t); sup.textContent = m[1];
        const vz = sv('tspan', { dy: 0.36 * size }, t); vz.textContent = '​';
      } else if (p) t.appendChild(document.createTextNode(p));
    });
  }
  const FAM = function (size) { return size <= 8.5 ? '"LM Sans 8", "LM Sans", sans-serif' : '"LM Sans", sans-serif'; };

  // desenha a lista de itens; devolve os elementos por tag e os que dependem do passo
  function desenhar(svg, itens) {
    const defs = sv('defs', null, svg);
    const pilha = [svg], tags = {}, passo = [];
    let nclip = 0;
    const id = 'fb' + Math.random().toString(36).slice(2, 8);
    function marca(tag, e) { if (tag) (tags[tag] = tags[tag] || []).push(e); }
    itens.forEach(function (it) {
      const par = pilha[pilha.length - 1];
      if (it.t === 'grp') {
        const g = sv('g', null, par); g._it = it;
        marca(it.tag, g); if (it.js) g.style.display = 'none';
        pilha.push(g); return;
      }
      if (it.t === 'endgrp' || it.t === 'endclip') { pilha.pop(); return; }
      if (it.t === 'clip') {
        const cp = sv('clipPath', { id: id + 'c' + (++nclip) }, defs);
        sv('circle', { cx: it.cx, cy: it.cy, r: it.r }, cp);
        pilha.push(sv('g', { 'clip-path': 'url(#' + id + 'c' + nclip + ')' }, par)); return;
      }
      let e;
      const a = { fill: it.fill ? '#' + it.fill : 'none' };
      if (it.stroke) { a.stroke = '#' + it.stroke; a['stroke-width'] = it.sw || 0.4; }
      if (it.op != null) a.opacity = it.op;
      if (it.cap) a['stroke-linecap'] = it.cap;
      if (it.t === 'rect') {
        Object.assign(a, { x: it.x, y: it.y, width: it.w, height: it.h });
        if (it.rx) { a.rx = it.rx; a.ry = it.rx; }
        e = sv('rect', a, par);
      } else if (it.t === 'circle') {
        Object.assign(a, { cx: it.cx, cy: it.cy, r: it.r }); e = sv('circle', a, par);
      } else if (it.t === 'path') {
        a.d = it.d.map(function (s) { return s[0] === 'Z' ? 'Z' : s[0] + s.slice(1).join(' '); }).join(' ');
        e = sv('path', a, par);
      } else if (it.t === 'text') {
        e = sv('text', { x: it.x, y: it.y, fill: '#' + it.fill, 'font-size': it.size, 'font-family': FAM(it.size),
          'text-anchor': it.anchor }, par);
        setTexto(e, it.s, it.size);
      }
      e._it = it;
      marca(it.tag, e);
      if (it.on) passo.push(e);
    });
    return { tags: tags, passo: passo, defs: defs, id: id };
  }
  function mostrarPasso(R, st) {
    R.passo.forEach(function (e) { e.style.display = (e._it.on === st) ? '' : 'none'; });
  }
  function host(hostEl, w, h) {
    const p = hostEl.parentNode;               // o <p class="imgs"> da figura
    p.style.position = 'relative';
    hostEl.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;';
    return sv('svg', { viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'none',
      style: 'position:absolute;left:0;top:0;width:100%;height:100%;background:#fff;overflow:hidden' }, hostEl);
  }
  const st = document.createElement('style');
  st.textContent = '@media print { .fbc-host { display: none !important; } }';
  document.head.appendChild(st);

  // ---------- os 4 casos ----------
  Anim.define('fbcena', function (hostEl) {
    const k = (+hostEl.dataset.caso) - 1;
    const C = D.casos[k];
    const svg = host(hostEl, D.W, D.H);
    const R = desenhar(svg, D.cenas[k]);
    // cena recortada na área dela (no zoom do caso 4 as Terras não passam para a linha do tempo)
    const cp = sv('clipPath', { id: R.id + 'v' }, R.defs); sv('rect', { x: 0, y: 0, width: D.W, height: 114 }, cp);
    const cena = R.tags.cena[0]; cena.setAttribute('clip-path', 'url(#' + R.id + 'v)');
    const T = function (tag) { return R.tags[tag] || []; };
    const luzes = T('luz'), bob = T('bobina'), quad = T('quad');
    const ver2 = T('ver').filter(function (e) { return e._it.on === 2; })[0];
    const dot2 = T('dot').filter(function (e) { return e._it.on === 2; })[0];
    const prog = T('prog')[0], fill = T('fill')[0], pct = T('pct')[0];
    const aneis = T('anel');   // big bang: os anéis se abrem do núcleo (r 3.4) quando o relógio começa
    function abrir(e) {
      aneis.forEach(function (c, i) {
        const u = Anim.ease.out(Math.max(0, Math.min(1, (e - 0.04 * i) / 0.16)));
        c.setAttribute('r', 3.4 + (c._it.r - 3.4) * u); c.setAttribute('opacity', c._it.op * u);
      });
    }
    const ano = sv('text', { 'font-size': 7, 'font-family': FAM(7), fill: '#0061a5', 'text-anchor': 'middle', y: 116 }, svg);
    let gomo = null;
    const CORES = ['#6e8197', '#6e8197', '#f0b429', '#8fd18a'];

    function girar(ang) {
      bob.forEach(function (g) { g.setAttribute('transform', 'rotate(' + (ang * g._it.dir) + ' ' + g._it.cx + ' ' + g._it.cy + ')'); });
    }
    function piscar(n) {
      for (let i = 0; i < n; i++) luzes[(Math.random() * luzes.length) | 0].setAttribute('fill', CORES[(Math.random() * 4) | 0]);
    }
    function reset(stt) {
      mostrarPasso(R, Math.max(1, +stt));
      abrir(1);
      cena.style.opacity = +stt === 0 ? 0 : 1;
      girar(0);
      luzes.forEach(function (e) { e.setAttribute('fill', '#' + e._it.fill); });
      quad.forEach(function (e) { e.setAttribute('opacity', e._it.op); });
      ['pc', 'vel', 'selo', 'terra', 'terras', 'rot40'].forEach(function (t) {
        T(t).forEach(function (g) { g.style.opacity = ''; g.removeAttribute('transform'); });
      });
      T('terraGrande').forEach(function (g) { g.style.display = 'none'; g.style.opacity = ''; g.removeAttribute('transform'); });
      if (gomo) gomo.setAttribute('d', '');
      if (prog) prog.setAttribute('d', 'M16 124 L184 124');
      if (dot2) dot2.setAttribute('cx', 184);
      if (fill) fill.setAttribute('width', fill._it.w);
      if (ver2) setTexto(ver2, ver2._it.s, 8);
      if (pct) pct.style.opacity = '';
      ano.textContent = '';
      if (typeof resposta !== 'undefined') resposta.forEach(function (e) { e.style.opacity = ''; });
    }
    function anosTxt(u) {
      const a = ANOS * u;
      if (a < 1e9) return Math.round(a / 1e6) + ' milhões de anos';
      return (a / 1e9).toFixed(1) + ' bilhões de anos';
    }

    async function entrada(h) {
      cena.style.opacity = 1;
      if (k <= 1) {
        const pc = T('pc')[0], vel = T('vel')[0], selo = T('selo')[0];
        if (vel) vel.style.opacity = 0;
        if (selo) selo.style.opacity = 0;
        let ult = 0;
        const v = k === 1 ? 4 : 1;
        await h.tween(1400, function (e, t) {
          pc.style.opacity = Math.min(1, t * 2.5);
          pc.setAttribute('transform', 'translate(0,' + (16 * (1 - Anim.ease.out(Math.min(1, t * 1.6)))) + ')');
          girar(360 * v * t);
          const now = performance.now(); if (now - ult > 260 / v) { piscar(2 + v); ult = now; }
        }, Anim.ease.linear);
        girar(0);
        if (k === 1) {
          const cx = 178, cy = 18;
          await h.tween(500, function (e, t) {
            vel.style.opacity = t; selo.style.opacity = Math.min(1, t * 2);
            selo.setAttribute('transform', 'translate(' + cx + ',' + cy + ') scale(' + (2.2 - 1.2 * e) + ') translate(' + (-cx) + ',' + (-cy) + ')');
          }, Anim.ease.back);
        }
        luzes.forEach(function (e) { e.setAttribute('fill', '#' + e._it.fill); });
      } else if (k === 2) {
        const tr = T('terra')[0];
        quad.forEach(function (e) { e.setAttribute('opacity', 0); });
        await h.tween(500, function (e, t) { tr.style.opacity = t; });
        await h.tween(2200, function (e) {
          quad.forEach(function (q) { q.setAttribute('opacity', q._it.op * Math.max(0, Math.min(1, (e * 1.2 - q._it.ordem) * 8))); });
        }, Anim.ease.linear);
      } else {
        const tg = T('terraGrande')[0], terras = T('terras')[0], rot = T('rot40')[0];
        const cx = tg._it.cx, cy = tg._it.cy, r = tg._it.r;
        terras.style.opacity = 0; rot.style.opacity = 0;
        tg.style.display = ''; tg.style.opacity = 0;
        if (!gomo) {   // o gomo cortado: o interior cheio de computadores (padrão de quadradinhos)
          const pat = sv('pattern', { id: R.id + 'p', width: 2.6, height: 2.6, patternUnits: 'userSpaceOnUse' }, R.defs);
          sv('rect', { width: 2.6, height: 2.6, fill: '#4a5d73', stroke: '#b9c7d6', 'stroke-width': 0.35 }, pat);
          gomo = sv('path', { fill: 'url(#' + R.id + 'p)', stroke: '#5b7a99', 'stroke-width': 0.9 }, tg);
        }
        const fatia = function (a) {
          if (a <= 0) { gomo.setAttribute('d', ''); return; }
          const rad = a * Math.PI / 180;
          gomo.setAttribute('d', 'M' + cx + ',' + cy + ' L' + cx + ',' + (cy - r) + ' A' + r + ',' + r + ' 0 0 1 ' +
            (cx + r * Math.sin(rad)) + ',' + (cy - r * Math.cos(rad)) + ' Z');
        };
        fatia(0);
        await h.tween(500, function (e, t) { tg.style.opacity = t; });
        await h.tween(800, function (e) { fatia(90 * e); }, Anim.ease.out);
        await h.wait(500);
        // zoom para trás: a grade de Terras pequenas começa ampliada (a do centro do tamanho da grande)
        const S0 = r / D.rp;
        await h.tween(2600, function (e, t) {
          const s = Math.exp(Math.log(S0) * (1 - e));
          terras.setAttribute('transform', 'translate(' + cx + ',' + cy + ') scale(' + s + ') translate(' + (-cx) + ',' + (-cy) + ')');
          terras.style.opacity = Math.min(1, t * 4);
          tg.setAttribute('transform', 'translate(' + cx + ',' + cy + ') scale(' + (s / S0) + ') translate(' + (-cx) + ',' + (-cy) + ')');
          tg.style.opacity = Math.max(0, 1 - t * 4);
        }, Anim.ease.inOut);
        tg.style.display = 'none'; terras.removeAttribute('transform');
        await h.tween(400, function (e, t) { rot.style.opacity = t; });
      }
    }

    // a resposta (e a explicação) do passo 2, na coluna da esquerda: só entram quando a barra para
    const resposta = Array.prototype.slice.call(hostEl.closest('section').querySelectorAll('.column [data-on="2-"]'));
    async function corre(h) {
      if (fill) fill.setAttribute('width', 0);
      if (pct) pct.style.opacity = 0;
      resposta.forEach(function (e) { e.style.opacity = 0; });
      let ult = 0;
      await h.tween(3600, function (e) {
        const x = 16 + 168 * e;
        prog.setAttribute('d', 'M16 124 L' + x + ' 124');
        dot2.setAttribute('cx', x);
        abrir(e);
        ano.setAttribute('x', Math.max(34, Math.min(166, x))); ano.textContent = e > 0.02 ? anosTxt(e) : '';
        setTexto(ver2, e > 0 ? sci(C.total * e) : '0', 8);
        if (k <= 1) {
          girar(360 * (k === 1 ? 6 : 1.5) * e);
          const now = performance.now(); if (now - ult > (k === 1 ? 50 : 200)) { piscar(k === 1 ? 6 : 3); ult = now; }
        }
      }, Anim.ease.linear);
      abrir(1);
      girar(0); luzes.forEach(function (e) { e.setAttribute('fill', '#' + e._it.fill); });
      setTexto(ver2, ver2._it.s, 8); ano.textContent = '';
      if (fill) await h.tween(900, function (e) { fill.setAttribute('width', fill._it.w * e); }, Anim.ease.out);
      if (pct) await h.tween(400, function (e, t) { pct.style.opacity = t; });
      await h.tween(450, function (e, t) { resposta.forEach(function (r) { r.style.opacity = t; }); });
    }

    return {
      snap: reset,
      play: async function (a, b, h) {
        reset(a);
        if (+a === 0) { reset('1'); await entrada(h); if (+b === 2) { mostrarPasso(R, 2); await corre(h); } }
        else if (+a === 1 && +b === 2) { mostrarPasso(R, 2); await corre(h); }
        reset(b);
      }
    };
  });

  // ---------- a régua do resumo ----------
  Anim.define('fbregua', function (hostEl) {
    const svg = host(hostEl, D.RW, D.RH);
    const R = desenhar(svg, D.regua);
    const trilha = R.tags.trilha[0];
    const it = trilha._it, x0 = it.d[0][1], x1 = it.d[1][1], y = it.d[0][2];
    const marcas = [1, 2, 3, 4].map(function (i) { return R.tags['m' + i][0]; });
    function reset() {
      trilha.setAttribute('d', 'M' + x0 + ' ' + y + ' L' + x1 + ' ' + y);
      marcas.forEach(function (g) { g.style.opacity = ''; g.removeAttribute('transform'); });
    }
    return {
      snap: function (stt) {
        reset();
        if (+stt === 0) { trilha.setAttribute('d', ''); marcas.forEach(function (g) { g.style.opacity = 0; }); }
      },
      play: async function (a, b, h) {
        marcas.forEach(function (g) { g.style.opacity = 0; });
        const t0 = [0, 0, 0, 0];
        let tt = 0;
        await h.tween(4200, function (e, t) {
          tt = t;
          const x = x0 + (x1 - x0) * e;
          trilha.setAttribute('d', 'M' + x0 + ' ' + y + ' L' + x + ' ' + y);
          marcas.forEach(function (g, i) {
            if (!t0[i] && x >= g._it.x - 0.5) t0[i] = performance.now();
            if (t0[i]) {
              const u = Math.min(1, (performance.now() - t0[i]) / 450), s = Anim.ease.back(u), cx = g._it.x;
              g.style.opacity = Math.min(1, u * 2);
              g.setAttribute('transform', 'translate(' + cx + ',' + y + ') scale(' + s + ') translate(' + (-cx) + ',' + (-y) + ')');
            }
          });
        }, Anim.ease.inOut);
        await h.wait(450);
        reset();
      }
    };
  });
})();
