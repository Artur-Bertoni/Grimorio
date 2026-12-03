"use strict";

/* ---------- GUIAS ---------- */
var TOUR=null, GUIA_PAUSA=false;
var GUIAS_MESTRE=["m-campanha","m-sessoes","m-elenco","m-biblioteca","m-mesa","m-mapa","m-topo"];
var GUIAS_JOGADOR=["j-resumos","j-ev","j-quem","j-regras","j-fichas","j-notas","j-mural","j-mapa","j-topo"];
var GUIA_VOLTA=["view","msec","el","bib","aj","sessao","vmode","vmodeEscolhido","rail"];
function tourChave(k){ return "grim_tour_"+k+"_"+(MYID||"0"); }
function tourVisto(k){
  if((EU?.toursVistos||[]).includes(k))return true;
  try{ return localStorage.getItem(tourChave(k))==="1"; }catch(error_){ return true; }
}
function marcaTourVisto(k){
  try{ localStorage.setItem(tourChave(k),"1"); }catch(error_){ console.warn(error_); }
  if(EU&&!(EU.toursVistos||[]).includes(k)){ EU.toursVistos=(EU.toursVistos||[]).concat([k]);
    api("/api/perfil",{method:"PUT",body:{tourVisto:k}}).catch(function(){ /* ignorado */ }); }
}
function guiaVisto(id){ return tourVisto("guia-"+id); }
function guiaInicial(){ return GM?"inicio-m":"inicio-j"; }
function guiaInfo(id){
  var j=vmin("jogadores"), m=vmin("mestre");
  var I={
    "inicio-m":["Guia inicial do "+m,"Uma passada rápida por todas as abas."],
    "inicio-j":["Guia inicial do "+vmin("jogador"),"Uma passada rápida pelo que os "+j+" têm."],
    "m-campanha":[Vm("campanha"),"Apresentação, próxima "+vmin("sessao")+", seções e o índice dos livros."],
    "m-sessoes":[Vm("sessoes"),"A lista, o "+vmin("quadro")+", o painel, a iniciativa, liberar e encerrar."],
    "m-elenco":["Elenco","Personagens, NPCs, locais e "+vmin("evidencias")+", e o que liberar."],
    "m-biblioteca":["Biblioteca","Livros em PDF, trilha sonora e imagens."],
    "m-mesa":[Vm("mesa"),"O que os "+j+" veem, resumos, fichas, mural e o resto."],
    "m-mapa":[Vm("mapa"),vmin("tokens")+", régua, desenhos, paredes, névoa e iniciativa."],
    "m-topo":["Barra do topo","Busca, trilha, dados, rolagens, configurações e suporte."],
    "j-resumos":["Resumos","O que aconteceu em cada "+vmin("sessao")+"."],
    "j-ev":[Vm("evidencias"),"O que o grupo encontrou."],
    "j-quem":["Quem é quem","As pessoas e os lugares conhecidos."],
    "j-regras":[Vm("referencia"),"O resumo das regras da "+vmin("mesa")+"."],
    "j-fichas":[Vm("fichas"),"Criar, importar e usar a ficha no jogo."],
    "j-notas":["Minhas anotações","O caderno que só a própria pessoa lê."],
    "j-mural":["Mural","Recados para a "+vmin("mesa")+" toda."],
    "j-mapa":[Vm("mapa"),"Mover o "+vmin("token")+", medir e apontar."],
    "j-topo":["Barra do topo","Busca, dados, rolagens, configurações e suporte."]
  }[id]||[id,""];
  return {id:id,nome:I[0],desc:I[1]};
}
function guiaDaTela(){
  if(!CID||(GM&&BOOTERR))return null;
  var id=null;
  if(GM)id={home:"m-campanha",sessoes:"m-sessoes",sessao:"m-sessoes",elenco:"m-elenco",biblioteca:"m-biblioteca",mesa:"m-mesa",mapa:"m-mapa"}[S.view]||null;
  else if(S.view==="mesa")id="j-"+S.msec;
  else if(S.view==="mapa")id="j-mapa";
  return id&&guiaInfo(id).desc?id:null;
}
function botaoGuia(){ var id=guiaDaTela(); return id?htmlDe("t-guia-botao",guiaInfo(id)):""; }
function guiaItem(id){ var g=guiaInfo(id); g.visto=guiaVisto(id); return g; }
function gruposDeGuias(){
  var ab=function(l){ return l.map(guiaItem); };
  if(!GM)return [{titulo:"Guia inicial",itens:[guiaItem("inicio-j")]},{titulo:"Cada aba",abas:true,itens:ab(GUIAS_JOGADOR)}];
  return [{titulo:"Guias iniciais",itens:[guiaItem("inicio-m"),guiaItem("inicio-j")]},
    {titulo:"Abas do "+vmin("mestre"),abas:true,itens:ab(GUIAS_MESTRE)},
    {titulo:"Abas dos "+vmin("jogadores"),itens:ab(GUIAS_JOGADOR)}];
}

