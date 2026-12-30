(function(){
  "use strict";
  function pareceEmail(em){
    var a=em.indexOf("@");
    if(a<1||em.includes("@",a+1)||/\s/.test(em))return false;
    return em.slice(a+2,-1).includes(".");
  }
  function $(id){ return document.getElementById(id); }
  function cookie(n){ var m=new RegExp("(^|; )"+n+"=([^;]*)").exec(document.cookie); return m?decodeURIComponent(m[2]):""; }
  function cabecalho(json){ var h={"Content-Type":json?"application/json;charset=UTF-8":"application/x-www-form-urlencoded;charset=UTF-8"};
    var t=cookie("XSRF-TOKEN"); if(t){ h["X-XSRF-TOKEN"]=t; } return h; }
  var f=$("f"), b=$("b"), senhaEl=$("senha"), regras=$("regras"), aviso=$("aviso");
  var FORA=T("O servidor está fora do ar. Tente de novo em instantes.");

  function avisa(msg,titulo,ok){
    $("avisoTit").textContent=titulo||T("Ops");
    $("avisoTxt").textContent=msg.charAt(0).toUpperCase()+msg.slice(1);
    aviso.classList.toggle("ok",!!ok); aviso.setAttribute("role",ok?"status":"alert");
    aviso.hidden=true; aviso.getBoundingClientRect(); aviso.hidden=false;
  }
  $("avisoX").onclick=function(){ aviso.hidden=true; };

  function n(v,unidade){ return new Intl.NumberFormat(document.documentElement.lang,{style:"unit",unit:unidade,unitDisplay:"long"}).format(v); }
  function faltam(ms){
    var min=Math.ceil(ms/60000), h=Math.floor(min/60), d=Math.floor(h/24);
    if(d>=2)return n(Math.ceil(ms/86400000),"day");
    if(h>=1)return n(h,"hour")+(min%60&&h<24?" "+T("e")+" "+n(min%60,"minute"):"");
    return n(Math.max(1,min),"minute");
  }
  var relogioDoBloqueio=0;
  function contaBloqueada(j){
    clearInterval(relogioDoBloqueio);
    $("blqMotivo").textContent=j.motivo||T("Não foi informado.");
    function conta(){
      var resta=j.ate?j.ate-Date.now():0;
      if(j.ate&&resta<=0){ clearInterval(relogioDoBloqueio); mostra("f"); avisa(T("O bloqueio acabou. Você já pode entrar."),T("Pronto"),true); return; }
      $("blqTempo").textContent=j.ate
        ? T("Tempo que falta: {0}. Volta em {1}.",faltam(resta),new Date(j.ate).toLocaleString(document.documentElement.lang,{dateStyle:"long",timeStyle:"short"}))
        : T("Sem data para acabar.");
    }
    mostra("blq"); conta();
    if(j.ate&&!$("fBlq").hidden)relogioDoBloqueio=setInterval(conta,30000);
    $("blqTit").focus();
  }
  function lembraBloqueio(){
    history.replaceState({},"",location.pathname);
    acorda(true).then(function(){ return fetch("/api/publico/bloqueio",{credentials:"same-origin",cache:"no-store"}); })
      .then(function(r){ return r.status===200?r.json():null; })
      .then(function(j){ if(j)contaBloqueada(j); })
      .catch(function(){ avisa(FORA); });
  }
  function erroCampo(id,msg){ var c=$(id), e=$(id+"Erro");
    if(e){ e.textContent=msg||""; } if(msg){ c.setAttribute("aria-invalid","true"); c.focus(); } else c.removeAttribute("aria-invalid"); }
  function limpaErros(raiz){ Array.prototype.forEach.call(raiz.querySelectorAll("input"),function(c){ erroCampo(c.id,""); }); aviso.hidden=true; }
  Array.prototype.forEach.call(document.querySelectorAll(".olho"),function(o){
    o.onclick=function(){ var c=$(o.dataset.de), v=c.value, ver=c.type==="password";
      c.type=ver?"text":"password"; if(c.value!==v)c.value=v;
      o.setAttribute("aria-pressed",ver?"true":"false"); o.title=ver?T("Esconder"):T("Mostrar"); }; });
  Array.prototype.forEach.call(document.querySelectorAll("input"),function(c){
    c.addEventListener("input",function(){ if(c.getAttribute("aria-invalid"))erroCampo(c.id,""); }); });

  function faltaNaSenha(s){
    var lg=$("login").value.trim().toLowerCase();
    var r={tam:Array.from(s).length>=8,login:!!s.trim()&&s.trim().toLowerCase()!==lg};
    Array.prototype.forEach.call(regras.children,function(li){ var ok=!!r[li.dataset.r];
      li.classList.toggle("ok",ok); li.querySelector(".sr").textContent=" "+(ok?T("(atendida)"):T("(falta)")); });
    var frase={tam:T("ter 8 caracteres ou mais"),login:T("ser diferente do login")};
    return Object.keys(frase).filter(function(k){ return !r[k]; }).map(function(k){ return frase[k]; });
  }
  $("login").addEventListener("input",function(){ if(modo==="criar"&&!regras.hidden)faltaNaSenha(senhaEl.value); });
  senhaEl.addEventListener("input",function(){
    if(modo!=="criar")return;
    regras.hidden=!senhaEl.value&&regras.hidden;
    regras.classList.remove("falta"); faltaNaSenha(senhaEl.value); });
  var alt=$("alt"), hint=$("hint"), campoNome=$("campoNome");
  var params=new URLSearchParams(location.search), convite=params.get("convite")||"", token=params.get("redefinir")||"", confirmar=params.get("confirmar")||"";
  function guardaVolta(ir){
    try{ if(/^#\/[\w/%.-]*$/.test(ir))sessionStorage.setItem("grim_ir",ir); else if(!location.search)sessionStorage.removeItem("grim_ir"); }catch{ /* ignorado */ }
  }
  guardaVolta(params.get("ir")||"");
  var modo=params.has("criar")?"criar":"entrar", porEmail=false;

  function mostra(qual){ f.hidden=qual!=="f"; $("fEsq").hidden=qual!=="esq"; $("fRed").hidden=qual!=="red"; $("fDc").hidden=qual!=="dc"; $("fCod").hidden=qual!=="cod"; $("fBlq").hidden=qual!=="blq"; }
  function pinta(){
    var criar=(modo==="criar");
    b.textContent=criar?T("Criar conta"):T("Entrar");
    campoNome.hidden=!criar;
    $("nome").required=criar;
    senhaEl.setAttribute("autocomplete",criar?"new-password":"current-password");
    alt.textContent=criar?T("Já tenho conta"):T("Criar uma conta");
    $("esqueci").hidden=criar;
    hint.textContent=convite
      ? T("Você recebeu um convite. Entre ou crie sua conta para ver a campanha e pedir para entrar.")
      : "";
    hint.hidden=!hint.textContent;
    $("login").placeholder=criar?T("sem espaço, ex.: ana.souza"):"";
    if(!criar){ regras.hidden=true; regras.classList.remove("falta"); }
    else if(senhaEl.value){ regras.hidden=false; faltaNaSenha(senhaEl.value); }
  }
  alt.onclick=function(){ modo=(modo==="criar")?"entrar":"criar"; limpaErros(f); pinta(); $("login").focus(); };

  var DESPERTA={geral:"Despertando o Grimório",floresta:"A floresta desperta",pergaminho:"Soprando a poeira das páginas",taverna:"Abrindo as portas da taverna",sangue:"O coração volta a bater",
    abismo:"Subindo das profundezas",veu:"O véu se ergue",luar:"A lua se levanta",noir:"Acendendo as luzes do escritório",dossie:"Destrancando os arquivos",
    cinza:"Acendendo a forja",neon:"Religando a rede",alien:"Os esporos despertam",
    dragao:"O dragão abre um olho",ouro:"Destrancando o cofre",maldicao:"A maldição desperta",vapor:"Pondo as caldeiras para ferver",
    pirata:"Içando as velas",hacker:"Abrindo o terminal",esqueleto:"Juntando os ossos",
    natal:"Acendendo as luzes",halloween:"Acendendo as abóboras",anonovo:"Contando os segundos",pascoa:"Escondendo os ovos"};
  var acordado=null, lento=false, pedindo=false, mostrouEm=0;
  function despertar(){ var d=$("desp"), mostra=lento&&pedindo;
    if(mostra===!d.hidden)return;
    if(mostra){ $("despTit").textContent=T(DESPERTA[document.documentElement.dataset.tema||"sangue"]||DESPERTA.geral)+"…"; mostrouEm=Date.now(); }
    d.hidden=!mostra; $("cartao").inert=mostra;
    if(mostra){ $("despCorpo").focus(); } }
  function guardaAcordou(v){ try{ if(v)sessionStorage.setItem("grim_acordou",v); else sessionStorage.removeItem("grim_acordou"); }catch{ /* ignorado */ } }
  function acorda(daPessoa){
    if(daPessoa){ pedindo=true; despertar(); }
    if(acordado)return acordado;
    var ini=Date.now(), relogio=setTimeout(function(){ lento=true; despertar(); },2000);
    acordado=new Promise(function(pronto){
      function fim(){ clearTimeout(relogio);
        var falta=$("desp").hidden?0:3000-(Date.now()-mostrouEm);
        if(!$("desp").hidden){ guardaAcordou("1"); }
        setTimeout(function(){ lento=false; pedindo=false; despertar(); pronto(); },Math.max(0,falta)); }
      function tenta(){
        fetch("/api/ping",{credentials:"same-origin",cache:"no-store"})
          .then(function(r){
            if(r.status===502||r.status===503||r.status===504){ throw new Error("acordando"); }
            fim(); })
          .catch(function(){ if(!navigator.onLine||Date.now()-ini>90000){ acordado=null; fim(); return; } setTimeout(tenta,1500); });
      }
      tenta();
    });
    return acordado;
  }
  acorda();
  pinta();
  acorda().then(function(){ return fetch("/api/publico/recuperacao",{credentials:"same-origin"}); })
    .then(function(r){ return r.json(); }).then(function(j){ porEmail=!!j?.porEmail; })
    .catch(function(){ porEmail=false; });

  function destino(){ return convite ? ("/?convite="+encodeURIComponent(convite)) : "/#/campanhas"; }

  f.onsubmit=function(e){
    e.preventDefault();
    limpaErros(f);
    var login=$("login").value, senha=senhaEl.value;
    if(!login.trim()){ erroCampo("login",T("Escreva o seu login.")); return; }
    if(!senha){ erroCampo("senha",T("Escreva a sua senha.")); return; }
    if(modo==="criar"){
      if(!$("nome").value.trim()){ erroCampo("nome",T("Escreva o seu nome na mesa: é como os outros vão te ver.")); return; }
      if(/\s/.test(login.trim())||login.trim().length<3){ erroCampo("login",T("O login precisa de 3 caracteres ou mais e não pode ter espaço.")); return; }
      var falta=faltaNaSenha(senha);
      if(falta.length){
        regras.hidden=false; regras.classList.remove("falta"); regras.getBoundingClientRect(); regras.classList.add("falta");
        avisa(T("A senha precisa {0}.",falta.join(" "+T("e")+" ")),T("Senha fraca")); erroCampo("senha",T("A senha ainda não atende às regras abaixo.")); return; }
      var em=$("email").value.trim();
      if(em&&!pareceEmail(em)){ erroCampo("email",T("Esse e-mail parece errado.")); return; }
      if(!$("aceite").checked){ erroCampo("aceite",T("Para criar a conta, aceite os termos de uso e a política de privacidade.")); return; }
    }
    b.disabled=true;
    if(modo==="criar"){
      b.textContent=T("Criando…");
      acorda(true).then(function(){ return fetch("/api/registrar",{method:"POST",credentials:"same-origin",headers:cabecalho(true),
        body:JSON.stringify({login:login,senha:senha,nome:$("nome").value,convite:convite,aceite:$("aceite").checked})}); })
        .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){
          if(!r.ok){ b.disabled=false; pinta(); avisa(daApi(j?.erro)||T("não consegui criar a conta")); return; }
          var em2=$("email").value.trim();
          modo="entrar"; entrar(login,senha,em2); }); })
        .catch(function(){ b.disabled=false; pinta(); avisa(FORA); });
      return;
    }
    b.textContent=T("Entrando…");
    entrar(login,senha,"");
  };

  function gravaEmailEEntra(email){
    return fetch("/api/ping",{credentials:"same-origin"})
      .then(function(){ return fetch("/api/perfil",{method:"PUT",credentials:"same-origin",headers:cabecalho(true),body:JSON.stringify({email:email})}); })
      .catch(function(){ return null; })
      .then(function(){ location.href=destino(); });
  }
  function frase(t){ t=t.charAt(0).toUpperCase()+t.slice(1); return /[.!?]$/.test(t)?t:t+"."; }
  function treme(c){ c.classList.remove("treme"); c.getBoundingClientRect(); c.classList.add("treme"); }
  senhaEl.addEventListener("animationend",function(){ senhaEl.classList.remove("treme"); });
  function recusouLogin(r){
    return r.json().catch(function(){return {};}).then(function(j){
      b.disabled=false; pinta(); guardaAcordou("");
      if(j?.codigo==="duas-etapas"){ pedeCodigo(); return; }
      if(j?.codigo==="conta-bloqueada"){ senhaEl.value=""; contaBloqueada(j); return; }
      senhaEl.value="";
      if(document.activeElement===senhaEl)senhaEl.blur();
      erroCampo("senha",frase(daApi(j?.erro)||T("login ou senha inválidos")));
      treme(senhaEl); });
  }
  function entrar(login,senha,email){
    var body=new URLSearchParams();
    body.set("login",login); body.set("senha",senha);
    acorda(true).then(function(){ return fetch("/api/login",{method:"POST",credentials:"same-origin",headers:cabecalho(false),body:body.toString()}); })
      .then(function(r){
        if(!r.ok)return recusouLogin(r);
        if(!email){ location.href=destino(); return null; }
        return gravaEmailEEntra(email);
      })
      .catch(function(){ b.disabled=false; pinta(); avisa(FORA); });
  }

  function pedeCodigo(){ limpaErros($("fCod")); mostra("cod"); $("codigo").value=""; $("codigo").focus(); }
  $("codVolta").onclick=function(){ fetch("/api/publico/duas-etapas",{method:"DELETE",credentials:"same-origin",headers:cabecalho(true)}).catch(function(){ /* sem volta */ });
    limpaErros($("fCod")); mostra("f"); senhaEl.value=""; $("login").focus(); };
  $("blqVolta").onclick=function(){ clearInterval(relogioDoBloqueio); mostra("f"); $("login").focus(); };
  $("codigo").addEventListener("animationend",function(){ $("codigo").classList.remove("treme"); });
  $("fCod").onsubmit=function(e){ e.preventDefault(); limpaErros($("fCod"));
    var cod=$("codigo").value.replace(/\s/g,"");
    if(!/^\d{6,8}$/.test(cod)){ erroCampo("codigo",T("Digite os 6 números do app.")); treme($("codigo")); return; }
    $("codB").disabled=true;
    acorda(true).then(function(){ return fetch("/api/ping",{credentials:"same-origin"}); })
      .then(function(){ return fetch("/api/publico/duas-etapas",{method:"POST",credentials:"same-origin",headers:cabecalho(true),body:JSON.stringify({codigo:cod})}); })
      .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){
        if(r.ok){ location.href=j.destino||destino(); return; }
        $("codB").disabled=false;
        if(j?.codigo==="conta-bloqueada"){ contaBloqueada(j); return; }
        if(r.status===410){ mostra("f"); senhaEl.value=""; avisa(daApi(j?.erro)||T("o tempo acabou. Entre de novo.")); $("login").focus(); return; }
        if(r.status===429){ avisa(daApi(j?.erro)||T("tentativas demais. Espere um pouco.")); return; }
        $("codigo").value=""; erroCampo("codigo",frase(daApi(j?.erro)||T("código errado"))); treme($("codigo")); }); })
      .catch(function(){ $("codB").disabled=false; avisa(FORA); }); };

  $("esqueci").onclick=function(){ limpaErros(f); mostra("esq");
    $("esqTexto").textContent=porEmail
      ? T("Escreva seu login ou e-mail e enviaremos um link para criar uma senha nova.")
      : T("A recuperação por e-mail não está disponível. Peça a quem mestra a sua mesa ou ao suporte para trocar a sua senha.");
    $("esqConta").value=$("login").value; $("esqB").hidden=!porEmail; $("esqConta").parentNode.querySelector("label[for=esqConta]").hidden=!porEmail; $("esqConta").hidden=!porEmail;
    (porEmail?$("esqConta"):$("esqVolta")).focus(); };
  $("esqVolta").onclick=function(){ limpaErros($("fEsq")); mostra("f"); $("login").focus(); };
  $("fEsq").onsubmit=function(e){ e.preventDefault(); limpaErros($("fEsq"));
    var conta=$("esqConta").value.trim();
    if(!conta){ erroCampo("esqConta",T("Escreva o login ou o e-mail.")); return; }
    $("esqB").disabled=true; $("esqB").textContent=T("Enviando…");
    acorda(true).then(function(){
      return fetch("/api/publico/senha/esqueci",{method:"POST",credentials:"same-origin",headers:cabecalho(true),body:JSON.stringify({conta:conta})}); })
      .then(function(){ avisa(T("Se a conta tiver e-mail, o link chega em alguns minutos (confira o spam). Ele vale por uma hora."),T("Pedido enviado"),true); })
      .catch(function(){ avisa(FORA); })
      .then(liberaEsqueci,liberaEsqueci); };
  function liberaEsqueci(){ $("esqB").disabled=false; $("esqB").textContent=T("Enviar o link"); }

  $("fRed").onsubmit=function(e){ e.preventDefault(); limpaErros($("fRed"));
    var s1=$("redSenha").value, s2=$("redSenha2").value;
    var falta=faltaNaSenha(s1);
    if(falta.length){ erroCampo("redSenha",T("A senha precisa {0}.",falta.join(" "+T("e")+" "))); return; }
    if(s1!==s2){ erroCampo("redSenha2",T("As duas senhas não são iguais.")); return; }
    $("redB").disabled=true;
    acorda(true).then(function(){
      return fetch("/api/publico/senha/redefinir",{method:"POST",credentials:"same-origin",headers:cabecalho(true),body:JSON.stringify({token:token,senha:s1})}); })
      .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){
        $("redB").disabled=false;
        if(!r.ok){ avisa(daApi(j?.erro)||T("não consegui trocar a senha")); return; }
        history.replaceState({},"",location.pathname); token="";
        mostra("f"); $("login").value=j.login||""; senhaEl.focus();
        avisa(T("Senha trocada. Entre com a senha nova."),T("Pronto"),true); }); })
      .catch(function(){ $("redB").disabled=false; avisa(FORA); }); };

  function confirmaEmail(){
    history.replaceState({},"",location.pathname);
    acorda(true).then(function(){
      return fetch("/api/publico/email/confirmar",{method:"POST",credentials:"same-origin",headers:cabecalho(true),body:JSON.stringify({token:confirmar})}); })
      .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){
        if(r.ok) avisa(T("E-mail confirmado. Os pedidos das suas campanhas abertas chegam nele."),T("Pronto"),true);
        else avisa(daApi(j?.erro)||T("esse link não vale mais. Peça outro em Configurações › Conta")); }); })
      .catch(function(){ avisa(FORA); }); }

  var FORAS={discord:{rot:"Discord",bt:"dc"},google:{rot:"Google",bt:"gg"}};
  var foraAtual="discord";
  function voltaDeFora(r){ return {
    cancelado:[T("Você cancelou no {0}. Nada mudou.",r),T("Tudo bem"),true],
    vencido:[T("O pedido ao {0} demorou demais. Tente de novo.",r)],
    erro:[T("O {0} não respondeu. Tente de novo em instantes.",r)],
    fora:[T("Entrar com o {0} não está disponível agora.",r)],
    muitas:[T("Tentativas demais. Espere um pouco e tente de novo.")],
    desativada:[T("Esta conta foi desativada.")],
    "email-em-uso":[T("Já existe uma conta com esse e-mail. Entre com a senha e ligue o {0} em Configurações › Conta.",r)]
  }; }
  function foraLigado(p){
    acorda().then(function(){ return fetch("/api/publico/"+p,{credentials:"same-origin"}); })
      .then(function(r){ return r.json(); })
      .then(function(j){ if(!j?.ligado)return;
        var b=$(FORAS[p].bt);
        b.href="/api/publico/"+p+"/entrar?idioma="+document.documentElement.lang.slice(0,2)+(convite?"&convite="+encodeURIComponent(convite):"");
        b.hidden=false; $("dcBloco").hidden=false; })
      .catch(function(){ /* sem essa entrada */ });
  }
  function contaPorFora(p){
    var r=FORAS[p].rot; foraAtual=p;
    acorda(true).then(function(){ return fetch("/api/publico/"+p+"/novo",{credentials:"same-origin"}); })
      .then(function(x){ if(!x.ok){ avisa(T("O tempo para criar a conta acabou. Entre com o {0} de novo.",r)); return null; } return x.json(); })
      .then(function(j){ if(!j)return;
        mostra("dc");
        $("dcTitulo").textContent=T("Criar a conta com o {0}",r);
        $("dcTexto").textContent=T("Você entrou no {0} como {1}. Escolha o login da sua conta no Grimório.",r,j.nome+(j.email?" ("+j.email+")":""));
        $("dcNomeTx").textContent=j.nome?T("Usar o nome {0} na mesa",j.nome):T("Usar o meu nome de lá como nome na mesa");
        $("dcFotoL").hidden=!j.foto;
        if(j.foto){ $("dcFotoImg").src=j.foto; $("dcFotoTx").textContent=T("Usar a minha foto do {0} no perfil",r); }
        $("dcLogin").value=j.sugestao||""; $("dcLogin").focus(); })
      .catch(function(){ avisa(FORA); });
  }
  $("dcVolta").onclick=function(){ limpaErros($("fDc")); mostra("f"); $("login").focus(); };
  $("fDc").onsubmit=function(e){ e.preventDefault(); limpaErros($("fDc"));
    var lg=$("dcLogin").value.trim();
    if(lg.length<3||/\s/.test(lg)){ erroCampo("dcLogin",T("O login precisa de 3 caracteres ou mais e não pode ter espaço.")); return; }
    if(!$("dcAceite").checked){ erroCampo("dcAceite",T("Para criar a conta, aceite os termos de uso e a política de privacidade.")); return; }
    $("dcB").disabled=true; $("dcB").textContent=T("Criando…");
    acorda(true).then(function(){ return fetch("/api/ping",{credentials:"same-origin"}); })
      .then(function(){ return fetch("/api/publico/"+foraAtual+"/criar",{method:"POST",credentials:"same-origin",headers:cabecalho(true),
        body:JSON.stringify({login:lg,aceite:true,usarNome:$("dcNome").checked,usarFoto:!$("dcFotoL").hidden&&$("dcFoto").checked})}); })
      .then(function(r){ return r.json().catch(function(){return {};}).then(function(j){
        if(r.ok){ location.href=destino(); return; }
        $("dcB").disabled=false; $("dcB").textContent=T("Criar a conta");
        if(r.status===410){ mostra("f"); avisa(daApi(j?.erro)||T("o tempo acabou")); return; }
        erroCampo("dcLogin",frase(daApi(j?.erro)||T("não consegui criar a conta"))); }); })
      .catch(function(){ $("dcB").disabled=false; $("dcB").textContent=T("Criar a conta"); avisa(FORA); }); };

  pinta();
  foraLigado("google"); foraLigado("discord");
  var voltaDc=null, deFora=null;
  ["google","discord"].forEach(function(p){ var v=params.get(p); if(v){ voltaDc=v; deFora=p; params.delete(p); } });
  function regravaBusca(){ history.replaceState({},"",location.pathname+(params.toString()?"?"+params.toString():"")); }
  if(voltaDc) regravaBusca();
  if(confirmar) confirmaEmail();
  if(params.has("bloqueio")) lembraBloqueio();
  if(voltaDc==="novo") contaPorFora(deFora);
  else if(voltaDc){ var v=voltaDeFora(FORAS[deFora].rot)[voltaDc]; if(v) avisa(v[0],v[1],v[2]); }
  var etapa=params.get("etapa")==="codigo";
  if(etapa){ params.delete("etapa"); regravaBusca(); }
  if(token){ mostra("red"); $("redSenha").focus(); }
  else if(etapa) pedeCodigo();
  else if(voltaDc!=="novo") $("login").focus();
})();
