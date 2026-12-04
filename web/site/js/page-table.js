"use strict";

/* ---------- AREA DA MESA ---------- */
function MSECS(){ return [["resumos","Resumos"],["ev",Vm("evidencias")],["quem","Quem é quem"],
  ["regras",Vm("referencia")],["fichas",Vm("fichas")],["notas","Minhas anotações"],["mural","Mural"]]; }
function libBtnHtml(id){ return htmlDe("t-lib-botao",{id:id}); }
function libWire(ov,id,tp,x){
  var b=$("#"+id,ov); if(!b)return;
  if(!GM){ b.remove(); return; }
  function pinta(){ var on=jaLib(tp,x);
    b.classList.toggle("on",on);
    b.textContent=on?"✓ Liberado para a mesa":"Liberar para a mesa"; }
  pinta();
  b.onclick=function(){ var on=alternaLib(tp,x); pinta(); render(); toast(on?"Liberado para a mesa":"Tirado da mesa"); };
}
function pistaPorImg(src){ return ((D.elenco?.pistas)||[]).find(function(h){return h.img&&h.img===src;})||null; }
function snapDe(tp,x){
  return tp==="pistas"?{id:x.id,nome:x.nome,img:x.img||"",texto:x.texto||""}
                      :{id:x.id,nome:x.nome,img:x.img||"",desc:x.desc||""};
}
function achaLib(tp,x){ var l=MESA[EL[tp].lib]||[];
  for(var i=0;i<l.length;i++){ if(l[i].id?l[i].id===x.id:l[i].nome===x.nome)return i; }
  return -1; }
function jaLib(tp,x){ return !!(x&&EL[tp]?.lib)&&achaLib(tp,x)>=0; }
function liberar(tp,x){ var k=EL[tp].lib; MESA[k]=MESA[k]||[];
  var i=achaLib(tp,x); if(i>=0)MESA[k][i]=snapDe(tp,x); else MESA[k].push(snapDe(tp,x)); }
function tirar(tp,x){ var i=achaLib(tp,x); if(i>=0)MESA[EL[tp].lib].splice(i,1); }
function alternaLib(tp,x){ var on=jaLib(tp,x); if(on)tirar(tp,x); else { liberar(tp,x); } salvarMesa(); return !on; }
function sincLib(tp,x){ if(jaLib(tp,x)){ liberar(tp,x); salvarMesa(); } }

