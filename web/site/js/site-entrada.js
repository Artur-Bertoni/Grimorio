"use strict";
(function(){
  var eu=document.currentScript, novidade=eu?.dataset.novidade||"";
  var logado="logado" in document.documentElement.dataset;
  var aqui=location.pathname;

  /* ---------- O QUE FALTA VER ---------- */

  function guardado(k){ try{ return localStorage.getItem(k)||""; }catch(error_){ return "1"; } }
  function falta(s){
    var vistos=s?.toursVistos||[];
    function viu(k){ return vistos.includes(k)||guardado("grim_tour_"+k+"_"+s.id)==="1"; }
    if(!viu("guia-inicio-prologo"))return true;
    return !!novidade&&vistos.length>0&&!viu("novidades-"+novidade);
  }
  function abre(){
    if(location.pathname!==aqui)return;
    import("/app/social.js").then(function(){ return globalThis.GRIM_AMIGOS?.recebe?.(logado); }).catch(function(){ /* fica para a proxima */ });
  }

  /* ---------- COM CONTA ---------- */

  if(logado){
    if(globalThis.GRIM_RECEBIDO)return;
    globalThis.GRIM_RECEBIDO=true;
    fetch("/api/sessao",{credentials:"same-origin",headers:{Accept:"application/json"}})
      .then(function(r){ return r.ok?r.json():null; })
      .then(function(s){ if(s&&falta(s))setTimeout(abre,700); })
      .catch(function(){ /* sem aviso */ });
    return;
  }

  /* ---------- SEM CONTA ---------- */

  if(guardado("grim_mundo_visto")||guardado("grim_tema"))return;
  var MEXEU=["pointermove","pointerdown","scroll","keydown","touchstart"], foi=false;
  function mexeu(){
    if(foi)return;
    foi=true;
    MEXEU.forEach(function(e){ removeEventListener(e,mexeu); });
    setTimeout(abre,1200);
  }
  MEXEU.forEach(function(e){ addEventListener(e,mexeu,{passive:true}); });
})();
