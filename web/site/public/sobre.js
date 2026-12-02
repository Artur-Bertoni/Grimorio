/* A pagina /sobre (pages/sobre.html): os botoes que copiam o Pix e a lista de apoiadores. */
(function(){
  "use strict";
  var aviso=document.getElementById("copiaAviso");
  function avisa(t){ aviso.textContent=""; setTimeout(function(){ aviso.textContent=t; },50); }
  /* sem a API da area de transferencia (http fora do localhost, navegador antigo) o texto fica
     selecionado, e a pessoa copia com Ctrl+C ou segurando o dedo */
  function seleciona(el){ var r=document.createRange(); r.selectNodeContents(el); var s=getSelection(); s.removeAllRanges(); s.addRange(r); }
  Array.prototype.forEach.call(document.querySelectorAll("[data-copia]"),function(b){
    b.addEventListener("click",function(){
      var el=document.getElementById(b.getAttribute("data-copia")), t=el.textContent.trim();
      if(!navigator.clipboard){ seleciona(el); avisa("Texto selecionado: copie com Ctrl+C ou segurando o dedo."); return; }
      navigator.clipboard.writeText(t).then(function(){ avisa("Copiado. Agora é só colar no app do banco, na área Pix."); },
        function(){ seleciona(el); avisa("Não consegui copiar sozinho: o texto ficou selecionado para você copiar."); });
    });
  });
  /* a lista vem da api (Administracao › Apoiadores, um nome por linha); sem ninguem ou com a api fora, a parte fica escondida */
  var parte=document.getElementById("apoiadores"), lista=document.getElementById("listaApoiadores");
  fetch("/api/publico/texto/apoiadores",{headers:{Accept:"application/json"}})
    .then(function(r){ return r.ok?r.json():null; })
    .then(function(j){
      var nomes=((j&&j.texto)||"").split("\n").map(function(x){ return x.trim(); }).filter(Boolean);
      nomes.forEach(function(n){ var li=document.createElement("li"); li.textContent=n; lista.appendChild(li); });
      parte.hidden=!nomes.length;
    })
    .catch(function(){ /* sem a lista a pagina continua inteira */ });
})();
