"use strict";

/* ---------- ABA BIBLIOTECA ---------- */
function abrirArquivos(){ $$(".ov").forEach(function(o){ if(o.close)o.close(); }); S.view="biblioteca"; render(); }
function viewBiblioteca(){
  var k=S.bib;
  return htmlDe("t-biblioteca",{aba:k,cabeca:cabecaPagina(tituloApp(),"Biblioteca"),
    abas:subnav([["livros","Livros"],["trilha",Vm("trilha")],["imagens","Imagens"]],k,"data-bib"),
    texto:k==="livros"?textoLivros():(k==="trilha"?textoTrilha():"")});
}
function bibEnviaPdf(f,onp){ var m=abrevDe(f.name), fd=new FormData();
  fd.append("abrev",f.__ab||m.ab); fd.append("nome",f.__nome||m.nome); fd.append("arquivo",f);
  return upload(cAPI("/midia/pdf"),fd,onp); }
function bibEnviaImg(f,onp){ var fd=new FormData();
  fd.append("nome",f.name.replace(/\.[^.]+$/,"")); fd.append("arquivo",f);
  return upload(cAPI("/midia/img"),fd,onp); }
function bibEnviaMp3(f,onp){ var rel=f.webkitRelativePath||f.name, p=rel.split("/");
  var fd=new FormData();
  fd.append("categoria",p.length>1?p.at(-2):"Sem categoria");
  fd.append("nome",f.name.replace(/\.[^.]+$/,"")); fd.append("arquivo",f);
  return upload(cAPI("/midia/audio"),fd,onp); }