function viewMesa(){
  var sec=(MSECS().find(function(x){ return x[0]===S.msec; })||[])[1]||Vm("mesa");
  return htmlDe("t-mesa",{titulo:tituloApp(),guia:botaoGuia(),mestre:GM,cabeca:GM?Vm("mesa"):sec,ini:iniPubHtml(),
    abas:GM?subnav(MSECS(),S.msec,"data-msec"):"",corpo:mesaSec()});
}
function vazio(t){ return htmlDe("t-vazio",{texto:t}); }
function comIndice(l){ return (l||[]).map(function(x,i){ return {...x,i:i}; }); }
function linhasDe(t){ return String(t||"").split("\n"); }
function mesaResumosHtml(){
    var l=(MESA.resumos||[]).map(function(r,ix){return {r:r,ix:ix};})
      .sort(function(a,b){ return ((+b.r.n||0)-(+a.r.n||0))||(dataNum(b.r.data)-dataNum(a.r.data)); });
    if(S.resAb==null&&l.length)S.resAb=l[0].ix;
    var aberto=l.findIndex(function(o){ return nlEd("res:"+o.ix); });
    if(aberto>=0)PAGINAS["mesa:resumos"]=Math.floor(aberto/10);
    var pr=paginar("mesa:resumos",l,10,"Páginas dos resumos");
    return htmlDe("t-mesa-resumos",{mestre:GM,aberto:S.resAb,pag:pr.nav,resumos:pr.itens.map(function(o){ var r=o.r, k="res:"+o.ix, ed=nlEd(k);
      return {i:o.ix,k:k,ed:ed,n:r.n,titulo:r.titulo,data:r.data,texto:r.texto,tem:!!r.texto,linhas:linhasDe(r.texto),
        lapis:GM?nlLapis(k,"o resumo "+(r.titulo||"sem título")):"",fim:ed?nlFim([],"Remover resumo"):""}; })});
}
function mesaRegrasHtml(){
  var ed=nlEd("ref");
  return htmlDe("t-mesa-regras",{mestre:GM,ed:ed,grupos:ed?D.campanha.referencia:(PUBD().referencia||[]),
    lapis:GM?nlLapis("ref","a "+vmin("referencia")):"",fim:ed?nlFim([{rot:"grupo",p:"referencia",novo:"grupo"}]):""});
}
function mesaSec(){
  var k=S.msec;
  if(k==="resumos")return mesaResumosHtml();
  if(k==="ev"){ var pe=paginar("mesa:ev",comIndice(MESA.ev),24,"Páginas de "+vmin("evidencias"));
    return htmlDe("t-mesa-ev",{ev:pe.itens,pag:pe.nav}); }
  if(k==="quem"){ var pn=paginar("mesa:npcs",MESA.npcs||[],24,"Páginas das pessoas"), pl=paginar("mesa:locais",comIndice(MESA.locais),24,"Páginas dos lugares");
    return htmlDe("t-mesa-quem",{npcs:pn.itens,locais:pl.itens,pagNpcs:pn.nav,pagLocais:pl.nav}); }
  if(k==="regras")return mesaRegrasHtml();
  if(k==="fichas")return fichasSecHtml();
  if(k==="notas")return htmlDe("t-mesa-notas");
  if(k==="mural")return htmlDe("t-mesa-mural");
  return "";
}
function hydrateMesa(){
  var v=$("#view");
  if(S.msec==="fichas")ligarFichas();
  $$("[data-msec]",v).forEach(function(b){ b.onclick=function(){ S.msec=b.dataset.msec; render(); }; });
  if(S.msec!=="fichas"&&S.msec!=="mural")ligarPaginas(v,render);
  $$("details.resitem",v).forEach(function(d){ d.addEventListener("toggle",function(){
    if(!v.contains(d))return;
    var i=+d.dataset.res;
    if(d.open){ S.resAb=i; $$("details.resitem[open]",v).forEach(function(x){ if(x!==d)x.open=false; }); }
    else if(S.resAb===i)S.resAb=-1; }); });
  $$("[data-mloc]",v).forEach(function(c){ c.onclick=function(){
    var x=(MESA.locais||[])[+c.dataset.mloc]; if(x?.img)projetar(x.img,x.nome); }; });
  $$("[data-mev]",v).forEach(function(f){ f.onclick=function(){
    var x=MESA.ev[+f.dataset.mev]; if(x?.img)projetar(x.img,x.nome); }; });
  var ml=$("#mLib",v); if(ml)ml.onclick=abrirLiberar;
  var ar=$("#mAddRes",v); if(ar)ar.onclick=function(){ novoResumo(); };
  $$("[data-mresd]",v).forEach(function(b){ b.onclick=function(){
    var i=+b.dataset.mresd;
    comDesfazer("Resumo removido",function(){ MESA.resumos.splice(i,1); S.resAb=null; salvarMesa(); }); }; });
  if(S.msec==="notas")carregarNotas();
  if(S.msec==="mural")carregarMural();
}
function dataValida(s){ var m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s||"")); if(!m)return false;
  var d=new Date(+m[3],+m[2]-1,+m[1]);
  return d.getFullYear()===+m[3]&&d.getMonth()===+m[2]-1&&d.getDate()===+m[1]; }
function dataNum(s){ var m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s||"")); return m?(+m[3])*10000+(+m[2])*100+(+m[1]):0; }
function hojeBr(){ var d=new Date();
  return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear(); }
