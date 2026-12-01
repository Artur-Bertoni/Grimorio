/* Administracao do servidor: as secoes do grupo "Sistema" de Configuracoes. Cada uma recebe o
   alvo da pagina e o "fabricante" (emPagina), como as outras secoes de Configuracoes. */
"use strict";

/* chave da secao -> [rotulo do menu, quem monta]; a ordem e a do menu */
var SECOES_ADMIN=[
  ["admin","Visão geral",function(alvo,mk){ admGeral(alvo,mk); }],
  ["contas","Contas",function(alvo,mk){ admContas(alvo,mk); }],
  ["campanhas",null,function(alvo,mk){ admCampanhas(alvo,mk); }],
  ["modelos","Modelos de campanha",function(alvo,mk){ admModelos(alvo,mk); }],
  ["chamados","Mensagens de suporte",function(alvo,mk){ admChamados(alvo,mk); }],
  ["integracoes","IA e e-mail",function(alvo,mk){ admIntegracoes(alvo,mk); }]
];
function itensAdmin(){
  return SECOES_ADMIN.map(function(x){ return [x[0],x[1]||Vm("campanhas"),"sistema"]; });
}
/* devolve true se a chave e de uma secao da administracao (e ja a montou) */
function montaSecaoAdmin(k,alvo,mk){
  var s=SECOES_ADMIN.find(function(x){ return x[0]===k; });
  if(!s)return false;
  if(!ADMIN){ alvo.innerHTML=htmlDe("t-vazio",{texto:"Só a administração."}); return true; }
  s[2](alvo,mk); return true;
}
/* leva a outra secao de Configuracoes (os botoes do "Pede atencao") */
function irAjuste(k){ S.view="ajustes"; S.aj=k; render(); }
function falhouAdmin(e){ toast(mensagemDeErro(e),"erro"); }

/* "3 dias e 4 h", "5 h", "12 min" */
function admDuracao(ms){
  ms=Math.max(0,ms||0);
  var h=Math.floor(ms/3600000), d=Math.floor(h/24);
  if(d)return d+" dia(s) e "+(h%24)+" h";
  return h?h+" h":Math.floor(ms/60000)+" min";
}
function admData(ms){ try{ return ms?new Date(ms).toLocaleDateString("pt-BR"):"—"; }catch(error_){ return "—"; } }
function admPc(parte,total){ return total>0?Math.max(0,Math.min(100,Math.round(parte*100/total))):0; }
/* liga uma busca que filtra a lista enquanto a pessoa digita */
function admFiltro(inp,pinta){ if(inp)inp.oninput=function(){ pinta(); }; }
function admTermo(inp){ return norm((inp&&inp.value)||"").trim(); }

/* ---------- visao geral ---------- */

