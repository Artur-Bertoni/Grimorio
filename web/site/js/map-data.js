"use strict";

var MP={lista:[],id:null,mapa:null,els:[],seq:0,sel:null,cid:null,carregado:false,querAbrir:null,
  es:null,esT:null,poll:null,voltas:0,arrastando:null,multi:[],pings:[],ocultas:{},caixa:null,area:null,rascunho:null,
  estilo:{cor:"ouro",esp:3,preench:0,vis:true},
  ferramenta:"mover",reguaModo:"reta",regua:null,medida:null,
  paredeKind:"parede",fogForma:"retangulo",fogRevela:true,comoJogador:false};
var MP_POLL_MS=3000;
var MPT={};
function mpAlternaEncaixe(){
  var r=MP.mapa?.regras||{};
  return mpSalvaMapa({regras:{quem:r.quem,limite:r.limite,trancadas:r.trancadas||[],encaixe:r.encaixe===false}});
}

var MP_FERRAMENTAS_AREA=["a-cone","a-circulo","a-linha"];
function mpFerramenta(f){
  MP.ferramenta=f;
  MP.regua=null; MP.area=null; MP.rascunho=null; MP.caixa=null;
  var rm=$("#mpRegModo"); if(rm){ rm.hidden=f!=="regua"; }
  $$("[data-mpf]").forEach(function(b){
    var on=b.dataset.mpf===f||(b.dataset.mpf==="area"&&f.indexOf("a-")===0)||(b.dataset.mpf==="desenho"&&MP_FORMAS.includes(f));
    b.classList.toggle("on",on); b.setAttribute("aria-pressed",String(on));
  });
  if(MPC){ MPC.cv.classList.toggle("regua",mpMira()); mpDesenha(); }
  mpGavetaDesenho(false);
  mpPintaPainel();
}

function mpAPI(p){ return cAPI("/mapas"+(p||"")); }
function mpEl(id){ return MP.els.find(function(e){ return String(e.id)===String(id); })||null; }
function mpDoMapa(id){ return MP.lista.find(function(m){ return String(m.id)===String(id); })||null; }
function mpNaTela(){ return S.view==="mapa"&&!!CID&&String(MP.cid)===String(CID); }

/* ---------- leitura ---------- */
function mpCarregaLista(){
  return api(mpAPI()).then(function(l){ MP.lista=Array.isArray(l)?l:[]; return MP.lista; });
}
function mpEscolhido(){
  var quer=MP.querAbrir; MP.querAbrir=null;
  var m=mpDoMapa(quer)||mpDoMapa(MP.id)||MP.lista.find(function(x){ return x.ativo; })||(GM?MP.lista[0]:null);
  return m?m.id:null;
}
function mpSincroniza(){
  var cid=CID;
  MP.carregando=true;
  return mpCarregaLista().then(function(){
    if(String(cid)!==String(CID))return null;
    MP.carregado=true;
    return mpAbrir(mpEscolhido());
  }).catch(function(e){ MP.carregado=true; mpRepinta(); toast(e?.message||"não consegui ler os mapas","erro"); })
    .finally(function(){ MP.carregando=false; });
}
function mpAbrir(id){
  var troca=String(id)!==String(MP.id);
  MP.id=id||null;
  if(troca){ MP.mapa=null; MP.els=[]; MP.seq=0; MP.vista=null; MP.rotaSrv=null; mpSelecionaIds([]); }
  if(!MP.id){ mpRepinta(); return Promise.resolve(); }
  return mpRecarrega();
}
function mpRecarrega(){
  var id=MP.id;
  return api(mpAPI("/"+id)).then(function(r){ if(String(id)===String(MP.id))mpAplicaEstado(r); })
    .catch(function(e){
      if(e?.status===404&&String(id)===String(MP.id)){ MP.id=null; mpSincroniza(); return; }
      toast(e?.message||"não consegui abrir o mapa","erro"); });
}
function mpAplicaEstado(r){
  if(!r)return;
  MP.seq=r.seq||0;
  if(r.igual)return;
  var mesmo=mpChaveMapa(MP.mapa)===mpChaveMapa(r.mapa);
  if(mesmo){ mpDeslizaMudados(MP.els,r.elementos); }
  MP.mapa=r.mapa; MP.els=r.elementos||[];
  if((r.vista?.png||"")!==(MP.vista?.png||"")){ MP.vistaV=(MP.vistaV||0)+1; }
  MP.vista=r.vista||null;
  mpPodaSel();
  mpTrocaNaLista(r.mapa);
  if(mesmo)mpRedesenhaTokens(); else mpRepinta();
  mpSegueAVez();
}
function mpChaveMapa(m){
  if(!m)return "";
  var c={...m};
  delete c.seq;
  return JSON.stringify(c);
}
function mpTrocaNaLista(m){
  if(!m)return;
  var i=MP.lista.findIndex(function(x){ return String(x.id)===String(m.id); });
  if(i>=0)MP.lista[i]=m;
}
function mpRepinta(){ if(mpNaTela())render(); }
function mpRedesenhaTokens(){ if(mpNaTela()){ mpDesenha(); mpPintaPainel(); } }

