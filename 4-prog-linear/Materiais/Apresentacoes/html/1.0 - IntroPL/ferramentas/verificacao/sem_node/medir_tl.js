// injetado no index.html: para cada frame e passo, linhas de base (pt) de cada linha de texto visível e caixas das figuras
(function () {
  function go() {
    if (!document.documentElement.classList.contains('ready')) return setTimeout(go, 200);
    setTimeout(function () {
      var res = [], fr = Deck.frames;
      for (var i = 0; i < fr.length; i++) {
        for (var st = 1; st <= (fr[i]._steps || 1); st++) {
          Deck.show(i, st, true);
          if (fr[i]._finish) fr[i]._finish();   // (PO I) mede o estado final, não o meio de uma animação de entrada
          var f = fr[i], fb = f.getBoundingClientRect(), k = 453.543 / fb.width;
          var out = ['### ' + (i + 1) + '.' + st];
          var vis = function (e) {
            if (e.offsetParent === null) return false;
            for (var a = e; a && a !== f; a = a.parentElement) {
              var cs = getComputedStyle(a);
              if (cs.visibility === 'hidden' || cs.opacity === '0') return false;
            }
            return true;
          };
          // linhas: .tl (quebradas pelo texbreak) e, fora delas, células de tabela, títulos de bloco, rodapé de notas
          f.querySelectorAll('.fc .tl, .fc p, .fc .td, .fc .block-title, .footnotes .fn, .toc-item, .toc-sub, .tp-title, .tp-author, .tp-date, .bib-item > div').forEach(function (e) {
            if (!vis(e)) return;
            if (!e.classList.contains('tl') && e.querySelector('.tl, img')) return;
            var cl = e.cloneNode(true);
            cl.querySelectorAll('.katex-mathml').forEach(function (x) { x.remove(); });
            var txt = (cl.textContent || '').replace(/\s+/g, ' ').trim();
            if (!txt) return;
            var m = document.createElement('span');
            m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
            e.insertBefore(m, e.firstChild);
            var r = m.getBoundingClientRect(), er = e.getBoundingClientRect();
            m.remove();
            out.push('L ' + ((r.bottom - fb.top) * k).toFixed(2) + ' ' + ((er.left - fb.left) * k).toFixed(2) + ' ' + txt);
          });
          f.querySelectorAll('.fc img').forEach(function (e) {
            if (!vis(e)) return;
            var r = e.getBoundingClientRect();
            out.push('F ' + ((r.left - fb.left) * k).toFixed(2) + ' ' + ((r.top - fb.top) * k).toFixed(2) + ' ' +
              ((r.right - fb.left) * k).toFixed(2) + ' ' + ((r.bottom - fb.top) * k).toFixed(2) + ' ' + e.getAttribute('src'));
          });
          f.querySelectorAll('.fc .tcb, .fc .block, .fc .tab-rule, .fc .tab .td').forEach(function (e) {
            if (!vis(e)) return;
            var r = e.getBoundingClientRect();
            out.push('B ' + ((r.left - fb.left) * k).toFixed(2) + ' ' + ((r.top - fb.top) * k).toFixed(2) + ' ' +
              ((r.right - fb.left) * k).toFixed(2) + ' ' + ((r.bottom - fb.top) * k).toFixed(2) + ' ' + e.className);
          });
          res.push(out.join('\n'));
        }
      }
      var pre = document.createElement('pre'); pre.id = 'medidas'; pre.textContent = res.join('\n'); document.body.appendChild(pre);
    }, 300);
  }
  go();
})();
