"use strict";
try{
  var veioDoSite=!!globalThis.SITE_NAVEGOU;
  try{ veioDoSite=veioDoSite||(!!document.referrer&&new URL(document.referrer).origin===location.origin); }
  catch(error_){ /* ignorado */ }
  var logado="logado" in document.documentElement.dataset;
  if(!logado&&!veioDoSite&&localStorage.getItem("grim_pele"))location.replace("/login");
}
catch(error_){ /* ignorado */ }

var REVELA=":is(section>h2,section>.sub,.grade>li,.passos>li,.guias>li,.perguntas>details,.mais,.fim>*)";
var olhos=null;
if(typeof IntersectionObserver==="function"&&document.documentElement.dataset.fx!=="off"){
  document.documentElement.classList.add("revela");
  olhos=new IntersectionObserver(function(vistos){
    var n=0;
    vistos.forEach(function(v){
      if(!v.isIntersecting)return;
      v.target.style.setProperty("--atraso",Math.min(n++,6)*0.07+"s");
      v.target.classList.add("visto");
      olhos.unobserve(v.target);
    });
  },{rootMargin:"0px 0px -6% 0px"});
}
function revelaAoRolar(raiz){
  if(!olhos)return;
  Array.prototype.forEach.call(raiz.querySelectorAll(REVELA),function(el){ if(!el.classList.contains("visto"))olhos.observe(el); });
}

function iniciaHome(){
  revelaAoRolar(document);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",iniciaHome);
else iniciaHome();