/* o que pede atencao, cada item com o caminho para resolver */
function avisosAdmin(s,a){
  var l=[];
  if(s.suporteAberto)l.push({texto:s.suporteAberto+" mensagem(ns) de suporte em aberto.",aj:"chamados",rot:"Ler"});
  if(s.suporteNaoEnviado)l.push({texto:s.suporteNaoEnviado+" mensagem(ns) de suporte não saíram por e-mail.",aj:"integracoes",rot:"Ver o e-mail"});
  if(!s.emailConfigurado)l.push({texto:"O envio de e-mail não está configurado: o suporte fica só registrado aqui e ninguém consegue redefinir a senha sozinho.",aj:"integracoes",rot:"Configurar"});
  if(!s.urlPublica)l.push({texto:"A api não sabe o endereço público (URL_PUBLICA): o link de redefinir a senha não sai por e-mail."});
  if(!s.iaConfigurada)l.push({texto:"Sem chave da IA: o botão de perguntar à IA na busca não funciona.",aj:"integracoes",rot:"Pôr a chave"});
  if(a.pendentes)l.push({texto:a.pendentes+" arquivo(s) ainda só no volume, a caminho do bucket."});
  if(a.total>0&&admPc(a.total-a.livre,a.total)>=90)l.push({texto:"O volume está com "+admPc(a.total-a.livre,a.total)+"% usado. Ele guarda só o que se refaz (índice, miniaturas, cache)."});
  if(a.noVolume)l.push({texto:mb(a.noVolume)+" de cópias antigas no volume já estão no bucket e podem ser liberadas."});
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
      $("#sisArm",ov).innerHTML=htmlDe("t-admin-armazenamento",{a:a});
      /* cada botao so vale quando ha o que fazer */
      $("#sisMigra",ov).disabled=!a.pendentes;
      $("#sisLibera",ov).disabled=!a.noVolume;
    }).catch(function(e){ $("#sisGeral",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui ler o estado do servidor: "+mensagemDeErro(e)});
      $("#sisArm",ov).innerHTML=""; });
  }
  pinta();
  $("#sisMigra",ov).onclick=function(){ var b=this; b.disabled=true; b.textContent="Copiando…";
    api("/api/admin/armazenamento/migrar",{method:"POST"}).then(function(r){
      var n=(r.copiados||0)+(r.modelos||0);
      if(r.faltando) toast(r.faltando+" arquivo(s) do catálogo não estão em lugar nenhum","aviso");
      else toast(n?n+" arquivo(s) copiados para o bucket":"Nada a copiar: tudo já está no bucket","ok");
      pinta(); })
     .catch(function(e){ b.disabled=false; falhouAdmin(e); })
     .finally(function(){ b.textContent="Copiar para o bucket agora"; }); };
  /* apagar do volume nao tem volta: so sai o que o bucket ja tem com o mesmo tamanho, e mesmo assim confirma */
  $("#sisLibera",ov).onclick=function(){ var b=this;
    confirmar("Apaga do volume as cópias antigas dos arquivos que já estão no bucket. O que ainda não foi copiado fica onde está.",
      {titulo:"Liberar o volume?",sim:"Liberar"}).then(function(sim){
      if(!sim)return;
      b.disabled=true; b.textContent="Liberando…";
      api("/api/admin/armazenamento/liberar",{method:"POST"}).then(function(r){
        b.textContent="Liberar o volume";
        toast(r.liberado?mb(r.liberado)+" liberados no volume":"Nada a liberar","ok"); pinta(); })
       .catch(function(e){ b.disabled=false; b.textContent="Liberar o volume"; falhouAdmin(e); }); }); };
}

/* Um bucket S3 nao tem capacidade fixa: o limite e o que a administracao quer gastar, e a barra
   do cartao mede contra ele. Vazio ou zero tira o limite. */
function limiteDoBucket(atual,depois){
  var gb=atual>0?Math.round(atual/1073741824*100)/100:"";
  formulario("Limite do bucket",[{k:"gb",rot:"Limite (GB)",tipo:"num",
      dica:"Quanto você aceita guardar no bucket. Vazio tira o limite; a barra do cartão mede contra este número."}],{gb:gb},
    {salvar:function(w){
      api("/api/admin/config",{method:"PUT",body:{cofreLimiteGb:w.gb==null?"":String(w.gb)}})
        .then(function(){ toast(w.gb?"Limite do bucket: "+w.gb+" GB":"Bucket sem limite","ok"); depois(); }).catch(falhouAdmin); }});
}

/* ---------- contas ---------- */

