/* Pagina inicial publica (pages/inicio.html, servida em / para quem nao tem o cookie de lembrar).
   Ela existe para quem chega pela busca. Quem ja usou o app neste aparelho (o app grava grim_pele)
   e chega de fora so perdeu o cookie: vai direto ao login, como era antes da pagina existir. Vindo de
   um link do proprio site (Configuracoes › Sobre o Grimorio, os guias) a pessoa quis ver a pagina, e
   fica. Roda no <head>, antes de pintar, para nao piscar a pagina inicial. */
"use strict";
try{
  var veioDoSite=false;
  try{ veioDoSite=!!document.referrer&&new URL(document.referrer).origin===location.origin; }
  catch(error_){ /* referrer estranho: conta como de fora */ }
  /* data-logado: o Caddy viu o cookie de lembrar (a pessoa veio pela logo do app ou por /inicio) */
  var logado=document.documentElement.hasAttribute("data-logado");
  if(!logado&&!veioDoSite&&localStorage.getItem("grim_pele"))location.replace("/pages/login.html");
}
catch(error_){ /* sem armazenamento: fica na pagina inicial */ }
