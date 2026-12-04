"use strict";

var TEMPLATES=[
  "components/brand.html",
  "components/inline-edit.html",
  "components/navigation.html",
  "components/state.html",
  "components/board.html",
  "components/tour.html",
  "components/support.html",
  "components/account.html",
  "components/search-settings.html",
  "components/windows.html",
  "components/media.html",
  "components/page.html",
  "pages/sessions.html",
  "pages/cast.html",
  "components/moments.html",
  "components/sheets.html",
  "components/rolls.html",
  "components/search.html",
  "components/form.html",
  "pages/library.html",
  "pages/campaign.html",
  "pages/table.html",
  "pages/session.html",
  "components/map.html",
  "pages/map.html",
  "pages/settings.html",
  "pages/admin.html"
];

function carregarTemplates(){
  return Promise.all(TEMPLATES.map(function(u){
    return fetch(u,{credentials:"same-origin"}).then(function(r){
      if(!r.ok)throw new Error("não consegui ler "+u+" ("+r.status+")");
      return r.text(); });
  })).then(function(txts){
    var box=document.createElement("div");
    box.id="templates"; box.hidden=true; box.innerHTML=txts.join("\n");
    document.body.appendChild(box);
  });
}

function htmlDe(id,dados){
  var t=document.getElementById(id);
  if(!t?.content)throw new Error("template "+id+" não existe");
  var d=document.createElement("div");
  d.appendChild(t.content.cloneNode(true));
  PetiteVue.createApp(dados||{}).directive("attr",vAttr).mount(d);
  limpaAncoras(d);
  soltaEnvoltorios(d);
  $$("[class=\"\"]",d).forEach(function(e){ e.removeAttribute("class"); });
  return d.innerHTML;
}
/* ---------- paginas de uma lista ---------- */
var PAGINAS={};
function paginar(nome,lista,por,rotulo){
  var total=lista.length, n=Math.max(1,Math.ceil(total/por));
  var p=Math.min(Math.max(Number(PAGINAS[nome])||0,0),n-1), ini=p*por;
  PAGINAS[nome]=p;
  return {itens:lista.slice(ini,ini+por),ini:ini,nav:n>1?htmlDe("t-paginas",{nome:nome,idb:"pg-"+String(nome).replaceAll(/[^a-z0-9]+/gi,"-"),
    rotulo:rotulo||"Páginas",p:p,n:n,de:ini+1,ate:Math.min(total,ini+por),total:total}):""};
}
function paginaFinal(nome){ PAGINAS[nome]=Infinity; }
function paginaInicial(nome){ PAGINAS[nome]=0; }
function ligarPaginas(raiz,redesenha){
  $$("[data-pag]",raiz).forEach(function(b){ b.onclick=function(){
    if(b.getAttribute("aria-disabled")==="true")return;
    var id=b.id;
    PAGINAS[b.dataset.pag]=Number(b.dataset.pg);
    redesenha();
    var nb=id&&document.getElementById(id);
    if(nb){ nb.focus({preventScroll:true}); nb.closest(".pags")?.scrollIntoView({block:"nearest"}); }
  }; });
}
function vmin(k){ return V(k).toLowerCase(); }
function cabecaPagina(eyebrow,titulo,botao){ return htmlDe("t-cabeca",{eyebrow:eyebrow,titulo:titulo,botao:botao||null,guia:botaoGuia()}); }
function vAttr(ctx){
  ctx.effect(function(){ var v=ctx.get();
    if(v==null||v===false)ctx.el.removeAttribute(ctx.arg);
    else ctx.el.setAttribute(ctx.arg,v===true?"":String(v)); });
}
function soltaEnvoltorios(no){
  $$("[data-solta]",no).forEach(function(e){ while(e.firstChild){ e.parentNode.insertBefore(e.firstChild,e); } e.remove(); });
}
function limpaAncoras(no){
  var w=document.createTreeWalker(no,NodeFilter.SHOW_COMMENT|NodeFilter.SHOW_TEXT), lixo=[];
  while(w.nextNode()){ var n=w.currentNode;
    if(n.nodeType===8||(n.data.includes("\n")&&!n.data.trim()))lixo.push(n); }
  lixo.forEach(function(c){ c.remove(); });
}
