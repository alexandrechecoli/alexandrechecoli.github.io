(function(){
  function go(){
    if(!document.documentElement.classList.contains('ready')) return setTimeout(go,200);
    setTimeout(function(){
      var res=[]; var fr=Deck.frames; 
      for(var i=0;i<fr.length;i++){
        Deck.show(i,1,true);
        var f=fr[i], fb=f.getBoundingClientRect(), k=453.543/fb.width;
        function R(e){var r=e.getBoundingClientRect();return [((r.left-fb.left)*k).toFixed(2),((r.top-fb.top)*k).toFixed(2),(r.width*k).toFixed(2),(r.height*k).toFixed(2)];}
        var items=[];
        f.querySelectorAll('img.ig,.tcb,.tab,.tab-rule,.lst,.lst-l,p,.tl,.algorithm,.alg-cap,.alg-body,.alg-body>div,.columns,.column,li').forEach(function(e){
          if(e.offsetParent===null) return;
          var t=e.tagName=='IMG'?e.getAttribute('src'):(e.className+' '+(e.textContent||'').slice(0,25));
          items.push(R(e).join(',')+'  '+t);
        });
        res.push('### '+(i+1)+'\n'+items.join('\n'));
      }
      var pre=document.createElement('pre'); pre.id='medidas'; pre.textContent=res.join('\n'); document.body.appendChild(pre);
    },300);
  }
  go();
})();
