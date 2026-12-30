"use strict";

function paginaDoSite(){
  var c=location.pathname.replace(/^\/(pt|en|es)(?=\/|$)/,"")||"/";
  while(c.length>1&&c.endsWith("/"))c=c.slice(0,-1);
  if(c==="/")return "inicio";
  if(c==="/sobre")return location.hash==="#apoie"?"apoie":"sobre";
  if(c==="/campanhas")return "";
  if(c==="/guias")return "guias";
  if(c==="/novidades")return "novidades";
  if(c.startsWith("/guias/"))return "guia";
  if(c.startsWith("/campanha/"))return "campanha";
  if(c==="/privacidade"||c==="/termos"||c==="/login")return c.slice(1);
  return "";
}
var SITE_ULTIMA=null;
function diaDoUso(){
  return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo"}).format(new Date());
}
function aberturaDeVerdade(){
  var nav=performance.getEntriesByType("navigation")[0];
  return document.visibilityState==="visible"&&(!nav||nav.type==="navigate");
}
function primeiraDoDia(){
  try{
    var dia=diaDoUso(),r=JSON.parse(localStorage.getItem("grim_uso")||"{}");
    if(r?.d===dia)return false;
    localStorage.setItem("grim_uso",JSON.stringify({d:dia}));
  }catch(error_){ /* ignorado */ }
  return true;
}
function contarVisita(){
  var p=paginaDoSite(),primeira=SITE_ULTIMA===null;
  if(p===SITE_ULTIMA)return;
  SITE_ULTIMA=p;
  if(!p||(primeira&&!aberturaDeVerdade()))return;
  if(navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(navigator.userAgent))return;
  try{ if(localStorage.getItem("grim_metricas")==="0")return; }catch(error_){ /* ignorado */ }
  fetch("/api/publico/visita",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({pagina:p,novo:primeiraDoDia()}),credentials:"same-origin",keepalive:true}).catch(function(){ /* ignorado */ });
}
contarVisita();
window.addEventListener("hashchange",contarVisita);