function ajusteGuias(alvo){
  alvo.innerHTML=htmlDe("t-aj-guias",{grupos:gruposDeGuias(),inicial:guiaInicial(),musica:musicaQuer(),som:somLigado()});
  $("#guiaMus",alvo).onchange=function(e){
    try{ localStorage.setItem("grim_guia_musica",e.target.checked?"1":"0"); }catch(error_){ toast("Não consegui guardar a escolha neste navegador.","erro"); }
    toast(e.target.checked?"Música dos guias ligada":"Música dos guias desligada","ok"); };
}

function tourInicial(){
  if(!CID)return false;
  var id=guiaInicial(); if(guiaVisto(id))return false;
  setTimeout(function(){ if(CID&&!TOUR)abrirGuia(id,function(){ sugereTema(); }); },700);
  return true;
}
function guiaNaTela(){
  if(GUIA_PAUSA||TOUR||!PRONTO)return;
  var id=guiaDaTela(); if(!id||guiaVisto(id)||!guiaVisto(guiaInicial()))return;
  setTimeout(function(){
    if(!TOUR&&!CAMADAS.length&&!NL.k&&guiaDaTela()===id&&!guiaVisto(id))abrirGuia(id);
  },700);
}

/* ---------- ROTEIROS ---------- */
function tourIr(view,extra){ return function(){ S.view=view; if(extra){ extra(); } render(); }; }
function irElenco(k){ return tourIr("elenco",function(){ S.el=k; }); }
function irBiblioteca(k){ return tourIr("biblioteca",function(){ S.bib=k; }); }
function irMesa(k){ return tourIr("mesa",function(){ S.msec=k; }); }
function passosGuia(id){
  var R={"inicio-m":guiaInicioMestre,"inicio-j":guiaInicioJogador,"m-campanha":guiaCampanha,"m-sessoes":guiaSessoes,
    "m-elenco":guiaElenco,"m-biblioteca":guiaBiblioteca,"m-mesa":guiaMesaMestre,"m-mapa":guiaMapaMestre,"m-topo":guiaTopoMestre,
    "j-resumos":guiaResumos,"j-ev":guiaEvidencias,"j-quem":guiaQuem,"j-regras":guiaRegras,"j-fichas":guiaFichas,
    "j-notas":guiaNotas,"j-mural":guiaMural,"j-mapa":guiaMapaJogador,"j-topo":guiaTopoJogador}[id];
  return R?R():[];
}
function passoGuias(){
  return {a:".guiasabas .guialista",ir:tourIr("ajustes",function(){ S.aj="guias"; }),t:"Os guias de cada aba",
    x:"Aqui fica um guia para cada aba. Eles também abrem pelo botão ? ao lado do título."};
}
function guiaInicioMestre(){
  var j=vmin("jogadores");
  return [
    {t:"Bem-vindo à sua mesa",x:"Uma volta rápida pelo Grimório. Use as setas ou os botões. A música se cala no botão ♪.",logo:true},
    {a:".brand",t:"Suas "+vmin("campanhas"),x:"A logo leva às suas "+vmin("campanhas")+", onde você cria outra ou entra com um convite."},
    {a:'#tabs [data-aba="home"]',ir:tourIr("home"),t:Vm("campanha"),x:"A página da "+vmin("campanha")+": apresentação, a próxima "+vmin("sessao")+" e as seções que você escreve."},
    {a:'#tabs [data-aba="sessoes"]',ir:tourIr("sessoes"),t:Vm("sessoes"),x:"Onde cada "+vmin("sessao")+" é preparada e conduzida: "+vmin("cenas")+" num "+vmin("quadro")+", iniciativa e o que liberar para a "+vmin("mesa")+"."},
    {a:'#tabs [data-aba="elenco"]',ir:tourIr("elenco"),t:"Elenco",x:"Personagens, NPCs, locais e "+vmin("evidencias")+", cadastrados uma vez e usados em qualquer "+vmin("sessao")+"."},
    {a:'#tabs [data-aba="biblioteca"]',ir:tourIr("biblioteca"),t:"Biblioteca",x:"Livros em PDF, trilha sonora e imagens."},
    {a:'#tabs [data-aba="mesa"]',ir:tourIr("mesa",function(){ S.msec="resumos"; }),t:Vm("mesa"),x:"Exatamente o que os "+j+" veem. Daqui você publica resumos e libera conteúdo."},
    {a:'#tabs [data-aba="mapa"]',t:Vm("mapa"),x:"Um "+vmin("mapa")+" interativo, ao vivo para a "+vmin("mesa")+": "+vmin("tokens")+", régua, paredes e névoa."},
    {a:".acts",t:"Sempre à mão",x:"No alto ficam a busca (tecla /), a trilha sonora, os dados, o painel de rolagens e as Configurações."},
    passoGuias(),
    {t:"Pronto para jogar",x:"Boa "+vmin("sessao")+"! Quando quiser os detalhes de uma aba, é só abrir o guia dela."}
  ].filter(Boolean);
}
function guiaInicioJogador(){
  var m=vmin("mestre");
  return [
    {t:"Bem-vindo à "+vmin("mesa"),x:"Uma volta rápida pelo Grimório. Use as setas ou os botões. A música se cala no botão ♪.",logo:true},
    {a:".brand",t:"Suas "+vmin("campanhas"),x:"A logo leva às suas "+vmin("campanhas")+"."},
    {a:'[data-msec="resumos"]',ir:irMesa("resumos"),t:"Resumos",x:"O que aconteceu em cada "+vmin("sessao")+", escrito pelo "+m+"."},
    {a:'[data-msec="ev"]',ir:irMesa("ev"),t:Vm("evidencias"),x:"O que o grupo encontrou: documentos, objetos, imagens."},
    {a:'[data-msec="quem"]',ir:irMesa("quem"),t:"Quem é quem",x:"As pessoas e os lugares que vocês já conhecem."},
    {a:'[data-msec="regras"]',ir:irMesa("regras"),t:Vm("referencia"),x:"O resumo das regras da "+vmin("mesa")+", para consultar no meio do jogo."},
    {a:'[data-msec="fichas"]',ir:irMesa("fichas"),t:Vm("fichas"),x:"As fichas dos seus personagens. Clicar num número rola o dado."},
    {a:'[data-msec="notas"]',ir:irMesa("notas"),t:"Minhas anotações",x:"Um caderno só seu: nem o "+m+" lê."},
    {a:'[data-msec="mural"]',ir:irMesa("mural"),t:"Mural",x:"Recados que a "+vmin("mesa")+" toda vê, inclusive o "+m+"."},
    {a:'#tabs [data-aba="mapa"]',t:Vm("mapa"),x:"O "+vmin("mapa")+" que o "+m+" mostrar, com o seu "+vmin("token")+" para mover."},
    {a:".acts",t:"Sempre à mão",x:"No alto ficam a busca (tecla /), os dados, o painel de rolagens e as Configurações."},
    passoGuias(),
    {t:"Pronto para jogar",x:"Boa "+vmin("sessao")+"! Quando quiser os detalhes de uma aba, é só abrir o guia dela."}
  ].filter(Boolean);
}
function guiaCampanha(){
  var ir=tourIr("home"), c=vmin("campanha");
  return [
    {ir:ir,t:"A página da "+c,x:"A apresentação da "+c+" e o que você quer ter sempre à vista. Só você vê esta página."},
    {a:'[data-nl-abre="cp"]',ir:ir,t:"Nome e apresentação",x:"Clique no lápis para editar ali mesmo. Salva sozinho."},
    {a:".proxima",opc:1,ir:ir,t:"Próxima "+vmin("sessao"),x:"A próxima "+vmin("sessao")+" fica em destaque, pronta para abrir."},
    {a:'[aria-labelledby="passosT"]',opc:1,ir:ir,t:"Primeiros passos",x:"O que falta para a "+c+" ficar pronta, com atalhos para cada passo."},
    {a:".seccols .sec-wrap[data-item]",opc:1,ir:ir,t:"Seções",x:"Regras da casa, tom, o que quiser. Cada seção pode ser texto, lista ou cartões."},
    {a:".seccols .sec-wrap[data-item] .alca",opc:1,ir:ir,t:"Mudar a ordem",x:"Arraste pelas três barrinhas."},
    {a:".seccols .sec-wrap[data-item] .edb",opc:1,ir:ir,t:"Editar e remover",x:"O lápis edita a seção ali mesmo. Removeu sem querer? Dá para desfazer."},
    {a:'[data-cp="sec-add"]',ir:ir,t:"Nova seção",x:"Acrescenta uma seção no fim."},
    {a:'[aria-labelledby="idxT"]',opc:1,ir:ir,t:"Índice dos livros",x:"Os capítulos dos seus livros. Clique numa página para abrir o PDF nela."}
  ];
}
function guiaSessoes(){
  var ir=tourIr("sessoes"), s=vmin("sessao"), cs=vmin("cenas"), j=vmin("jogadores"), tr=vmin("territorios");
  var L=[
    {ir:ir,t:Vm("sessoes"),x:"Prepare cada "+s+" e conduza o jogo daqui."},
    {a:"#sesNova",ir:ir,t:"Nova "+s,x:"Cria a próxima "+s+"."},
    {a:".eps",opc:1,ir:ir,t:"A lista",x:"Clique numa "+s+" para abrir."}];
  if(!D?.sessoes?.length){
    L.push({ir:ir,t:"Abra uma "+s,x:"Crie a primeira "+s+" e abra este guia de novo pelo botão ?."});
    return L;
  }
  var k=Math.max(0,D.sessoes.findIndex(function(x){ return x.status!=="encerrada"; }));
  var quadro=function(){ S.view="sessao"; S.sessao=k; S.vmode="canvas"; S.vmodeEscolhido=true; S.rail=true; CV.init=false; render(); };
  var roteiro=function(){ S.view="sessao"; S.sessao=k; S.vmode="roteiro"; S.vmodeEscolhido=true; render(); };
  L.push(
    {a:"#sesEd",ir:quadro,t:"Editar a "+s,x:"Título, número, resumo e data da "+s+"."},
    {a:".cvwrap",ir:quadro,t:"O "+vmin("quadro"),x:"As "+cs+" viram cartões, agrupados em "+tr+" do jeito que você preferir."},
    {a:".terr .card",opc:1,ir:quadro,t:"O cartão da "+vmin("cena"),x:"Clique para abrir, arraste para mudar de lugar e marque a caixinha quando terminar."},
    {a:".terr .tl",opc:1,ir:quadro,t:Vm("territorios"),x:"Arraste pelo nome para mover e use + "+vmin("cena")+" para criar uma dentro dele."},
    {a:".cvwrap .cvtools",ir:quadro,t:"Zoom e "+vmin("territorio")+" novo",x:"Aproximar, afastar, enquadrar tudo e ⬡ para criar um "+vmin("territorio")+"."},
    {a:"#railFloat",ir:quadro,t:"O painel",x:"Preparação, o elenco da "+s+" e as notas, sempre à mão."},
    {a:'#railFloat [data-rb="obrig"]',ir:quadro,t:"Não pode faltar",x:"O que é essencial para a "+s+", para nada ficar para trás."},
    {a:'#railFloat [data-rb="prep"]',ir:quadro,t:"Preparação e eventos fixos",x:"O que ter pronto e o que acontece de qualquer jeito."},
    {a:"#railFloat details.rbox:nth-of-type(4) > summary",opc:1,ir:quadro,t:"O elenco da "+s,x:"Quem aparece nesta "+s+". O ✓ libera para a "+vmin("mesa")+" na hora."},
    {a:"#iniBtn",ir:quadro,t:"Iniciativa",x:"Monte a ordem e passe a vez. Os "+j+" acompanham na tela deles."},
    {a:"#libBtn",ir:quadro,t:"Liberar para a "+vmin("mesa"),x:"Escolha o que os "+j+" passam a ver."},
    {a:"#encBtn",ir:quadro,t:"Encerrar",x:"Fecha a "+s+", leva o que faltou para a próxima e convida a escrever o resumo."},
    {a:'[data-vm="roteiro"]',ir:quadro,t:Vm("quadro")+" ou "+vmin("roteiro"),x:"A mesma "+s+" em lista."},
    {a:".roteiro",ir:roteiro,t:"O "+vmin("roteiro"),x:"Cada "+vmin("cena")+" abre e fecha no lugar."},
    {a:".roteiro details.scn",opc:1,ir:roteiro,t:"Os blocos da "+vmin("cena"),x:"Texto para ler em voz alta, quem está lá, testes, segredos, trilha, imagens e mais. Escolha o tipo e use + bloco."},
    {ir:roteiro,t:"Durante o jogo",x:"Peça testes aos "+j+", toque a trilha com um clique e use as setas para passar de "+vmin("cena")+"."});
  return L;
}
function guiaElenco(){
  var ir=irElenco, j=vmin("jogadores");
  return [
    {ir:ir("personagens"),t:"Elenco",x:"Cadastre uma vez e use em qualquer "+vmin("sessao")+"."},
    {a:"#view .mesanav",ir:ir("personagens"),t:"As quatro listas",x:"Troque de lista por aqui."},
    {a:"#elNovo",ir:ir("personagens"),t:"Criar",x:"Cria um item na lista aberta."},
    {a:".grid.pcs .pc",opc:1,ir:ir("personagens"),t:"Personagens",x:"Retrato, conceito, quem joga e notas."},
    {a:".cadgrid .cad",opc:1,ir:ir("npcs"),t:"NPCs, locais e "+vmin("evidencias"),x:"Clique no cartão para ver de perto. O lápis edita."},
    {a:".cadgrid [data-ellib]",opc:1,ir:ir("npcs"),t:"Liberar",x:"Mostra o item aos "+j+". Outro clique esconde."},
    {ir:ir("npcs"),t:"O que a "+vmin("mesa")+" sabe",x:"No NPC, \"O que a mesa pode saber\" vai para os "+j+" quando você libera; \"Só para você\" fica só com você."},
    {ir:ir("npcs"),t:"Usar nas "+vmin("sessoes"),x:"Puxe do Elenco quem vai aparecer em cada "+vmin("sessao")+"."}
  ];
}
function guiaBiblioteca(){
  var ir=irBiblioteca, j=vmin("jogadores");
  return [
    {ir:ir("livros"),t:"Biblioteca",x:"Livros, trilha e imagens da "+vmin("campanha")+". Envie uma vez e abra de qualquer aparelho."},
    {a:'[data-bib="livros"]',ir:ir("livros"),t:"Livros",x:"Os PDFs de regras e aventuras, com busca."},
    {a:"#bbUp",ir:ir("livros"),t:"Enviar",x:"Escolha um ou vários arquivos."},
    {a:"#bbList",ir:ir("livros"),t:"Cada livro",x:"O chip Veem / Não veem decide se os "+j+" podem abrir o livro."},
    {a:"#view details > summary",opc:1,ir:ir("livros"),t:"Avançado",x:"Opções extras para livros muito grandes."},
    {a:'[data-bib="trilha"]',ir:ir("trilha"),t:Vm("trilha"),x:"Músicas e ambientes, organizados em categorias."},
    {a:"#bbList",ir:ir("trilha"),t:"Faixas e categorias",x:"Toque, mude de categoria ou remova cada faixa."},
    {a:'[data-bib="imagens"]',ir:ir("imagens"),t:"Imagens",x:"Os "+j+" só veem as que você liberar."},
    {ir:ir("imagens"),t:"Remover daqui não tem volta",x:"Arquivo removido não volta, por isso o Grimório pergunta antes."}
  ];
}
function guiaMesaMestre(){
  var j=vmin("jogadores");
  return [
    {ir:irMesa("resumos"),t:Vm("mesa"),x:"Exatamente o que os "+j+" veem. Daqui você publica os resumos."},
    {a:".gmstrip",ir:irMesa("resumos"),t:"Visão do "+vmin("mestre"),x:"Liberar conteúdo escolhe o que aparece para eles."},
    {a:"#view .mesanav",ir:irMesa("resumos"),t:"As seções",x:"Para os "+j+", cada seção é uma aba."},
    {a:"#mAddRes",ir:irMesa("resumos"),t:"Resumos",x:"Conte aos "+j+" o que aconteceu em cada "+vmin("sessao")+"."},
    {a:'#view [data-msec="ev"]',ir:irMesa("ev"),t:Vm("evidencias"),x:"As "+vmin("evidencias")+" que você liberou."},
    {a:'#view [data-msec="quem"]',ir:irMesa("quem"),t:"Quem é quem",x:"NPCs e locais liberados."},
    {a:'#view [data-msec="regras"]',ir:irMesa("regras"),t:Vm("referencia"),x:"O resumo das regras, para consulta rápida."},
    {a:"#fxModelo",ir:irMesa("fichas"),t:Vm("fichas")+" e modelo",x:"Você vê e edita as "+vmin("fichas")+" de todos. O modelo define os campos das novas."},
    {a:"#fxPdf",ir:irMesa("fichas"),t:"Importar de PDF",x:"Traz uma ficha pronta de um PDF. Funciona melhor com ficha preenchível."},
    {a:"#fxList",ir:irMesa("fichas"),t:"A ficha aberta",x:"Clique num número para rolar. O lápis de cada parte edita, e dali você põe o personagem num "+vmin("mapa")+"."},
    {a:"#mNotas",ir:irMesa("notas"),t:"Minhas anotações",x:"Um caderno só seu."},
    {a:"#mPost",ir:irMesa("mural"),t:"Mural",x:"Recados para a "+vmin("mesa")+" toda."}
  ];
}
function guiaMapaMestre(){
  var ir=tourIr("mapa"), mp=vmin("mapa"), j=vmin("jogadores"), tk=vmin("token");
  if(!MP.lista.length)return [
    {a:"#mpNovo",ir:ir,t:"O primeiro "+mp,x:"Comece por um molde pronto, uma grade em branco ou uma imagem."},
    {ir:ir,t:"O que dá para fazer",x:"Depois de criar o primeiro, abra este guia de novo pelo botão ?."}];
  var painel=tourIr("mapa",function(){ MP.painel=true; });
  return [
    {ir:ir,t:Vm("mapa"),x:"Um tabuleiro ao vivo. Prepare quantos "+vmin("mapas")+" quiser e mostre um de cada vez."},
    {a:"#mpAtiva",ir:ir,t:"Mostrar aos "+j,x:"O chip ao lado do nome diz se eles estão vendo."},
    {a:"#mpToken",ir:ir,t:"Novo "+tk,x:"Avulso, de uma ficha ou de um NPC do elenco. Clique duas vezes num "+tk+" para editar."},
    {a:"#mpEd",ir:ir,t:"Ajustes do "+mp,x:"Imagem, grade, medidas e quem move os "+vmin("tokens")+"."},
    {a:"#mpPainel",ir:painel,t:"O painel",x:"Tudo o que está no "+mp+", em listas."},
    {a:'[data-mpf="selecionar"]',ir:ir,t:"Selecionar",x:"Arraste para pegar vários itens. As ações aparecem no painel."},
    {a:'[data-mpf="ping"]',ir:ir,t:"Apontar",x:"Clique num ponto para todos verem onde você quer chamar atenção."},
    {a:"#mpRegua",ir:ir,t:"Régua",x:"Meça em linha reta ou pelo caminho."},
    {a:"#mpArea",ir:ir,t:"Áreas",x:"Cone, círculo, linha ou explosão."},
    {a:"#mpDesBtn",ir:ir,t:"Desenhar",x:"Formas e desenho livre. O estilo fica no painel."},
    {a:'[data-mpf="parede"]',ir:ir,t:"Paredes e portas",x:"Um clique por ponto, Enter termina. As portas abrem e fecham pelo painel."},
    {a:'[data-mpf="fog"]',ir:ir,t:"Névoa",x:"Desenhe áreas para revelar ou cobrir. O tipo de névoa se escolhe no painel."},
    {a:'[data-mpf="pincel"]',ir:ir,t:"Pincel de névoa",x:"Pinte para revelar ou cobrir."},
    {a:"#mpDesfaz",ir:ir,t:"Desfazer",x:"Ctrl+Z desfaz a sua última ação."},
    {a:"#mpMais",ir:ir,t:"Mais",x:"Histórico, "+vmin("turno")+", atalhos e outras opções."},
    {a:"#mpAtalhos",ir:ir,t:"Atalhos",x:"A tecla ? mostra todos."},
    {a:"#iniBtn",opc:1,ir:ir,t:"Iniciativa no "+mp,x:"A iniciativa também abre aqui, com quem está no "+mp+"."},
    {a:"#mpCena",opc:1,ir:ir,t:Vm("mapa")+" e "+vmin("cena"),x:"O botão leva à "+vmin("cena")+" ligada a este "+mp+"."}
  ];
}
function guiaTopoMestre(){
  var ir=tourIr("home");
  return [
    {ir:ir,a:"#btnBusca",t:"Buscar",x:"Procura na "+vmin("campanha")+" e nos livros. Abre com / ou Ctrl+K."},
    {ir:ir,a:"#btnBusca",t:"Perguntar à IA",x:"Quando disponível, a IA responde com base nos seus livros e cita a página."},
    {ir:ir,a:"#btnTrilha",t:Vm("trilha"),x:"Toca a trilha sonora da "+vmin("sessao")+"."},
    {ir:ir,a:"#btnDados",t:"Dados",x:"Clique num dado ou escreva a rolagem, como 2d6+3. Pedir teste manda um pedido aos "+vmin("jogadores")+"."},
    {ir:ir,a:"#btnRol",t:"Rolagens da "+vmin("mesa"),x:"As rolagens de todos e os pedidos de teste."},
    {ir:ir,a:"#btnAjustes",t:"Configurações",x:"A "+vmin("campanha")+", convites, aparência, guias e a sua conta."},
    {ir:ir,a:"#btnAjustes",t:"Suporte",x:"Algum problema? Fale com a gente em Configurações › Suporte."}
  ];
}
function guiaResumos(){
  var m=vmin("mestre"), ir=irMesa("resumos");
  return [
    {a:'[data-msec="resumos"]',ir:ir,t:"Resumos",x:"O que aconteceu em cada "+vmin("sessao")+"."},
    {a:".reslist",opc:1,ir:ir,t:"Abrir um resumo",x:"Clique no título para abrir."},
    {a:"#mIni",opc:1,ir:ir,t:"Iniciativa",x:"No combate, a ordem aparece no topo."},
    {ir:ir,t:"Revelações",x:"Quando o "+m+" revela algo novo, uma carta vira na sua tela."}
  ];
}
function guiaEvidencias(){
  var ir=irMesa("ev");
  return [
    {a:'[data-msec="ev"]',ir:ir,t:Vm("evidencias"),x:"Tudo o que o grupo encontrou."},
    {a:".evgrid",opc:1,ir:ir,t:"Ver de perto",x:"Clique na imagem para ver em tela cheia."},
    {a:"#btnBusca",ir:ir,t:"Procurar",x:"A busca (tecla /) também acha as "+vmin("evidencias")+"."}
  ];
}
function guiaQuem(){
  var ir=irMesa("quem");
  return [
    {a:'[data-msec="quem"]',ir:ir,t:"Quem é quem",x:"As pessoas e os lugares que vocês já conhecem."},
    {a:".qgrid",opc:1,ir:ir,t:"Pessoas",x:"O que se sabe de cada um."},
    {a:".mloc",opc:1,ir:ir,t:"Lugares",x:"Clique na imagem de um lugar para ver em tela cheia."}
  ];
}
function guiaRegras(){
  var ir=irMesa("regras");
  return [
    {a:'[data-msec="regras"]',ir:ir,t:Vm("referencia"),x:"O resumo das regras, para consultar durante o jogo."},
    {a:".reggrid",opc:1,ir:ir,t:"Por assunto",x:"Regras organizadas por assunto."},
    {a:"#btnBusca",ir:ir,t:"Achar no livro",x:"A busca (tecla /) também procura nos livros liberados."}
  ];
}
function guiaFichas(){
  var ir=irMesa("fichas");
  return [
    {a:'[data-msec="fichas"]',ir:ir,t:Vm("fichas"),x:"As fichas dos seus personagens. Só você e o "+vmin("mestre")+" veem."},
    {a:"#fxNova",ir:ir,t:"Nova ficha",x:"Cria uma ficha nova. Dá para ter mais de uma."},
    {a:"#fxPdf",ir:ir,t:"Importar de PDF",x:"Traz uma ficha pronta de um PDF. Funciona melhor com ficha preenchível."},
    {a:"#fxList",ir:ir,t:"Usar a ficha",x:"Clique num número para rolar. O lápis de cada parte edita, e dali você põe o seu "+vmin("token")+" no "+vmin("mapa")+"."},
    {ir:ir,t:"Os campos",x:"Textos, números, barras e caixas de marcar, organizados em seções."}
  ];
}
function guiaNotas(){
  var ir=irMesa("notas");
  return [
    {a:'[data-msec="notas"]',ir:ir,t:"Minhas anotações",x:"Um caderno só seu: nem o "+vmin("mestre")+" lê."},
    {a:"#mNotas",ir:ir,t:"Escrever",x:"Teorias, nomes, pistas soltas."},
    {a:"#mNotaSave",ir:ir,t:"Salvar",x:"Guarda as suas anotações."}
  ];
}
function guiaMural(){
  var ir=irMesa("mural");
  return [
    {a:'[data-msec="mural"]',ir:ir,t:"Mural",x:"Recados para a "+vmin("mesa")+" toda, inclusive o "+vmin("mestre")+"."},
    {a:"#mPost",ir:ir,t:"Escrever",x:"Escreva e publique."},
    {a:"#mural",ir:ir,t:"Os recados",x:"Você pode apagar os seus recados."}
  ];
}
function guiaMapaJogador(){
  var ir=tourIr("mapa"), mp=vmin("mapa"), m=vmin("mestre");
  if(!MP.lista.some(function(x){ return x.ativo; }))return [
    {a:'#tabs [data-aba="mapa"]',ir:ir,t:Vm("mapa"),x:"O "+m+" ainda não mostrou nenhum "+mp+"."}];
  return [
    {a:'#tabs [data-aba="mapa"]',ir:ir,t:Vm("mapa"),x:"O "+mp+" que o "+m+" mostrar, ao vivo."},
    {ir:ir,t:"Mover o seu "+vmin("token"),x:"Arraste o seu "+vmin("token")+". A roda do mouse dá zoom."},
    {a:"#mpPainelBtn",ir:ir,t:"O painel",x:"Os "+vmin("tokens")+" à vista. Clique num para centralizar."},
    {a:'[data-mpf="ping"]',ir:ir,t:"Apontar",x:"Clique num ponto para a "+vmin("mesa")+" toda ver onde você quer chamar atenção."},
    {a:"#mpRegua",ir:ir,t:"Régua",x:"Meça em linha reta ou pelo caminho."},
    {a:"#mpArea",ir:ir,t:"Áreas",x:"Cone, círculo, linha ou explosão."},
    {a:"#mpDesfaz",ir:ir,t:"Desfazer",x:"Ctrl+Z desfaz o seu último movimento."},
    {a:"#mpMais",ir:ir,t:"Mais",x:"Histórico, atalhos e outras opções."}
  ];
}
function guiaTopoJogador(){
  var ir=irMesa("resumos");
  var m=vmin("mestre");
  return [
    {ir:ir,a:"#btnBusca",t:"Buscar",x:"Procura em tudo o que foi liberado. Abre com / ou Ctrl+K."},
    {ir:ir,a:"#btnDados",t:"Dados",x:"Clique num dado ou escreva a rolagem, como 2d6+3."},
    {ir:ir,a:"#btnRol",t:"Rolagens da "+vmin("mesa"),x:"As rolagens e os pedidos de teste."},
    {ir:ir,t:"Pedidos de teste",x:"Quando o "+m+" pedir um teste, é só clicar em Rolar."},
    {ir:ir,a:"#btnAjustes",t:"Configurações",x:"Tema, sons, guias e a sua conta."},
    {ir:ir,a:"#btnAjustes",t:"Suporte",x:"Algum problema? Fale com a gente em Configurações › Suporte."}
  ];
}