/* ---------- tempo real ---------- */
function mpLiga(){
  if(String(MP.cid)!==String(CID)){ mpDesliga(); mpZera(); MP.cid=CID; }
  if(MP.es||MP.poll)return;
  if(typeof EventSource==="undefined"){ mpPolling(); return; }
  var es=new EventSource(mpAPI("/eventos")), ouviu=false;
  MP.es=es;
  MP.esT=setTimeout(function(){ if(!ouviu&&MP.es===es)mpCaiParaPolling(); },8000);
  es.addEventListener("mapa",function(ev){
    ouviu=true; MP.voltas=0;
    var d=null; try{ d=JSON.parse(ev.data); }catch(error_){ d=null; }
    if(d)mpEvento(d);
  });
  es.onerror=function(){
    if(MP.es!==es)return;
    MP.voltas++;
    if(es.readyState===2||MP.voltas>=4)mpCaiParaPolling();
  };
}
function mpCaiParaPolling(){
  if(MP.es){ MP.es.close(); MP.es=null; }
  clearTimeout(MP.esT);
  mpPolling();
  mpPintaPainel();
}
function mpPolling(){
  if(MP.poll)return;
  MP.poll=setInterval(mpPergunta,MP_POLL_MS);
  if(!MP.carregado)mpSincroniza();
}
function mpPergunta(){
  if(!mpNaTela()||document.hidden)return;
  if(!MP.id){ mpCarregaLista().then(function(){ if(MP.lista.length)mpSincroniza(); }).catch(function(){ /* ignorado */ }); return; }
  var id=MP.id;
  api(mpAPI("/"+id+"?desde="+MP.seq)).then(function(r){
    if(String(id)!==String(MP.id))return;
    if(MP.arrastando)return;
    mpAplicaEstado(r);
  }).catch(function(e){ if(e?.status===404){ MP.id=null; mpSincroniza(); } });
}
function mpDesliga(){
  if(MP.es){ MP.es.close(); MP.es=null; }
  clearTimeout(MP.esT);
  if(MP.poll){ clearInterval(MP.poll); MP.poll=null; }
}
function mpZera(){
  MP.lista=[]; MP.id=null; MP.mapa=null; MP.els=[]; MP.seq=0; mpSelecionaIds([]); MP.carregado=false; MP.voltas=0; MP.ocultas={};
  MP.vista=null; MP.rotaSrv=null; MPT={};
}
function mpModoTempoReal(){ if(MP.es){ return "sse"; } return MP.poll?"polling":""; }

