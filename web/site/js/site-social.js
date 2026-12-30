"use strict";
(function(){
  var b=document.getElementById("btnAmigos");
  if(!b||b.dataset.ligado)return;
  b.dataset.ligado="1";
  var g=globalThis.GRIM_AMIGOS||(globalThis.GRIM_AMIGOS={n:null,em:0});

  /* ---------- CONTAGEM ---------- */

  function pinta(n){
    var el=document.getElementById("btnAmigos");
    if(!el)return;
    el.setAttribute("aria-label",n?(n===1?T("Amigos, 1 novidade"):T("Amigos, {0} novidades",n)):T("Amigos"));
    var s=el.querySelector(".ibadge");
    if(!s)return;
    s.textContent=n>9?"9+":String(n);
    s.hidden=!n;
  }
  function soma(lista,k){
    return Array.isArray(lista)?lista.reduce(function(t,x){ return t+(Number(x?.[k])||0); },0):0;
  }
  function le(url){
    return fetch(url,{credentials:"same-origin",headers:{Accept:"application/json"}}).then(function(r){
      if(!r.ok)throw new Error(String(r.status));
      return r.json();
    });
  }
  function conta(){
    g.em=Date.now();
    Promise.all([le("/api/amigos"),le("/api/grupos")]).then(function(v){
      var a=v[0]||{};
      var n=(Array.isArray(a.recebidos)?a.recebidos.length:0)+soma(a.amigos,"naoLidas")+soma(a.outras,"naoLidas")+soma(v[1],"naoLidas");
      if(g.vivo)return;
      g.n=n;
      pinta(n);
    }).catch(function(){ g.em=0; });
  }
  if(g.n!==null)pinta(g.n);
  if(!g.vivo&&Date.now()-g.em>30000)conta();

  /* ---------- BARRA DE AMIGOS ---------- */

  b.addEventListener("click",function(){
    if(b.getAttribute("aria-busy")==="true")return;
    if(typeof g.abre==="function"){ g.abre(b); return; }
    b.setAttribute("aria-busy","true");
    import("/app/social.js").then(function(){ return g.abre?.(b); }).catch(function(){ // NOSONAR
      location.assign("/#/campanhas");
    }).finally(function(){ b.removeAttribute("aria-busy"); });
  });
})();
