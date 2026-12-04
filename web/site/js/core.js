"use strict";

var FORMATO_GUIA=3;
var VAZIO={versao:FORMATO_GUIA,campanha:null,elenco:{personagens:[],npcs:[],locais:[],pistas:[]},sessoes:[],trilhaCategorias:[]};
var D=structuredClone(VAZIO);
var S={view:"mesa",sessao:0,vmode:"canvas",rail:true,msec:"resumos",el:"personagens",bib:"livros",aj:""};
var saveT=null,USER=null,MYID=null,GM=false,PRONTO=false;
var CONVIDOU=null;
var VGUIA=-1,VMESA=-1,IACFG=false,sondaT=null;
var CID=null,CAMPANHAS=[],MIDIABASE="",ADMIN=false,PAPEL="JOGADOR",EU=null;

function PUBD(){ if(GM&&D?.campanha){ return D.campanha; } return MESA||{}; }
function cAPI(p){ return "/api/c/"+CID+p; }
function IMG(p,tam){ var x=String(p==null?"":p); if(!x)return "";
  if(/^(https?:|data:|blob:|\/)/i.test(x))return x;
  var rel=x.replace(/^\.?\//,"");
  var reduz=rel.startsWith("img/")?({mini:"?mini=1",mapa:"?mapa=1"}[tam]||""):"";
  return MIDIABASE+rel+reduz; }
function parametro(n){ try{ return new URLSearchParams(location.search).get(n)||""; }catch(e){ return ""; } }
function limparUrl(){ try{ history.replaceState({},"",location.pathname); }catch(error_){ /* ignorado */ } }

/* ---------- VOCABULÁRIO ---------- */
var VOCAB_PADRAO={campanha:"Campanha",campanhas:"Campanhas",sessao:"Sessão",sessoes:"Sessões",cena:"Cena",cenas:"Cenas",
 territorio:"Território",territorios:"Territórios",evidencia:"Evidência",evidencias:"Evidências",
 npc:"NPC",npcs:"NPCs",local:"Local",locais:"Locais",mestre:"Mestre",jogador:"Jogador",
 jogadores:"Jogadores",trilha:"Trilha",mesa:"Mesa",quadro:"Quadro",roteiro:"Roteiro",
 metodo:"Método",referencia:"Consulta rápida",ficha:"Ficha",fichas:"Fichas",
  personagem:"Personagem",personagens:"Personagens",mapa:"Mapa",mapas:"Mapas",token:"Token",tokens:"Tokens",turno:"Turno",turnos:"Turnos"};
function V(k){ var v=PUBD().vocab||{}; return v[k]||VOCAB_PADRAO[k]||k; }
function Vm(k){ var t=V(k); return t?t.charAt(0).toUpperCase()+t.slice(1):t; }
var MESA={resumos:[],ev:[],npcs:[],locais:[],at:0},mesaT=null;

function el(t,a){var e=document.createElement(t);if(a){ for(var k in a){
  if(k==="class")e.className=a[k];
  else if(k==="text")e.textContent=a[k];else if(k.startsWith("on"))e[k]=a[k];
  else if(a[k]!=null&&a[k]!==false)e.setAttribute(k,a[k]);} } return e;}
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function norm(s){return String(s==null?"":s).toLowerCase().normalize("NFD").replaceAll(/[\u0300-\u036f]/g,"");}
document.addEventListener("click",function(e){
  var s=e.target?.closest?e.target.closest("summary"):null;
  if(s?.parentNode?.classList)s.parentNode.classList.add("abriu");
},true);
function fmt(s){if(!Number.isFinite(Number(s))){ return "0:00"; }var m=Math.floor(s/60),x=Math.floor(s%60);return m+":"+(x<10?"0":"")+x;}
function catColor(c){var f=(D.trilhaCategorias||[]).find(function(x){return x.id===c;});return f?f.cor:"var(--fg3)";}
function curSess(){return D.sessoes[S.sessao]||null;}
function terr(s,id){var f=(s.territorios||[]).find(function(t){return t.id===id;});
  return f||{id:id,nome:"SEM TERRITÓRIO",cor:"#7d6e6b"};}
var UIDN=0;
function uid(p){return (p||"x")+Date.now().toString(36)+(++UIDN).toString(36)+Math.floor(Math.random()*1296).toString(36);}

function nomeDoc(ab){ var a=String(ab==null?"":ab).toUpperCase().trim(); if(!a)return "";
  if(typeof LIB!=="undefined"&&LIB.docs?.[a]?.nome)return LIB.docs[a].nome;
  var ds=(typeof IDX!=="undefined"&&IDX?.docs)||[];
  for(var d of ds){
    if(String(d.abrev||"").toUpperCase()===a||String(d.id||"").toUpperCase()===a)
      return d.nome||a; }
  return ab; }
function comparaTexto(a,b){ if(a<b){ return -1; } return a>b?1:0; }
function refDoc(ab,p){ var n=nomeDoc(ab); return p?(n+" p."+p):n; }
function refLivro(txt){ var m=/^\s*([A-Za-z]{1,4}\d{0,2})\s*[Pp]\.?\s*(\d+)/.exec(String(txt==null?"":txt));
  return m?refDoc(m[1],m[2]):nomeDoc(txt); }

function cacheGM(j){ try{localStorage.setItem("grim_gm_"+CID,j);}catch(error_){ /* ignorado */ } }
function lerCache(){ try{ var c=localStorage.getItem("grim_gm_"+CID); if(!c)return false;
  var v=JSON.parse(c); if(v?.sessoes?.length&&(Number(v.versao)||0)>=FORMATO_GUIA){ D=v; normalizaCampanha(); return true; } }catch(error_){ /* ignorado */ } return false; }
function cookie(n){ var m=new RegExp("(^|; )"+n+"=([^;]*)").exec(document.cookie); return m?decodeURIComponent(m[2]):""; }
function renovaCsrf(){ return fetch("/api/ping",{credentials:"same-origin",cache:"no-store"}).catch(function(){}); }
function repeteComCsrf(url,opt){ return renovaCsrf().then(function(){ return api(url,opt,true); }); }
var ERRO_HTTP={0:"Sem conexão com o servidor. Confira a internet e tente de novo.",
  400:"O pedido foi recusado: confira o que foi preenchido.",403:"Você não tem permissão para isso.",
  404:"Não encontrado. Pode ter sido removido.",409:"Alguém mudou isto ao mesmo tempo. Recarregue para ver a versão atual.",
  413:"O arquivo é grande demais para enviar.",500:"O servidor falhou ao responder. Tente de novo em instantes.",
  502:"O servidor está reiniciando. Tente de novo em alguns segundos.",503:"O servidor está reiniciando. Tente de novo em alguns segundos."};
function mensagemDeErro(e){
  if(!e)return "Algo deu errado.";
  if(e.corpo?.erro)return String(e.corpo.erro);
  if(e.status!=null&&ERRO_HTTP[e.status])return ERRO_HTTP[e.status];
  if(e.status>=500)return ERRO_HTTP[500];
  if(e.name==="TypeError"||/fetch|network/i.test(String(e.message)))return ERRO_HTTP[0];
  return String(e.message||e);
}
function api(url,opt,repetido){
  var orig=opt;
  opt=opt?({...opt}):{}; opt.credentials="same-origin"; opt.headers={...opt.headers};
  if(opt.body&&typeof opt.body==="object"&&!(opt.body instanceof FormData)){
    opt.headers["Content-Type"]="application/json;charset=UTF-8";
    opt.body=JSON.stringify(opt.body); }
  var m=(opt.method||"GET").toUpperCase();
  if(m!=="GET"&&m!=="HEAD"){ var t=cookie("XSRF-TOKEN"); if(t)opt.headers["X-XSRF-TOKEN"]=t; }
  return fetch(url,opt).catch(function(){ var x=new Error(ERRO_HTTP[0]); x.status=0; throw x; }).then(function(r){
    if(r.status===401){ location.href="/login"; throw new Error("sessão expirada"); }
    if(r.status===204)return null;
    var ct=r.headers.get("content-type")||"";
    return (ct.includes("json")?r.json():r.text()).then(function(b){
      if(r.status===403&&b?.codigo==="csrf"&&!repetido&&m!=="GET")
        return repeteComCsrf(url,orig);
      if(!r.ok){ if(r.status===507)avisoArmazenamento();
        var e=new Error((b?.erro)||ERRO_HTTP[r.status]||(r.status>=500?ERRO_HTTP[500]:"Erro "+r.status)); e.status=r.status; e.corpo=b; throw e; }
      return b; }); });
}
var SALVA_PENDENTE=false, svT=null;
function estadoSalvo(t,erro){ var n=document.getElementById("saveSt"); if(!n)return;
  var tx=n.querySelector(".svtx")||n; tx.textContent=t||"";
  n.classList.toggle("erro",!!erro); n.classList.toggle("salvando",/salvando/.test(t||""));
  n.classList.toggle("ok",t==="salvo"); n.classList.toggle("vazio",!t);
  clearTimeout(svT); if(t==="salvo")svT=setTimeout(function(){ estadoSalvo(""); },3000); }
window.addEventListener("beforeunload",function(e){ if(SALVA_PENDENTE)e.preventDefault(); });
window.addEventListener("online",function(){ document.body.classList.remove("offline"); toast("Conexão de volta.","ok"); if(SALVA_PENDENTE&&GM&&CID)save(); });
window.addEventListener("offline",function(){ document.body.classList.add("offline"); toast("Sem internet. O que você mudar será salvo quando ela voltar.","aviso"); });
function save(){ if(!GM)return;
  if(!CID||!D.campanha){ toast("Não vou salvar: o guia não está carregado"); return; }
  if(BOOTERR){ toast("A campanha não carregou inteira. Recarregue a página."); return; }
  var j=JSON.stringify(D); cacheGM(j);
  SALVA_PENDENTE=true; estadoSalvo("salvando…");
  clearTimeout(saveT);
  saveT=setTimeout(function(){ gravaDoc("/guia",j,"guia"); },700); }
function gravaDoc(url,j,qual){
  function tenta(v,repetir){
    return api(cAPI(url),{method:"PUT",body:{json:j,versao:v}}).then(function(r){
      if(qual==="guia"){ VGUIA=r.versao; SALVA_PENDENTE=false; estadoSalvo("salvo"); } else VMESA=r.versao; })
     .catch(function(e){
       if(e.status===409&&e.corpo&&repetir){
         if(qual==="guia")VGUIA=e.corpo.versao; else VMESA=e.corpo.versao;
         return tenta(e.corpo.versao,false); }
       if(qual==="guia")estadoSalvo("não salvou",true);
       toast(qual==="guia"?"Não consegui salvar. Suas mudanças estão guardadas neste aparelho."
                          :"Não consegui publicar para a mesa"); });
  }
  return tenta(qual==="guia"?VGUIA:VMESA,true);
}
function salvarMesa(){ if(!GM)return;
  if(D?.campanha){ MESA.titulo=D.campanha.titulo||""; MESA.sistema=D.campanha.sistema||"";
    MESA.vocab=D.campanha.vocab||{}; MESA.referencia=D.campanha.referencia||[];
    MESA.sinonimos=D.campanha.sinonimos||{}; MESA.canonicas=D.campanha.canonicas||{};
    MESA.categoriasBusca=D.campanha.categoriasBusca||[]; }
  MESA.at=Date.now(); clearTimeout(mesaT);
  mesaT=setTimeout(function(){ gravaDoc("/mesa",JSON.stringify(MESA),"mesa"); },500); }
function aplicaMesa(m){ if(!m?.json){ return; } try{ var v=JSON.parse(m.json);
  if(v&&typeof v==="object"){ MESA={resumos:v.resumos||[],ev:v.ev||[],npcs:v.npcs||[],locais:v.locais||[],
    iaNome:v.iaNome||"",iaArt:v.iaArt||"ao",tema:v.tema||"",titulo:v.titulo||"",
    sistema:v.sistema||"",vocab:v.vocab||{},referencia:v.referencia||[],
    sinonimos:v.sinonimos||{},canonicas:v.canonicas||{},categoriasBusca:v.categoriasBusca||[],at:v.at||0,
    ini:v.ini||null,fichaModelo:v.fichaModelo||null,fichaFormula:v.fichaFormula}; } }catch(error_){ /* ignorado */ } }
function iaNome(){ return String(MESA.iaNome||"").trim()||"Claude"; }
function iaArt(){ var a=String(MESA.iaArt||"ao").trim(); return (a==="à"||a==="a")?a:"ao"; }
function iaPergunta(){ return "Perguntar "+iaArt()+" "+iaNome(); }
var mesaRT=null;
function refreshMesa(){ if(!PRONTO)return;
  if(S.view==="mapa"){ var mp=$("#mIni"); if(mp){ mp.innerHTML=iniPubHtml(); } return; }
  if(S.view!=="mesa")return;
  clearTimeout(mesaRT);
  mesaRT=setTimeout(function(){ if(S.view!=="mesa")return;
    var mi=$("#mIni"); if(mi)mi.innerHTML=iniPubHtml();
    if(S.msec==="fichas")return;
    var b=$("#mbody"); if(!b)return;
    try{ b.innerHTML=mesaSec(); hydrateMesa(); }catch(error_){ /* ignorado */ } },300); }
var AVISOS={es:null,cid:null,ok:false,voltas:0,tique:0,pausa:0,pausaCid:null};
function avisosAoVivo(){ return AVISOS.ok&&AVISOS.cid===CID; }
function desligaAvisos(){ if(AVISOS.es){ AVISOS.es.close(); } AVISOS.es=null; AVISOS.cid=null; AVISOS.ok=false; }
function ligaAvisos(){
  if(AVISOS.es&&AVISOS.cid===CID)return;
  desligaAvisos();
  if(!CID||typeof EventSource==="undefined")return;
  if(AVISOS.pausaCid===CID&&Date.now()<AVISOS.pausa)return;
  var es=new EventSource(cAPI("/eventos"));
  AVISOS.es=es; AVISOS.cid=CID; AVISOS.voltas=0;
  es.addEventListener("campanha",function(ev){
    if(AVISOS.es!==es)return;
    AVISOS.ok=true; AVISOS.voltas=0;
    var d=null; try{ d=JSON.parse(ev.data); }catch(error_){ d=null; }
    if(!d)return;
    if(d.tipo==="ola"||(d.tipo==="mesa"&&d.versao!==VMESA))puxaMesa();
    if(d.tipo==="ola"||d.tipo==="rolagem")puxaRolagens(true);
  });
  es.onerror=function(){
    if(AVISOS.es!==es)return;
    AVISOS.ok=false; AVISOS.voltas++;
    if(es.readyState===2||AVISOS.voltas>=4){ AVISOS.pausa=Date.now()+300000; AVISOS.pausaCid=CID; desligaAvisos(); }
  };
}
function puxaMesa(){
  if(!CID)return Promise.resolve();
  return api(cAPI("/mesa/versao")).then(function(r){
      if(!r||r.versao===VMESA)return null;
      return api(cAPI("/mesa"));
    }).then(function(m){
        if(!m)return;
        VMESA=m.versao;
        var antes=idsMesa(), vz=MESA.ini?MESA.ini.vez+"/"+MESA.ini.rodada:"", ra=MESA.ini?MESA.ini.rodada:0;
        aplicaMesa(m);
        reaplicaTema(); refreshMesa(); revelaNovos(antes); sugereTema();
        if(!GM&&MESA.ini&&(MESA.ini.vez+"/"+MESA.ini.rodada)!==vz)som("vez");
        if(!GM&&MESA.ini&&MESA.ini.rodada!==ra)mpAvisaTurno(MESA.ini.rodada);
    }).catch(function(){ /* ignorado */ });
}
function sondaMesa(){ clearInterval(sondaT); ligaAvisos();
  sondaT=setInterval(function(){
    if(!CID){ desligaAvisos(); return; }
    if(document.hidden)return;
    ligaAvisos();
    if(avisosAoVivo()&&(++AVISOS.tique%10))return;
    puxaMesa(); puxaRolagens(true); },6000); }

var MSG_FORMATO_ANTIGO="esta campanha está num formato antigo e não pode ser aberta. Nada foi perdido.";
function aceitaGuia(json,c){
  var v;
  try{ v=JSON.parse(json||"{}"); }catch(error_){ return "a campanha veio incompleta"; }
  if(v?.campanha&&(Number(v.versao)||0)<FORMATO_GUIA)return MSG_FORMATO_ANTIGO;
  if(v?.campanha){ D=v; return ""; }
  if(!c)return "a campanha está vazia";
  D=structuredClone(VAZIO); D.campanha={titulo:c.nome,sistema:c.sistema||""};
  return "";
}

function boot(){
  try{ aplicarFx(); aplicarTema(temaAtivo()); }catch(error_){ /* ignorado */ }
  try{ $("#view").innerHTML=htmlDe("t-carregando"); }catch(error_){ /* ignorado */ }
  api("/api/sessao").then(function(s){
    EU=s; ADMIN=!!s.admin; IACFG=!!s.iaConfigurada; MYID=String(s.id||"");
    CAMPANHAS=s.campanhas||[];
    var cv=parametro("convite");
    if(!cv)return null;
    return aceitaConvite(cv);
  }).then(function(){ escolherCampanha(); })
   .catch(function(e){ try{console.error("boot falhou:",e);}catch(error_){ /* ignorado */ }
     BOOTERR=mensagemDeErro(e); PRONTO=true; render(); }); // NOSONAR
}

function aceitaConvite(cv){
  return api("/api/convites/"+encodeURIComponent(cv),{method:"POST"})
    .then(function(c){ limparUrl(); toast("Você entrou em "+c.nome); CONVIDOU=c.id; return api("/api/sessao"); })
    .then(function(s2){ EU=s2; CAMPANHAS=s2.campanhas||[]; })
    .catch(function(e){ limparUrl(); toast((e?.message)||"convite inválido"); });
}

function escolherCampanha(){
  var r=lerRota(location.hash);
  if(!CAMPANHAS.length&&r?.view!=="ajustes"){ PRONTO=true; S.view="semcampanha"; render(); return; }
  var alvo=null;
  if(r?.cid){ alvo=CAMPANHAS.find(function(c){return String(c.id)===String(r.cid);})||null; if(alvo)ROTA_PENDENTE=r; } // NOSONAR
  else if(r?.view==="ajustes"){ PRONTO=true; S.view="ajustes"; S.aj=r.sub||""; render(); return; }
  if(!alvo&&CONVIDOU)alvo=CAMPANHAS.find(function(c){return String(c.id)===String(CONVIDOU);})||null;
  CONVIDOU=null;
  if(!alvo){ PRONTO=true; S.view="escolher"; render(); return; }
  entrarNaCampanha(alvo.id);
}

function catalogoNaHome(){ return carregaCatalogo().then(function(){ if(S.view==="home")render(); }); }

function entrarNaCampanha(cid){
  var c=CAMPANHAS.find(function(x){return String(x.id)===String(cid);});
  if(!c){ toast("Campanha não encontrada"); return; }
  if(String(CID)!==String(c.id))Object.keys(PAGINAS).forEach(function(k){ delete PAGINAS[k]; });
  CID=c.id; PAPEL=c.papel; GM=(c.papel==="MESTRE"); MIDIABASE="/midia/c"+CID+"/";
  TEMA_PREVIA=null; // NOSONAR
  PRONTO=false; BOOTERR=""; VGUIA=-1; VMESA=-1;
  D=structuredClone(VAZIO);
  MESA={resumos:[],ev:[],npcs:[],locais:[],at:0};
  IDX=null; IDXp=null; CATp=null; PDFC={}; LIB={ok:false,faixas:{},docs:{}}; // NOSONAR
  try{ invalidaIndice(); }catch(error_){ /* ignorado */ }
  S.view=GM?"home":"mesa"; S.sessao=0; S.aberta=null; S.rbox=null; CV.init=false;
  S.msec="resumos"; S.resAb=null; S.el="personagens"; S.bib="livros"; S.aj=""; S.antes=null;
  try{ $("#view").innerHTML=htmlDe("t-abrindo",{logo:logoCss(""),nome:c.nome}); }catch(error_){ /* ignorado */ }

  var ps=[ api(cAPI("/mesa")).then(function(m){ VMESA=m.versao; aplicaMesa(m); }).catch(function(){}) ];
  if(GM) ps.push( api(cAPI("/guia")).then(function(g){ VGUIA=g.versao; BOOTERR=aceitaGuia(g.json,c); })
    .catch(function(e){ BOOTERR="não consegui ler o guia: "+((e?.message)||e); }) );

  Promise.all(ps).then(function(){
    if(GM&&!D.campanha)D.campanha={titulo:c.nome,sistema:c.sistema||""};
    normalizaCampanha();
    PRONTO=true; aplicarTema(temaAtivo());
    if(ROTA_PENDENTE&&String(ROTA_PENDENTE.cid)===String(CID))aplicaRota(ROTA_PENDENTE);
    ROTA_PENDENTE=null;
    render(); zeraDados(); puxaRolagens(false); sondaMesa();
    if(!tourInicial())sugereTema();
    var rpOn=false; try{ rpOn=localStorage.getItem("grim_rolp")==="1"; }catch(error_){ /* ignorado */ }
    if(rpOn){ painelRolagens(true); } else if(rpAberto()){ feedDados([]); }
    if(GM)catalogoNaHome();
  }).catch(function(e){ console.error(e); });
}

function normalizaSessao(s){
  if(!s||typeof s!=="object")return;
  if(!s.id)s.id=uid("s");
  if(!Array.isArray(s.territorios))s.territorios=[];
  if(!Array.isArray(s.cenas))s.cenas=[];
  s.cenas.forEach(function(c){ if(!c.id){ c.id=uid("c"); } if(!Array.isArray(c.blocos))c.blocos=[]; });
  if(!s.prep||typeof s.prep!=="object")s.prep={};
  ["terPronto","mecanicas"].forEach(function(k){ if(!Array.isArray(s.prep[k]))s.prep[k]=[]; });
  if(!s.eventosFixos||typeof s.eventosFixos!=="object")s.eventosFixos={};
  if(typeof s.eventosFixos.intro!=="string")s.eventosFixos.intro="";
  if(!Array.isArray(s.eventosFixos.lista))s.eventosFixos.lista=[];
  ["npcIds","localIds","pistaIds"].forEach(function(k){ if(!Array.isArray(s[k]))s[k]=[]; });
  ["plantado","resumo","titulo"].forEach(function(k){ if(typeof s[k]!=="string")s[k]=(s[k]==null?"":String(s[k])); });
}
function normalizaCampanha(){
  var c=D?.campanha; if(!c)return;
  ["titulo","sistema"].forEach(function(k){ if(typeof c[k]!=="string")c[k]=""; });
  if(!Array.isArray(c.indiceAS))c.indiceAS=[];
  if(!Array.isArray(c.referencia))c.referencia=[];
  if(!c.sinonimos||typeof c.sinonimos!=="object")c.sinonimos={};
  if(!c.canonicas||typeof c.canonicas!=="object")c.canonicas={};
  if(!Array.isArray(c.categoriasBusca))c.categoriasBusca=[];
  if(!c.vocab||typeof c.vocab!=="object")c.vocab={};
  if(!Array.isArray(D.sessoes))D.sessoes=[];
  if(!Array.isArray(D.trilhaCategorias))D.trilhaCategorias=[];
  if(!D.elenco||typeof D.elenco!=="object")D.elenco={};
  ["personagens","npcs","locais","pistas"].forEach(function(k){ if(!Array.isArray(D.elenco[k]))D.elenco[k]=[]; });
  D.versao=FORMATO_GUIA;
  if(typeof c.apresentacao!=="string")c.apresentacao="";
  if(!Array.isArray(c.secoes))c.secoes=[];
  c.secoes.forEach(function(s){ if(!s.id){ s.id=uid("q"); } if(!s.tipo)s.tipo="texto";
    if(!Array.isArray(s.itens)){ s.itens=[]; } if(typeof s.texto!=="string"){ s.texto=""; } if(typeof s.titulo!=="string")s.titulo=""; });
  D.elenco.personagens.forEach(function(p){ if(!Array.isArray(p.fichas))p.fichas=[]; });
  D.sessoes.forEach(normalizaSessao);
}
function tituloApp(){
  if(!CID)return "Grimório";
  if(GM&&D?.campanha?.titulo)return D.campanha.titulo;
  return MESA?.titulo||"Grimório";
}