function admContas(alvo,mk){
  var ov=mk("",htmlDe("t-adm-contas",{})), todas=[], q=$("#sisUsQ",ov);
  function pinta(){
    var t=admTermo(q), l=todas.filter(function(u){ return !t||norm(u.nome+" "+u.login).indexOf(t)>=0; });
    $("#sisUs",ov).innerHTML=htmlDe("t-admin-usuarios",{filtrado:!!t,usuarios:l.map(function(u){
      return {id:u.id,nome:u.nome,login:u.login,campanhas:u.campanhas,admin:u.admin,ativo:u.ativo,eu:String(u.id)===MYID}; })});
    $("#sisUsN",ov).textContent=t?l.length+" de "+todas.length:todas.length+" conta(s)";
    ligaAcoes();
  }
  function ligaAcoes(){
    $$("[data-pw]",ov).forEach(function(b){ b.onclick=function(){
      var uid=b.dataset.pw;
      formulario("Nova senha",[{k:"senha",rot:"Nova senha",tipo:"senha",obrig:true,
          dica:"Pelo menos 6 caracteres, com letra, número e um caractere especial.",
          valida:function(v){ var f=faltaNaSenha(String(v||"")); return f.length?"Falta: "+f.join(", ")+".":""; }}],{senha:""},
        {rotSalvar:"Trocar a senha",salvar:function(w){
          api("/api/admin/usuarios/"+uid,{method:"PUT",body:{senha:w.senha}})
            .then(function(){toast("Senha trocada","ok");}).catch(falhouAdmin); }}); }; });
    $$("[data-ad]",ov).forEach(function(b){ b.onclick=function(){
      api("/api/admin/usuarios/"+b.dataset.ad,{method:"PUT",body:{admin:b.dataset.v==="true"}})
        .then(function(){ toast(b.dataset.v==="true"?"Agora é admin":"Deixou de ser admin","ok"); carrega(); }).catch(falhouAdmin); }; });
    $$("[data-ur]",ov).forEach(function(b){ b.onclick=function(){
      confirmar("A pessoa perde o acesso ao Grimório. As "+vmin("campanhas")+" que só ela mestrava ficam sem "+vmin("mestre")+".",{titulo:"Remover essa conta?",sim:"Remover a conta"}).then(function(sim){
        if(!sim)return;
        api("/api/admin/usuarios/"+b.dataset.ur,{method:"DELETE"})
          .then(function(){ toast("Conta removida","ok"); carrega(); }).catch(falhouAdmin); }); }; });
  }
  function carrega(){
    api("/api/admin/usuarios").then(function(us){ todas=Array.isArray(us)?us:[]; pinta(); })
      .catch(function(){ $("#sisUs",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar."}); });
  }
  admFiltro(q,pinta);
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
    var t=admTermo(q), l=todas.filter(function(c){ return !t||norm([c.nome,c.sistema].concat(c.mestres||[]).join(" ")).indexOf(t)>=0; });
    $("#sisCa",ov).innerHTML=htmlDe("t-admin-campanhas",{filtrado:!!t,orfas:l.some(function(c){ return c.semMestre; }),
      campanhas:l.map(function(c){ return {id:c.id,nome:c.nome,sistema:c.sistema,mestres:c.mestres||[],semMestre:!(c.mestres||[]).length,
        jogadores:c.jogadores||0,bytes:c.bytes||0,conectados:c.conectados||0,criada:admData(c.criadaEm),arquivada:!!c.arquivada}; })});
    $("#sisCaN",ov).textContent=t?l.length+" de "+todas.length:todas.length+" "+(todas.length===1?vmin("campanha"):vmin("campanhas"));
    $$("[data-carm]",ov).forEach(function(b){ b.onclick=function(){
      var c=todas.find(function(x){ return String(x.id)===b.dataset.carm; }); if(!c)return;
      confirmar("Guia, mesa, mídia, fichas e mapas de “"+c.nome+"” somem do servidor. Isso não volta.",
        {titulo:"Apagar esta "+vmin("campanha")+" sem "+vmin("mestre")+"?",sim:"Apagar para sempre"}).then(function(sim){
        if(!sim)return;
        api("/api/admin/campanhas/"+c.id,{method:"DELETE"})
          .then(function(){ toast("“"+c.nome+"” apagada","ok"); carrega(); }).catch(falhouAdmin); }); }; });
  }
  function carrega(){
    api("/api/admin/campanhas").then(function(cs){ todas=Array.isArray(cs)?cs:[]; pinta(); })
      .catch(function(){ $("#sisCa",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar."}); });
  }
  admFiltro(q,pinta);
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
  confirmar("Quem criar uma "+vmin("campanha")+" não vai mais ver “"+m.nome+"”. As "+vmin("campanhas")+" que já começaram por ele não mudam.",
      {titulo:"Apagar este modelo?",sim:"Apagar o modelo"})
    .then(function(sim){ apagou=sim; return sim?api("/api/admin/modelos/"+encodeURIComponent(m.id),{method:"DELETE"}):null; })
    .then(function(){ if(apagou){ toast("Modelo apagado","ok"); depois(); } })
    .catch(falhouAdmin);
}
/* troca a capa do cartao do modelo; so o cartao muda, a campanha criada continua sem imagem */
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
/* envia os pacotes um depois do outro: cada um vira um modelo, e um que falha nao para os outros */
function enviarModelos(fs,depois){
  var prontos=0, falhas=[], h=tarefaLonga("Enviando modelos");
  function proximo(i){
    if(i>=fs.length)return Promise.resolve();
    var fd=new FormData(), tx=(fs.length>1?"Pacote "+(i+1)+" de "+fs.length+": ":"")+fs[i].name;
    fd.append("arquivo",fs[i]);
    return upload("/api/admin/modelos",fd,function(fr){ if(fr>=1)h.passo(tx+" · conferindo no servidor…",null); else h.passo(tx,(i+fr)/fs.length); })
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
  function pinta(){
    api("/api/modelos").then(function(l){
      lista=Array.isArray(l)?l:[];
      var box=$("#sisMod",ov), v=Date.now();
      box.innerHTML=htmlDe("t-admin-modelos",{modelos:lista.map(function(m){
        return {id:m.id,nome:m.nome,sistema:m.sistema,descricao:m.descricao,tamanho:m.tamanho,
          capa:m.temCapa?"/api/modelos/"+encodeURIComponent(m.id)+"/capa?v="+v:""}; })});
      liga(box,"data-moded",editarModelo); liga(box,"data-modrm",apagarModelo);
      liga(box,"data-modcapa",capaModelo); liga(box,"data-modsemcapa",semCapaModelo);
    }).catch(function(){ $("#sisMod",ov).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar os modelos."}); });
  }
  pinta();
  $("#sisModEnv",ov).onclick=function(){
    escolherArquivos(false,".zip").then(function(fs){ return fs.length?enviarModelos(fs,pinta):null; }).catch(falhouAdmin); };
  $("#sisModSal",ov).onclick=function(){
    var h=tarefaLonga("Salvando como modelo","Empacotando a "+vmin("campanha")+" no servidor…");
    api("/api/admin/modelos/campanha/"+encodeURIComponent($("#sisModCa",ov).value),{method:"POST"})
      .then(function(m){ h.fim("Modelo “"+(m?.nome||"")+"” pronto. Ele já aparece em Como começar.","ok"); pinta(); })
      .catch(function(e){ h.fim("Não consegui salvar o modelo: "+mensagemDeErro(e),"erro"); }); };
}

/* ---------- mensagens de suporte ---------- */

function admChamados(alvo,mk){
  var todas=[], ver=null;
  /* redesenha a secao inteira; o foco volta ao filtro em uso */
  function pinta(focar){
    var abertas=todas.filter(function(x){ return !x.resolvido; });
    if(!ver)ver=abertas.length||!todas.length?"abertas":"todas";
    var lista=ver==="abertas"?abertas:todas;
    var ov=mk("",htmlDe("t-adm-chamados",{ver:ver,abertas:abertas.length,todas:todas.length,
      lista:htmlDe("t-admin-suporte",{mensagens:lista,abertas:ver==="abertas"})}));
    $$("[data-sisver]",ov).forEach(function(b){ b.onclick=function(){ ver=b.dataset.sisver; pinta(true); }; });
    $$("[data-supres]",ov).forEach(function(b){ b.onclick=function(){
      var res=b.dataset.v==="true", id=b.dataset.supres;
      api("/api/admin/suporte/"+id,{method:"PUT",body:{resolvido:res}}).then(function(){
        var x=todas.find(function(m){ return String(m.id)===id; }); if(x)x.resolvido=res;
        toast(res?"Marcada como resolvida":"Reaberta","ok"); pinta(true); }).catch(falhouAdmin); }; });
    var f=focar&&$("[data-sisver=\""+ver+"\"]",ov); if(f)f.focus();
  }
  mk("",htmlDe("t-carregando-sm",{texto:""}));
  api("/api/admin/suporte").then(function(l){ todas=Array.isArray(l)?l:[]; pinta(); })
    .catch(function(e){ mk("",htmlDe("t-vazio",{texto:"Não consegui ler as mensagens: "+mensagemDeErro(e)})); });
}

/* ---------- IA e e-mail ---------- */

var DICAS_EMAIL={
  smtp:"Funciona em hospedagem que libera a saída SMTP. Railway Trial e Hobby bloqueiam: dá \"Couldn't connect\". Gmail: smtp.gmail.com, porta 587, senha de app.",
  resend:"resend.com › API Keys › Create API Key. Sem domínio próprio, deixe o remetente vazio (usa onboarding@resend.dev) e crie a conta Resend com o mesmo e-mail que recebe o suporte: sem domínio verificado, o Resend só entrega para o dono da conta. 3.000 e-mails/mês grátis.",
  brevo:"brevo.com › SMTP e API › Chaves de API. Em Remetentes, adicione e verifique o e-mail que vai enviar e escreva o mesmo no campo remetente. 300 e-mails/dia grátis."};
function admIntegracoes(alvo,mk){
  var ov=mk("",htmlDe("t-adm-integracoes",{}));
  function mostraProv(){ var p=$("#smV",ov).value;
    $("#smSmtp",ov).hidden=(p!=="smtp"); $("#smKey",ov).hidden=(p==="smtp");
    $("#smDica",ov).textContent=DICAS_EMAIL[p]||""; }
  $("#smV",ov).onchange=mostraProv; mostraProv();
  api("/api/admin/config").then(function(c){
    $("#iaKst",ov).textContent=c.iaConfigurada?"Chave salva. Deixar o campo como está mantém a chave.":"Nenhuma chave salva ainda: o botão de perguntar à IA não funciona.";
    campoSecreto($("#iaK",ov),!!c.iaConfigurada);
    campoSecreto($("#smS",ov),!!c.smtpSenhaSalva); campoSecreto($("#smK",ov),!!c.emailChaveSalva);
    $("#iaM",ov).value=c.iaModelo||"";
    $("#smD",ov).value=c.suporteEmail||""; $("#smH",ov).value=c.smtpHost||""; $("#smP",ov).value=c.smtpPorta||"";
    $("#smU",ov).value=c.smtpUsuario||""; $("#smR",ov).value=c.smtpRemetente||"";
    $("#smV",ov).value=c.emailProvedor||"smtp"; mostraProv();
    $("#smSt",ov).textContent=(c.emailConfigurado?"Envio configurado. ":"Envio não configurado: as mensagens ficam só registradas em Mensagens de suporte. ")
      +((c.emailProvedor==="smtp"?c.smtpSenhaSalva:c.emailChaveSalva)?"Já há uma "+(c.emailProvedor==="smtp"?"senha":"chave")+" salva; deixar o campo como está mantém.":"");
  }).catch(falhouAdmin);
  $("#smOk",ov).onclick=function(){
    var corpo={suporteEmail:$("#smD",ov).value,emailProvedor:$("#smV",ov).value,smtpHost:$("#smH",ov).value,
      smtpPorta:$("#smP",ov).value,smtpUsuario:$("#smU",ov).value,smtpRemetente:$("#smR",ov).value};
    var sn=segredoDe($("#smS",ov)), ch=segredoDe($("#smK",ov));
    if(sn!==null)corpo.smtpSenha=sn; if(ch!==null)corpo.emailChave=ch;
    api("/api/admin/config",{method:"PUT",body:corpo}).then(function(){ toast("E-mail salvo","ok"); }).catch(falhouAdmin); };
  $("#smT",ov).onclick=function(){ var b=this; b.disabled=true; $("#smSt",ov).textContent="enviando o teste…";
    api("/api/admin/suporte/teste",{method:"POST"}).then(function(r){ $("#smSt",ov).textContent="Teste enviado para "+r.para+". Confira a caixa de entrada (e o spam)."; })
      .catch(function(e){ $("#smSt",ov).textContent=(e&&e.message)||"não deu"; })
      .finally(function(){ b.disabled=false; }); };
  $("#iaKs",ov).onclick=function(){
    var k=segredoDe($("#iaK",ov)), corpo={iaModelo:$("#iaM",ov).value};
    if(k!==null)corpo.iaApiKey=k;
    api("/api/admin/config",{method:"PUT",body:corpo})
      .then(function(){ if(k!==null)IACFG=!!k.trim(); toast("IA salva","ok"); })
      .catch(falhouAdmin); };
}
