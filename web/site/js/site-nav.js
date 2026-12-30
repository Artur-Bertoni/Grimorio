"use strict";
(function(){
  if(!history.pushState||typeof DOMParser!=="function")return;
  var r=document.documentElement;
  var FIXOS=new Set(["/js/site-theme.js","/js/site-count.js","/js/site-nav.js","/app/ambiente.js"]);
  var PAGINAS=/^\/(?:pt|en|es)\/(sobre|novidades|privacidade|termos|login|guias(\/[a-z0-9-]*)?|campanha\/\d+)?\/?$/; // NOSONAR
  var guardados={}, vez=0, atual=location.pathname+location.search, mira=0;

  /* ---------- QUAL LINK ---------- */

  function endereco(a){
    if(!a?.href||a.hasAttribute("download")||(a.target&&a.target!=="_self"))return null;
    var u=new URL(a.href,location.href);
    if(u.origin!==location.origin||!PAGINAS.test(u.pathname)||u.hash.startsWith("#/"))return null;
    if(u.pathname+u.search===atual&&u.hash)return null;
    return u;
  }
  function fixo(el){
    var src=el.tagName==="SCRIPT"&&el.getAttribute("src");
    return !!src&&FIXOS.has(src);
  }

  /* ---------- BUSCA ---------- */

  function busca(u){
    var k=u.pathname+u.search, g=guardados[k];
    if(g&&Date.now()-g.em<10000)return g.p;
    var p=fetch(k,{credentials:"same-origin",headers:{Accept:"text/html"}}).then(function(res){
      return res.text().then(function(t){ return {url:res.url,ok:res.ok&&(res.headers.get("Content-Type")||"").includes("text/html"),html:t}; });
    });
    guardados[k]={em:Date.now(),p:p};
    p.catch(function(){ delete guardados[k]; });
    return p;
  }

  /* ---------- TROCA ---------- */

  function carregou(el){
    return new Promise(function(fim){ el.addEventListener("load",fim); el.addEventListener("error",fim); });
  }
  function cabeca(doc){
    var novos=Array.prototype.filter.call(doc.head.children,function(el){ return !(el.tagName==="SCRIPT"&&el.getAttribute("src")); });
    var assinaturas=new Set(novos.map(function(el){ return el.outerHTML; }));
    var ja=new Set(Array.prototype.map.call(document.head.children,function(el){ return el.outerHTML; }));
    var folhas=[];
    novos.forEach(function(el){
      if(ja.has(el.outerHTML))return;
      var c=document.importNode(el,true);
      if(c.matches('link[rel="stylesheet"]'))folhas.push(carregou(c));
      document.head.appendChild(c);
    });
    return Promise.all(folhas).then(function(){
      Array.prototype.slice.call(document.head.children).forEach(function(el){
        if(fixo(el))return;
        if(el.tagName==="SCRIPT"&&el.getAttribute("src")){ el.remove(); return; }
        if(!assinaturas.has(el.outerHTML))el.remove();
      });
    });
  }
  function corpo(doc){
    ["lang","data-logado"].forEach(function(a){
      var v=doc.documentElement.getAttribute(a);
      if(v===null)r.removeAttribute(a); else r.setAttribute(a,v);
    });
    Array.prototype.slice.call(document.body.attributes).forEach(function(a){ document.body.removeAttribute(a.name); });
    Array.prototype.forEach.call(doc.body.attributes,function(a){ document.body.setAttribute(a.name,a.value); });
    var ficam=Array.prototype.filter.call(document.body.children,function(el){ return el.matches(".ambsite,[data-fica]"); });
    var novos=Array.prototype.map.call(doc.body.childNodes,function(n){ return document.importNode(n,true); });
    document.body.replaceChildren(...ficam,...novos);
  }
  function roda(velho,pai){
    var s=document.createElement("script");
    Array.prototype.forEach.call(velho.attributes,function(a){ s.setAttribute(a.name,a.value); });
    s.async=false;
    var p=carregou(s);
    if(pai)pai.appendChild(s); else velho.replaceWith(s);
    return p;
  }
  function scripts(doc){
    var esperas=[];
    Array.prototype.forEach.call(doc.head.querySelectorAll("script[src]"),function(el){ if(!fixo(el))esperas.push(roda(el,document.head)); });
    Array.prototype.forEach.call(document.body.querySelectorAll("script[src]"),function(el){ esperas.push(roda(el,null)); });
    return Promise.all(esperas);
  }
  function aplica(doc){
    r.classList.remove("revela");
    globalThis.SITE_NAVEGOU=true;
    return cabeca(doc).then(function(){ corpo(doc); mostraInstalar(); return scripts(doc); });
  }
  function rola(u,rolagem){
    var id=u.hash?decodeURIComponent(u.hash.slice(1)):"", el=id&&document.getElementById(id);
    if(typeof rolagem==="number")scrollTo({top:rolagem,behavior:"instant"});
    else if(el)el.scrollIntoView({behavior:"instant"});
    else scrollTo({top:0,behavior:"instant"});
  }
  function foca(){
    var a=document.activeElement;
    if(a&&a!==document.body&&a!==r)return;
    var h=document.querySelector("main h1")||document.querySelector("main");
    if(!h)return;
    if(!h.hasAttribute("tabindex"))h.setAttribute("tabindex","-1");
    h.focus({preventScroll:true});
  }
  function conta(){
    globalThis.marcaIdioma?.();
    if(typeof globalThis.contarVisita==="function")globalThis.contarVisita();
    ofereceIdioma();
  }
  function quieto(){ /* ignorado */ }
  function troca(doc,u,rolagem){
    var muda=function(){ return aplica(doc).then(function(){ rola(u,rolagem); }); };
    if(typeof document.startViewTransition!=="function"||r.dataset.fx==="off"||document.hidden)return muda();
    var vt=document.startViewTransition(muda);
    vt.ready.catch(quieto);
    vt.finished.catch(quieto);
    return vt.updateCallbackDone;
  }
  function guardaRolagem(){
    try{ history.replaceState({...history.state,rolagem:scrollY},""); }catch(error_){ /* ignorado */ }
  }
  async function vai(u,empilha,rolagem){
    var minha=++vez;
    try{
      var res=await busca(u);
      delete guardados[u.pathname+u.search];
      if(minha!==vez)return;
      var doc=new DOMParser().parseFromString(res.html,"text/html");
      if(!res.ok||!doc.querySelector('script[src="/js/site-nav.js"]')){ location.assign(u.href); return; }
      var final=new URL(res.url||u.href);
      final.hash=u.hash;
      if(empilha){ guardaRolagem(); history.pushState({site:1},"",final.href); }
      else if(final.href!==location.href)history.replaceState(history.state,"",final.href);
      atual=final.pathname+final.search;
      await troca(doc,final,rolagem);
      foca();
      conta();
    }catch(error_){ // NOSONAR
      if(minha===vez)location.assign(u.href);
    }
  }

  /* ---------- INSTALAR ---------- */

  var pedido=null;
  function mostraInstalar(){
    document.querySelectorAll("[data-instalar]").forEach(function(el){ el.hidden=!pedido; });
  }
  addEventListener("beforeinstallprompt",function(e){ e.preventDefault(); pedido=e; mostraInstalar(); });
  addEventListener("appinstalled",function(){ pedido=null; mostraInstalar(); });
  document.addEventListener("click",function(e){
    var b=e.target instanceof Element?e.target.closest("[data-instalar] button"):null;
    if(!b||!pedido)return;
    var p=pedido;
    pedido=null;
    mostraInstalar();
    p.prompt().then(function(){ return p.userChoice; }).catch(quieto);
  });

  /* ---------- IDIOMA ---------- */

  function guardaIdioma(x){
    try{ localStorage.setItem("grim_idioma",x); localStorage.setItem("grim_idioma_novo","1"); }catch(error_){ /* ignorado */ }
    document.getElementById("idiomas")?.hidePopover?.();
    document.getElementById("ofertaIdioma")?.remove();
  }
  function abreMenu(e){
    var m=e.target;
    if(m?.id!=="idiomas"||e.newState!=="open")return;
    var b=document.getElementById("btnIdioma").getBoundingClientRect(), w=m.offsetWidth;
    m.style.top=(b.bottom+6)+"px";
    m.style.left=Math.max(8,Math.min(b.right-w,innerWidth-w-8))+"px";
    (m.querySelector("[aria-current]")||m.querySelector("a")).focus();
  }
  document.addEventListener("toggle",abreMenu,true);
  document.addEventListener("keydown",function(e){
    var m=e.target instanceof Element?e.target.closest("#idiomas"):null;
    if(!m)return;
    var l=Array.from(m.querySelectorAll("a")), i=l.indexOf(document.activeElement);
    var para={ArrowDown:(i+1)%l.length,ArrowUp:(i-1+l.length)%l.length,Home:0,End:l.length-1}[e.key];
    if(para===undefined)return;
    e.preventDefault();
    l[para].focus();
  });
  var OFERTAS={
    pt:["Esta página existe em português.","Ver em português","Fechar"],
    en:["This page is available in English.","View in English","Close"],
    es:["Esta página está en español.","Ver en español","Cerrar"]
  };
  function lingua(){ return r.lang.slice(0,2).toLowerCase(); }
  function daPessoa(){
    var l=[];
    try{
      if(localStorage.getItem("grim_idioma_oferta"))return "";
      l.push(localStorage.getItem("grim_idioma")||"");
    }catch(error_){ return ""; } // NOSONAR
    return l.concat(navigator.languages||[navigator.language||""]).map(function(x){ return String(x).slice(0,2).toLowerCase(); })
      .find(function(x){ return !!OFERTAS[x]; })||"";
  }
  function ofereceIdioma(){
    document.getElementById("ofertaIdioma")?.remove();
    var x=daPessoa(), a=document.querySelector('#idiomas a[data-idioma="'+x+'"]');
    if(!x||x===lingua()||!a||!document.querySelector("header.top"))return;
    var tx=OFERTAS[x], c=document.createElement("aside"), p=document.createElement("p"), i=document.createElement("img"),
      ir=document.createElement("a"), fecha=document.createElement("button");
    c.id="ofertaIdioma"; c.className="oferta"; c.lang=a.lang; c.setAttribute("aria-label",tx[1]);
    i.src="/images/flags/"+x+".svg"; i.alt=""; i.className="bandeira"; i.width=21; i.height=14;
    p.textContent=tx[0];
    ir.className="btn sec m"; ir.href=a.getAttribute("href"); ir.textContent=tx[1]; ir.dataset.idioma=x;
    fecha.type="button"; fecha.className="xb"; fecha.setAttribute("aria-label",tx[2]); fecha.title=tx[2]; fecha.textContent="×";
    fecha.addEventListener("click",function(){
      c.remove();
      try{ localStorage.setItem("grim_idioma_oferta","1"); }catch(error_){ /* ignorado */ }
    });
    c.append(i,p,ir,fecha);
    document.body.appendChild(c);
  }

  /* ---------- ESCUTAS ---------- */

  document.addEventListener("click",function(e){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target instanceof Element?e.target.closest("a[href]"):null, u=endereco(a);
    if(!u)return;
    e.preventDefault();
    if(a.dataset.idioma){ guardaIdioma(a.dataset.idioma); void vai(u,true,scrollY); return; }
    void vai(u,true);
  });
  function antecipa(e){
    var a=e.target instanceof Element?e.target.closest("a[href]"):null, u=endereco(a);
    clearTimeout(mira);
    if(!u||u.pathname+u.search===atual)return;
    if(e.type==="touchstart")busca(u).catch(quieto);
    else mira=setTimeout(function(){ busca(u).catch(quieto); },80);
  }
  var guarda=0;
  addEventListener("scroll",function(){ clearTimeout(guarda); guarda=setTimeout(guardaRolagem,150); },{passive:true});
  document.addEventListener("mouseover",antecipa,{passive:true});
  document.addEventListener("touchstart",antecipa,{passive:true});
  addEventListener("popstate",function(e){
    var u=new URL(location.href);
    if(u.pathname+u.search===atual)return;
    if(!PAGINAS.test(u.pathname)){ location.reload(); return; }
    void vai(u,false,e.state?.rolagem);
  });
  ofereceIdioma();
})();
