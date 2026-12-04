"use strict";

/* ---------- PAGINA DE AJUSTES ---------- */
var GRUPOS_AJUSTE=["campanha","voce","sistema"];
function tituloGrupoAjuste(g){ return g==="campanha"?"Esta "+vmin("campanha"):(g==="voce"?"Você":"Sistema"); }
function secoesAjustes(){
  var l=[];
  if(GM&&CID)l.push(["campanha",Vm("campanha"),"campanha"],["mesa","Mesa e convites","campanha"],["vocab","Vocabulário","campanha"],
    ["busca","Busca","campanha"]);
  l.push(["aparencia","Aparência","voce"],["privacidade","Privacidade e acessibilidade","voce"]);
  if(CID)l.push(["guias","Guias","voce"]);
  l.push(["conta","Conta","voce"],["suporte","Suporte","voce"],["sobre","Sobre o Grimório","voce"]);
  if(ADMIN)l.push(...itensAdmin(),["textos","Textos legais","sistema"],["apoiadores","Apoiadores","sistema"],["uso","Uso","sistema"]);
  return l;
}
function menuAjustes(l){
  return htmlDe("t-ajmenu",{grupos:GRUPOS_AJUSTE.map(function(g){
    var itens=l.filter(function(x){ return x[2]===g; }), titulo=tituloGrupoAjuste(g);
    return itens.length?{id:g,titulo:titulo,nav:subnav(itens,S.aj,"data-aj",titulo)}:null;
  }).filter(Boolean)});
}
function rotuloAjuste(k){ return (secoesAjustes().find(function(x){ return x[0]===k; })||[])[1]||""; }
function ajustesEmLista(){ return window.innerWidth<=900; }
function viewAjustes(){
  var l=secoesAjustes();
  if(!l.some(function(x){return x[0]===S.aj;}))S.aj=ajustesEmLista()?"":l[0][0];
  return htmlDe("t-ajustes",{cabeca:cabecaPagina(tituloApp(),"Configurações",{id:"ajCamps",texto:"Minhas "+vmin("campanhas"),sec:true}),
    lista:!S.aj,abas:menuAjustes(l)});
}
function emPagina(alvo,rotulo){
  return function(titulo,body){
    alvo.innerHTML=htmlDe("t-em-pagina",{titulo:rotulo||titulo,corpo:body});
    alvo.close=function(){ /* ignorado */ }; return alvo; };
}
function preferencia(k,padrao){ var v=null; try{ v=localStorage.getItem(k); }catch(error_){ return padrao; } return v==null?padrao:v!=="0"; }
function gravaPreferencia(k,ligado){ try{ localStorage.setItem(k,ligado?"1":"0"); }catch(error_){ toast("Não consegui guardar a escolha neste navegador.","erro"); } }
function ajustePrivacidade(alvo){
  alvo.innerHTML=htmlDe("t-aj-privacidade",{metricas:preferencia("grim_metricas",true),atalhos:preferencia("grim_atalhos",true)});
  $("#pvMetricas",alvo).onchange=function(e){ gravaPreferencia("grim_metricas",e.target.checked); toast(e.target.checked?"Contagem de uso ligada":"Contagem de uso desligada","ok"); };
  $("#pvAtalhos",alvo).onchange=function(e){ gravaPreferencia("grim_atalhos",e.target.checked); toast(e.target.checked?"Atalhos de uma tecla ligados":"Atalhos de uma tecla desligados","ok"); };
}
function ajusteTextos(alvo){
  alvo.innerHTML=htmlDe("t-aj-textos",{});
  var campos={privacidade:$("#txPriv",alvo),termos:$("#txTerm",alvo)};
  Object.keys(campos).forEach(function(k){ api("/api/publico/texto/"+k).then(function(j){ campos[k].value=j.padrao?"":j.texto;
    campos[k].placeholder=j.padrao?j.texto:""; }).catch(function(e){ toast(mensagemDeErro(e),"erro"); }); });
  var b=$("#txOk",alvo);
  b.onclick=function(){ b.disabled=true; b.setAttribute("aria-busy","true");
    Promise.all(Object.keys(campos).map(function(k){ return api("/api/admin/textos/"+k,{method:"PUT",body:{texto:campos[k].value}}); }))
      .then(function(){ toast("Textos salvos","ok"); }).catch(function(e){ toast(mensagemDeErro(e),"erro"); })
      .finally(function(){ b.disabled=false; b.removeAttribute("aria-busy"); }); };
}
function ajusteApoiadores(alvo){
  alvo.innerHTML=htmlDe("t-aj-apoiadores",{});
  var campo=$("#apNomes",alvo), b=$("#apOk",alvo);
  api("/api/publico/texto/apoiadores").then(function(j){ campo.value=j.texto||""; }).catch(function(e){ toast(mensagemDeErro(e),"erro"); });
  b.onclick=function(){ b.disabled=true; b.setAttribute("aria-busy","true");
    api("/api/admin/textos/apoiadores",{method:"PUT",body:{texto:campo.value}})
      .then(function(){ toast("Lista de apoiadores salva","ok"); }).catch(function(e){ toast(mensagemDeErro(e),"erro"); })
      .finally(function(){ b.disabled=false; b.removeAttribute("aria-busy"); }); };
}
function telasDeUso(){
  return [
    {titulo:"Dentro de uma "+vmin("campanha"),campanha:true,itens:[
      {ev:"tela:campanha",rot:Vm("campanha"),view:"home"},{ev:"tela:sessoes",rot:Vm("sessoes"),view:"sessoes"},
      {ev:"tela:sessao",rot:Vm("sessao")+" aberta",view:"sessoes"},{ev:"tela:elenco",rot:"Elenco",view:"elenco"},
      {ev:"tela:biblioteca",rot:"Biblioteca",view:"biblioteca"},{ev:"tela:mesa",rot:"Mesa",view:"mesa"},
      {ev:"tela:mapa",rot:"Mapa",view:"mapa"}]},
    {titulo:"No app",itens:[
      {ev:"tela:escolher",rot:"Lista de "+vmin("campanhas"),view:"campanhas"},
      {ev:"tela:semcampanha",rot:"Primeira entrada, sem "+vmin("campanha"),view:"campanhas"},
      {ev:"tela:configuracoes",rot:"Configurações",view:"ajustes"}]},
    {titulo:"Site",itens:[
      {ev:"site:inicio",rot:"Início",url:"/inicio"},{ev:"site:sobre",rot:"Sobre",url:"/sobre"},
      {ev:"site:apoie",rot:"Apoie",url:"/sobre#apoie"},{ev:"site:guias",rot:"Guias",url:"/guias/"},
      {ev:"site:guia",rot:"Um guia aberto",url:"/guias/"},{ev:"site:privacidade",rot:"Privacidade",url:"/privacidade"},
      {ev:"site:termos",rot:"Termos",url:"/termos"},{ev:"site:login",rot:"Entrar",url:"/login"}]}];
}
function usoAlcanca(it){
  if(it.url||it.view==="campanhas"||it.view==="ajustes")return true;
  return !!CID&&(GM||!!TELAS_DO_JOGADOR[it.view]);
}
function usoIr(it){
  if(it.view==="ajustes"){ S.aj=""; render(); return; }
  if(it.view==="campanhas"){ if(CID){ trocarCampanha(); return; } S.view=CAMPANHAS.length?"escolher":"semcampanha"; render(); return; }
  S.view=it.view; render();
}
function usoDias(r){
  var hoje=new Date(), l=[];
  for(var i=0;i<r.dias;i++){
    var d=new Date(Date.UTC(hoje.getUTCFullYear(),hoje.getUTCMonth(),hoje.getUTCDate()-i)), k=d.toISOString().slice(0,10);
    var rot=i===0?"Hoje":(i===1?"Ontem":d.toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit",timeZone:"UTC"}));
    l.push({dia:rot,total:Number(r.porDia?.[k])||0});
  }
  return l;
}
function usoGrupos(r){
  var ev=r.porEvento||{}, vistos={}, grupos=telasDeUso();
  grupos.forEach(function(g){ g.itens.forEach(function(it){ vistos[it.ev]=1; it.total=Number(ev[it.ev])||0; it.ir=usoAlcanca(it)&&!it.url; }); });
  var outros=Object.keys(ev).filter(function(k){ return !vistos[k]; }).map(function(k){ return {ev:k,rot:k,total:Number(ev[k])||0}; });
  if(outros.length)grupos.push({titulo:"Outros",itens:outros});
  var max=1;
  grupos.forEach(function(g){ g.itens.forEach(function(it){ max=Math.max(max,it.total); }); });
  grupos.forEach(function(g){
    g.itens.forEach(function(it,i){ it.pc=Math.round(it.total*100/max); it.i=i; });
    g.itens.sort(function(a,b){ return b.total-a.total||a.i-b.i; });
    if(g.campanha&&g.itens.some(function(it){ return !it.ir; }))
      g.aviso=CID?"As telas só do "+vmin("mestre")+" abrem daqui numa "+vmin("campanha")+" que você mestra.":"Entre numa "+vmin("campanha")+" para abrir estas telas daqui.";
  });
  return grupos;
}
function ajusteUso(alvo){
  alvo.innerHTML=htmlDe("t-carregando-sm",{texto:""});
  api("/api/admin/metricas?dias=30").then(function(r){
    r=r||{}; r.dias=r.dias||30;
    var grupos=usoGrupos(r), todos=usoDias(r), soma=todos.reduce(function(a,d){ return a+d.total; },0);
    var maxDia=Math.max.apply(null,todos.map(function(d){ return d.total; }).concat([1]));
    todos.forEach(function(d){ d.pc=Math.round(d.total*100/maxDia); });
    var top=null, porEvento={};
    grupos.forEach(function(g){ g.itens.forEach(function(it){ porEvento[it.ev]=it; if(it.total&&(!top||it.total>top.total))top=it; }); });
    var resumo=[{n:soma,rot:"aberturas no período"},{n:Math.round(soma/r.dias),rot:"por dia, em média"},
      {n:top?top.rot:"—",rot:"a mais aberta",sub:top?top.total+" vezes":""}];
    function pinta(){
      var pg=paginar("uso:dias",todos,10,"Páginas da contagem por dia");
      alvo.innerHTML=htmlDe("t-aj-uso",{periodo:r.dias,resumo:resumo,grupos:grupos,dias:pg.itens,pag:pg.nav});
      ligarPaginas(alvo,pinta);
      $$("[data-usoir]",alvo).forEach(function(b){ b.onclick=function(){ usoIr(porEvento[b.dataset.usoir]); }; });
    }
    pinta();
  }).catch(function(e){ alvo.innerHTML=htmlDe("t-vazio",{texto:"Não consegui ler a contagem: "+mensagemDeErro(e)}); });
}
function hydrateAjustes(v){
  $$("[data-aj]",v).forEach(function(b){ b.onclick=function(){ S.aj=b.dataset.aj; render(); }; });
  var bc=$("#ajCamps",v); if(bc)bc.onclick=function(){ trocarCampanha(); };
  var av=$("#ajVolta",v); if(av)av.onclick=function(){ S.aj=""; render(); };
  if(!S.aj)return;
  var alvo=$("#ajBody",v), k=S.aj, mk=emPagina(alvo,rotuloAjuste(k));
  if(montaSecaoAdmin(k,alvo,mk))return;
  var secao=Object.hasOwn(AJUSTE_SECOES,k)?AJUSTE_SECOES[k]:ajusteAparencia;
  secao(alvo,mk);
}
var AJUSTE_SECOES={
  privacidade:function(alvo){ ajustePrivacidade(alvo); },
  textos:function(alvo){ ajusteTextos(alvo); },
  apoiadores:function(alvo){ ajusteApoiadores(alvo); },
  uso:function(alvo){ ajusteUso(alvo); },
  mesa:function(alvo,mk){ abrirMembros(null,mk); },
  vocab:function(alvo,mk){ abrirVocabulario(null,mk); },
  busca:function(alvo){ ajustesBusca(alvo); },
  suporte:function(alvo,mk){ abrirSuporte(null,mk); },
  guias:function(alvo){ ajusteGuias(alvo); },
  sobre:function(alvo){ alvo.innerHTML=htmlDe("t-aj-sobre",{}); },
  campanha:function(alvo,mk){ abrirCampanha(null,mk); },
  conta:function(alvo,mk){ ajusteConta(alvo,mk); }
};
function ajusteConta(alvo,mk){
  abrirConta(null,mk);
  alvo.insertAdjacentHTML("beforeend",htmlDe("t-aj-sair",{sairCampanha:!!(CID&&!GM)}));
  $("#mSair",alvo).onclick=sair;
  var sj=$("#mSaiCamp",alvo); if(sj)sj.onclick=sairDaCampanha;
}
function sairDaCampanha(){
  confirmar("Você perde o acesso até receber outro convite.",{titulo:"Sair desta "+V("campanha").toLowerCase()+"?",sim:"Sair"})
    .then(function(sim){ if(sim)pedeSaidaDaCampanha(); });
}
function pedeSaidaDaCampanha(){
  api("/api/campanhas/"+CID+"/sair",{method:"POST"})
    .then(function(){ trocarCampanha(); })
    .catch(function(e){ toast(mensagemDeErro(e),"erro"); });
}
function ajusteAparencia(alvo){
  alvo.innerHTML=htmlDe("t-aj-aparencia",{temas:temaHtml(),ia:!!(GM&&CID),iaNome:MESA.iaNome||""});
  temaWire(alvo);
  var iN=$("#iaN",alvo), iA=$("#iaA",alvo), iP=$("#iaPrev",alvo);
  if(!iN||!iA)return;
  iA.value=iaArt();
  var prev=function(){ if(iP)iP.textContent="Perguntar "+iA.value+" "+((iN.value||"").trim()||"Claude"); };
  iN.oninput=prev; iA.onchange=prev; prev();
  $("#iaOk",alvo).onclick=function(){ MESA.iaNome=(iN.value||"").trim(); MESA.iaArt=iA.value;
    salvarMesa(); prev(); toast("Nome salvo"); };
}

function abrirMembros(back,mk){
  if(!GM){ toast("Só o mestre"); return; }
  var ov=(mk||overlay)("Quem está na mesa",htmlDe("t-membros"),{wide:true,back:back});

  function marcaRol(){ var ab=rolagensAbertas();
    $$("[data-rol]",ov).forEach(function(x){ x.setAttribute("aria-pressed",(x.dataset.rol==="1")===ab); }); }
  marcaRol();
  $$("[data-rol]",ov).forEach(function(b){ b.onclick=function(){
    var ab=b.dataset.rol==="1";
    api("/api/campanhas/"+CID,{method:"PUT",body:{rolagensAbertas:ab}}).then(function(){
      campAtual().rolagensAbertas=ab; marcaRol();
      toast(ab?"Rolagens abertas para a mesa":"Rolagens só para quem rolou e o mestre"); })
     .catch(function(e){ toast(mensagemDeErro(e),"erro"); }); }; });
  function lista(){
    api("/api/campanhas/"+CID+"/membros").then(function(ms){ pintaMembros(ms||[]); })
     .catch(function(){ $("#mbList",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar."}); });
  }
  function pintaMembros(ms){
    var pg=paginar("membros",ms,20,"Páginas de quem está na mesa");
    $("#mbList",ov).innerHTML=htmlDe("t-membros-lista",{membros:pg.itens,pag:pg.nav});
    ligarPaginas($("#mbList",ov),function(){ pintaMembros(ms); });
    $$("[data-pap]",ov).forEach(function(b){ b.onclick=function(){
      api("/api/campanhas/"+CID+"/membros/"+b.dataset.pap,
          {method:"PUT",body:{papel:b.dataset.v}})
        .then(lista).catch(function(e){toast(mensagemDeErro(e),"erro");}); }; });
    $$("[data-rm]",ov).forEach(function(b){ b.onclick=function(){ tiraMembro(b.dataset.rm); }; });
  }
  function tiraMembro(id){
    confirmar("Ela perde o acesso até receber outro convite.",{titulo:"Tirar essa pessoa da "+V("campanha").toLowerCase()+"?",sim:"Tirar"})
      .then(function(sim){ if(sim)apagaMembro(id); });
  }
  function apagaMembro(id){
    api("/api/campanhas/"+CID+"/membros/"+id,{method:"DELETE"})
      .then(lista).catch(function(e){toast(mensagemDeErro(e),"erro");});
  }
  function convites(){
    api("/api/campanhas/"+CID+"/convites").then(function(cs){ pintaConvites(cs||[]); }).catch(function(){});
  }
  function pintaConvites(cs){
    var pg=paginar("convites",cs,10,"Páginas dos links de convite");
    $("#cvList",ov).innerHTML=htmlDe("t-convites-lista",{pag:pg.nav,convites:pg.itens.map(function(c){
      return {id:c.id,rotulo:c.rotulo,papel:c.papel,usos:c.usos,usosMax:c.usosMax,valido:c.valido,
        url:location.origin+"/?convite="+encodeURIComponent(c.token)}; })});
    ligarPaginas($("#cvList",ov),function(){ pintaConvites(cs); });
    $$("[data-cp]",ov).forEach(function(b){ b.onclick=function(){
      navigator.clipboard?.writeText(b.dataset.cp).then(function(){toast("Link copiado");},function(){}); }; });
    $$("[data-cvdel]",ov).forEach(function(b){ b.onclick=function(){
      api("/api/campanhas/"+CID+"/convites/"+b.dataset.cvdel,{method:"DELETE"})
        .then(convites).catch(function(){toast("Não consegui apagar o link","erro");}); }; });
  }
  lista(); convites();
  $("#cvGo",ov).onclick=function(){
    api("/api/campanhas/"+CID+"/convites",{method:"POST",body:{
      papel:$("#cvPap",ov).value, rotulo:$("#cvRot",ov).value,
      usos:+$("#cvUsos",ov).value||1, dias:+$("#cvDias",ov).value||null}})
     .then(function(){ $("#cvRot",ov).value=""; convites(); toast("Link gerado"); })
     .catch(function(e){ toast(mensagemDeErro(e),"erro"); }); };
}

function abrirCampanha(back,mk){
  if(!GM){ toast("Só o mestre"); return; }
  var c=campAtual();
  var ov=(mk||overlay)("Configurações da campanha",htmlDe("t-campanha-config",{nome:c.nome||"",sistema:c.sistema||"",
    capa:capaHtml(c),temCapa:!!c.capa,tema:MESA.tema,
    estilos:Object.keys(ESTILOS).map(function(e){ return {nome:ESTILOS[e].nome,
      temas:Object.keys(TEMAS).filter(function(k){ return TEMAS[k].estilo===e; }).map(function(k){ return {k:k,nome:TEMAS[k].nome}; })}; })}),
    {wide:true,back:back});

  var gravado=$("#caNome",ov).value+"\u0000"+$("#caSis",ov).value;
  function gravaIdentidade(){
    var nome=$("#caNome",ov).value.trim(), sis=$("#caSis",ov).value.trim(), agora=nome+"\u0000"+sis;
    if(agora===gravado)return;
    if(!nome){ erroNoCampo($("#caNome",ov),"A "+V("campanha").toLowerCase()+" precisa de um nome."); return; }
    estadoSalvo("salvando…");
    api("/api/campanhas/"+CID,{method:"PUT",body:{nome:nome,sistema:sis}})
     .then(function(){ gravado=agora;
       if(D.campanha){ D.campanha.sistema=sis; D.campanha.titulo=nome; save(); salvarMesa(); }
       estadoSalvo("salvo"); return api("/api/sessao"); })
     .then(function(s2){ CAMPANHAS=s2.campanhas||[]; }) // NOSONAR
     .catch(function(e){ estadoSalvo("não salvou",true); toast(mensagemDeErro(e),"erro"); }); }
  $("#caNome",ov).addEventListener("change",gravaIdentidade);
  $("#caSis",ov).addEventListener("change",gravaIdentidade);

  function gravarCapa(rel){
    api("/api/campanhas/"+CID,{method:"PUT",body:{capa:rel}})
      .then(function(){ return api("/api/sessao"); })
      .then(function(s2){ CAMPANHAS=s2.campanhas||[]; // NOSONAR
        var c2=campAtual();
        $("#caCapa",ov).innerHTML=capaHtml(c2); $("#caCapaTira",ov).hidden=!c2.capa;
        toast(rel?"Capa salva":"Capa tirada"); })
      .catch(function(e){ toast(mensagemDeErro(e),"erro"); });
  }
  $("#caCapaEsc",ov).onclick=function(){
    var c2=campAtual();
    escolherImagem(c2.capa||"").then(function(rel){ if(rel!==null)gravarCapa(rel); }); };
  $("#caCapaTira",ov).onclick=function(){ gravarCapa(""); };
  $("#caTema",ov).onchange=function(){ MESA.tema=this.value; salvarMesa(); trocarTema(temaAtivo());
    toast(this.value?"Tema sugerido: "+TEMAS[this.value].nome:"Sem tema sugerido"); };

  $("#caExp",ov).onclick=function(){
    var h=tarefaLonga("Exportando o pacote","Preparando o pacote…");
    baixarComProgresso("/api/c/"+CID+"/pacote","campanha-"+CID+".zip",h)
      .then(function(n){ h.fim("Pacote exportado ("+mb(n)+").","ok"); })
      .catch(function(e){ h.fim("A exportação falhou: "+mensagemDeErro(e),"erro"); }); };

  function importaPacote(f){
    var fd=new FormData(); fd.append("arquivo",f);
    fd.append("substituir",$("#caSub",ov).checked?"true":"false");
    var h=tarefaLonga("Importando o pacote",f.name);
    upload("/api/c/"+CID+"/pacote",fd,h.envio("Enviando "+f.name,"Pacote enviado. Preparando tudo…"))
      .then(function(r){ r=r||{};
        recarregaCatalogo(); recarregaIndice();
        h.fim(resumoPacote(r)+".","ok",null,r.guia?function(){ ov.close(); entrarNaCampanha(CID); }:null); })
      .catch(function(e){ h.fim("A importação falhou: "+mensagemDeErro(e),"erro"); });
  }
  $("#caImp",ov).onclick=function(){
    escolherArquivos(false,".zip").then(function(fs){ if(fs.length)importaPacote(fs[0]); }); };

  function apagaCampanha(){
    api("/api/campanhas/"+CID,{method:"DELETE"})
      .then(function(){ ov.close(); trocarCampanha(); })
      .catch(function(e){ toast(mensagemDeErro(e),"erro"); });
  }
  $("#caDel",ov).onclick=function(){
    confirmar("Tudo da "+vmin("campanha")+" será apagado para sempre.",
      {titulo:"Apagar a "+V("campanha").toLowerCase()+" inteira?",sim:"Apagar para sempre",detalhe:"Se quiser guardar uma cópia, exporte o pacote antes."})
      .then(function(sim){ if(sim)apagaCampanha(); }); };
}

function abrirVocabulario(back,mk){
  if(!GM){ toast("Só o mestre"); return; }
  var chaves=Object.keys(VOCAB_PADRAO);
  var ov=(mk||overlay)("Como sua mesa chama as coisas",htmlDe("t-vocabulario",{termos:chaves.map(function(k){
      return {k:k,padrao:VOCAB_PADRAO[k],valor:PUBD().vocab?.[k]||""}; })}),{wide:true,back:back});
  $("#vcGo",ov).onclick=function(){
    var v={};
    $$("[data-voc]",ov).forEach(function(i){ var t=(i.value||"").trim();
      if(t)v[i.dataset.voc]=t; });
    D.campanha.vocab=v; save(); salvarMesa(); ov.close(); render(); toast("Vocabulário salvo"); };
}

var MASCARA="••••••••••••";
function campoSecreto(inp,salvo){
  if(!inp)return;
  if(salvo!==undefined)inp.value=salvo?MASCARA:"";
  inp.onfocus=function(){ if(inp.value===MASCARA)inp.select(); };
  inp.oncopy=inp.oncut=function(e){ e.preventDefault(); };
}
function segredoDe(inp){ return inp.value===MASCARA?null:inp.value; }
function temaCard(k,at){
  var t=TEMAS[k];
  return htmlDe("t-tema-card",{k:k,t:t,e:ESTILOS[t.estilo]||ESTILOS.terror,ativo:at===k,
    sugerido:!!(CID&&k===temaMesa()),escolhido:!!(CID&&k===temaEscolhido()),seu:!CID&&k===temaPessoal()});
}
function temaHtml(){
  var at=TEMA_PREVIA||temaAtivo(), fx=true;
  try{ fx=localStorage.getItem("grim_fx")!=="0"; }catch(error_){ /* ignorado */ }
  return htmlDe("t-temas",{mestre:GM,fx:fx,som:somLigado(),volume:Math.round(somVol()*100),
    dentro:!!CID,escolhido:temaEscolhido(),previa:!!TEMA_PREVIA,mesa:!!temaMesa(),segue:segueMesa(),
    estilos:Object.keys(ESTILOS).map(function(e){
      var ks=Object.keys(TEMAS).filter(function(k){ return TEMAS[k].estilo===e; });
      return {nome:ESTILOS[e].nome,cartoes:ks.map(function(k){ return temaCard(k,at); }).join("")}; })
      .filter(function(e){ return e.cartoes; })});
}
function guardaTema(chave,valor){
  try{ if(valor)localStorage.setItem(chave,valor); else localStorage.removeItem(chave); }
  catch(error_){ /* ignorado */ }
}
function temaWire(ov){
  $$("[data-som]",ov).forEach(function(b){ b.onclick=function(){ var lig=b.dataset.som==="1";
    try{ localStorage.setItem("grim_som",lig?"1":"0"); }catch(error_){ /* ignorado */ }
    $$("[data-som]",ov).forEach(function(x){ x.setAttribute("aria-pressed",(x.dataset.som==="1")===lig); });
    if(lig)som("max"); }; });
  var sv=$("#somVol",ov); if(sv){ sv.style.setProperty("--pct",sv.value+"%");
    sv.oninput=function(){ sv.style.setProperty("--pct",sv.value+"%"); try{ localStorage.setItem("grim_somvol",String(sv.value/100)); }catch(error_){ /* ignorado */ } };
    sv.onchange=function(){ som("cai"); }; }
  function repinta(){ var box=$("#temaSec",ov); if(box){ box.outerHTML=temaHtml(); temaWire(ov); } }
  $$("[data-tema]",ov).forEach(function(b){ b.onclick=function(){
    var k=b.dataset.tema;
    if(CID){ TEMA_PREVIA=(k===temaAtivo())?null:k; trocarTema(k); } // NOSONAR
    else{ guardaTema("grim_tema",k); trocarTema(k); }
    repinta(); }; });
  var tc=$("#temaCamp",ov); if(tc)tc.onclick=function(){
    var k=TEMA_PREVIA||temaAtivo(); TEMA_PREVIA=null;
    guardaTema("grim_tema_c"+CID,k); trocarTema(k); repinta();
    toast("“"+TEMAS[k].nome+"” é o seu tema nesta "+vmin("campanha"),"ok"); };
  var tl=$("#temaLimpa",ov); if(tl)tl.onclick=function(){
    TEMA_PREVIA=null; guardaTema("grim_tema_c"+CID,""); trocarTema(temaAtivo()); repinta();
    toast(temaMesa()?"Voltou ao tema da mesa":"Voltou ao seu tema","ok"); };
  $$("[data-segue]",ov).forEach(function(b){ b.onclick=function(){
    guardaTema("grim_segue",b.dataset.segue==="1"?"":"0");
    if(!TEMA_PREVIA){ trocarTema(temaAtivo()); } repinta(); }; });
  $$("[data-mov]",ov).forEach(function(b){ b.onclick=function(){
    var lig=b.dataset.mov==="1";
    try{ if(lig)localStorage.removeItem("grim_fx"); else localStorage.setItem("grim_fx","0"); }catch(error_){ /* ignorado */ }
    aplicarFx();
    $$("[data-mov]",ov).forEach(function(x){ x.setAttribute("aria-pressed",(x.dataset.mov==="1")===lig); }); }; });
}
function sair(){
  api("/api/logout",{method:"POST"}).then(function(){ location.href="/login"; })
   .catch(function(){ location.href="/login"; });
}