/* ---------- O CARTAO ---------- */
function abrirGuia(id,fim){
  fecharTour(true);
  if(!CID)return;
  mpCarregaLista().then(function(){ iniciaTour(id,fim); },function(){ MP.lista=[]; iniciaTour(id,fim); });
}
function iniciaTour(id,fim){
  fecharTour(true);
  $$("#layer .ov").forEach(function(o){ if(o.close)o.close(); });
  var passos=passosGuia(id), nome=guiaInfo(id).nome, i=0;
  if(!passos.length)return;
  var volta={}; GUIA_VOLTA.forEach(function(k){ volta[k]=S[k]; });
  var d=el("div",{"class":"tour",role:"dialog","aria-modal":"true","aria-labelledby":"tourTit","aria-describedby":"tourTx"});
  d.innerHTML=htmlDe("t-tour",{logo:logoCss(""),nome:nome});
  document.body.appendChild(d);
  var foco=$(".tourfoco",d), card=$(".tourcard",d), vez=0, bm=$('[data-t="musica"]',card);
  TOUR={el:d,id:id,fim:fim,volta:volta};
  function pintaMusica(){ var on=musicaQuer(); bm.hidden=!somLigado(); bm.classList.toggle("on",on); bm.setAttribute("aria-pressed",String(on)); }
  pintaMusica(); musicaToca();
  function alvo(){ var s=passos[i], e=s.a?$(s.a):null;
    if(!e)return null;
    var r=e.getBoundingClientRect(); return (r.width||r.height)?e:null; }
  function posiciona(){
    if(!TOUR||TOUR.el!==d)return;
    var e=alvo();
    if(!e){ d.classList.add("centro"); return; }
    d.classList.remove("centro");
    var r=e.getBoundingClientRect(), W=window.innerWidth, H=window.innerHeight, m=6;
    var fx=Math.max(4,r.left-m), fy=Math.max(4,r.top-m), fw=Math.min(W-fx-4,r.width+2*m), fh=Math.min(H-fy-4,r.height+2*m);
    foco.style.left=fx+"px"; foco.style.top=fy+"px"; foco.style.width=fw+"px"; foco.style.height=fh+"px";
    var cw=card.offsetWidth, ch=card.offsetHeight, g=14, top;
    if(fy+fh+g+ch<=H-8)top=fy+fh+g; else if(fy-g-ch>=8)top=fy-g-ch; else top=Math.max(8,H-ch-8);
    card.style.left=Math.min(Math.max(8,fx+fw/2-cw/2),W-cw-8)+"px"; card.style.top=top+"px";
  }
  function mostra(){
    var s=passos[i], minha=++vez;
    if(s.ir){ try{ s.ir(); }catch(error_){ /* ignorado */ } }
    $(".tourn",card).textContent=nome+" · "+(i+1)+" de "+passos.length;
    $(".tourtit",card).textContent=s.t; $("#tourTx",card).textContent=s.x;
    card.classList.toggle("comlogo",!!s.logo);
    $(".tourdots",card).innerHTML=htmlDe("t-tour-pontos",{total:passos.length,atual:i});
    $('[data-t="volta"]',card).disabled=(i===0);
    $('[data-t="vai"]',card).textContent=(i===passos.length-1)?"Concluir":"Próximo ›";
    card.classList.remove("entra"); card.getBoundingClientRect(); card.classList.add("entra");
    d.dataset.falta="…";
    setTimeout(function(){
      if(minha!==vez)return;
      var e=alvo();
      if(e&&!quadroMostra(e)){ var r=e.getBoundingClientRect();
        if(r.top<60||r.bottom>window.innerHeight-20)e.scrollIntoView({block:"center"}); }
      posiciona();
      d.dataset.falta=(s.a&&!e&&!s.opc)?s.a:"";
    },s.ir?420:40);
    som("abre");
    focar($('[data-t="vai"]',card));
  }
  function anda(n){ if(n<0&&i>0){ i--; mostra(); } else if(n>0){ if(i<passos.length-1){ i++; mostra(); } else fecharTour(); } }
  $$("[data-t]",card).forEach(function(b){ b.onclick=function(){ var t=b.dataset.t;
    if(t==="pula")fecharTour();
    else if(t==="musica"){ musicaGrava(!musicaQuer()); pintaMusica(); }
    else anda(t==="vai"?1:-1); }; });
  TOUR.k=function(e){
    if(e.key==="Tab"){ var fs=focaveis(card), k=fs.indexOf(document.activeElement);
      if(e.shiftKey&&k<=0){ e.preventDefault(); focar(fs.at(-1)); }
      else if(!e.shiftKey&&k===fs.length-1){ e.preventDefault(); focar(fs[0]); }
      return; }
    if(e.key==="Enter"||e.key===" ")return;
    e.stopPropagation();
    if(e.key==="Escape"){ e.preventDefault(); fecharTour(); }
    else if(e.key==="ArrowRight"){ e.preventDefault(); anda(1); }
    else if(e.key==="ArrowLeft"){ e.preventDefault(); anda(-1); } };
  TOUR.rz=function(){ posiciona(); };
  document.addEventListener("keydown",TOUR.k,true);
  window.addEventListener("resize",TOUR.rz); window.addEventListener("scroll",TOUR.rz,true);
  mostra();
}
function fecharTour(silencio){
  if(!TOUR)return;
  var t=TOUR; TOUR=null;
  marcaTourVisto("guia-"+t.id);
  musicaPara();
  document.removeEventListener("keydown",t.k,true);
  window.removeEventListener("resize",t.rz); window.removeEventListener("scroll",t.rz,true);
  t.el.remove();
  if(silencio)return;
  GUIA_VOLTA.forEach(function(k){ S[k]=t.volta[k]; });
  GUIA_PAUSA=true;
  try{ render(); } finally { GUIA_PAUSA=false; }
  if(t.fim)t.fim();
}
document.addEventListener("click",function(e){
  var b=e.target.closest?.("[data-guia]"); if(!b||TOUR)return;
  e.preventDefault(); abrirGuia(b.dataset.guia);
});