var MP_EVENTOS={
  ola:function(){ mpSincroniza(); },
  ativo:function(d){
    MP.lista.forEach(function(m){ m.ativo=String(m.id)===String(d.ativo); });
    if(!GM){ mpZeraMapa(); mpSincroniza(); return; }
    if(MP.mapa)MP.mapa.ativo=String(MP.mapa.id)===String(d.ativo);
    mpRepinta();
  },
  lista:function(){ if(GM)mpSincroniza(); },
  mapa:function(d){
    mpTrocaNaLista(d.mapa);
    if(String(d.mapa?.id)!==String(MP.id))return;
    if(!GM){ mpAgendaRecarga(); return; }
    MP.mapa=d.mapa; MP.seq=Math.max(MP.seq,d.seq||0);
    mpRepinta();
  },
  vista:function(d){
    if(String(d.mapa)!==String(MP.id))return;
    mpAgendaRecarga();
  },
  elemento:function(d){
    if(String(d.mapa)!==String(MP.id))return;
    MP.seq=Math.max(MP.seq,d.seq||0);
    if(MP.arrastando?.includes(String(d.el.id)))return;
    var antes=mpEl(d.el.id);
    if(antes){ mpDeslizaMudados([antes],[d.el],d.via); mpSomDaPorta(antes,d.el); }
    mpGuarda(d.el);
    mpRedesenhaTokens();
  },
  ping:function(d){
    if(String(d.mapa)!==String(MP.id))return;
    MP.pings.push({x:d.x,y:d.y,quem:d.meu?"":d.quem,t:Date.now()});
    som("ping");
    mpDesenha();
  },
  ordem:function(d){
    if(String(d.mapa)!==String(MP.id))return;
    MP.seq=Math.max(MP.seq,d.seq||0);
    mpRecarrega();
  },
  turno:function(d){
    if(d.comIni&&!GM){
      var vz=MESA.ini?MESA.ini.vez+"/"+MESA.ini.rodada:"";
      MESA.ini=d.ini?.lista?d.ini:null;
      var mi=$("#mIni"); if(mi){ mi.innerHTML=iniPubHtml(); }
      if(MESA.ini&&(MESA.ini.vez+"/"+MESA.ini.rodada)!==vz){ som("vez"); }
    }
    if(d.novo){ mpAvisaTurno(d.rodada); }
    if(d.mapa!=null&&String(d.mapa)===String(MP.id)&&(d.novo||(d.seq||0)>MP.seq)){ mpRecarregaTurno(); }
  },
  some:function(d){
    if(String(d.mapa)!==String(MP.id))return;
    MP.seq=Math.max(MP.seq,d.seq||0);
    MP.els=MP.els.filter(function(e){ return String(e.id)!==String(d.id); });
    mpPodaSel();
    mpRedesenhaTokens();
  }
};
function mpEvento(d){ var f=MP_EVENTOS[d.tipo]; if(f)f(d); }
function mpAgendaRecarga(){
  clearTimeout(MP.recargaT);
  MP.recargaT=setTimeout(function(){
    if(MP.arrastando){ mpAgendaRecarga(); return; }
    if(mpNaTela())mpRecarrega();
  },150);
}
function mpZeraMapa(){ MP.id=null; MP.mapa=null; MP.els=[]; MP.seq=0; MP.vista=null; MP.rotaSrv=null; MPT={}; mpSelecionaIds([]); }
function mpSomDaPorta(antes,depois){
  if(depois.tipo==="PAREDE"&&depois.dados?.kind==="porta"&&!!antes.dados?.aberta!==!!depois.dados?.aberta&&Date.now()-(MP.portaSom||0)>1500){ som("porta"); }
}
function mpGuarda(el){
  var i=MP.els.findIndex(function(e){ return String(e.id)===String(el.id); });
  if(i>=0)MP.els[i]=el; else MP.els.push(el);
}