function novoResumo(pre){
  MESA.resumos=MESA.resumos||[];
  var prox=MESA.resumos.reduce(function(m,x){ return Math.max(m,+x.n||0); },0)+1;
  MESA.resumos.push(pre||{n:prox,titulo:"",data:hojeBr(),texto:""});
  var i=MESA.resumos.length-1;
  S.view="mesa"; S.msec="resumos"; S.resAb=i; render();
  nlAbre("res:"+i,{novo:true,foco:pre?"texto":"titulo"});
}
NL_ALVOS.res=function(i){
  var n=+i, r=(MESA.resumos||[])[n];
  if(!r)return null;
  return {obj:r,grava:salvarMesa,
    vazio:function(x){ return !String(x.titulo||"").trim()&&!String(x.texto||"").trim(); },
    tira:function(){ MESA.resumos.splice(n,1); S.resAb=null; },
    fecha:function(x){ x.titulo=String(x.titulo||"").trim(); x.n=+x.n||1;
      if(x.data&&!dataValida(x.data)){ toast("A data não ficou certa e saiu do resumo. Use dd/mm/aaaa.","aviso"); x.data=""; } },
    remove:function(){ comDesfazer("Resumo removido",function(){ MESA.resumos.splice(n,1); S.resAb=null; salvarMesa(); }); },
    mudou:function(p,c){ if(p!=="data")return;
      var d=c.value.replaceAll(/\D/g,"").slice(0,8), o=d.slice(0,2);
      if(d.length>2)o+="/"+d.slice(2,4);
      if(d.length>4)o+="/"+d.slice(4);
      if(o!==c.value)c.value=o;
      r.data=o; }};
};
NL_ALVOS.ref=function(){
  var c=D.campanha;
  return {obj:c,grava:function(){ save(); salvarMesa(); },
    abre:function(x){ if(!x.referencia.length)x.referencia.push(NL_NOVO.grupo()); },
    limpa:function(x){ nlLimpa(x.referencia); }};
};
function abrirLiberar(){
  var s=(S.view==="sessao")?curSess():null;
  var grupos=["pistas","npcs","locais"].filter(function(tp){ return D.elenco[tp].length; }).map(function(tp){
    var ids=s?s[EL[tp].ids]:[];
    var ord=D.elenco[tp].slice().sort(function(a,b){ return (ids.includes(b.id)?1:0)-(ids.includes(a.id)?1:0); });
    return {tipo:tp,nome:Vm(EL[tp].vocs),itens:ord.map(function(x){
      return {id:x.id,nome:x.nome,on:jaLib(tp,x),daSessao:ids.includes(x.id)}; })}; });
  var ov=overlay("Liberar para a "+V("mesa").toLowerCase(),htmlDe("t-liberar",{grupos:grupos}),{wide:true});
  $$("[data-lib]",ov).forEach(function(b){ b.onclick=function(){
    var tp=b.dataset.lib, x=elDe(tp,b.dataset.id); if(!x)return;
    var on=alternaLib(tp,x); b.classList.toggle("on",on); b.setAttribute("aria-pressed",String(on)); $(".libck",b).textContent=on?"✓":""; }; });
  var fechar=ov.close; ov.close=function(){ fechar(); render(); };
}
function ligaTamNota(t){
  try{ var g=JSON.parse(localStorage.getItem("grim_notas_tam")||"null");
    if(g?.w&&g.h){ t.style.width=g.w+"px"; t.style.height=g.h+"px"; } }catch(error_){ /* ignorado */ }
  if(window.ResizeObserver){ var ro=new ResizeObserver(function(){
    if(!document.body.contains(t)){ ro.disconnect(); return; }
    if(!t.offsetWidth||!t.style.width&&!t.style.height&&!t.dataset.mexeu)return;
    try{ localStorage.setItem("grim_notas_tam",JSON.stringify({w:t.offsetWidth,h:t.offsetHeight})); }catch(error_){ /* ignorado */ } });
    ro.observe(t); }
  t.addEventListener("pointerdown",function(){ t.dataset.mexeu="1"; });
  var r=$("#mNotaTam"); if(r)r.onclick=function(){ t.style.width=t.style.height=""; delete t.dataset.mexeu;
    try{ localStorage.removeItem("grim_notas_tam"); }catch(error_){ /* ignorado */ } };
}
function carregarNotas(){ var t=$("#mNotas"), st=$("#mNotaSt"), b=$("#mNotaSave"); if(!t)return;
  ligaTamNota(t);
  try{ t.value=localStorage.getItem(("grim_notas_"+CID+"_"+MYID))||""; }catch(error_){ /* ignorado */ }
  api(cAPI("/notas")).then(function(r){ if(r&&typeof r.texto==="string")t.value=r.texto;
    if(st)st.textContent="na sua conta"; })
   .catch(function(){ if(st)st.textContent="guardado só neste aparelho"; });
  if(b)b.onclick=function(){
    try{localStorage.setItem(("grim_notas_"+CID+"_"+MYID),t.value);}catch(error_){ /* ignorado */ }
    if(st)st.textContent="salvando…";
    api(cAPI("/notas"),{method:"PUT",body:{texto:t.value}})
      .then(function(){ if(st)st.textContent="salvo"; })
      .catch(function(){ if(st)st.textContent="não consegui salvar na conta, ficou neste aparelho"; }); };
}
var MURAL=[];
function quando(t){ if(!t){ return ""; } var d=new Date(t);
  return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }
