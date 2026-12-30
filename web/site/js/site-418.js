"use strict";
(function(){
  var FALAS=[
    function(){ return T("Uma xícara. Você recupera 1d4 de paciência."); },
    function(){ return T("Duas xícaras. O bardo pediu para baixar o volume da chaleira."); },
    function(){ return T("Três xícaras. Vantagem no próximo teste de ficar acordado."); },
    function(){ return T("Quatro xícaras. O bule começa a desconfiar de você."); },
    function(){ return T("Cinco xícaras. O mestre anotou alguma coisa atrás do escudo."); },
    function(){ return T("Acabou o chá. Agora vai jogar, que a mesa está esperando."); }
  ];
  var bule=document.getElementById("bule");
  var botao=document.getElementById("serveCha");
  var fala=document.getElementById("buleFala");
  if(!bule||!botao||!fala)return;
  var xicaras=0;
  botao.addEventListener("click",function(){
    botao.disabled=true;
    bule.style.setProperty("--cha","0");
    bule.classList.remove("serve");
    setTimeout(function(){
      bule.classList.add("serve");
      bule.style.setProperty("--cha","1");
      setTimeout(function(){
        bule.classList.remove("serve");
        fala.textContent=FALAS[xicaras]();
        xicaras++;
        if(xicaras>=FALAS.length){ botao.hidden=true; return; }
        botao.disabled=false;
        botao.textContent=T("Mais uma");
      },2100);
    },xicaras?700:30);
  });
})();