function hydrateBiblioteca(v){
  var k=S.bib;
  $$("[data-bib]",v).forEach(function(b){ b.onclick=function(){ S.bib=b.dataset.bib; render(); }; });
  function aqui(){ return S.view==="biblioteca"&&S.bib===k&&!!$("#bbList",v); }
  var catalogo={};
  function lista(){
    api(cAPI("/midia")).then(function(c){
      if(!aqui())return;
      catalogo=c||{}; desenha();
    })
      .catch(function(){ if(aqui())$("#bbList",v).innerHTML=htmlDe("t-vazio",{texto:"Não consegui listar."}); });
  }
  function desenha(){
    var c=catalogo, alvo=$("#bbList",v), jg=V("jogadores").toLowerCase(), pg, porCat={};
    if(k==="livros"){ pg=paginar("bib:livros",c.docs||[],20,"Páginas dos livros");
      alvo.innerHTML=htmlDe("t-bib-livros",{docs:pg.itens,jogadores:jg,pag:pg.nav}); }
    if(k==="trilha"){
      (c.faixas||[]).forEach(function(f){ var ct=f.cat||"Sem categoria"; porCat[ct]=porCat[ct]||[]; porCat[ct].push(f); });
      alvo.innerHTML=htmlDe("t-bib-trilha",{categorias:Object.keys(porCat).sort(comparaTexto).map(function(ct){
        var p=paginar("bib:trilha:"+ct,porCat[ct],20,"Páginas de "+ct);
        return {nome:ct,cor:catColor(ct),total:porCat[ct].length,faixas:p.itens,pag:p.nav}; })}); }
    if(k==="imagens"){ pg=paginar("bib:imagens",c.imagens||[],48,"Páginas das imagens");
      alvo.innerHTML=htmlDe("t-bib-imagens",{imagens:pg.itens,total:(c.imagens||[]).length,pag:pg.nav}); }
    ligarPaginas(alvo,desenha);
    $$("[data-pub]",alvo).forEach(function(b){ b.onclick=function(){ b.disabled=true;
      api(cAPI("/midia/"+b.dataset.pub),{method:"PUT",body:{publico:b.dataset.v==="1"}})
        .then(function(){ recarregaIndice(); lista(); })
        .catch(function(e){ b.disabled=false; toast(mensagemDeErro(e),"erro"); }); }; });
    $$("[data-reidx]",alvo).forEach(function(b){ b.onclick=function(){
      var h=tarefaLonga("Relendo o livro","Relendo o PDF…");
      api(cAPI("/midia/"+b.dataset.reidx+"/reindexar"),{method:"POST"}).then(function(r){ r=r||{};
        recarregaIndice(); if(aqui())lista();
        h.fim(r.comCapitulo?(r.comCapitulo+" de "+r.paginas+" páginas ganharam capítulo.")
          :"Pronto. Este PDF não tem sumário, então fica sem capítulos.","ok"); })
      .catch(function(e){ h.fim("Não consegui reler o livro: "+mensagemDeErro(e),"erro"); }); }; });
    $$("[data-ren]",alvo).forEach(function(b){ b.onclick=function(){ renomearLivro(b.dataset.ren,b.dataset.nome,lista); }; });
    $$("[data-cated]",alvo).forEach(function(b){ b.onclick=function(){ var ct=b.dataset.cated;
      editarCategoria(ct,(porCat?.[ct])||[],function(){ if(aqui())lista(); }); }; });
    $$("[data-fxcat]",alvo).forEach(function(b){ b.onclick=function(){
      moverFaixa(b.dataset.fxcat,b.dataset.nome,b.dataset.cat,Object.keys(porCat||{}).sort(comparaTexto),function(){ if(aqui())lista(); }); }; });
    $$("[data-abrir]",alvo).forEach(function(b){ b.onclick=function(){ abrirPdf(b.dataset.abrir,1); }; });
    $$("[data-toca]",alvo).forEach(function(b){ b.onclick=function(){ tocar(b.dataset.toca); }; });
    $$("[data-ver]",alvo).forEach(function(n){ n.onclick=function(){ projetar(n.dataset.ver,n.dataset.cap); }; });
    $$("[data-del]",alvo).forEach(function(b){ b.onclick=function(){ apagaArquivo(b); }; });
  }
  function apagaArquivo(b){
    confirmar("Não dá para desfazer.",{titulo:"Apagar “"+b.dataset.nome+"”?",sim:"Apagar o arquivo"})
      .then(function(sim){ if(sim)apagaArquivoJa(b); });
  }
  function apagaArquivoJa(b){
    b.disabled=true; b.setAttribute("aria-busy","true");
    api(cAPI("/midia/"+b.dataset.del),{method:"DELETE"})
      .then(function(){ toast("Arquivo apagado","ok"); recarregaCatalogo(); recarregaIndice(); lista(); })
      .catch(function(e){ b.disabled=false; b.removeAttribute("aria-busy"); toast(mensagemDeErro(e),"erro"); });
  }
  lista();

  var TITULO={livros:"Enviando livros",trilha:"Enviando faixas",imagens:"Enviando imagens"}[k];
  function fila(arqs,fn){
    if(!arqs.length){ toast("Nenhum arquivo desse tipo no que você escolheu"); return; }
    var i=0,erros=[], h=tarefaLonga(TITULO);
    function rotulo(){ return (arqs.length>1?"Arquivo "+(i+1)+" de "+arqs.length+": ":"")+arqs[i].name; }
    function terminou(){
      recarregaCatalogo(); recarregaIndice(); if(aqui())lista();
      var ok=arqs.length-erros.length;
      if(!erros.length){ h.fim(arqs.length===1?"Arquivo enviado e pronto para usar.":arqs.length+" arquivos enviados e prontos para usar.","ok"); return; }
      h.fim(ok?ok+" de "+arqs.length+" enviados. Estes falharam:":"Nenhum arquivo entrou:",ok?"aviso":"erro",erros);
    }
    (function passo(){
      if(i>=arqs.length){ terminou(); return; }
      var f=arqs[i], tx=rotulo();
      h.passo(tx,i/arqs.length);
      fn(f,function(fr){ if(fr>=1)h.passo(tx+" · processando…",null); else h.passo(tx,(i+fr)/arqs.length); })
        .catch(function(e){ erros.push(f.name+": "+mensagemDeErro(e)); })
        .then(function(){ i++; passo(); });
    })();
  }
  var TP={livros:{re:/\.pdf$/i,ac:".pdf",fn:bibEnviaPdf},
          trilha:{re:/\.(mp3|m4a|ogg|wav)$/i,ac:"audio/*",fn:bibEnviaMp3},
          imagens:{re:/\.(webp|png|jpe?g|gif|avif|svg)$/i,ac:"image/*",fn:bibEnviaImg}}[k];
  function manda(pasta){ escolherArquivos(pasta,pasta?null:TP.ac).then(function(fs){
    var bons=fs.filter(function(f){return TP.re.test(f.name);});
    if(k==="livros"&&bons.length)confirmarLivros(bons,function(l){ if(l.length)fila(l,TP.fn); });
    else if(k==="trilha"&&bons.length)confirmarFaixas(bons,function(){ fila(bons,TP.fn); });
    else fila(bons,TP.fn); }); }
  var up=$("#bbUp",v); if(up)up.onclick=function(){ manda(false); };
  var pa=$("#bbPasta",v); if(pa)pa.onclick=function(){ manda(true); };
  var sc=$("#bbScan",v); if(sc)sc.onclick=function(){
    var h=tarefaLonga("Reescaneando o volume","Procurando arquivos novos…");
    api(cAPI("/midia/reescanear"),{method:"POST"}).then(function(r){ r=r||{};
      recarregaCatalogo(); recarregaIndice(); if(aqui())lista();
      var n=(r.pdfs||0)+(r.audios||0)+(r.imagens||0);
      h.fim(n?((r.pdfs||0)+" PDFs, "+(r.audios||0)+" faixas e "+(r.imagens||0)+" imagens registrados."):"Nenhum arquivo novo.","ok");
    }).catch(function(e){ h.fim("O reescaneamento falhou: "+mensagemDeErro(e),"erro"); }); };
}