/* ---------- operacoes ---------- */
function mpFalhou(e,msg){ estadoSalvo("erro ao salvar",true); toast(e?.message||msg,"erro"); }
function mpGrava(promessa,msg){
  estadoSalvo("salvando…");
  return promessa.then(function(r){ estadoSalvo("salvo"); return r; }).catch(function(e){ mpFalhou(e,msg); throw e; });
}
function mpMover(el,x,y,trilha){
  var ax=el.dados.x, ay=el.dados.y;
  el.dados.x=x; el.dados.y=y;
  if(ax!==x||ay!==y){ som("solta"); }
  mpDesenha();
  var corpo={dados:{x:x,y:y}};
  if(trilha?.length){ corpo.trajeto=trilha.map(function(q){ return [mpArred(q[0]),mpArred(q[1])]; }); }
  return mpGrava(api(mpAPI("/"+MP.id+"/elementos/"+el.id),{method:"PUT",body:corpo}),"não consegui mover")
    .then(function(r){ if(r?.id){ mpGuarda(r); } mpRedesenhaTokens(); if(r?.passou){ mpAvisaLimite(r); } })
    .catch(function(){ el.dados.x=ax; el.dados.y=ay; mpDesenha(); });
}
function mpAvisaLimite(r){
  var d=r.dados||{};
  toast("Passou do deslocamento deste turno: usou "+mpFmt(mpNum(d.usado,0))+" de "+mpFmt(mpNum(d.desl,0))+" "+mpUnidade()+".","aviso");
}
function mpMudaElemento(el,corpo,msg){
  return mpGrava(api(mpAPI("/"+MP.id+"/elementos/"+el.id),{method:"PUT",body:corpo}),msg||"não consegui salvar o "+vmin("token"))
    .then(function(r){ if(r?.id){ mpGuarda(r); } mpRedesenhaTokens(); return r; });
}
function mpCriaElemento(corpo,msg){
  return mpGrava(api(mpAPI("/"+MP.id+"/elementos"),{method:"POST",body:corpo}),msg||"não consegui pôr o "+vmin("token"))
    .then(function(r){ if(r?.id){ mpGuarda(r); mpSelecionaIds([r.id]); } mpRedesenhaTokens(); return r; });
}
function mpCriaDesenho(forma,pts,extra){
  var e=MP.estilo;
  return mpCriaElemento({tipo:"DESENHO",visivel:e.vis!==false,
    dados:{forma:forma,pts:pts.map(function(q){ return [mpArred(q[0]),mpArred(q[1])]; }),cor:e.cor,esp:e.esp,preench:e.preench,rotulo:extra?.rotulo||""}},
    "não consegui pôr o desenho").catch(function(){ /* ignorado */ });
}
function mpLote(itens,msg){
  return mpGrava(api(mpAPI("/"+MP.id+"/elementos"),{method:"PUT",body:{itens:itens}}),msg||"não consegui salvar").then(function(r){
    MP.seq=Math.max(MP.seq,r?.seq||0);
    (r?.itens||[]).forEach(function(x){
      if(x.removido){ MP.els=MP.els.filter(function(e){ return String(e.id)!==String(x.id); }); } else { mpGuarda(x); }
    });
    mpPodaSel(); mpRedesenhaTokens();
    return r;
  });
}
function mpAcaoSelecao(k,valor){
  var todos=mpSelecionados(), els=todos.filter(function(e){ return !mpCamadaTrancada(mpCamadaDe(e)); });
  if(!todos.length){ return Promise.resolve(); }
  if(k==="remover"){ return mpRemoveSelecao(els,todos.length-els.length); }
  var itens;
  if(k==="trancar"){
    var tranca=!els.every(function(e){ return e.bloqueado; });
    itens=els.filter(function(e){ return !!e.bloqueado!==tranca; }).map(function(e){ return {id:e.id,bloqueado:tranca}; });
  } else if(k==="visivel"){
    var comum=els.filter(function(e){ return e.tipo==="TOKEN"||e.tipo==="DESENHO"; });
    var mostra=!comum.every(function(e){ return e.visivel!==false; });
    itens=comum.filter(function(e){ return !e.bloqueado; }).map(function(e){ return {id:e.id,visivel:mostra}; });
  } else if(k==="frente"||k==="tras"){
    var idx=function(e){ return MP.els.indexOf(e); }, ord=els.filter(function(e){ return !e.bloqueado; }).sort(function(a,b){ return idx(a)-idx(b); });
    if(k==="tras"){ ord.reverse(); }
    itens=ord.map(function(e){ return {id:e.id,ordem:k}; });
  } else {
    itens=els.filter(function(e){ return !e.bloqueado&&(e.tipo==="TOKEN"||e.tipo==="DESENHO")&&mpCamadaDe(e)!==valor; }).map(function(e){ return {id:e.id,camada:valor}; });
  }
  if(!itens.length){ toast("Nada para mudar: o que está trancado precisa ser destrancado antes.","aviso"); return Promise.resolve(); }
  return mpLote(itens).catch(function(){ /* ignorado */ });
}
function mpRemoveSelecao(els,deFora){
  var soltos=els.filter(function(e){ return !e.bloqueado; }), presos=els.length-soltos.length+deFora;
  if(!soltos.length){ toast("Está trancado: destranque para remover.","aviso"); return Promise.resolve(); }
  var mid=MP.id;
  return mpLote(soltos.map(function(e){ return {id:e.id,remover:true}; }),"não consegui remover").then(function(r){
    toastAcao(soltos.length+" removidos"+(presos?" ("+presos+" trancados ficaram)":""),"Desfazer",function(){
      if(String(MP.id)!==String(mid))return;
      mpDesfazComAviso(r?.seq);
    });
  }).catch(function(){ /* ignorado */ });
}
function mpRemoveElemento(el){
  var mid=MP.id;
  return mpGrava(api(mpAPI("/"+mid+"/elementos/"+el.id),{method:"DELETE"}),"não consegui remover").then(function(r){
    MP.els=MP.els.filter(function(e){ return e!==el; });
    mpPodaSel();
    mpRedesenhaTokens();
    toastAcao(mpNomeDoTipo(el)+" removido","Desfazer",function(){
      if(String(MP.id)!==String(mid))return;
      mpDesfazComAviso(r?.seq);
    });
  });
}
function mpDesfazComAviso(seq){ return mpDesfaz(seq).then(function(ok){ if(ok){ toast("Desfeito"); } }); }
function mpDesfaz(seq){
  var mid=MP.id;
  if(!mid){ return Promise.resolve(null); }
  return api(mpAPI("/"+mid+"/desfazer"),{method:"POST",body:seq?{seq:seq}:{}}).then(function(r){
    if(String(mid)!==String(MP.id)||!r){ return r; }
    MP.seq=Math.max(MP.seq,r.seq||0);
    var todos=[r].concat(r.outros||[]);
    todos.forEach(function(x){
      if(x.el){ mpGuarda(x.el); } else { MP.els=MP.els.filter(function(e){ return String(e.id)!==String(x.id); }); }
    });
    var vivos=todos.filter(function(x){ return x.el; }).map(function(x){ return x.id; });
    if(vivos.length){ mpSelecionaIds(vivos); } else { mpPodaSel(); }
    mpRedesenhaTokens();
    return r;
  }).catch(function(e){
    var nada=e?.status===409;
    toast(nada?"Não há nada seu para desfazer":(e?.message||"não consegui desfazer"),nada?"aviso":"erro");
    return null;
  });
}
/* ---------- turno ---------- */
function mpSincronizaTurno(s){
  if(!GM||!CID||!s){ return Promise.resolve(null); }
  var ini=iniDe(s), ordem=iniOrdem(ini), vez=ini.lista.find(function(x){ return x.id===ini.vez; })||ordem[0];
  var corpo={ativo:ordem.length>0,rodada:ini.rodada||1,vez:vez?mpTokenDaOrdem(vez):"",
    ids:ini.lista.map(mpTokenDaOrdem).filter(Boolean),ini:MESA.ini||null};
  return api(mpAPI("/turno"),{method:"PUT",body:corpo}).then(function(r){
    if(r?.novo){ mpAvisaTurno(r.rodada); }
    return r;
  }).catch(function(error_){ console.debug("turno do mapa:",error_?.message); return null; });
}
function mpTokenDaOrdem(x){
  if(x.tokenId){ return String(x.tokenId); }
  if(!x.elencoId){ return ""; }
  var t=MP.els.find(function(e){ return e.tipo==="TOKEN"&&String(e.dados?.elencoId||"")===String(x.elencoId); });
  return t?String(t.id):"";
}
function mpNovoTurno(){
  if(!GM||!CID){ return Promise.resolve(null); }
  return api(mpAPI("/turno"),{method:"POST"}).catch(function(error_){ console.debug("turno do mapa:",error_?.message); return null; });
}
function mpAvisaTurno(rodada){
  var agora=Date.now();
  if(agora-(MP.avisouEm||0)<4000){ return; }
  MP.avisouEm=agora;
  toast(rodada>0?Vm("turno")+" "+rodada+" começou":"Novo "+vmin("turno")+" começou","ok");
  som("vez");
}
function mpRecarregaTurno(){
  if(!MP.id){ return; }
  if(MP.arrastando){ setTimeout(mpRecarregaTurno,400); return; }
  mpRecarrega();
}
function mpCriaMapa(corpo){
  return mpGrava(api(mpAPI(),{method:"POST",body:corpo||{}}),"não consegui criar o "+vmin("mapa")).then(function(m){
    MP.lista.push(m); MP.querAbrir=m.id; return mpSincroniza().then(function(){ return m; }); });
}
function mpSalvaMapa(corpo){
  return mpGrava(api(mpAPI("/"+MP.id),{method:"PUT",body:corpo}),"não consegui salvar o "+vmin("mapa")).then(function(m){
    MP.mapa=m; mpTrocaNaLista(m); mpRepinta(); return m; });
}
function mpAtiva(id,liga){
  return mpGrava(api(mpAPI("/"+id+"/ativo"),{method:"POST",body:{ativo:liga}}),"não consegui trocar o "+vmin("mapa")+" ativo").then(function(r){
    MP_EVENTOS.ativo({ativo:r?r.ativo:null}); });
}
function mpPing(p){
  if(!MP.id){ return; }
  if(!MP.es){ MP.pings.push({x:p.x,y:p.y,quem:"",t:Date.now()}); som("ping"); mpDesenha(); }
  api(mpAPI("/"+MP.id+"/ping"),{method:"POST",body:{x:mpArred(p.x),y:mpArred(p.y)}}).catch(function(){ /* ignorado */ });
}
function mpApagaMapa(id){
  return mpGrava(api(mpAPI("/"+id),{method:"DELETE"}),"não consegui apagar o "+vmin("mapa")).then(function(){
    if(String(id)===String(MP.id))mpZeraMapa();
    return mpSincroniza(); });
}
