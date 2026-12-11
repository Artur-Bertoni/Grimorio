"use strict";

var SECOES_ADMIN=[
  ["admin","Visão geral",function(alvo,mk){ admGeral(alvo,mk); }],
  ["contas","Contas",function(alvo,mk){ admContas(alvo,mk); }],
  ["campanhas",null,function(alvo,mk){ admCampanhas(alvo,mk); }],
  ["modelos","Modelos de campanha",function(alvo,mk){ admModelos(alvo,mk); }],
  ["artigos","Guias do site",function(alvo,mk){ admGuias(alvo,mk); }],
  ["chamados","Mensagens de suporte",function(alvo,mk){ admChamados(alvo,mk); }],
  ["integracoes","IA e e-mail",function(alvo,mk){ admIntegracoes(alvo,mk); }]
];
function itensAdmin(){
  return SECOES_ADMIN.map(function(x){ return [x[0],x[1]||Vm("campanhas"),"sistema"]; });
}
function montaSecaoAdmin(k,alvo,mk){
  var s=SECOES_ADMIN.find(function(x){ return x[0]===k; });
  if(!s)return false;
  if(!ADMIN){ alvo.innerHTML=htmlDe("t-vazio",{texto:"Só a administração."}); return true; }
  s[2](alvo,mk); return true;
}
function irAjuste(k){ S.view="ajustes"; S.aj=k; render(); }
function falhouAdmin(e){ toast(mensagemDeErro(e),"erro"); }

function admDuracao(ms){
  ms=Math.max(0,ms||0);
  var h=Math.floor(ms/3600000), d=Math.floor(h/24);
  if(d)return d+" dia(s) e "+(h%24)+" h";
  return h?h+" h":Math.floor(ms/60000)+" min";
}
function admData(ms){ try{ return ms?new Date(ms).toLocaleDateString("pt-BR"):"—"; }catch(error_){ return "—"; } }
function admPc(parte,total){ return total>0?Math.max(0,Math.min(100,Math.round(parte*100/total))):0; }
function admFiltro(inp,pinta){ if(inp)inp.oninput=function(){ pinta(); }; }
function admTermo(inp){ return norm((inp?.value)||"").trim(); }

/* ---------- visao geral ---------- */

