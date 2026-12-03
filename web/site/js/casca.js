/* Roda antes de o topo ser desenhado (e a primeira tag do <body>): o app nasce com o topo de fora de uma
   campanha, o mesmo das paginas publicas (body.fora e Campanhas marcada no index.html). Quem abre direto o
   endereco de uma campanha (F5, link) troca para o topo de dentro, e quem chega pela engrenagem do site
   (#/configuracoes) nao ve Campanhas marcada. Sem isso, quem clicava em Campanhas no site via por um
   instante o topo da campanha, ate a partida (inicio.js) desenhar a primeira tela, que acerta tudo
   (marcaCorpo, em render.js). */
"use strict";
if(/^#\/c\//.test(location.hash))document.body.classList.remove("fora");
else if(/^#\/configuracoes/.test(location.hash))document.body.classList.add("partida-config");
