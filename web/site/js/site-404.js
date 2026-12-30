"use strict";
(function(){
  var botao=document.getElementById("rolaVolta");
  var dado=document.getElementById("dado");
  var numero=document.getElementById("dadoN");
  var dito=document.getElementById("dadoDito");
  if(!botao||!dado||!numero)return;
  var quieto=document.documentElement.dataset.fx!=="on";
  botao.addEventListener("click",function(){
    botao.disabled=true;
    var valor=1+Math.floor(Math.random()*20);
    dado.classList.remove("rola");
    void dado.offsetWidth;
    dado.classList.add("rola");
    var passos=quieto?0:8;
    var conta=0;
    function gira(){
      if(conta<passos){ numero.textContent=String(1+Math.floor(Math.random()*20)); conta++; setTimeout(gira,90); return; }
      numero.textContent=String(valor);
      if(dito)dito.textContent=T("Saiu {0}. Voltando ao início.",valor);
      setTimeout(function(){ location.href=document.querySelector(".volta").href; },quieto?600:900);
    }
    gira();
  });
})();