function pintarMural(){ var box=$("#mural"); if(!box)return;
  var pg=paginar("mural",MURAL,10,"Páginas do mural");
  box.innerHTML=htmlDe("t-mural-posts",{pag:pg.nav,posts:pg.itens.map(function(p){
    return {id:p.id,autor:p.autor||"Alguém",quando:quando(p.em),meu:(String(p.usuarioId)===MYID)||GM,linhas:linhasDe(p.texto)}; })});
  ligarPaginas(box,pintarMural);
  $$("[data-mdel]",box).forEach(function(b){ b.onclick=function(){
    api(cAPI("/mural/"+encodeURIComponent(b.dataset.mdel)),{method:"DELETE"})
      .then(carregarMural).catch(function(){toast("Não consegui apagar");}); }; });
}
function carregarMural(){ var box=$("#mural"); if(!box)return;
  var go=$("#mPostGo"), ta=$("#mPost");
  if(go)go.onclick=function(){ var t=(ta.value||"").trim(); if(!t)return;
    go.disabled=true;
    api(cAPI("/mural"),{method:"POST",body:{texto:t.slice(0,2000)}})
      .then(function(){ ta.value=""; go.disabled=false; paginaInicial("mural"); carregarMural(); })
      .catch(function(e){ go.disabled=false; toast((e?.message)||"Não consegui postar"); }); };
  api(cAPI("/mural")).then(function(r){ MURAL=Array.isArray(r)?r:[]; pintarMural(); })
   .catch(function(){ box.innerHTML=vazio("Não consegui ler o mural."); });
}

function marcarFeito(s,c){
  $$('[data-act="ck"][data-c="'+c.id+'"]').forEach(function(b){ b.setAttribute("aria-pressed",!!c.feito); });
  var card=$('.card[data-scn="'+c.id+'"]'); if(card)card.classList.toggle("done",!!c.feito);
  var det=document.getElementById("scn-"+c.id); if(det)det.classList.toggle("done",!!c.feito);
  var tot=s.cenas.length, fei=s.cenas.filter(function(x){return x.feito;}).length;
  var pr=$(".prog"); if(pr){ var sp=pr.querySelector("span"); if(sp)sp.textContent=fei+"/"+tot+" cenas";
    var bar=pr.querySelector(".bar i"); if(bar)bar.style.width=(tot?Math.round(fei/tot*100):0)+"%"; }
}
