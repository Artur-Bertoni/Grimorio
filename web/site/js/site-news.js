(function(){
  "use strict";
  var caixa=document.querySelector(".nvfiltro"), sel=document.getElementById("nvTopico"), conta=document.getElementById("nvConta");
  var itens=Array.prototype.slice.call(document.querySelectorAll("details.novidade"));
  Array.prototype.forEach.call(document.querySelectorAll(".novidade .texto li"),function(li){
    var a=li.querySelector("a[href]");
    if(!a)return;
    li.classList.add("nvir");
    li.addEventListener("click",function(e){ if(!e.target.closest("a"))a.click(); });
  });
  if(!caixa||!sel||!itens.length)return;
  function topicos(d){ return (d.dataset.topicos||"").split(",").map(function(t){ return t.trim(); }).filter(Boolean); }
  var todos=[];
  itens.forEach(function(d){ topicos(d).forEach(function(t){ if(!todos.includes(t))todos.push(t); }); });
  if(!todos.length)return;
  todos.sort(function(a,b){ return a.localeCompare(b,document.documentElement.lang); });
  todos.forEach(function(t){ var o=document.createElement("option"); o.value=t; o.textContent=t; sel.appendChild(o); });
  function filtra(){
    var t=sel.value, vistos=[];
    itens.forEach(function(d){
      var fica=!t||topicos(d).includes(t);
      d.hidden=!fica;
      if(fica)vistos.push(d);
      else d.open=false;
      d.querySelectorAll(".texto h3").forEach(function(h){ h.classList.toggle("nvfoco",!!t&&h.textContent.trim()===t); });
    });
    if(vistos.length&&!vistos.some(function(d){ return d.open; }))vistos[0].open=true;
    conta.textContent=t?(vistos.length===1?T("1 atualização"):T("{0} atualizações",vistos.length)):"";
  }
  sel.addEventListener("change",filtra);
  caixa.hidden=false;
})();
