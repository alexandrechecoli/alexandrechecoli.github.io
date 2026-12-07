// linhas de base (pt) dos sinais "=", "≤", "≥" nas fórmulas KaTeX de cada frame/passo pedido em window.__ALVOS
// (lista "frame.passo"); saída: "### f.p" e "R y x sinal"
(function () {
  function go() {
    if (!document.documentElement.classList.contains('ready')) return setTimeout(go, 200);
    setTimeout(function () {
      var out = [];
      (window.__ALVOS || []).forEach(function (fp) {
        var a = fp.split('.'), fi = +a[0] - 1, st = +a[1];
        Deck.show(fi, st, true);
        var f = Deck.frames[fi];
        if (f._finish) f._finish();
        var fb = f.getBoundingClientRect(), k = 453.543 / fb.width;
        out.push('### ' + fp);
        f.querySelectorAll('.fc .katex-html .mrel, .fc .katex-html .mord').forEach(function (e) {
          var t = e.textContent.trim();
          if (!/^(=|≤|≥)$/.test(t) && !/^[0-9]+$/.test(t)) return;
          if (e.querySelector('.mrel, .mord')) return;
          if (e.offsetParent === null) return;
          for (var x = e; x && x !== f; x = x.parentElement) { var cs = getComputedStyle(x); if (cs.visibility === 'hidden' || cs.opacity === '0') return; }
          var m = document.createElement('span');
          m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
          e.appendChild(m);
          var r = m.getBoundingClientRect(), er = e.getBoundingClientRect();
          m.remove();
          out.push('R ' + ((r.bottom - fb.top) * k).toFixed(2) + ' ' + ((er.left - fb.left) * k).toFixed(2) + ' ' + t);
        });
      });
      var pre = document.createElement('pre'); pre.id = 'medidas'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
    }, 500);
  }
  go();
})();
