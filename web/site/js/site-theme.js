"use strict";
(function(){
  var r=document.documentElement;
  var pele=null;
  function lePele(){
    var p=JSON.parse(localStorage.getItem("grim_pele")||"null");
    var trocou=p?.sistema&&p.outro?.v&&matchMedia("(prefers-color-scheme: light)").matches!==(p.esquema==="light");
    return trocou?{...p,v:p.outro.v,esquema:p.outro.esquema}:p;
  }
  try{ var p=lePele();
    pele=p?.v||null;
    if(p?.v){ for(var k in p.v)r.style.setProperty("--"+k,p.v[k]);
      r.dataset.estilo=p.estilo||""; r.style.setProperty("color-scheme",p.esquema||"dark");
      r.dataset.esquema=p.esquema||"dark"; if(p.tema)r.dataset.tema=p.tema; }
    else if(!r.dataset.tema){ r.dataset.tema="sangue"; r.dataset.estilo="terror"; r.dataset.esquema="dark"; }
  }catch(error_){ /* ignorado */ }
  var FONTES={"Cinzel":"cinzel-latin-800","Almendra":"almendra-latin-700","Cormorant Garamond":"cormorant-garamond-latin-700",
    "Special Elite":"special-elite-latin-400","Oxanium":"oxanium-latin-800","Rokkitt":"rokkitt-latin-800","Spectral":"spectral-latin-400","Barlow Condensed":"barlow-condensed-latin-600"};
  function preCarrega(pilha){
    var m=/^\s*["']?([^"',]+)/.exec(pilha||"");
    var arq=m&&FONTES[m[1]];
    if(!arq||document.querySelector('link[rel="preload"][href$="'+arq+'-normal.woff2"]'))return;
    var l=document.createElement("link");
    l.rel="preload"; l.as="font"; l.type="font/woff2"; l.crossOrigin="anonymous";
    l.href="/vendor/fonts/"+arq+"-normal.woff2";
    document.head.appendChild(l);
  }
  preCarrega(pele?.disp||"Cinzel");
  preCarrega(pele?.body||"Spectral");
  preCarrega(pele?.ui||"Barlow Condensed");
  var fx="";
  try{ fx=localStorage.getItem("grim_fx")||""; }catch(error_){ /* ignorado */ }
  var nivel="on", intensidade="equilibrado";
  if(fx==="0"){ nivel="off"; intensidade="desligado"; }
  else if(fx==="epico")intensidade="epico";
  else if(fx==="suave"||(fx!=="1"&&matchMedia("(prefers-reduced-motion: reduce)").matches)){ nivel="suave"; intensidade="minimo"; }
  r.dataset.fx=nivel;
  r.dataset.int=intensidade;
  try{
    var im=JSON.parse(localStorage.getItem("grim_imersao")||"{}");
    var g=JSON.parse(localStorage.getItem("grim_cursor")||"{}");
    var c=g.cursores?.[r.dataset.tema||"sangue"];
    if(c&&g.regra&&im.cursor!==false&&intensidade!=="desligado"&&intensidade!=="minimo"){
      var folha=new CSSStyleSheet();
      folha.replaceSync(g.regra);
      document.adoptedStyleSheets=Array.from(document.adoptedStyleSheets).concat([folha]);
      r.style.setProperty("--cursor",c.base);
      r.style.setProperty("--cursor-ponteiro",c.ponteiro);
      r.style.setProperty("--cursor-texto",c.texto||"text");
      r.toggleAttribute("data-cursor",true);
    }
  }catch(error_){ /* ignorado */ }
  function quieto(){ /* ignorado */ }
  function semAviso(vt){ vt.ready.catch(quieto); vt.updateCallbackDone.catch(quieto); vt.finished.catch(quieto); }
  addEventListener("pageswap",function(e){
    if(!e.viewTransition)return;
    r.classList.add("vt-doc");
    semAviso(e.viewTransition);
  });
  addEventListener("pagereveal",function(e){
    if(!e.viewTransition){ r.classList.remove("vt-doc"); return; }
    r.classList.add("vt-doc");
    semAviso(e.viewTransition);
    e.viewTransition.finished.finally(function(){ r.classList.remove("vt-doc"); }).catch(quieto);
  });
})();
