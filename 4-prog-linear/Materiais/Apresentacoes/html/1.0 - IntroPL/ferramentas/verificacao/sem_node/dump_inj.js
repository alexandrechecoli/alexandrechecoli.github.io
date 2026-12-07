(function(){
  var P = new URLSearchParams(location.search), F = +P.get('f'), SEL = P.get('sel') || '.fc > *';
  function go(){
    if (!document.documentElement.classList.contains('ready')) return setTimeout(go, 200);
    setTimeout(function(){
      Deck.show(F - 1, (+P.get('passo') || 1) - 1, true);
      setTimeout(function(){
        var fr = Deck.frames[F - 1], deck = fr.getBoundingClientRect(), k = deck.width / 453.543, out = [];
        fr.querySelectorAll(SEL).forEach(function(e){
          var r = e.getBoundingClientRect(), cs = getComputedStyle(e);
          out.push([e.tagName, e.className, ((r.top - deck.top) / k).toFixed(2), ((r.bottom - deck.top) / k).toFixed(2),
                    (r.height / k).toFixed(2), 'x=' + ((r.left - deck.left) / k).toFixed(2) + '-' + ((r.right - deck.left) / k).toFixed(2), 'mt=' + cs.marginTop, 'mb=' + cs.marginBottom, 'st=' + (e.getAttribute('style') || '')].join(' | '));
        });
        fr.querySelectorAll('.eq').forEach(function(eq, n){
          var ys = [];
          eq.querySelectorAll('[class^="col-align"] > .vlist-t > .vlist-r > .vlist > span').forEach(function(c){
            if (!c.querySelector(':scope > .pstrut')) return;
            var m = document.createElement('span'); m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
            c.appendChild(m); var r = m.getBoundingClientRect(); ys.push(((r.bottom - deck.top) / k).toFixed(2) + '@' + ((r.left - deck.left) / k).toFixed(1)); m.remove();
          });
          if (ys.length) out.push('EQ' + n + ' linhas: ' + ys.join(' '));
        });
        var pre = document.createElement('pre'); pre.id = 'dump'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
      }, 800);
    }, 300);
  }
  go();
})();
