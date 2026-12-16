"use strict";
(function(){
  var r=document.documentElement;
  try{ var p=JSON.parse(localStorage.getItem("grim_pele")||"null");
    if(p?.v){ for(var k in p.v)r.style.setProperty("--"+k,p.v[k]);
      r.dataset.estilo=p.estilo||""; r.style.setProperty("color-scheme",p.esquema||"dark"); }
  }catch(error_){ /* ignorado */ }
  var fx="";
  try{ fx=localStorage.getItem("grim_fx")||""; }catch(error_){ /* ignorado */ }
  var nivel="on";
  if(fx==="0")nivel="off";
  else if(fx==="suave"||(fx!=="1"&&matchMedia("(prefers-reduced-motion: reduce)").matches))nivel="suave";
  r.dataset.fx=nivel;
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
