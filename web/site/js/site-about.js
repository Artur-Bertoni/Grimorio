(function(){
  "use strict";
  var aviso=document.getElementById("copiaAviso");
  function avisa(t){ aviso.textContent=""; setTimeout(function(){ aviso.textContent=t; },50); }
  function seleciona(el){ var r=document.createRange(); r.selectNodeContents(el); var s=getSelection(); s.removeAllRanges(); s.addRange(r); }
  Array.prototype.forEach.call(document.querySelectorAll("[data-copia]"),function(b){
    b.addEventListener("click",function(){
      var el=document.getElementById(b.dataset.copia), t=el.textContent.trim();
      if(!navigator.clipboard){ seleciona(el); avisa(T("Texto selecionado: copie com Ctrl+C ou segurando o dedo.")); return; }
      navigator.clipboard.writeText(t).then(function(){ avisa(T("Copiado. Agora é só colar no app do banco, na área Pix.")); },
        function(){ seleciona(el); avisa(T("Não consegui copiar sozinho: o texto ficou selecionado para você copiar.")); });
    });
  });
})();
