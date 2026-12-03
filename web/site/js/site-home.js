"use strict";
try{
  var veioDoSite=false;
  try{ veioDoSite=!!document.referrer&&new URL(document.referrer).origin===location.origin; }
  catch(error_){ /* ignorado */ }
  var logado="logado" in document.documentElement.dataset;
  if(!logado&&!veioDoSite&&localStorage.getItem("grim_pele"))location.replace("/login");
}
catch(error_){ /* ignorado */ }

document.addEventListener("DOMContentLoaded",function(){
  var parte=document.getElementById("parteGuias"), lista=document.getElementById("listaGuias"), modelo=document.getElementById("t-guia");
  if(!parte||!lista||!modelo)return;
  fetch("/api/publico/guias",{credentials:"same-origin"})
    .then(function(r){ return r.ok?r.text():""; })
    .then(function(t){
      var n=0;
      t.replaceAll("{{\"{{\"}}","{{").split("\n").forEach(function(l){
        var c=l.split("\t");
        if(c.length!==5||c[2]!=="0"||n>=3)return;
        n++;
        var li=modelo.content.firstElementChild.cloneNode(true);
        li.querySelector("a").href="/guias/"+c[0];
        li.querySelector("h3").textContent=c[3];
        li.querySelector("p").textContent=c[4];
        lista.appendChild(li);
      });
      parte.hidden=!n;
    })
    .catch(function(){ /* ignorado */ });
});
