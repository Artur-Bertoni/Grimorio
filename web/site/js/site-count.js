"use strict";

var SITE_CONTADAS={};
function paginaDoSite(){
  var c=location.pathname;
  while(c.length>1&&c.endsWith("/"))c=c.slice(0,-1);
  if(c==="/"||c==="/inicio")return "inicio";
  if(c==="/sobre")return location.hash==="#apoie"?"apoie":"sobre";
  if(c==="/guias")return "guias";
  if(c==="/novidades")return "novidades";
  if(c.startsWith("/guias/"))return "guia";
  if(c==="/privacidade"||c==="/termos"||c==="/login")return c.slice(1);
  return "";
}
function contarVisita(){
  var p=paginaDoSite();
  if(!p||SITE_CONTADAS[p])return;
  try{ if(localStorage.getItem("grim_metricas")==="0")return; }catch(error_){ return; }
  SITE_CONTADAS[p]=1;
  fetch("/api/publico/visita",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({pagina:p}),credentials:"same-origin",keepalive:true}).catch(function(){ /* ignorado */ });
}
contarVisita();
window.addEventListener("hashchange",contarVisita);
