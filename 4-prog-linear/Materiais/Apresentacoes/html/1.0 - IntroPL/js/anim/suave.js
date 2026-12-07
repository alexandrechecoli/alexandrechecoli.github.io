/* Aula 1.0 (PO I) — entradas suaves dos overlays (item 8; frames 5, 15, 22, 45 e 59).
 *
 * <span class="anim suave-host" data-anim="suave" data-state="1,2,…,N">  no fim do .fc (ajustes_aula10.py, item 16).
 * Ao avançar um passo, o que passa a aparecer (data-on / data-only) entra suave em vez de trocar seco:
 *   - blocos (itens de lista, caixas): fade + deslize curto da esquerda;
 *   - trechos dentro do texto (span data-only, ex.: respostas em negrito do frame 5): fade + fundo azul claro que se apaga;
 *   - palavras das tabelas copiadas do PDF (svg.pdftab, frames 15 e 22): entram palavra a palavra e a linha da
 *     coluna "Análise" que recebe a resposta pisca em azul claro.
 * Só mexe em opacity/transform/background durante a animação; o estado final é o da página estática.
 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  function parse(spec) {
    return String(spec).split(',').map(function (p) {
      p = p.trim(); const m = p.match(/^(\d*)\s*(-?)\s*(\d*)$/); if (!m) return [0, -1];
      const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : Infinity) : a;
      return [a, b];
    });
  }
  const inSpec = function (spec, s) { return parse(spec).some(function (r) { return s >= r[0] && s <= r[1]; }); };

  Anim.define('suave', function (host) {
    const frame = host.closest('section');
    const touched = new Set(); let rects = [];
    function clear() {
      touched.forEach(function (e) { e.style.opacity = ''; e.style.transform = ''; e.style.backgroundColor = ''; e.style.transition = ''; e.style.visibility = ''; });
      touched.clear(); rects.forEach(function (r) { r.remove(); }); rects = [];
    }
    // o que passa a ser visível de a para b (o elemento mais externo; data-only de dentro de um que entra junto fica com ele)
    function entering(a, b) {
      const L = Array.prototype.filter.call(frame.querySelectorAll('[data-on],[data-only]'), function (e) {
        if (e.closest('.anim') || e.querySelector('.anim')) return false;
        const sp = e.dataset.on || e.dataset.only;
        return inSpec(sp, b) && !inSpec(sp, a);
      });
      return L.filter(function (e) { return !L.some(function (o) { return o !== e && o.contains(e); }); });
    }
    return {
      snap: clear,
      play: async function (a, b, h) {
        clear();
        const na = +a, nb = +b; if (nb !== na + 1) return;
        const L = entering(na, nb); if (!L.length) return;
        const svgT = L.filter(function (e) { return e instanceof SVGElement; });
        const html = L.filter(function (e) { return !(e instanceof SVGElement); });
        const jobs = [];
        // HTML: blocos deslizam; trechos inline ganham um fundo que se apaga
        html.forEach(function (e, k) {
          const inline = getComputedStyle(e).display === 'inline';
          touched.add(e); e.style.opacity = 0;
          // figura de um passo empilhada (span.pilha, ajustes_aula10.py item 9b): a do passo anterior continua à
          // vista por baixo enquanto a nova aparece (só o que muda entre as duas parece entrar)
          if (e.parentNode && e.parentNode.classList && e.parentNode.classList.contains('pilha')) {
            Array.prototype.forEach.call(e.parentNode.children, function (o) {
              if (o !== e && o.dataset.on && inSpec(o.dataset.on, na)) { touched.add(o); o.style.visibility = 'visible'; o.style.opacity = 1; }
            });
            jobs.push(h.tween(700, function (t) { e.style.opacity = t; }, Anim.ease.out));
            return;
          }
          jobs.push(h.wait(k * 90).then(function () {
            return h.tween(inline ? 900 : 420, function (t, r) {
              if (inline) {
                e.style.opacity = Math.min(1, r * 3);
                e.style.backgroundColor = 'rgba(0,97,165,' + (0.18 * (1 - r)).toFixed(3) + ')';
              } else {
                e.style.opacity = t; e.style.transform = 'translateX(' + (-9 * (1 - t)).toFixed(2) + 'pt)';
              }
            }, Anim.ease.out);
          }));
        });
        // SVG das tabelas: palavras em sequência + destaque da linha
        if (svgT.length) {
          const svg = svgT[0].ownerSVGElement;
          let y0 = Infinity, y1 = -Infinity;
          svgT.forEach(function (e) { const bb = e.getBBox(); y0 = Math.min(y0, bb.y); y1 = Math.max(y1, bb.y + bb.height); });
          const r = document.createElementNS(NS, 'rect');
          r.setAttribute('x', 206.35); r.setAttribute('width', 195.57);
          r.setAttribute('y', (y0 - 2.5).toFixed(2)); r.setAttribute('height', (y1 - y0 + 5).toFixed(2));
          r.setAttribute('fill', '#0061a5'); r.setAttribute('fill-opacity', 0);
          const first = svg.querySelector('text'); svg.insertBefore(r, first); rects.push(r);
          svgT.sort(function (p, q) {
            const dy = (+p.getAttribute('y')) - (+q.getAttribute('y'));
            return Math.abs(dy) > 2 ? dy : (+p.getAttribute('x')) - (+q.getAttribute('x'));
          });
          svgT.forEach(function (e) { touched.add(e); e.style.opacity = 0; });
          jobs.push(h.tween(1500, function (t, rr) {
            r.setAttribute('fill-opacity', (0.2 * Math.sin(Math.PI * Math.min(1, rr * 1.3))).toFixed(3));
          }, Anim.ease.linear));
          const per = Math.min(110, 900 / svgT.length);
          svgT.forEach(function (e, k) {
            jobs.push(h.wait(150 + k * per).then(function () {
              return h.tween(300, function (t) { e.style.opacity = t; e.style.transform = 'translate(' + (-5 * (1 - t)).toFixed(2) + 'px,0)'; }, Anim.ease.out);
            }));
          });
        }
        await h.all(jobs);
        clear();
      }
    };
  });
})();
