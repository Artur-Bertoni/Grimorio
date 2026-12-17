"use strict";
(function(){
  var r=document.documentElement;
  try{ var p=JSON.parse(localStorage.getItem("grim_pele")||"null");
    if(p?.v){ for(var k in p.v)r.style.setProperty("--"+k,p.v[k]);
      r.dataset.estilo=p.estilo||""; r.style.setProperty("color-scheme",p.esquema||"dark");
      r.dataset.esquema=p.esquema||"dark"; if(p.tema)r.dataset.tema=p.tema; }
  }catch(error_){ /* ignorado */ }
  var fx="";
  try{ fx=localStorage.getItem("grim_fx")||""; }catch(error_){ /* ignorado */ }
  var nivel="on", intensidade="equilibrado";
  if(fx==="0"){ nivel="off"; intensidade="desligado"; }
  else if(fx==="epico")intensidade="epico";
  else if(fx==="suave"||(fx!=="1"&&matchMedia("(prefers-reduced-motion: reduce)").matches)){ nivel="suave"; intensidade="minimo"; }
  r.dataset.fx=nivel;
  r.dataset.int=intensidade;
  function quieto(){ /* ignorado */ }
  function semAviso(vt){ vt.ready.catch(quieto); vt.updateCallbackDone.catch(quieto); vt.finished.catch(quieto); }
  addEventListener("pageswap",function(e){
    if(!e.viewTransition)return;
    r.classList.add("vt-doc");
    semAviso(e.viewTransition);
  });
  addEventListener("pagereveal",function(e){
    if(!e.viewTransition){ r.classList.remove("vt-doc"); return; }
    r.classList.add("vt-doc");
    semAviso(e.viewTransition);
    e.viewTransition.finished.finally(function(){ r.classList.remove("vt-doc"); }).catch(quieto);
  });
})();