function avisosAdmin(s,a){
  var l=[];
  if(s.suporteAberto)l.push({texto:s.suporteAberto+" mensagem(ns) de suporte em aberto.",aj:"chamados",rot:"Ler"});
  if(s.suporteNaoEnviado)l.push({texto:s.suporteNaoEnviado+" mensagem(ns) de suporte não saíram por e-mail.",aj:"integracoes",rot:"Ver o e-mail"});
  if(!s.emailConfigurado)l.push({texto:"O e-mail não está configurado: ninguém consegue redefinir a senha sozinho.",aj:"integracoes",rot:"Configurar"});
  if(!s.urlPublica)l.push({texto:"Falta o endereço público do site (URL_PUBLICA)."});
  if(!s.iaConfigurada)l.push({texto:"Sem chave da IA, a pergunta à IA fica desligada.",aj:"integracoes",rot:"Pôr a chave"});
  if(a.pendentes)l.push({texto:a.pendentes+" arquivo(s) ainda a caminho do bucket."});
  if(a.total>0&&admPc(a.total-a.livre,a.total)>=90)l.push({texto:"O volume está com "+admPc(a.total-a.livre,a.total)+"% usado."});
  if(a.noVolume)l.push({texto:mb(a.noVolume)+" no volume já estão no bucket e podem ser liberados."});
  if(a.limite>0&&admPc(a.usado,a.limite)>=90)l.push({texto:"O bucket está com "+admPc(a.usado,a.limite)+"% do limite que você definiu."});
  return l;
}
function admGeral(alvo,mk){
  var ov=mk("",htmlDe("t-adm-geral",{}));
  function pinta(){
    Promise.all([api("/api/admin/sistema"),api("/api/admin/campanhas").catch(function(){ return null; })]).then(function(rs){
      var r=rs[0]||{}, cs=rs[1], a=r.armazenamento||{}, s=r.sistema||{}, d=r.deploy||{};
      var orfas=Array.isArray(cs)?cs.filter(function(c){ return !(c.mestres||[]).length; }).length:0;
      var k=[{n:s.contas||0,rot:"contas"},
        {n:s.campanhas||0,rot:vmin("campanhas"),sub:orfas?orfas+" sem "+vmin("mestre"):""},
        {n:s.conectados||0,rot:"conectadas agora",sub:"com uma "+vmin("campanha")+" aberta"},
        {n:s.suporteAberto||0,rot:"suporte em aberto",alerta:!!s.suporteAberto},
        {n:mb(a.usado||0),rot:"no bucket"}];
      $("#sisGeral",ov).innerHTML=htmlDe("t-adm-geral-corpo",{k:k,avisos:avisosAdmin(s,a),s:s,d:d,a:a,
        commit:(d.commit||"").slice(0,7),noAr:admDuracao(s.noArDesde?Date.now()-s.noArDesde:0),
        memPc:admPc(s.memoriaUsada,s.memoriaMax),volPc:admPc(a.total-a.livre,a.total),bucketPc:admPc(a.usado,a.limite)});
      var lim=$("#sisLimite",ov); if(lim)lim.onclick=function(){ limiteDoBucket(a.limite,pinta); };
      $$("[data-sisir]",ov).forEach(function(b){ b.onclick=function(){ irAjuste(b.dataset.sisir); }; });
      pintaArm(a);
      $("#sisMigra",ov).disabled=!a.pendentes;
      $("#sisLibera",ov).disabled=!a.noVolume;
    }).catch(function(e){ $("#sisGeral",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui ler o estado do servidor: "+mensagemDeErro(e)});
      $("#sisArm",ov).innerHTML=""; });
  }
  function pintaArm(a){
    var box=$("#sisArm",ov), pg=paginar("sis:arm",a.porCampanha||[],10,"Páginas do espaço por "+vmin("campanha"));
    box.innerHTML=htmlDe("t-admin-armazenamento",{a:a,campanhas:pg.itens,pag:pg.nav});
    ligarPaginas(box,function(){ pintaArm(a); });
  }
  pinta();
  $("#sisMigra",ov).onclick=function(ev){ var b=ev.currentTarget; b.disabled=true; b.textContent="Copiando…";
    api("/api/admin/armazenamento/migrar",{method:"POST"}).then(function(r){
      var n=(r.copiados||0)+(r.modelos||0);
      if(r.faltando) toast(r.faltando+" arquivo(s) não foram encontrados","aviso");
      else toast(n?n+" arquivo(s) copiados para o bucket":"Tudo já está no bucket","ok");
      pinta(); })
     .catch(function(e){ b.disabled=false; falhouAdmin(e); })
     .finally(function(){ b.textContent="Copiar para o bucket agora"; }); };
  function liberaVolume(b){
    b.disabled=true; b.textContent="Liberando…";
    api("/api/admin/armazenamento/liberar",{method:"POST"}).then(function(r){
      b.textContent="Liberar o volume";
      toast(r.liberado?mb(r.liberado)+" liberados no volume":"Nada a liberar","ok"); pinta(); })
     .catch(function(e){ b.disabled=false; b.textContent="Liberar o volume"; falhouAdmin(e); });
  }
  $("#sisLibera",ov).onclick=function(ev){ var b=ev.currentTarget;
    confirmar("Apaga do volume o que já está no bucket.",
      {titulo:"Liberar o volume?",sim:"Liberar"}).then(function(sim){ if(sim)liberaVolume(b); }); };
}

function limiteDoBucket(atual,depois){
  var gb=atual>0?Math.round(atual/1073741824*100)/100:"";
  formulario("Limite do bucket",[{k:"gb",rot:"Limite (GB)",tipo:"num",
      dica:"Vazio tira o limite."}],{gb:gb},
    {salvar:function(w){
      api("/api/admin/config",{method:"PUT",body:{cofreLimiteGb:w.gb==null?"":String(w.gb)}})
        .then(function(){ toast(w.gb?"Limite do bucket: "+w.gb+" GB":"Bucket sem limite","ok"); depois(); }).catch(falhouAdmin); }});
}

/* ---------- contas ---------- */

function admContas(alvo,mk){
  var ov=mk("",htmlDe("t-adm-contas",{})), todas=[], q=$("#sisUsQ",ov);
  function pinta(){
    var t=admTermo(q), l=todas.filter(function(u){ return !t||norm(u.nome+" "+u.login).includes(t); });
    var pg=paginar("sis:contas",l,20,"Páginas das contas");
    $("#sisUs",ov).innerHTML=htmlDe("t-admin-usuarios",{filtrado:!!t,pag:pg.nav,usuarios:pg.itens.map(function(u){
      return {id:u.id,nome:u.nome,login:u.login,campanhas:u.campanhas,admin:u.admin,ativo:u.ativo,eu:String(u.id)===MYID}; })});
    $("#sisUsN",ov).textContent=t?l.length+" de "+todas.length:todas.length+" conta(s)";
    ligarPaginas($("#sisUs",ov),pinta);
    ligaAcoes();
  }
  function removeConta(uid){
    api("/api/admin/usuarios/"+uid,{method:"DELETE"})
      .then(function(){ toast("Conta removida","ok"); carrega(); }).catch(falhouAdmin);
  }
  function ligaAcoes(){
    $$("[data-pw]",ov).forEach(function(b){ b.onclick=function(){
      var uid=b.dataset.pw;
      formulario("Nova senha",[{k:"senha",rot:"Nova senha",tipo:"senha",obrig:true,
          dica:"6 caracteres ou mais, com letra, número e caractere especial.",
          valida:function(v){ var f=faltaNaSenha(String(v||"")); return f.length?"Falta: "+f.join(", ")+".":""; }}],{senha:""},
        {rotSalvar:"Trocar a senha",salvar:function(w){ admTrocaSenha(uid,w.senha); }}); }; });
    $$("[data-ad]",ov).forEach(function(b){ b.onclick=function(){
      api("/api/admin/usuarios/"+b.dataset.ad,{method:"PUT",body:{admin:b.dataset.v==="true"}})
        .then(function(){ toast(b.dataset.v==="true"?"Agora é admin":"Deixou de ser admin","ok"); carrega(); }).catch(falhouAdmin); }; });
    $$("[data-ur]",ov).forEach(function(b){ b.onclick=function(){
      confirmar("A pessoa perde o acesso ao Grimório. As "+vmin("campanhas")+" que só ela mestrava ficam sem "+vmin("mestre")+".",{titulo:"Remover essa conta?",sim:"Remover a conta"})
        .then(function(sim){ if(sim)removeConta(b.dataset.ur); }); }; });
  }
  function carrega(){
    api("/api/admin/usuarios").then(function(us){ todas=Array.isArray(us)?us:[]; pinta(); })
      .catch(function(){ $("#sisUs",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar."}); });
  }
  admFiltro(q,function(){ paginaInicial("sis:contas"); pinta(); });
  carrega();
  $("#auGo",ov).onclick=function(){
    var senha=$("#auS",ov).value, falta=faltaNaSenha(senha);
    if(falta.length){ erroNoCampo($("#auS",ov),"Falta na senha: "+falta.join(", ")+"."); return; }
    api("/api/admin/usuarios",{method:"POST",body:{login:$("#auL",ov).value,nome:$("#auN",ov).value,senha:senha}})
     .then(function(){ $("#auL",ov).value=""; $("#auN",ov).value=""; $("#auS",ov).value="";
       carrega(); toast("Conta criada","ok"); })
     .catch(falhouAdmin); };
}

/* ---------- campanhas ---------- */

function admCampanhas(alvo,mk){
  var ov=mk("",htmlDe("t-adm-campanhas",{})), todas=[], q=$("#sisCaQ",ov);
  function pinta(){
    var t=admTermo(q), l=todas.filter(function(c){ return !t||norm([c.nome,c.sistema].concat(c.mestres||[]).join(" ")).includes(t); });
    var pg=paginar("sis:campanhas",l,20,"Páginas das "+vmin("campanhas"));
    $("#sisCa",ov).innerHTML=htmlDe("t-admin-campanhas",{filtrado:!!t,pag:pg.nav,orfas:l.some(function(c){ return !(c.mestres||[]).length; }),
      campanhas:pg.itens.map(function(c){ return {id:c.id,nome:c.nome,sistema:c.sistema,mestres:c.mestres||[],semMestre:!(c.mestres||[]).length,
        jogadores:c.jogadores||0,bytes:c.bytes||0,conectados:c.conectados||0,criada:admData(c.criadaEm),acesso:admData(c.acessadaEm),arquivada:!!c.arquivada}; })});
    $("#sisCaN",ov).textContent=t?l.length+" de "+todas.length:todas.length+" "+(todas.length===1?vmin("campanha"):vmin("campanhas"));
    ligarPaginas($("#sisCa",ov),pinta);
    $$("[data-carm]",ov).forEach(function(b){ b.onclick=function(){
      var c=todas.find(function(x){ return String(x.id)===b.dataset.carm; }); if(!c)return;
      confirmar("Tudo de “"+c.nome+"” será apagado para sempre.",
        {titulo:"Apagar esta "+vmin("campanha")+" sem "+vmin("mestre")+"?",sim:"Apagar para sempre"})
        .then(function(sim){ if(sim)apagaOrfa(c); }); }; });
  }
  function apagaOrfa(c){
    api("/api/admin/campanhas/"+c.id,{method:"DELETE"})
      .then(function(){ toast("“"+c.nome+"” apagada","ok"); carrega(); }).catch(falhouAdmin);
  }
  function carrega(){
    api("/api/admin/campanhas").then(function(cs){ todas=Array.isArray(cs)?cs:[]; pinta(); })
      .catch(function(){ $("#sisCa",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar."}); });
  }
  admFiltro(q,function(){ paginaInicial("sis:campanhas"); pinta(); });
  carrega();
}

/* ---------- modelos de campanha ---------- */

function editarModelo(m,depois){
  formulario("Editar · modelo",[{k:"nome",rot:"Nome",obrig:true},
      {k:"descricao",rot:"Descrição",tipo:"area",dica:"Aparece no cartão do modelo, ao criar uma "+vmin("campanha")+"."}],
    {nome:m.nome,descricao:m.descricao},
    {salvar:function(w){
      api("/api/admin/modelos/"+encodeURIComponent(m.id),{method:"PUT",body:{nome:w.nome,descricao:w.descricao}})
        .then(function(){ toast("Modelo salvo","ok"); depois(); }).catch(falhouAdmin); }});
}
function apagarModelo(m,depois){
  var apagou=false;
  confirmar("“"+m.nome+"” deixa de aparecer em Como começar. As "+vmin("campanhas")+" criadas com ele não mudam.",
      {titulo:"Apagar este modelo?",sim:"Apagar o modelo"})
    .then(function(sim){ apagou=sim; return sim?api("/api/admin/modelos/"+encodeURIComponent(m.id),{method:"DELETE"}):null; })
    .then(function(){ if(apagou){ toast("Modelo apagado","ok"); depois(); } })
    .catch(falhouAdmin);
}
function capaModelo(m,depois){
  escolherArquivos(false,".webp,.png,.jpg,.jpeg,.gif").then(function(fs){
    if(!fs.length)return null;
    var fd=new FormData(); fd.append("arquivo",fs[0]);
    return upload("/api/admin/modelos/"+encodeURIComponent(m.id)+"/capa",fd,null);
  }).then(function(r){ if(r){ toast("Capa de “"+m.nome+"” trocada","ok"); depois(); } }).catch(falhouAdmin);
}
function semCapaModelo(m,depois){
  api("/api/admin/modelos/"+encodeURIComponent(m.id)+"/capa",{method:"DELETE"})
    .then(function(){ toast("Capa tirada","ok"); depois(); }).catch(falhouAdmin);
}
function enviarModelos(fs,depois){
  var prontos=0, falhas=[], h=tarefaLonga("Enviando modelos");
  function proximo(i){
    if(i>=fs.length)return Promise.resolve();
    var fd=new FormData(), tx=(fs.length>1?"Pacote "+(i+1)+" de "+fs.length+": ":"")+fs[i].name;
    fd.append("arquivo",fs[i]);
    return upload("/api/admin/modelos",fd,function(fr){ if(fr>=1)h.passo(tx+" · conferindo…",null); else h.passo(tx,(i+fr)/fs.length); })
      .then(function(){ prontos++; },function(e){ falhas.push(fs[i].name+": "+mensagemDeErro(e)); })
      .then(function(){ return proximo(i+1); });
  }
  return proximo(0).then(function(){
    var msg=prontos===1?"1 modelo pronto.":prontos+" modelos prontos.";
    if(falhas.length)msg=(prontos?msg+" ":"")+"Não entraram:";
    h.fim(msg,falhas.length?(prontos?"aviso":"erro"):"ok",falhas);
    depois(); });
}
function admModelos(alvo,mk){
  var ov=mk("",htmlDe("t-adm-modelos",{minhas:(CAMPANHAS||[]).filter(function(c){ return c.papel==="MESTRE"; })})), lista=[];
  function doId(id){ return lista.find(function(x){ return x.id===id; }); }
  function liga(box,attr,fn){ $$("["+attr+"]",box).forEach(function(b){ b.onclick=function(){
    var m=doId(b.getAttribute(attr)); if(m)fn(m,pinta); }; }); }
  var versao=Date.now();
  function desenha(){
    var box=$("#sisMod",ov), pg=paginar("sis:modelos",lista,10,"Páginas dos modelos");
    box.innerHTML=htmlDe("t-admin-modelos",{pag:pg.nav,modelos:pg.itens.map(function(m){
      return {id:m.id,nome:m.nome,sistema:m.sistema,descricao:m.descricao,tamanho:m.tamanho,
        capa:m.temCapa?"/api/modelos/"+encodeURIComponent(m.id)+"/capa?v="+versao:""}; })});
    liga(box,"data-moded",editarModelo); liga(box,"data-modrm",apagarModelo);
    liga(box,"data-modcapa",capaModelo); liga(box,"data-modsemcapa",semCapaModelo);
    ligarPaginas(box,desenha);
  }
  function pinta(){
    api("/api/modelos").then(function(l){
      lista=Array.isArray(l)?l:[]; versao=Date.now(); desenha();
    }).catch(function(){ $("#sisMod",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar os modelos."}); });
  }
  pinta();
  $("#sisModEnv",ov).onclick=function(){
    escolherArquivos(false,".zip").then(function(fs){ return fs.length?enviarModelos(fs,pinta):null; }).catch(falhouAdmin); };
  $("#sisModSal",ov).onclick=function(){
    var h=tarefaLonga("Salvando como modelo","Preparando o modelo…");
    api("/api/admin/modelos/campanha/"+encodeURIComponent($("#sisModCa",ov).value),{method:"POST"})
      .then(function(m){ h.fim("Modelo “"+(m?.nome||"")+"” pronto.","ok"); pinta(); })
      .catch(function(e){ h.fim("Não consegui salvar o modelo: "+mensagemDeErro(e),"erro"); }); };
}

/* ---------- guias do site ---------- */

function enviarGuias(fs,depois){
  var prontos=0, falhas=[], h=tarefaLonga("Enviando guias");
  function proximo(i){
    if(i>=fs.length)return Promise.resolve();
    var fd=new FormData(), tx=(fs.length>1?"Guia "+(i+1)+" de "+fs.length+": ":"")+fs[i].name;
    fd.append("arquivo",fs[i]);
    return upload("/api/admin/guias",fd,function(fr){ h.passo(tx,(i+Math.min(fr,1))/fs.length); })
      .then(function(){ prontos++; },function(e){ falhas.push(fs[i].name+": "+mensagemDeErro(e)); })
      .then(function(){ return proximo(i+1); });
  }
  return proximo(0).then(function(){
    var msg=prontos===1?"1 guia publicado.":prontos+" guias publicados.";
    if(falhas.length)msg=(prontos?msg+" ":"")+"Não entraram:";
    h.fim(msg,falhas.length?(prontos?"aviso":"erro"):"ok",falhas);
    depois(); });
}
function apagarGuia(g,depois){
  var apagou=false;
  confirmar("“"+g.titulo+"” sai de /guias e do Google com o tempo.",{titulo:"Apagar este guia?",sim:"Apagar o guia"})
    .then(function(sim){ apagou=sim; return sim?api("/api/admin/guias/"+encodeURIComponent(g.slug),{method:"DELETE"}):null; })
    .then(function(){ if(apagou){ toast("Guia apagado","ok"); depois(); } })
    .catch(falhouAdmin);
}
function admGuias(alvo,mk){
  var ov=mk("",htmlDe("t-adm-guias",{})), lista=[];
  function desenha(){
    var box=$("#sisGui",ov), pg=paginar("sis:guias",lista,20,"Páginas dos guias");
    box.innerHTML=htmlDe("t-admin-guias",{pag:pg.nav,guias:pg.itens.map(function(g){
      var d=String(g.atualizado||"").split("-");
      return {slug:g.slug,titulo:g.titulo,rascunho:!!g.rascunho,tamanho:g.tamanho,data:d.length===3?d[2]+"/"+d[1]+"/"+d[0]:""}; })});
    $$("[data-guirm]",box).forEach(function(b){ b.onclick=function(){
      var g=lista.find(function(x){ return x.slug===b.dataset.guirm; }); if(g)apagarGuia(g,pinta); }; });
    ligarPaginas(box,desenha);
  }
  function pinta(){
    api("/api/admin/guias").then(function(l){
      lista=Array.isArray(l)?l:[]; desenha();
    }).catch(function(){ $("#sisGui",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar os guias."}); });
  }
  pinta();
  $("#sisGuiEnv",ov).onclick=function(){
    escolherArquivos(false,".md,.markdown,text/markdown").then(function(fs){ return fs.length?enviarGuias(fs,pinta):null; }).catch(falhouAdmin); };
}

function admTrocaSenha(uid,senha){
  api("/api/admin/usuarios/"+uid,{method:"PUT",body:{senha:senha}})
    .then(function(){toast("Senha trocada","ok");}).catch(falhouAdmin);
}

/* ---------- mensagens de suporte ---------- */

function admChamados(alvo,mk){
  var todas=[], ver=null;
  function marcaResolvido(id,res){ var x=todas.find(function(m){ return String(m.id)===id; }); if(x)x.resolvido=res; }
  function pinta(focar){
    var abertas=todas.filter(function(x){ return !x.resolvido; });
    if(!ver)ver=abertas.length||!todas.length?"abertas":"todas";
    var lista=ver==="abertas"?abertas:todas, pg=paginar("sis:chamados",lista,10,"Páginas das mensagens");
    var ov=mk("",htmlDe("t-adm-chamados",{ver:ver,abertas:abertas.length,todas:todas.length,
      lista:htmlDe("t-admin-suporte",{mensagens:pg.itens,abertas:ver==="abertas",pag:pg.nav})}));
    $$("[data-sisver]",ov).forEach(function(b){ b.onclick=function(){ ver=b.dataset.sisver; paginaInicial("sis:chamados"); pinta(true); }; });
    ligarPaginas(ov,function(){ pinta(); });
    $$("[data-supres]",ov).forEach(function(b){ b.onclick=function(){
      var res=b.dataset.v==="true", id=b.dataset.supres;
      api("/api/admin/suporte/"+id,{method:"PUT",body:{resolvido:res}}).then(function(){
        marcaResolvido(id,res);
        toast(res?"Marcada como resolvida":"Reaberta","ok"); pinta(true); }).catch(falhouAdmin); }; });
    var f=focar&&$("[data-sisver=\""+ver+"\"]",ov); if(f)f.focus();
  }
  mk("",htmlDe("t-carregando-sm",{texto:""}));
  api("/api/admin/suporte").then(function(l){ todas=Array.isArray(l)?l:[]; pinta(); })
    .catch(function(e){ mk("",htmlDe("t-vazio",{texto:"Não consegui ler as mensagens: "+mensagemDeErro(e)})); });
}

/* ---------- IA e e-mail ---------- */

var DICAS_EMAIL={
  smtp:"Gmail: smtp.gmail.com, porta 587, com senha de app. Se der \"Couldn't connect\", a hospedagem bloqueia SMTP: use Resend ou Brevo.",
  resend:"resend.com › API Keys › Create API Key. Sem domínio próprio, deixe o remetente vazio e use no Resend o mesmo e-mail que recebe o suporte.",
  brevo:"brevo.com › SMTP e API › Chaves de API. Verifique o remetente em Remetentes e use o mesmo e-mail aqui."};
function admIntegracoes(alvo,mk){
  var ov=mk("",htmlDe("t-adm-integracoes",{}));
  function mostraProv(){ var p=$("#smV",ov).value;
    $("#smSmtp",ov).hidden=(p!=="smtp"); $("#smKey",ov).hidden=(p==="smtp");
    $("#smDica",ov).textContent=DICAS_EMAIL[p]||""; }
  $("#smV",ov).onchange=mostraProv; mostraProv();
  api("/api/admin/config").then(function(c){
    $("#iaKst",ov).textContent=c.iaConfigurada?"Chave salva.":"Nenhuma chave salva.";
    campoSecreto($("#iaK",ov),!!c.iaConfigurada);
    campoSecreto($("#smS",ov),!!c.smtpSenhaSalva); campoSecreto($("#smK",ov),!!c.emailChaveSalva);
    $("#iaM",ov).value=c.iaModelo||"";
    $("#smD",ov).value=c.suporteEmail||""; $("#smH",ov).value=c.smtpHost||""; $("#smP",ov).value=c.smtpPorta||"";
    $("#smU",ov).value=c.smtpUsuario||""; $("#smR",ov).value=c.smtpRemetente||"";
    $("#smV",ov).value=c.emailProvedor||"smtp"; mostraProv();
    $("#smSt",ov).textContent=(c.emailConfigurado?"Envio configurado. ":"Envio não configurado. ")
      +((c.emailProvedor==="smtp"?c.smtpSenhaSalva:c.emailChaveSalva)?"Já há uma "+(c.emailProvedor==="smtp"?"senha":"chave")+" salva.":"");
  }).catch(falhouAdmin);
  $("#smOk",ov).onclick=function(){
    var corpo={suporteEmail:$("#smD",ov).value,emailProvedor:$("#smV",ov).value,smtpHost:$("#smH",ov).value,
      smtpPorta:$("#smP",ov).value,smtpUsuario:$("#smU",ov).value,smtpRemetente:$("#smR",ov).value};
    var sn=segredoDe($("#smS",ov)), ch=segredoDe($("#smK",ov));
    if(sn!==null){ corpo.smtpSenha=sn; } if(ch!==null)corpo.emailChave=ch;
    api("/api/admin/config",{method:"PUT",body:corpo}).then(function(){ toast("E-mail salvo","ok"); }).catch(falhouAdmin); };
  $("#smT",ov).onclick=function(ev){ var b=ev.currentTarget; b.disabled=true; $("#smSt",ov).textContent="enviando o teste…";
    api("/api/admin/suporte/teste",{method:"POST"}).then(function(r){ $("#smSt",ov).textContent="Teste enviado para "+r.para+". Confira também o spam."; })
      .catch(function(e){ $("#smSt",ov).textContent=(e?.message)||"não deu"; })
      .finally(function(){ b.disabled=false; }); };
  $("#iaKs",ov).onclick=function(){
    var k=segredoDe($("#iaK",ov)), corpo={iaModelo:$("#iaM",ov).value};
    if(k!==null)corpo.iaApiKey=k;
    api("/api/admin/config",{method:"PUT",body:corpo})
      .then(function(){ if(k!==null){ IACFG=!!k.trim(); } toast("IA salva","ok"); }) // NOSONAR
      .catch(falhouAdmin); };
}
