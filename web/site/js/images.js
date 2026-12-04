"use strict";

/* ---------- ESCOLHER IMAGEM ---------- */
function escolherImagem(atual,o){
  var subir=o?.subir||subirImagem;
  return new Promise(function(res){
    var escolhido=null, resolvido=false;
    var ov=overlay("Escolher imagem",htmlDe("t-imagens",{campanha:V("campanha").toLowerCase()}),{wide:true});
    var fechar=ov.close;
    ov.close=function(){ if(!resolvido){ resolvido=true; res(escolhido); } fechar(); };
    function pinta(figs){
      var pg=paginar("escolher-imagem",figs,48,"Páginas das imagens");
      $("#eiList",ov).innerHTML=htmlDe("t-imagens-lista",{campanha:V("campanha").toLowerCase(),atual:atual,pag:pg.nav,
        figuras:pg.itens.map(function(x){ var rel=x.arquivo||("img/"+x.nome); return {rel:rel,url:x.url,mini:IMG(rel,"mini"),nome:x.nome}; })});
      ligarPaginas($("#eiList",ov),function(){ pinta(figs); });
      $$("[data-pick]",ov).forEach(function(b){ b.onclick=function(){
        escolhido=b.dataset.pick; ov.close();
      };});
    }
    function carrega(manter){
      api(cAPI("/midia")).then(function(c){
        var figs=c?.imagens||[], i=figs.findIndex(function(x){ return (x.arquivo||("img/"+x.nome))===atual; });
        if(!manter)PAGINAS["escolher-imagem"]=i>=0?Math.floor(i/48):0;
        pinta(figs); })
        .catch(function(e){ $("#eiList",ov).innerHTML=htmlDe("t-vazio",{texto:e?.message||"não deu para listar"}); });
    }
    carrega();
    $("#eiClr",ov).onclick=function(){ escolhido=""; ov.close(); };
    $("#eiUp",ov).onclick=function(){ eiEnviar(ov,subir,function(ultimo,n){
      recarregaCatalogo();
      if(n===1&&ultimo){ escolhido=ultimo; ov.close(); return; }
      carrega(true); toast(n+" imagens enviadas");
    }); };
  });
}
function eiEnviar(ov,subir,fim){
  var b=$("#eiUp",ov), n=0;
  escolherArquivos(false,"image/*")
    .then(function(fs){
      n=fs.length;
      if(!n){ return null; }
      b.disabled=true; b.textContent="Enviando…";
      return enviaEmFila(fs,subir);
    })
    .then(function(ultimo){ if(n){ fim(ultimo,n); } })
    .catch(function(e){ toast(e?.message||"não deu para enviar"); })
    .then(function(){ b.disabled=false; b.textContent="Enviar imagem nova"; });
}
function enviaEmFila(fs,subir){
  var ultimo=null;
  return fs.reduce(function(fila,f){
    return fila.then(function(){ return subir(f); }).then(function(r){ ultimo=r?.arquivo||ultimo; });
  },Promise.resolve()).then(function(){ return ultimo; });
}
function subirImagem(f){
  var fd=new FormData();
  fd.append("nome",f.name.replace(/\.[^.]+$/,""));
  fd.append("arquivo",f);
  return upload(cAPI("/midia/img"),fd);
}
