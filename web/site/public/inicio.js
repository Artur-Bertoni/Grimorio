/* Pagina inicial publica (pages/inicio.html, servida em / para quem nao tem o cookie de lembrar).
   Ela existe para quem chega pela busca. Quem ja usou o app neste aparelho (o app grava grim_pele)
   so perdeu o cookie: vai direto ao login, como era antes da pagina existir. Roda no <head>, antes
   de pintar, para nao piscar a pagina inicial. */
"use strict";
try{ if(localStorage.getItem("grim_pele"))location.replace("/pages/login.html"); }
catch(error_){ /* sem armazenamento: fica na pagina inicial */ }
