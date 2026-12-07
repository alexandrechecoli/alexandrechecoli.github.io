(function(){
  var P=new URLSearchParams(location.search), F=+P.get('f'), T=+P.get('t'), STEP=P.get('passo');
  var rST=window.setTimeout.bind(window);
  function go(){
    if(!document.documentElement.classList.contains('ready')) return rST(go,200);
    rST(async function(){
      if(STEP){ Deck.show(F-1,+STEP-1,true); } else { var pf=Deck.frames[F-2]; Deck.show(F-2,pf._steps||1,true); }
      var now=1000,q=[],id=0;
      performance.now=function(){return now;};
      window.requestAnimationFrame=function(cb){q.push({t:now+16,cb:cb,id:++id});return id;};
      window.setTimeout=function(cb,ms){q.push({t:now+(ms||0),cb:cb,id:++id});return id;};
      var flush=function(){return new Promise(function(r){rST(r,0);});};
      Deck.next();
      var end=now+T; for(;;){ await flush(); q.sort(function(a,b){return a.t-b.t||a.id-b.id;}); var it=q[0]; if(!it||it.t>end) break; q.shift(); now=it.t; try{it.cb(now);}catch(e){console.log(e);} }
    },300);
  }
  go();
})();
