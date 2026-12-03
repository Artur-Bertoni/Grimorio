"use strict";

var ROTA_PENDENTE=null, ROTA_ULT="";
var NOME_TELA={home:"campanha",sessoes:"sessoes",sessao:"sessao",elenco:"elenco",biblioteca:"biblioteca",mesa:"mesa",mapa:"mapa",ajustes:"configuracoes"};
var TELA_DO_NOME={campanha:"home",sessoes:"sessoes",sessao:"sessao",elenco:"elenco",biblioteca:"biblioteca",mesa:"mesa",mapa:"mapa",configuracoes:"ajustes"};
var TELAS_DO_JOGADOR={mesa:1,mapa:1,ajustes:1};
var SUB_DA_TELA={
  elenco:function(){ return S.el; }, biblioteca:function(){ return S.bib; },
  mesa:function(){ return S.msec; }, ajustes:function(){ return S.aj; },
  mapa:function(){ return MP.id?String(MP.id):""; },
  sessao:function(){ var s=curSess(); return encodeURIComponent(s?.id||"")+(S.vmode==="roteiro"?"/roteiro":""); }
};
var APLICA_SUB={
  elenco:function(v){ if(v)S.el=v; }, biblioteca:function(v){ if(v)S.bib=v; },
  mesa:function(v){ if(v)S.msec=v; }, ajustes:function(v){ S.aj=v||""; },
  mapa:function(v){ if(v&&String(v)!==String(MP.id))MP.querAbrir=v; }
};

function rotaDeS(){
  if(!CID)return S.view==="ajustes"?"#/configuracoes"+(S.aj?"/"+S.aj:""):"#/campanhas";
  var base="#/c/"+CID+"/"+(NOME_TELA[S.view]||"campanha"), sub=SUB_DA_TELA[S.view]?.();
  return sub?base+"/"+sub:base;
}
function lerRota(h){
  var p=String(h||"").replace(/^#\/?/,"").split("/").map(function(x){
    try{ return decodeURIComponent(x); }catch(error_){ return x; } });
  if(p[0]==="campanhas")return {cid:null,view:"escolher"};
  if(p[0]==="configuracoes")return {cid:null,view:"ajustes",sub:p[1]||""};
  if(p[0]!=="c"||!p[1])return null;
  return {cid:p[1],view:TELA_DO_NOME[p[2]]||null,sub:p[3]||"",extra:p[4]||""};
}
function aplicaSessao(r){
  var i=(D.sessoes||[]).findIndex(function(s){ return String(s.id)===String(r.sub); });
  if(i<0||!GM)return false;
  S.sessao=i; S.vmode=r.extra==="roteiro"?"roteiro":"canvas"; CV.init=false;
  return true;
}
function aplicaRota(r){
  if(!r?.view)return false;
  if(r.view==="sessao"&&!aplicaSessao(r))return false;
  if(!TELAS_DO_JOGADOR[r.view]&&!GM)return false;
  S.view=r.view;
  APLICA_SUB[r.view]?.(r.sub);
  return true;
}
function contarUso(evento){
  if(TOUR)return;
  try{ if(localStorage.getItem("grim_metricas")==="0")return; }catch(error_){ return; }
  api("/api/metrica",{method:"POST",body:{evento:evento}}).catch(function(){ /* ignorado */ });
}
function sincronizaRota(nova){
  if(!PRONTO)return;
  if(nova)contarUso("tela:"+(NOME_TELA[S.view]||S.view));
  var r=rotaDeS();
  if(r!==location.hash){
    if(nova&&!TOUR&&ROTA_ULT)history.pushState({g:1},"",r);
    else history.replaceState({g:1},"",r);
  }
  ROTA_ULT=r;
}
function voltarFechaCamada(){
  var t=camadaTopo();
  history.pushState({g:1},"",ROTA_ULT);
  if(MENU&&MENU.el===t)fecharMenu();
  else t?.close?.();
}
function voltarSemCampanha(r){
  if(r.view==="ajustes"){ S.view="ajustes"; S.aj=r.sub||""; render(); return; }
  if(CID)trocarCampanha(); else render();
}
window.addEventListener("popstate",function(){
  if(!PRONTO)return;
  if(TOUR){ history.replaceState({g:1},"",ROTA_ULT); return; }
  if(CAMADAS.length){ voltarFechaCamada(); return; }
  var r=lerRota(location.hash);
  if(!r)return;
  if(!r.cid){ voltarSemCampanha(r); return; }
  if(String(r.cid)!==String(CID)){ ROTA_PENDENTE=r; entrarNaCampanha(r.cid); return; }
  if(!aplicaRota(r))S.view=GM?"home":"mesa";
  render();
});
var TITULO_DA_TELA={
  escolher:function(){ return "Suas campanhas"; }, semcampanha:function(){ return "Suas campanhas"; },
  ajustes:function(){ return "Configurações"; }, home:function(){ return Vm("campanha"); },
  sessoes:function(){ return Vm("sessoes"); }, elenco:function(){ return "Elenco"; },
  biblioteca:function(){ return "Biblioteca"; },
  mapa:function(){ return MP.mapa?.nome||Vm("mapa"); },
  sessao:function(){ return curSess()?.titulo||Vm("sessao"); },
  mesa:function(){ var m=MSECS().find(function(x){ return x[0]===S.msec; }); return GM?Vm("mesa"):(m?.[1]||Vm("mesa")); }
};
function tituloDaTela(){
  var t=[], f=TITULO_DA_TELA[S.view];
  if(f)t.push(f());
  var a=CID?tituloApp():"";
  if(a&&a!=="Grimório")t.push(a);
  t.push("Grimório");
  return t.join(" · ");
}
