"use strict";
try{ var p=JSON.parse(localStorage.getItem("grim_pele")||"null");
  if(p&&p.v){ var r=document.documentElement; for(var k in p.v)r.style.setProperty("--"+k,p.v[k]);
    r.dataset.estilo=p.estilo||""; r.style.setProperty("color-scheme",p.esquema||"dark"); }
  if(localStorage.getItem("grim_fx")==="0")document.documentElement.dataset.fx="off";
}catch(error_){ /* ignorado */ }
