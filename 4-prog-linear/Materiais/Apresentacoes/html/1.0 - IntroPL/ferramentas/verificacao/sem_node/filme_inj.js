(function(){
  var P=new URLSearchParams(location.search), F=+P.get('filme'), N=+(P.get('n')||12), DT=+(P.get('dt')||250), STEP=P.get('passo');
  var errs=[]; window.addEventListener('error',function(e){errs.push(String(e.message));});
  var oe=console.error; console.error=function(){errs.push([].map.call(arguments,String).join(' '));oe.apply(console,arguments);};
  var rST=window.setTimeout.bind(window), rRAF=window.requestAnimationFrame.bind(window);
  function go(){
    if(!document.documentElement.classList.contains('ready')) return rST(go,200);
    rST(async function(){
      // vai ao frame anterior (último passo) ou ao passo anterior
      var f=Deck.frames[F-1];
      if(STEP){ Deck.show(F-1,+STEP-1,true); } else { var pf=Deck.frames[F-2]; Deck.show(F-2,pf._steps||1,true); }
      // relógio falso
      var now=1000, q=[], id=0;
      performance.now=function(){return now;};
      window.requestAnimationFrame=function(cb){q.push({t:now+16,cb:cb,id:++id});return id;};
      window.setTimeout=function(cb,ms){q.push({t:now+(ms||0),cb:cb,id:++id});return id;};
      var flush=function(){return new Promise(function(r){rST(r,0);});};
      async function adv(T){ var end=now+T; for(;;){ await flush(); q.sort(function(a,b){return a.t-b.t||a.id-b.id;}); var it=q[0]; if(!it||it.t>end) break; q.shift(); now=it.t; try{it.cb(now);}catch(e){errs.push(String(e));} } now=end; await flush(); }
      Deck.next();
      var host=f.querySelector('.anim'), gal=document.createElement('div');
      gal.style.cssText='position:fixed;inset:0;background:#fff;z-index:99;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;align-content:start';
      for(var k=0;k<N;k++){
        await adv(k? DT:0);
        var c=document.createElement('div'); c.style.cssText='border:1px solid #ccc;position:relative;font:10px sans-serif';
        var sv=host.querySelector('svg').cloneNode(true); sv.setAttribute('width','100%'); sv.removeAttribute('height'); sv.style.display='block';
        c.appendChild(sv); var lb=document.createElement('span'); lb.textContent=(k*DT)+' ms'; lb.style.cssText='position:absolute;left:2px;top:0;color:#888';
        c.appendChild(lb); gal.appendChild(c);
      }
      if(errs.length){ var e=document.createElement('pre'); e.style.cssText='grid-column:1/-1;color:red'; e.textContent=errs.join('\n'); gal.appendChild(e); }
      document.body.appendChild(gal);
    },300);
  }
  go();
})();
