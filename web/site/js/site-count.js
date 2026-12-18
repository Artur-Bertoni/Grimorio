"use strict";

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
function diaDoUso(){
  return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo"}).format(new Date());
}
function registroDoUso(dia){
  try{
    var r=JSON.parse(localStorage.getItem("grim_uso")||"{}");
    if(r&&r.d===dia&&Array.isArray(r.e))return {d:dia,e:r.e};
  }catch(error_){ /* ignorado */ }
  return {d:dia,e:[]};
}
function marcarUso(evento){
  try{
    if(localStorage.getItem("grim_metricas")==="0")return null;
    var r=registroDoUso(diaDoUso());
    if(r.e.includes(evento))return null;
    localStorage.setItem("grim_uso",JSON.stringify({d:r.d,e:r.e.concat(evento)}));
    return {novo:r.e.length===0};
  }catch(error_){ /* ignorado */ }
  return null;
}
function contarVisita(){
  var p=paginaDoSite();
  if(!p||navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(navigator.userAgent))return;
  var m=marcarUso("site:"+p);
  if(!m)return;
  fetch("/api/publico/visita",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({pagina:p,novo:m.novo}),credentials:"same-origin",keepalive:true}).catch(function(){ /* ignorado */ });
}
contarVisita();
window.addEventListener("hashchange",contarVisita);
