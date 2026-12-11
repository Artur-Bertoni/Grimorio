# Grimório

Painel de mesa de RPG, agnóstico de sistema. O app serve várias campanhas e
vários mestres. Spring Boot 4.2 / Java 25 no backend (`api/`), HTML + JS puro no front
(`web/site/`, servido por Caddy), PostgreSQL em produção e H2 em arquivo no local, esquema pelo Liquibase, deploy no
Railway em três serviços declarados em `.railway/railway.ts` (ver "Deploy").

O `README.md` apresenta o projeto e como subi-lo. Este arquivo é para quem mexe no
código: é o que não dá para descobrir lendo os arquivos, e principalmente o que já
quebrou em produção.

## Decisões do dono que não se refazem

- Os efeitos de cada tema ficam, inclusive nos blocos de leitura. Otimizar só o que não muda o desenho.
- O nome das faixas da trilha sonora não muda (o guia e a mesa citam o caminho).
- Mudança de comportamento (o que a tela faz, não só como fica) se pergunta ao dono antes.
- Dourado é do botão primário; nada mais usa o dourado como fundo.
- O `unsafe-eval` da CSP fica (o petite-vue precisa dele).
- Pastas e arquivos têm nome em inglês; identificadores, textos e rotas continuam em português.
  Endereços públicos (`/sobre`, `/privacidade`, `/termos`, `/guias/…`, `/apoie`), o cookie
  `GRIMORIO_LEMBRAR` e as chaves `grim_*` do `localStorage` não mudam de nome.

## Interface pronta

Mexeu em HTML, CSS ou JS da interface? Antes de dar por pronto: olhe em 390px, 1366px e numa tela
larga; confira o estado vazio e o carregando; ande só com o teclado (foco visível, Esc, Tab preso nas
janelas); e confira o toque (área de 40px, nada que dependa de passar o mouse). As regras estão em
"Escalas, controles e camadas" abaixo.

## Rodar

```bash
cd api
mvn -DskipTests package     # gera api/target/grimorio.jar
mvn spring-boot:run         # a api em http://localhost:8080 (só /api e /midia)
cd .. && docker compose -f config/docker-compose.yaml up web   # o site em http://localhost:8000, com web/site montado (F5 basta)
```

A api sozinha não serve tela nenhuma: quem serve o front, a página de login, `/privacidade`,
`/termos` e a 404 é o Caddy (`web/config/Caddyfile`), que repassa `/api` e `/midia` para ela. Sem
`DATABASE_URL` ela cai para H2 em arquivo dentro de `api/dados`. Nenhuma conta é
criada no boot: abra o site e clique em **Criar uma conta**, e a primeira vira a
administradora do sistema.

Não existe suíte JUnit. O que existe (teste de API contra o jar de verdade e teste de tela) é descrito em "Como testar".

## Mapa do código

```
.claude/CLAUDE.md     este arquivo
.github/workflows/tests.yml   o CI
.railway/railway.ts   os serviços do Railway (WEB, API, Postgres), o volume, o bucket e as variáveis
api/                  serviço "API": pom.xml, Dockerfile, src/
web/                  serviço "WEB": Dockerfile, config/Caddyfile (proxy, cabeçalhos, redirects, 404), site/
config/docker-compose.yaml   o web (e um Postgres opcional) para rodar na máquina
scripts/api-test/     teste de API (test.mjs)
scripts/ui-test/      teste de tela: stub, roteiro, capturas e gerador de ícones
scripts/tools/        pix.mjs (gera o Pix copia e cola; o teste de API usa o CRC dele)

Na raiz ficam só README.md, LICENSE, .gitignore e .editorconfig. Dockerfile, .dockerignore e pom.xml
ficam na raiz de api/ e web/ porque o Railway constrói cada serviço a partir dali.

api/src/main/java/br/com/grimorio/
  GrimorioApplication.java
  config/     BancoConfig, Inicializacao, CofreConfig (bucket ou pasta), AppProps
  security/   SecurityConfig, AdminAutorizacao, MidiaAutorizacao, ContaDoPedido, FreioDeLogin, Freio
  model/      Usuario, Campanha, Membro, Convite, Documento, Anotacao,
              MuralPost, Midia, Config, Papel, Rolagem, Ficha, Chamado, Guia, Mapa*
  repo/       um repositório Spring Data por entidade
  service/    CampanhaService, DocumentoService (e UltimaSessao), IndiceService, PacoteService,
              ModeloService, UsuarioService, ConfigService, IaService, RolagemService,
              SuporteService, TextosService, GuiaService, MetricaService, CanalSse e CampanhaEventos
  service/map/    o mapa. MapaService é a porta e onde se confere quem pede (mestre ou jogador);
              o resto mora ao lado: MapaBase (a trava de cada mapa, permissões, JSON de saída),
              MapaAvisos (o que sai pelo SSE e para quem), MapaEventos, MapaMovimento, MapaDesfazer,
              MapaIniciativa, MapaVida (token e ficha), MapaRegras, MapaMedida, MapaParedes,
              MapaNevoa, MapaVisao, MapaTiles e MapaPacote. Operação nova no mapa usa MapaBase.travado.
              MapaFichas é o lado da ficha: listar, pôr num mapa, ligar e desligar os tokens dela
              (rotas em /api/c/{cid}/fichas/{id}/tokens).
  service/media/  MidiaService cataloga; gravar, ler e apagar o original é de ArmazenamentoMidia,
              pelo Cofre (CofreS3 no bucket, CofrePasta na máquina); ler o PDF para a busca é
              de IndexadorPdf, e as versões reduzidas de imagem são de Miniaturas.
  web/        um controller por área, todos sob /api; MidiaArquivoController serve /midia
api/src/main/resources/application.yml
api/src/main/resources/db/changelog/   changelog.yaml (a lista, em ordem) e sql/ (as migrações do Liquibase)

web/site/     organizado por tipo de arquivo
  pages/       toda página:
               app.html, a casca do app (marcação fixa e a lista ordenada de css/ e js/);
               as telas do app (campaign, sessions, session, cast, library, table, map, settings, admin);
               as públicas (home, about, legal, login, guides, guide, 404), montadas pelo Caddy
  components/  templates dos componentes do app (windows, form, search, sheets, moments, brand,
               state…) e os pedaços do site público (site-header, site-footer, site-guide-list)
  css/         folhas do app, na ordem da cascata: tokens.css (escalas) primeiro, controls.css
               (botão, aba, campo, chip, aviso) antes de skin.css, e de skin.css em diante o tema;
               site.css é a folha das páginas públicas
  js/          o JS do app (core, components, layers, inline-edit, theme, tour, music, scene,
               page-*, settings, routes, render…; start.js dá a partida) e o das páginas públicas
               (site-*.js: a CSP não aceita script inline)
  images/      toda imagem: favicon e ícones (icon-*, gerados por scripts/ui-test/icons.mjs),
               preview.png (a prévia do link), logo-* e pix-qr.png
  meta/        manifest.webmanifest, robots.txt e sitemap.xml (os dois últimos são templates do Caddy)
  vendor/      pdf.js (módulos .mjs), petite-vue e as fontes, para não depender de CDN
```

Os endereços públicos não são os caminhos dos arquivos: o Caddy reescreve `/` (o app com o cookie de
lembrar, `pages/home.html` sem ele), `/inicio`, `/sobre`, `/privacidade`, `/termos`, `/login`, `/guias/`,
`/guias/{nome}`, `/favicon.ico`, `/robots.txt`, `/sitemap.xml` e `/manifest.webmanifest` para os
arquivos. `/login.html` e o antigo `/pages/login.html` redirecionam para `/login`, e o antigo `/icons/…`
para `/images/…`. `components/site-*` dá 404 pelo endereço. Os templates do Caddy
(`templates`) valem só nas páginas públicas que a lista `@modelos` cita: as telas do app usam `{{ }}` do
petite-vue. O stub do teste de tela serve os arquivos crus e só conhece `/` e `/login`.

Os nomes curtos abaixo (`js/core.js`, `css/tokens.css`, `pages/…`) são relativos a `web/site/`.

O front é JS de navegador sem build: `var`, `function`, sem módulos. Não introduza
bundler, framework nem TypeScript sem combinar: a imagem do web é o Caddy com os arquivos
copiados, sem passo de build de front.
Três regras seguram a divisão em arquivos:

- **A ordem das tags em `pages/app.html` é a ordem de execução.** Todo arquivo é script
  clássico (a única exceção é o pdf.js, que só existe como módulo ES e só desce quando alguém abre
  um PDF: peça com `await carregaPdfjs()`, em `js/pdf.js`, que devolve o módulo com o worker
  apontado; não volte a importá-lo no `pages/app.html`) com `"use strict"` no topo, e os nomes de topo de todos eles dividem o mesmo
  escopo global. Código que *roda ao carregar* só pode usar o que arquivos anteriores
  declararam; dentro de funções, qualquer nome serve. `start.js` é o último e dá a partida.
- **Nome de topo novo não pode repetir nome do navegador** (`name`, `status`, `open`,
  `print`…): virou global, e colidir quebra em silêncio.
- **A ordem dos `<link>` de CSS é a cascata.** `skin.css`, `styles.css`, `immersion.css`
  e `moments.css` vêm depois das folhas de layout de propósito, e `motion.css`
  (quem pediu menos movimento) é sempre a última.

### Templates: o HTML mora em arquivo .html, não no JS

Nenhum JS monta marcação em string. A marcação fica em `<template id="t-…">` dentro de
`pages/*.html` e `components/*.html`; o JS só junta os dados e liga os eventos.
`components.js` lê todos esses arquivos uma vez antes da partida (lista `TEMPLATES`:
**arquivo novo de template entra nela**) e `htmlDe("t-x", dados)` devolve o HTML pronto,
preenchido pelo petite-vue (`vendor/petite-vue.js`, 6 KB, sem build). É só motor de
template: ninguém usa reatividade nem `@click`. O fluxo de sempre continua: `viewX()`
devolve string, `render()` põe no lugar e `hydrateX(v)` liga os eventos por id e `data-*`.

- `{{ }}` escapa sozinho. `v-html` só para encaixar **outro template já preenchido** (a
  logo, o corpo de uma janela), nunca texto vindo de pessoa.
- `<span data-solta v-html="…">` encaixa sem deixar o `<span>`: `htmlDe` tira o envoltório.
  Também serve com `v-if`/`v-for` para repetir ou condicionar texto solto sem elemento.
- **`v-attr:nome` para `value`, `checked`, `selected`, `placeholder`, `title` opcional.**
  O `:nome` do petite-vue escreve na *propriedade* quando ela existe: propriedade não vai
  para o `innerHTML` (o campo chegaria vazio) e `null` vira o texto `"null"`. `v-attr`
  grava o atributo; `null`/`false` tiram. Conteúdo de `<textarea>` vai como `{{ }}`.
- Dentro de `<svg>`, nada de `<template v-for>`: o parser cria um elemento SVG chamado
  template. Ponha o `v-for` no próprio elemento.
- O template enxerga as funções globais (`V`, `Vm`, `vmin`, `IMG`, `mb`, `catColor`…).
  `vmin(k)` é o rótulo do vocabulário em minúscula. Conta, comparação de identidade com
  objeto do guia e regra de negócio ficam no JS: o petite-vue embrulha os dados em proxy.
- Recuo com quebra de linha some do HTML final (`limpaAncoras`); espaço na mesma linha
  (`</b> <span>`) fica. Entre botões inline, quebre a linha para não criar vão.
- Para criar só a casca de um elemento (toast, janela), use `el()`.

### Escalas, controles e camadas

- **Valor solto não entra em regra nova.** Letra é `--fs-1`…`--fs-7` (12px é o piso), espaço é
  `--s-1`…`--s-8` (base de 4px), canto é `--r-xs`/`--rb`/`--rc`/`--r-pill`, sombra é `--e1`
  (cartão) / `--e2` (menu, painel, aviso) / `--e3` (janela), camada é `--z-*` e tempo é
  `--dur-1/2/3` com `--ease`. Tudo em `css/tokens.css` (as sombras em `skin.css`, porque dependem
  de `--sh`). Efeito longo de momento ou de tema fica fora da escala de propósito. Ponto de quebra
  só 360, 600, 900 e 1280, sempre `max-width` (o JS usa `innerWidth<=900`); a escala está comentada
  em `tokens.css`. Entrelinha é `--lh-*`, espaçamento de letra `--tr-*` e peso `--fw-*`.
- **Botão, aba, campo, chip e aviso moram só em `controls.css`.** Quatro variantes (`.btn`,
  `.btn.sec`, `.btn.dang`, `.btn.fant`) em três alturas (40, 32, 24px); o pequeno ganha área de
  toque invisível. Não crie outra classe de botão: use uma variante e um tamanho (`.btn.m`).
- **Campo tem uma altura só (32px, letra de 14px)** em janela, Configurações e ficha. **Liga/desliga é
  interruptor** (`<label class="sw"><input type="checkbox" role="switch">`); caixa de marcar fica para
  escolher vários itens de uma lista. Os dois têm o desenho do site (nunca o do navegador) e, ligados,
  clareiam em `--fg2`, sem dourado. Página de Configurações com várias partes tem um primário no máximo:
  o "salvar" de cada parte é `.btn.sec.m`.
- **O primário é preenchido** (`.btn`: fundo dourado, texto `--sobre-gold`) e há no máximo um por
  região. Alternância ligada (`.ibtn.on`, `aria-pressed`) usa fundo `--bg4`, nunca dourado, para
  não competir com o primário. Ação destrutiva numa barra é `.tbtn.d.encerra` (texto, sem borda).
  Brilho de destaque é `--brilho`; borda de bloco é `--borda-bloco` (3:1 contra o fundo).
- **Cor escolhida pelo mestre nunca é cor de texto** (território, categoria de trilha): passa como
  `--cor` para a borda e para um ponto; o texto fica em `--fg`.
- **Camada fixa no celular respeita `--barra-h`**: nada fixo ocupa a área da barra de abas (o
  teste confere).
- **Caixa alta só em rótulo curto**: eyebrow, chip, rótulo de campo. Botão, aba, aviso e título
  de seção em caixa normal, e o texto do botão começa com maiúscula no próprio HTML.
- **Contraste é testado.** O teste de tela calcula 4,5:1 de `fg/fg2/fg3/gold` sobre `bg…bg4`,
  3:1 de `--campo-borda` e o texto sobre `--blood` e `--gold` nos 11 temas, e falha com `rgba(`
  ou hex fora de definição de token. Tema novo precisa de `sobre-blood` e `campo-borda`.
- **Tudo que abre por cima passa por `js/layers.js`.** `overlay()` já é um diálogo (role,
  aria-modal, foco preso, fundo `inert`, foco devolvido a quem abriu). Menu solto é
  `menuSolto(ancora, html, escolheu)`; o que não tem volta usa `confirmar(texto, {titulo, sim})`,
  que devolve Promise (nunca `confirm()`/`prompt()` do navegador); o resto usa `comDesfazer`.
  **Ação demorada** (enviar PDF, faixa ou imagem pela Biblioteca, reescanear, reler capítulos, importar ou exportar
  pacote, criar campanha de modelo ou pacote, enviar modelos, importar ficha de PDF) passa por
  `tarefaLonga(titulo, texto)` (`js/upload.js`): janela com a barra (`<progress>`), sem X, Esc nem Voltar, e o
  navegador pergunta antes de fechar a aba até terminar. `h.passo(texto, fração)` (fração `null` é barra sem
  medida), `h.envio(texto)` é o `onProg` do `upload()` e passa a "processando" ao chegar a 100%, e
  `h.fim(msg, tipo, erros, depois)` mostra o resultado com Ok (`depois` roda ao fechar). Download grande usa
  `baixarComProgresso(url, nome, h)`; o zip do pacote não tem tamanho, então o servidor manda `X-Tamanho-Estimado`.
  Aviso é `toast(msg, "ok"|"erro"|"aviso")` (sem tipo, ele adivinha pelo começo da frase) e fica
  numa pilha que pausa com o mouse. Atalho de teclado é `atalho({tecla, ctrl, quando, faz})`:
  ele já respeita campo de texto, janela aberta, tour e a preferência `grim_atalhos`. Tecla de
  navegação dentro de janela confere `teclaDaCamada(e, ov)`.
- **Cada tela tem endereço** (`js/routes.js`, hash: `#/c/{id}/elenco/npcs`). `render()` grava o
  endereço, o Voltar do navegador fecha a janela de cima ou volta uma tela, e o F5 reabre onde a
  pessoa estava. Sem endereço (quem acaba de entrar no site) a partida é sempre a lista de campanhas
  (`#/campanhas`), nunca a última mesa aberta; a exceção é o link de convite, que entra direto na
  campanha que convidou. Tela nova entra em `NOME_TELA`, `TELA_DO_NOME`, `SUB_DA_TELA`/`APLICA_SUB` e
  `TITULO_DA_TELA`. `render()` também devolve o foco ao mesmo controle no redesenho
  (`seletorEstavel`: id ou `data-*`) e leva o foco ao `h1` na troca de tela.
- **No celular, a sessão tem barra de jogo** (`.sessbarra`: Painel, Iniciativa, Liberar e ⋯) acima
  das abas, e o painel abre como gaveta. Rolando para baixo as duas barras descem para fora da tela e
  voltam ao rolar para cima, perto do topo e do fim, com o painel aberto ou com o foco numa delas
  (`barrasAoRolar`, classe `barras-fora` no `body`); cada botão aciona o controle de verdade (`#iniBtn`,
  `#libBtn`), que continua existindo. Configurações até 900px é uma lista de seções, cada
  uma numa tela com voltar (`S.aj` vazio é a lista). Na tela larga a grade da Campanha se acomoda
  por `arranjaGrade()` enquanto o navegador não tiver `masonry`. Painel solto (quadro, rolagens)
  tem o botão "Posição e tamanho" (`menuPainel`) como alternativa ao arraste.
- **Abaixo de 900px as abas viram a barra de baixo** e Trilha, Dados, Rolagens e Configurações
  vão para o menu "Mais" (`#btnMais`). O jogador não tem aba "Mesa": as seções da mesa são as
  abas dele; na barra de baixo cabem 4 e o resto vai para a aba "Mais". Ícone de aba novo é um
  ramo em `components/navigation.html`.
- **Lista que pode crescer sem limite é paginada**: `paginar(nome, lista, porPagina, rotulo)` (`js/components.js`) devolve
  `{itens, ini, nav}`; o template põe `<span data-solta v-html="pag">` depois da lista e o JS liga com
  `ligarPaginas(raiz, redesenha)`. Índice que aponta para a lista inteira vem de `comIndice(lista)` (o índice do
  `v-for` conta só a página). Busca ou filtro novo chama `paginaInicial(nome)`; item criado no fim da lista,
  `paginaFinal(nome)`. A página de cada lista fica em `PAGINAS`, que zera ao entrar em outra campanha. Não pagina o que
  se reordena arrastando nem os painéis do mapa.
- Imagem em lista ou miniatura usa `IMG(caminho, "mini")`: o servidor gera e guarda a versão de
  até 512px (`Miniaturas`, em `img/.mini/`) na primeira vez que alguém pede.

## Modelo de dados

Uma pessoa (`usuario`) é `membro` de uma ou mais `campanha`, com `papel` MESTRE ou
JOGADOR por campanha. Entra numa campanha nova por `convite` (token com papel, número
de usos e validade).

O conteúdo da campanha não é tabela: são dois documentos JSON grandes em `documento`,
com versão otimista.

- **guia** (`chave = "guia"`): tudo que é do mestre, na versão 3:
  `{versao:3, campanha:{titulo, sistema, apresentacao, secoes:[…], vocab, referencia},
  elenco:{personagens:[], npcs:[], locais:[], pistas:[]}, sessoes:[…]}`. Cada sessão
  guarda `cenas`, `territorios` e os **ids** do elenco que usa (`npcIds`, `localIds`,
  `pistaIds`). A rota exige MESTRE. Só existe esse formato (`FORMATO_GUIA` em
  `core.js`): guia gravado num formato anterior abre a tela de erro e **não é regravado**,
  para nunca sobrescrever conteúdo que o código atual não entende.
- **mesa** (`chave = "mesa"`): o recorte que o jogador vê. Resumos, evidências
  liberadas, quem é quem, locais, vocabulário, referência, tema, nome da IA.

O front guarda o guia na variável `D` e a mesa em `MESA`. Mexeu em `D`, chame
`save()`; mexeu em `MESA`, chame `salvarMesa()`. Os dois fazem debounce e PUT com
versão; em 409 relêem a versão e repetem uma vez.

**O cartão da lista de campanhas mostra a sessão da vez** sem abrir os documentos: cada gravação do guia
ou da mesa (`DocumentoService.gravar`) resume a última sessão encerrada, ou a próxima, em
`campanha.sessao_guia` e `sessao_mesa` (`UltimaSessao`), e `/api/campanhas` manda a do papel de quem
pede. Coluna nula é campanha de antes delas: a lista calcula uma vez e guarda.

A mesa também carrega o que o jogador precisa para as partes de jogo: `tema` (o tema
sugerido pelo mestre), `ini` (o espelho público da iniciativa, com NPC oculto virando
"???") e `fichaModelo`/`fichaFormula` (os campos e a rolagem das fichas). `aplicaMesa()`
monta `MESA` campo a campo: **chave nova na mesa precisa entrar lá**, senão some na
primeira leitura.

**Arquivos originais moram no cofre, nunca no banco nem no volume** (28/11/2026). O cofre
(`service/media/Cofre`) é o bucket S3 do Railway em produção (`CofreS3`, ligado quando as quatro variáveis
`S3_*` existem) e a pasta `dados/objetos` na máquina e no CI (`CofrePasta`). `CofreConfig` escolhe.
Todo PDF, áudio, imagem e zip de modelo passa por `ArmazenamentoMidia`; nenhum código lê ou grava
original direto no disco.

- **A chave é o conteúdo**: `midia/{sha256}`. O mesmo arquivo, em qualquer campanha e com qualquer nome,
  é um objeto só. A tabela `midia` guarda o caminho lógico de cada campanha (`pdf/LB.pdf`,
  `img/x.webp`, que é o que o guia cita e o `/midia/c{id}/…` usa) e o `hash` que aponta para o objeto.
- **Objeto nunca é reescrito**: conteúdo novo é outra chave. Trocar a imagem com o mesmo nome muda o
  `hash` da linha e solta o antigo. **Apagar** só tira o objeto quando nenhuma linha usa mais o
  hash (`soltarSeOrfao`, chamado depois que a linha sai). Quem troca ou apaga linha da `midia` chama ele.
- **O volume (`/data/midia/c{id}/`) guarda só o derivado**: `indice/` (busca), `img/.mini/` e
  `img/.mapa/` (versões reduzidas, refeitas quando `enviadoEm` passa a data delas). Ao lado,
  `cache-arquivos/` guarda os originais lidos ou recebidos por último (indexar PDF, reduzir imagem,
  cortar mapa), até `CACHE_ARQUIVOS_MB` (1024). Quem precisa do arquivo inteiro pede `volume.local(m)`.
- **Original de antes do bucket** continua em `/data/midia/c{id}/{pdf,audio,img}` até a Administração
  liberar: tudo lê de lá enquanto o cofre não tem (`legado`). O boot copia para o cofre, em segundo
  plano, o que ainda não foi (`migrarParaCofre`, só copia). **Liberar o volume** (Administração ›
  Visão geral) apaga do volume o que o cofre já tem com o mesmo tamanho. O reescanear segue o mesmo
  caminho: arquivo posto direto no volume (`railway volume files upload`) é catalogado e copiado.
- `/midia/c{id}/…` é servido por `MidiaArquivoController`, depois de `MidiaAutorizacao`: trecho por
  trecho do cofre (Range, que o pdf.js e o `<audio>` usam), ETag = hash, `private`.
- PDF repetido não é reprocessado: `IndexadorPdf.copiarIndiceDoGemeo()` copia o índice de busca da cópia
  já indexada, trocando sigla, nome e `publico` para a campanha que recebe.
- O painel do administrador (`/api/admin/sistema`) mostra onde os arquivos estão, o que falta copiar
  e o que o volume pode liberar (mídia e zips de modelo somados); nada disso aparece para mestre ou jogador.
  Um bucket S3 não tem capacidade: o Railway cobra por GB guardado (o Hobby vai até 1 TB). A barra do cartão
  do bucket mede contra o limite que a administração define nele (`cofre.limiteGb` na tabela `config`).

Antes de gravar, o servidor confere o espaço livre no disco onde o envio passa (o cache). Sem
espaço responde **507** com `codigo: "armazenamento-cheio"`, e a tela mostra `avisoArmazenamento()`
com o caminho para o suporte.

**Conta**: o e-mail é opcional e só serve para redefinir a senha (`/api/publico/senha/esqueci` e
`/redefinir`, token de uma hora guardado só como hash; sem SMTP a tela manda pedir à
administração). A resposta do "esqueci" é a mesma exista a conta ou não. Tours vistos ficam na
conta (`usuario.tours`). **Aceite**: o cadastro exige marcar "li e aceito os termos e a privacidade" (`aceite: true` em `/api/registrar`; sem ele, 400
`codigo: "aceite"`) e grava `usuario.termos_aceitos_em`, a prova do aceite; conta criada pela Administração fica sem data.
**Não há banner de cookies de propósito**: os três cookies (sessão, `GRIMORIO_LEMBRAR`, `XSRF-TOKEN`) são necessários e o guia
de cookies da ANPD dispensa consentimento para eles. Cookie, script ou serviço de terceiros novo (análise, anúncio, pagamento)
muda isso e entra também no texto padrão de `TextosService`. **Privacidade e termos** são texto do administrador (`texto.*` na tabela
`config`, Administração › Textos legais), com um padrão em `TextosService`, e abrem sem login em
`/privacidade` e `/termos`. **Uso** (`metrica`) é contagem anônima por dia e evento, sem pessoa
nem campanha; o front manda `tela:{nome}` a cada troca de tela e as páginas públicas mandam `site:{pagina}` por
`POST /api/publico/visita` (`js/site-count.js`: sem conta, a única rota sem CSRF, só as páginas de `PAGINAS_DO_SITE` em
`MetricaService`, 120 por IP por hora). Quem quiser desliga em Configurações › Privacidade e acessibilidade
(`grim_metricas=0`, que o site também respeita). Configurações › Uso mostra o catálogo de `telasDeUso()` (`js/settings.js`),
zeradas inclusive, e cada nome leva à tela: tela ou página pública nova entra nos dois lugares.

**Suporte** (`/api/suporte`, Configurações › Suporte): a mensagem é gravada na tabela `chamado`
sempre e enviada por SMTP quando ele está configurado em Administração (`smtp.*` na tabela
`config`; a senha nunca volta para o navegador). O destino padrão é `grimorio.suporte-email`.
A biblioteca de e-mail entra direto (`jakarta.mail` + `angus-mail`), sem o starter, com
versão fixa no `pom.xml`.

**Mapa (tabletop)**: fora do guia e da mesa, em três tabelas (`mapa`, `mapa_elemento` com `tipo`
TOKEN/DESENHO/PAREDE/FOG, `mapa_historico`) mais `mapa_explorado` (memória da névoa por jogador). A aba abre para todos (a trava WIP saiu em
01/12/2026). O pacote leva os mapas (`MapaPacote`: entram desligados e
sem dono nem ficha); modelos de campanha nunca os levam. Imagem de mapa não sai pela mídia para o jogador, só em
pedaços cortados pela névoa (`MapaTiles`).
**Moldes de mapa** (`js/map-templates.js`): "Novo mapa" abre uma galeria de geradores (masmorra, taverna, nave…). Cada
um monta uma planta em casas com semente (a prévia, o "Gerar outro" e o mapa criado saem iguais); as paredes saem das
divisas entre zonas. O chão é pintado no navegador e enviado como imagem (o repositório não carrega arte); paredes,
portas, móveis que barram, marcações e tokens vão em `elementos` no `POST /mapas`, gravados na mesma transação do mapa.
O desenho tem a forma `livre` (traço à mão, até 100 pontos, sem encaixe); `traco` é do pincel de névoa, que tem largura.

**Ficha e token**: a ficha guarda o ícone em `img` e as **variações de token** em `tokens` (`[{id, nome, img}]`, a primeira
é a padrão; ficha antiga com uma imagem só em `token` vale como uma variação). O token ligado guarda a cópia delas em
`dados.vars` e a escolhida em `dados.variante` (`MapaFichas.vesteToken`, no pôr, no ligar, no token que nasce de ficha pelo
mapa e a cada gravação da ficha via `MapaVida.imagemDaFicha`). No mapa, com só esse token selecionado, uma faixa em cima dele
troca a variação com um clique (`mpPosicionaVariantes`); o servidor aceita só `variante`, do mestre ou do dono, e tira a
imagem da cópia, nunca do pedido (`MapaRegras.variante`). O dono do token recebe o `fichaId` dele (para abrir a ficha pelo
mapa); quem não é dono, não. Ficha sem imagem nenhuma não apaga a do token. **Dono da ficha**: o mestre entrega a ficha a
alguém da mesa (`PUT /fichas/{id}/dono`), que passa a vê-la e editá-la, e os tokens ligados vão junto (`MapaVida.donoDaFicha`);
sem ninguém, ela volta ao mestre. A lista separa personagens (`jogador`: o dono joga na campanha) de NPCs e tem busca pelo
nome; as fichas também entram na busca do site (`fichasDaCampanha()`, que confere de que campanha a lista veio). O personagem
do elenco pode apontar para uma ficha (`fichaId` no guia). A ficha mostra os tokens ligados a ela nos mapas,
com "Pôr num mapa" e "Ligar um token já posto". Mestre mexe em qualquer mapa; o dono da ficha só no mapa ativo,
numa peça por ficha, ao lado de uma peça dele (sem nenhuma, só se o mapa não tem névoa: no meio ele veria o que a
névoa esconde) e só liga token que controla. Ligar faz o dono da ficha controlar o token. Sem ícone, a lista usa a
imagem do token da ficha e, sem ela, a de um token ligado (`tokenImg` em `GET /fichas`). O jogador envia o ícone por `POST /fichas/{id}/imagem`, que
dá nome próprio ao arquivo: pela Biblioteca, um nome repetido trocaria a imagem de outra pessoa.

**Ficha pelos livros** (`js/sheets-from-books.js`, só o mestre): lê o índice de busca que o mestre já recebe e monta um
esboço de ficha sem IA, guiado pelos termos da campanha (`D.campanha.fichaBusca`, editáveis; sem eles vale `FL_PADRAO`).

## Separação mestre/jogador

Isso é requisito, não detalhe. O corte é **no servidor**, nunca escondendo elemento na
tela:

- `/api/c/{cid}/guia` exige MESTRE naquela campanha.
- `MidiaAutorizacao` casa `/midia/c{id}/{pdf|audio|img}/…` contra o papel: mestre
  sempre; `img` para qualquer membro; `audio` nunca para jogador; `pdf` só se
  `Midia.publico`.
- O índice de busca é marcado por `publico` arquivo a arquivo. O jogador recebe só a
  parte pública.
- Rolagem de dado (`/api/c/{cid}/rolagens`): o servidor lê a fórmula (`2d6+3`, `2d20kh1`,
  `4d6dl1`), sorteia e decide quem vê. A de jogador segue `campanha.rolagensAbertas`; a do
  mestre, o que ele marcou na hora. Rolagem fechada de outra pessoa não sai do servidor para
  o jogador. Rolagem não vai para o mural, de propósito: ela tem o painel próprio
  (`painelRolagens()`). Pedido de teste do mestre é uma linha da mesma tabela com
  `pedido = true`.
- **Aviso em tempo real da campanha** (`/api/c/{cid}/eventos`, `CampanhaEventos`): SSE que só diz
  "a mesa mudou" (com a versão) e "saiu rolagem", nunca o conteúdo; a tela lê pelas rotas de sempre.
  Rolagem fechada de outra pessoa não gera aviso para o jogador. Com o fluxo aberto, a pergunta de 6 em
  6 s vira reserva de 1 por minuto (`avisosAoVivo()`, em `core.js`); sem ele, volta ao ritmo
  normal. Mapa e campanha dividem `CanalSse`: papel conferido no banco a cada envio e uma fila de
  envio por pessoa (thread virtual), para uma conexão travada não segurar as outras. Mudança nova que
  o jogador precisa ver na hora publica ali, depois do commit.
- **CSP com `script-src self unsafe-eval`**: nenhum `<script>` inline nem `onclick=` em HTML
  (ligue o evento no JS). O `unsafe-eval` existe só pelo `new Function` do petite-vue. Ela sai em
  dois lugares que precisam andar juntos: o `web/config/Caddyfile` (páginas e estáticos) e o
  `SecurityConfig` (respostas da api).
- **A api não tem domínio público.** No Railway ela só responde pela rede privada
  (`grimorio.railway.internal:8080`), atrás do Caddy. O front é público (é só marcação e JS): todo
  dado sai da api, que confere sessão e papel em cada pedido.
- Ficha (`/api/c/{cid}/fichas`): o jogador só enxerga as suas; ficha de outra pessoa
  responde 404, não 403. O mestre vê e edita todas.
  O pacote leva as fichas; na importação elas entram em nome de quem importou, com o dono
  antigo entre parênteses no nome, porque as contas de outro servidor não existem aqui.
- `/api/admin/**` passa por `AdminAutorizacao`, que lê `admin` e `ativo` no banco a cada pedido.
  Não use `hasRole("ADMIN")`: o papel da sessão é montado no login e a sessão dura 30 dias, então
  promover ou rebaixar alguém (pela tela ou direto no banco) só valia depois de um novo login.
- 403 sempre tem corpo com `codigo`: `csrf` (a tela pede token novo em `/api/ping` e repete o
  pedido uma vez, em `api()` e `upload()`) ou `proibido`.
- **Conta desativada perde a sessão no pedido seguinte.** `ContaDoPedido` (filtro na cadeia de
  segurança) carrega a conta uma vez por pedido em `/api` e `/midia`, responde 401
  `conta-desativada` se ela foi desativada ou apagada, e guarda a conta no pedido: `Atual.usuario()`
  lê dali. Não busque a conta de novo no banco dentro do mesmo pedido.
- **Login sobrevive a deploy pelo cookie `GRIMORIO_LEMBRAR`** (remember-me do Spring Security,
  assinado com a chave `seguranca.lembrar` da tabela `config`, gerada no primeiro boot). A sessão do
  Tomcat continua na memória e morre a cada deploy; o cookie reabre. Trocar a chave desloga todas
  as contas; trocar a senha invalida os cookies daquela conta.
- **Freio de tentativas** (`security/Freio`, na memória): senha errada (`FreioDeLogin`: 5 por conta+IP,
  30 por IP, 20 por conta, em 15 min, responde 429 `muitas-tentativas` com `Retry-After`), cadastro
  (10 por IP por hora), "esqueci a senha" (5 por conta por hora) e a visita das páginas públicas (120 por IP por hora; acima
  disso a visita só não conta). O IP vem do `X-Forwarded-For`,
  que o cliente pode forjar: por isso existe a contagem só por conta. Rota pública nova que crie
  algo ou mande e-mail entra no freio.
- **O cadastro é sempre aberto** (a opção de fechá-lo saiu em 01/12/2026); o freio por IP acima é o que segura
  script criando conta. O convite só decide em que campanha a conta nova entra.
- **Link que sai por e-mail usa `AppProps.urlPublicaResolvida()`** (`URL_PUBLICA` ou
  `RAILWAY_PUBLIC_DOMAIN`), nunca o cabeçalho Host: montar pelo Host deixava qualquer um receber o
  token de redefinição da senha alheia.
- A chave da API da Anthropic fica na tabela `config` e só o servidor usa. O navegador
  nunca a recebe, nem o do mestre.

Ao mexer em qualquer rota nova que devolva conteúdo, pergunte primeiro: um jogador
pode pedir isso? Se não, exija MESTRE no controller.

**Guias públicos**: não moram no repositório. A administração envia os `.md` em Administração › Guias do site
(`AdminGuiasController`, `GuiaService`), e eles ficam na tabela `guia` (o texto inteiro, mais título, descrição, data e
rascunho lidos do cabeçalho). O nome do arquivo é o endereço (`/guias/{nome}`), só minúsculas sem acento, números e
hífen; mesmo nome troca o guia. O cabeçalho tem `titulo`, `descricao` (o texto embaixo do título no Google, até uns 155
caracteres), `atualizado` (`AAAA-MM-DD`, obrigatório), `publicado` (opcional) e, enquanto não está pronto,
`rascunho: true`; o servidor recusa o arquivo sem eles. O corpo é Markdown com `##` nas seções (o título já é o `h1`).
Rascunho só aparece para quem está logado como administração (com `noindex`); para os outros dá 404 e fica fora da
lista e do sitemap. O guia entra sozinho em `/guias/`, nos três primeiros da página inicial, em "Outros guias" dos
demais e no `sitemap.xml`, em ordem alfabética do nome.
Quem monta as páginas continua sendo o Caddy, que lê a api por `httpInclude` (um pedido interno que passa pelo
`/api` com os cookies de quem pediu): `GET /api/publico/guias` devolve uma linha por guia
(`nome⇥atualizado⇥rascunho⇥titulo⇥descricao`) e `GET /api/publico/guias/{nome}` o Markdown com o cabeçalho.
`pages/guide.html` confere o nome na lista (senão `httpError 404`: o `httpInclude` de um 404 viraria erro 500) e monta o
artigo com `splitFrontMatter` e `markdown`, canonical e JSON-LD (`Article`, `BreadcrumbList`). O `httpInclude` executa o
que recebe como template, então o servidor troca `{{` por `{{"{{"}}`. O texto do cabeçalho passa por `html` (o modelo do
Caddy não escapa sozinho) e, no JSON-LD, por `toJson`. A página inicial não depende da api para abrir: a lista de
guias dela é preenchida no navegador (`js/site-home.js`) e a parte fica escondida sem guias.

**Busca (Google)**: o que o buscador vê é só `/` sem cookie, que o Caddy responde com `pages/home.html` (rewrite, sem
redirect, com `Vary: Cookie`), mais `/sobre`, `/privacidade`, `/termos` e os **guias** (`/guias/`, ver "Guias públicos" acima). Login, casca e 404 continuam `noindex`. Quem já usou o app
neste aparelho (`grim_pele` no `localStorage`) e chega de fora pula da página inicial para o login (`js/site-home.js`;
vindo de um link do próprio site, fica), e `/?convite=`
sem cookie vai direto ao login com o token.
**O site tem quatro abas** no topo das páginas públicas (`components/site-header.html`): Início, Campanhas, Guias e Sobre. O Caddy lê o
cookie de lembrar no modelo (`.Cookie`): com ele, Início é `/inicio` (o `/` dessa pessoa é o app), Campanhas abre o app e
aparece a engrenagem (`/#/configuracoes`); sem ele, Campanhas leva ao login e aparece o Entrar. A logo do app leva a `/inicio`
(decisão do dono, 02/12/2026), e a lista de campanhas fica na aba Campanhas. **O topo é um só** (decisão do dono, 03/12/2026):
nas páginas públicas, na lista de campanhas e dentro de uma campanha ele tem a mesma faixa, largura (90rem), altura, marca
(sempre "Grimório"; o nome da campanha fica no sobretítulo de cada página), abas à direita com o traço embaixo da atual e
botões sem borda, com a engrenagem por último e só ícone. Só as abas mudam: fora de uma campanha, `#abasSite` em
`pages/app.html` (com `body.fora`, em `base.css`) mostra as quatro do site, e Campanhas troca de tela sem recarregar. O site
não carrega os tokens do app: `css/site.css` repete os valores de `base.css`, `skin.css` e `controls.css`, então
mudança no topo vai nos dois, e aba nova do site entra em `components/site-header.html` e em `#abasSite`. Texto da página inicial e dos guias é promessa pública: funcionalidade que sair do app sai
deles também.

**Apoio** (a parte `#apoie` de `/sobre`, `pages/about.html`; o antigo `/apoie`, que está no link da campanha do Apoia.se,
redireciona para ela): link no rodapé das páginas públicas e do app, em Configurações › Sobre o Grimório
(que também leva aos guias e à página inicial) e › Suporte, e uma linha na janela de sessão encerrada, uma vez por conta, na
terceira encerrada (`aviso-apoio`, guardado como os guias). Doação voluntária,
que não libera nada no app (os termos dizem isso). O Pix copia e cola e o QR (`images/pix-qr.png`) são os do app do banco
(`scripts/tools/pix.mjs` gera um código equivalente se a chave mudar; o teste de API confere o CRC); o QR aparece quando o arquivo existe, e o cartão do apoio mensal quando `$apoiase`, no topo da página, tiver o
endereço. Só links: widget ou script de plataforma de pagamento muda a CSP e a política de privacidade.
A parte "Quem apoia" (`#apoiadores`) vem escondida e `js/site-about.js` a preenche com a lista de Administração › Apoiadores
(um nome por linha, gravada como os textos legais: `texto.apoiadores`, lida em `/api/publico/texto/apoiadores`). Só entra
quem autorizou: a privacidade padrão diz isso.

## Armadilhas que já derrubaram produção

**1. O esquema do banco é do Liquibase, em arquivos .sql** (11/12/2026). O Hibernate só confere
(`ddl-auto: validate`): entidade que muda sem migração derruba o boot, e no Railway o deploy novo não entra no
ar (o antigo continua). Até então era `ddl-auto=update`, que já derrubou o login inteiro (coluna NOT NULL sem
DEFAULT numa tabela com linhas: o Postgres recusa o `alter table` e todo `select` que cita a coluna quebra).

- Cada mudança é um arquivo novo em `api/src/main/resources/db/changelog/sql/` (`NNN-nome-em-ingles.sql`,
  começando com `--liquibase formatted sql` e um `--changeset grimorio:NNN-…` por passo), **e uma linha
  `include` em `db/changelog/changelog.yaml`**: a ordem da lista é a ordem de execução. Changeset que já rodou
  nunca é editado (o Liquibase guarda o checksum e o boot falha); corrigir é outro changeset.
- **Toda migração se protege com `if not exists` / `if exists`** (decisão do dono, 11/12/2026): `create table
  if not exists`, `create index if not exists`, `alter table … add column if not exists`, `drop … if exists`. Rodar
  de novo num banco que já tem a mudança não pode dar erro. O Postgres não tem `add constraint if not exists`: o
  check vai num bloco `do $$ begin if not exists (select 1 from pg_constraint where conname = …) then … end if;
  end $$;` com `dbms:postgresql splitStatements:false` no changeset.
- O mesmo SQL roda no Postgres e no H2 (sem `MODE`). Onde o tipo difere, use as propriedades do
  `changelog.yaml`: `${texto_longo}` (`varchar(10000000)` no Postgres, `clob` no H2), `${tipo_papel}` e
  `${tipo_midia}` (no H2 o Hibernate espera `enum` nativo).
- Coluna NOT NULL nova leva DEFAULT no SQL, senão o `alter table` morre nas tabelas com linhas.
- **Enum**: no Postgres a coluna é `varchar` com o check `{tabela}_{coluna}_check`. Valor novo no enum do Java
  é um changeset que tira e recria o check (`dbms:postgresql`) e, nas colunas que são `enum` nativo no H2, um
  `alter column … set data type enum (…)` com `dbms:h2`. Sem isso o valor passa pelo Java e morre no banco
  (SQLState 23514). O H2 não tem check de propósito: no H2 2.4 a restrição ficava presa à conexão que a criou, e
  quando o pool aposentava essa conexão todo insert da tabela morria com "Check constraint invalid" (19/11/2026).
- `001-baseline.sql` é o esquema de 11/12/2026 escrito à mão a partir do que o Hibernate criava, com os mesmos
  nomes de índice e de restrição (inclusive os `uk…` gerados). Em banco que já existia ele não muda nada.
- Boot que morre no meio de uma migração pode deixar a trava presa (`DATABASECHANGELOGLOCK`), e o próximo boot
  espera e falha. Com certeza de que nenhum outro boot está rodando: `update databasechangeloglock set locked = false`.

**2. O H2 local perde o que gravou se o processo for morto.** Parar a api à força (o "Stop" da IDE no Windows)
logo depois do boot desfaz o que foi gravado desde então, migrações inclusive: elas rodam de novo no boot
seguinte, e é por isso que precisam do `if not exists`. No Postgres não acontece.

**3. `pages/app.html` (e toda página) precisa de `<!doctype html>` e `<meta charset="utf-8">`.** Sem isso
o navegador adivinha Windows-1252, corrompe a regex de normalização de acento
(`[̀-ͯ]` em `norm()`) e o SyntaxError mata o script inteiro: tela branca
depois do login. Os `.js`, `.mjs`, `.css` e o `.webmanifest` dependem do `Content-Type` com
`charset=utf-8` que o `web/config/Caddyfile` grava (matchers `@js`, `@css`, `@manifesto`): arquivo de
front de texto com outra extensão precisa entrar lá.

**4. Caminho de imagem sempre passa por `IMG()`.** O guia guarda caminho relativo
(`img/foo.webp`), nunca URL. `IMG()` prefixa com `MIDIABASE` (`/midia/c{cid}/`).
Um `src` cru resolve na raiz do site e dá 404 silencioso. Foi exatamente isso que
quebrou a foto de hover dos personagens.

**5. Id ou classe que começa com "ad" some para quem usa bloqueador de anúncio.** O Opera (que vem
com bloqueador ligado), o uBlock e as listas como a EasyList escondem `#adMod`, `.admod` e parecidos. A
lista de modelos da Administração sumiu inteira em produção (01/12/2026), sem erro no console e passando
em todos os testes. A Administração usa o prefixo `sis` (`#sisMod`, `.sis-tab`); nome novo no DOM não
começa com "ad" (nem `banner`, `sponsor`, `promo`).

**6. Maven Central pode estar bloqueado em ambiente de agente.** Se `mvn` não resolver
dependência, é egress, não o `pom.xml`.

## Convenções

- **Identificadores, textos e comentários em português**, sem acento em identificador Java; pastas e
  arquivos em inglês (classe Java leva o nome dela, então o arquivo segue o identificador). Comentário só
  de organização (`/* ---------- SEÇÃO ---------- */`) e `// NOSONAR`; nada de comentário explicando código.
- **Nada de texto fixo de nenhum sistema de RPG.** O app é
  universal. Rótulo que o mestre possa querer trocar passa por `V("chave")` /
  `Vm("chave")`, o vocabulário configurável. Estrutura de campanha é toda opcional:
  `normalizaCampanha()` preenche o que faltar, e uma campanha em branco abre numa tela
  de primeiros passos em vez de quebrar.
- **Tudo que aparece na tela é editável pela tela, e nada é tabela fixa no código.**
  Assuntos da busca, sinônimos, páginas certas, índice dos livros, abreviação de livro
  e categorias de trilha são dado da campanha. Precisou de uma lista de termos de um
  sistema? Ela vai para o guia, com editor, nunca para uma constante.
- **O repositório não carrega campanha, livro nem arte.** Conteúdo entra por pacote
  (`PacoteService`), um zip com `campanha.json` (guia, mesa, fichas e o catálogo de mídia),
  `indice/*.json`, `img/*`, `pdf/*` e `audio/**`. Ele leva tudo, para a campanha reabrir igual em
  outra conta sem enviar arquivo de novo.
- **Modelos de campanha são pacotes guardados no servidor** (`ModeloService`, em
  `{volume}/modelos`, fora de `/midia`: o zip nunca é servido, só a lista e a capa). Quem cadastra é
  a administração (Administração › Modelos de campanha: enviar pacotes, vários de uma vez, ou salvar
  uma campanha que ela mestra; pôr ou tirar a capa do cartão); qualquer conta escolhe um em "Como
  começar" ao criar campanha. A capa é só do cartão (`{id}.capa`): não entra no pacote, então a
  campanha criada não ganha imagem. Aplicar é a importação
  com "substituir", e depois o título do guia e da mesa vira o nome que a pessoa deu: o modelo é
  estrutura, não campanha. Pelo mesmo motivo nenhum modelo (nem guia) vem no repositório.
- **Cores só por token CSS** (`var(--bg)`, `var(--gold)`, …). Hex fixo quebra os temas
  claros. Já aconteceu no gradiente do header. Precisa de transparência ou de um tom
  intermediário? `color-mix(in srgb, var(--blood) 20%, transparent)`, nunca `rgba()` com
  número.

## Tema, estilo e movimento

Um **tema** (`TEMAS`) é só a paleta. Cada tema aponta para um **estilo** (`ESTILOS`:
fantasia, terror, mistério, investigação, ficção científica), e é o estilo que decide a
letra dos títulos, o arredondamento, o ornamento e o fundo. `aplicarTema()` grava os
tokens e põe `data-estilo` e `data-esquema` no `<html>`.

Tudo isso mora em `css/skin.css` e nas folhas seguintes (`styles.css`, `immersion.css`,
`moments.css`), que vêm depois das de layout de propósito: veste o que as folhas de cima desenharam. Regra nova de forma,
sombra, transição ou animação vai para lá; diferença entre estilos vai em
`html[data-estilo="…"]`, com os tokens `--rc` (canto de bloco), `--rb` (canto de
botão), `--gli` (glifo do ornamento, usado como máscara) e `--faixa` (a faixa do topo
dos blocos). `--rc` e `--rb` podem ter quatro valores: só servem em `border-radius`
inteiro. Tema novo é uma entrada em `TEMAS`; estilo novo é uma entrada em `ESTILOS`, um
bloco em `styles.css` e, se a fonte for nova, os `.woff2` em `vendor/fonts` com a regra em
`vendor/fonts.css`.

Além do estilo, **cada tema tem um efeito próprio** (`css/immersion.css`, por
`html[data-tema="…"]`): o que acontece no bloco quando o mouse passa (sangue escorre,
vinha cresce, LED corre na borda), o desenho da barra da música (tokens `--sk-*`) e, por
estilo, a virada de página do PDF e o jeito de o dado rolar. Três convenções seguram isso:

- **O `::before` de todo bloco é do tema, o `::after` é do estilo.** "Bloco" aqui é
  `.ccard`, `.cad`, `.pc`, `.seccols>.sec-wrap`, `.caixa` e `.sbody>.blk`. Não use
  esses pseudo-elementos para outra coisa.
- **Efeito que depende do mouse** (a lanterna do Noir) é ligado por `segue:true` no tema;
  o JS só grava `--mx`/`--my` no bloco e o CSS faz o resto.

- **Nada que o efeito desenha pode vazar para cima de um bloco que mora em coluna**
  (`.seccols`, `.sbody`). O Chrome pinta errado o que sobe acima do topo de uma coluna que
  não é a primeira: o carimbo do Dossiê aparecia cortado e sem máscara só nesses blocos.
  Nos cartões (que são grade) pode vazar.

Movimento tem três regras que já evitaram defeito:

- **A entrada da página só toca quando a tela muda.** `render()` põe a classe `entra`
  no `<main>` quando a chave da tela é outra e tira no redesenho da mesma tela. Sem isso
  cada "adicionar" faria a página inteira surgir de novo.
- **Janela que fecha sai do DOM na hora.** O `Voltar` e os testes contam com isso. Quem
  desaparece devagar é uma cópia inerte (`fantasma()`, classe `ovg`, dentro de
  `#fantasmas`), sem id e sem clique.
- **Tudo desliga.** `prefers-reduced-motion` e Configurações › Aparência › Movimento
  (`grim_fx`, `html[data-fx="off"]`) zeram animação e transição. Animação nova não pode
  terminar num estado escondido, senão quem desligou fica sem ver o elemento.

Som (`som("dado")`) é sintetizado com WebAudio, sem arquivo, e nasce ligado (`grim_som=0` desliga). Efeito de
momento (cartão de capítulo, carta de revelação, crítico na tela toda, pedido de teste) é
um elemento solto no `<body>` que se remove sozinho e, quando cobre a tela, tem
`pointer-events:none` ou fecha no clique: nunca pode travar a mesa.

O tema ativo se resolve em `temaAtivo()`. Fora de uma campanha é sempre o tema da pessoa
(`grim_tema`). Dentro: o tema que ela definiu para aquela campanha (`grim_tema_c{id}`, botão
"Definir como meu tema para esta campanha", etiqueta "escolhido"); senão o sugerido pelo mestre
(`MESA.tema`), se ela segue o tema das mesas (`grim_segue`, ligado de saída); senão o dela. Entrar
numa campanha veste o tema dela e sair volta o da pessoa (`trocarCampanha`). Na Aparência, dentro
de uma campanha, clicar num tema é só prévia (`TEMA_PREVIA`), que some ao sair dos ajustes; fora,
o clique define o tema da pessoa. A sugestão do mestre só pergunta (`sugereTema`) a quem escolheu
usar sempre o próprio tema.

**Guias** (`js/tour.js`, `abrirGuia(id)`, `passosGuia(id)`): dois níveis. O **guia inicial** de
cada papel (`inicio-m`, `inicio-j`) é curto, uma parada por aba; a penúltima mostra Configurações ›
Guias e ele abre sozinho na primeira entrada com aquele papel. Cada aba tem um **guia detalhado**
(`GUIAS_MESTRE`, `GUIAS_JOGADOR`, mais a "Barra do topo"), que abre sozinho na primeira visita à
aba depois do inicial (`guiaNaTela()`, chamado pelo `render()` na troca de tela), pelo botão ? ao
lado do título (`botaoGuia()`, passado como `guia` a cada template de cabeçalho) e pela lista de
Configurações › Guias. Visto fica na conta como `guia-{id}` (o servidor só aceita esse formato, `passos-{campanha}` e
`aviso-apoio`, em `UsuarioService.marcarTour`) e no navegador (`grim_tour_guia-{id}_{usuario}`). Fechar devolve a
pessoa à tela de onde o guia saiu. Cada passo é `{a: seletor, ir: troca de tela, t, x}`; `opc:1`
marca alvo que pode não existir (lista vazia), e o texto tem de valer sem o destaque. Funcionalidade
nova que aparece na tela ganha um passo no guia da aba dela, e o teste anda por todos os guias e
falha se algum seletor sem `opc` não achar o elemento. Atalho de teclado novo precisa respeitar
`TOUR` aberto. Enquanto um guia está aberto toca uma dança medieval sintetizada (`js/music.js`,
WebAudio, sem arquivo), que segue o som ligado (`grim_som`) e se cala no botão ♪ do cartão ou em
Configurações › Guias (`grim_guia_musica=0`).

**Logo**: `logoSvg(c)` é a única fonte do d20. O mesmo desenho sai na marca do topo, no
login, na tela de carregamento e no favicon, que `aplicarTema()` refaz com as cores do tema.
A marca estática do HTML e o favicon padrão foram gerados por essa função: mudou o
desenho, gere de novo.

A tela de login não conhece os temas: ela lê `grim_pele` do `localStorage`, que o app
grava em `aplicarTema()` só fora de uma campanha, então o login veste o tema da pessoa, nunca o
clima da última mesa aberta.

## Como o front edita

**Bloco se edita no lugar, sem janela** (decisão do dono, 27/11/2026). Não existe modo edição da
página inteira, tecla `E` nem `contentEditable`: cada bloco tem o **próprio lápis**,
e só um bloco fica aberto por vez em toda a tela. Aberto, o bloco **não muda de desenho**: o texto vira um campo
(`.nl`, em `controls.css`) no mesmo lugar, com a mesma letra, só com um fundo leve e um traço embaixo. Grava
sozinho enquanto a pessoa digita; Pronto, o lápis de novo ou Esc fecham, limpam o item que ficou vazio e
redesenham. O motor é `js/inline-edit.js`:

- A chave do bloco aberto é `NL.k` (`blk:{cena}:{i}`, `scn:{cena}`, `sec:{i}`, `cp`, `idx`, `rb:{caixa}`,
  `ref`, `res:{i}`). `NL_ALVOS[prefixo](partes)` devolve o alvo `{obj, grava, abre, limpa, vazio, tira, remove,
  fecha, mudou, tecla}`; o caminho de cada campo (`data-nl="itens.2.t"`) vale dentro de `obj`. Quem tem cópia de
  trabalho (o índice dos livros, em linhas) a prepara em `NL_DADOS`.
- O template recebe `ed`, a chave, o lápis (`nlLapis(k, rótulo)`) e o rodapé (`nlFim(adds, remover)`) prontos,
  e põe `data-nlb="chave"` na raiz quando está aberto. Os mesmos elementos, com `v-if="ed"` trocando o texto pelo
  campo: nada de cartão de editor. Item de lista de texto leva `data-nl-li` (Enter abre o seguinte, Backspace
  no começo junta); `data-nl-add`, `data-nl-del` (com `data-nl-desfaz` usa `comDesfazer`), `data-nl-img`,
  `data-nl-alt`, `data-nl-re` (o campo muda o desenho) e `data-nl-foco` estão descritos no topo do arquivo.
- O que se cria já entra aberto (`novo:true`): bloco de cena, cena, seção, resumo, índice. Ficando vazio, o
  Pronto o tira. Trocar de tela fecha o bloco (`render()` chama `nlFecha`), e o guia da aba não abre sozinho
  com um bloco aberto.
- Vale para os blocos de cena e o cabeçalho da cena, o nome e a apresentação da Campanha, as seções, o índice dos
  livros, as caixas do painel da sessão, a **Consulta rápida** (na aba Mesa, que saiu de Configurações) e os
  resumos da Mesa. **A ficha** (`abrirFicha`) tem o motor dela (`fx.ed`: "topo", "tok" ou "s:" + seção), com a
  mesma regra de desenho: rótulo, valor e nome viram `.nl` onde estão, e a alça e o menu do campo (tipo, remover)
  aparecem ao passar o mouse. Fora do modo, a ficha é de jogo (número rola, barra tem + e −).

**O resto passa por formulário**: o que tem muitos campos que não aparecem na tela (Elenco, sessão, território,
as janelas do mapa, Configurações). Cada item tem um botão **editar** que abre `formulario()`:

```js
formulario("Editar · npc", [
  {k:"nome", rot:"Nome", obrig:true},
  {k:"img",  rot:"Retrato", tipo:"img"},
  {k:"desc", rot:"O que a mesa pode saber", tipo:"area", dica:"…"}
], objeto, {
  salvar:  function(copia){ /* grava, save(), render() */ },
  remover: function(){ comDesfazer("Removido", function(){ /* tira da lista */ }); }
});
```

- Tipos de campo: texto (padrão), `area`, `linhas` (textarea, um item por linha, vira
  array), `num`, `sel` (`ops:[[valor,rótulo]]`), `check` (é um **interruptor**, `role="switch"`),
  `faixa`, `img`, `imgs`, `grupo` (linhas repetíveis com `campos` próprios e `novo()`) e `secao`
  (só um título entre os campos: `{tipo:"secao", rot}`).
- **Os campos ficam numa grade de 12 colunas e cada um ocupa o que o valor precisa** (`larg`: `p` um
  quarto, `m` metade, `mg` três quartos, `g` a linha toda). Sem `larg` vale o tamanho do tipo
  (`LARGURA_DO_TIPO`: número curto, escolha e texto curto pela metade, texto longo, lista e grupo na
  linha toda). No celular, curto vira metade e o resto a linha toda. A janela do formulário tem 40rem
  (54rem com `wide`), nunca a folha larga da ficha. A antiga opção `linha` e o `compacto` não existem mais.
- Formulário longo se divide em `secao` e manda o que se usa pouco para **Avançado** (`av:true`), que
  abre fechado; se o erro de validação cai lá dentro, ele abre sozinho.
- **A dica vira um ⓘ ao lado do rótulo** (abre ao passar o mouse ou com o foco; o input continua
  descrito por ela via `aria-describedby`). Escreva a dica curta; não existe mais a linha
  "* campo obrigatório" (o asterisco no rótulo basta). `o.acao = {rot, faz}` põe um botão ao lado do
  Cancelar que abre outra janela por cima, sem fechar o formulário.
- O formulário trabalha numa **cópia**. O original só muda dentro de `salvar(copia)`.
  Fechar com mudança pendente pede confirmação.
- **Remoção não pergunta "tem certeza?": faz e oferece desfazer** (`comDesfazer`), que
  guarda o guia e a mesa inteiros por 7 segundos. A exceção é arquivo no servidor
  (Biblioteca) e apagar a campanha: aí não tem volta, então a confirmação é de verdade.
- Um campo é o template `t-campo` (`components/form.html`); tipo novo de campo
  é um ramo `v-else-if` lá, e o grupo monta as linhas por dentro chamando `campoHtml`.
- **Reordenar é sempre arrastar, nunca setinha de subir/descer** (`js/sort.js`). A lista
  ganha `data-ordena="nome"`, cada item `data-item="índice"`, o cabeçalho `data-alca` e a alça
  `<button type="button" class="alca">` com o SVG das três barrinhas (no toque só ela arrasta;
  com foco, as setas do teclado movem). Tudo que se arrasta na tela mostra as três barrinhas:
  onde a alça não é de reordenar (cartão e território do quadro, painéis flutuantes) ela é só
  enfeite, `<span class="alca enfeite" aria-hidden="true">`. O botão de editar é sempre só o
  lápis (`class="edb ico"`, ou `ico` junto da classe do botão), com o nome em `title` e
  `aria-label`. Quem grava é `ORDENA[nome](lista, de, para)`, normalmente
  `moverNaLista(...)` + `save()` + `render()`; lista dentro de janela com estado próprio liga o
  seu com `ligarOrdem(raiz, fn)`, como o formulário.
- `escolherImagem(atual)` é o único seletor de imagem: devolve o caminho relativo,
  `""` para tirar, ou `null` se fechou sem escolher.

`render()` **não rola a tela para o topo quando redesenha a mesma tela**. Era isso que
fazia cada "adicionar" jogar a pessoa para o começo da página. Cena aberta
(`S.aberta`) e caixa aberta do painel (`S.rbox`) também sobrevivem ao redesenho.

As abas do mestre são Campanha (`home`), Sessões (`sessoes` é a lista, `sessao` é uma
aberta), Elenco, Biblioteca e Mesa; a engrenagem abre `ajustes`. Quem renderiza uma
aba nova: escreva o template em `pages/`, devolva `htmlDe(...)` numa `viewX()`, ligue
os eventos numa `hydrateX(v)` e registre as duas no `render()` e em `renderTabs()`.

As seções de Configurações (a engrenagem; no código, `S.view="ajustes"` e `viewAjustes`) reaproveitam as funções `abrirMembros`, `abrirCampanha`,
`abrirVocabulario`, `abrirAdmin` e `abrirConta`: o segundo
parâmetro (`mk`) troca o overlay por `emPagina(alvo)`, que monta o mesmo HTML dentro
da página.

## Como testar

`scripts/ui-test/` tem o que existe: um stub em Node que responde os endpoints e
um roteiro de Playwright por cima, exercitando a tela de verdade num navegador. Só
precisa de Node; usa o Edge ou o Chrome que já estiver na máquina.

```bash
cd scripts/ui-test && npm install          # uma vez
node stub.mjs &
node test.mjs                              # FOTOS=pasta grava capturas das telas
FOTOS=pasta node theme-screenshots.mjs     # as telas principais em um tema de cada estilo
FOTOS=pasta node form-screenshots.mjs      # cada janela de edição e seção de Configurações (LARGURA=390 para o celular)
node icons.mjs                             # refaz favicon, ícones e a prévia do convite a partir de logoSvg()
```

Além das telas, o roteiro confere: barra de baixo e menu "Mais" no celular, todas as abas
visíveis e nenhuma rolagem lateral em 600/768/1024/1180/1440px, janela como diálogo (foco preso,
fundo inerte, foco devolvido), endereço por tela (Voltar e F5), contraste dos 11 temas e cor só
por token nas folhas.

O stub gera as imagens na hora e lê a campanha de teste de `test-campaign.json`, no
formato do guia de verdade, então roda em qualquer máquina sem conteúdo por perto. O
roteiro também grava um guia em formato antigo e confere que ele abre com aviso e não é
regravado. Mexeu no front, rode
isso antes de dar por pronto: `node --check` pega sintaxe, não pega `função is not
defined`, seletor que mudou de nome, nem imagem que não carrega. Mexeu em layout,
rode com `FOTOS=` e olhe as capturas: teste nenhum avalia se ficou bom de usar.

Cuidado ao conferir texto com `innerText`: ele devolve o texto já com o
`text-transform` do CSS aplicado, então rótulo em caixa alta só casa com regex `/i`.

**`espera(ms)` não dorme: sai quando a página assenta**, com `ms` de teto. Uma instrumentação injetada na página conta
pedido (fetch, XHR), timer curto (até 1,5 s: o debounce do `save()`), `toBlob`, `FileReader`, `new Image()`, quadro
pedido e animação finita. Laço de redesenho (o halo da vez e a fumaça, a cada 66 ms) e pendência de mais de 8 s não
seguram. Isso tirou o roteiro de ~11 para ~6 minutos. Três regras para quem escreve passo novo:
- O que vem **de fora da página** (aviso do SSE depois de um `/__…` no stub) ou depende do **tempo passar** (o cartão
  que some sozinho, contar redesenhos) não é "assentar": espere o elemento (`locator.waitFor`, `waitForFunction`) ou
  use `pausa(ms)`, que dorme sempre.
- Ação cuja falha é engolida com `.catch()` leva `{ timeout }` curto: sem ele, elemento ausente custa os 30 s padrão
  do Playwright.
- `ESPERA=fixa` volta a dormir o tempo inteiro (para saber se algo ficou instável por causa da espera) e
  `ESPERA_DIAG=1` lista, no fim, o que fez as esperas irem até o teto, e marca a conferência que levou mais de 2 s.

**Teste de API (`scripts/api-test/test.mjs`)**: bate no jar de verdade, sem stub: cadastro e senha, login e
CSRF, guia com versão, separação mestre/jogador (guia, mídia, PDF, índice, ficha, admin, rolagem fechada),
upload, PDF no PDFBox, pacote (exportar e importar) e suporte. Precisa de um servidor **sem contas** e
de um `java` do JDK 25 (o do PATH pode ser mais velho que o do Maven):

O roteiro passa pelo Caddy, como em produção: as páginas, a CSP, o charset, os redirects e a 404
são dele. Contra o jar sozinho essas conferências falham.

```bash
mvn -f api/pom.xml -DskipTests package
cd pasta-vazia && PORT=8123 "$JAVA_HOME/bin/java" -jar /caminho/api/target/grimorio.jar &
docker build -t grimorio-web web
docker run -d --name grim-web -p 8124:8080 -e API_URL=host.docker.internal:8123 \
  -e URL_PUBLICA=http://localhost:8124 grimorio-web
BASE=http://127.0.0.1:8124 node scripts/api-test/test.mjs
# contra Postgres: DATABASE_URL=postgresql://postgres:pg@localhost:55432/grim (docker compose -f config/docker-compose.yaml --profile postgres up -d postgres)
```

No Git Bash do Windows, `export MSYS_NO_PATHCONV=1` antes de `docker run` com caminho de Linux.

Mexeu em controller, segurança, entidade ou dependência: rode isto além do teste de tela. Foi ele que pegou
o `AuthorizationManager` quebrado na migração para o Spring Security 7 (`check` virou `authorize`; sem
isso `/api/admin` e `/midia` davam 500 e o app compilava e subia normal).

**CI** (`.github/workflows/tests.yml`): a cada push na `main` o teste de API roda pela imagem do web
contra H2 e contra Postgres (container de serviço), falha se o boot deixar erro de DDL no log, e o
teste de tela roda no Chrome do runner.

Migração nova se testa contra um Postgres de verdade e contra o H2, não por leitura: num banco vazio, num banco
com a versão anterior e num segundo boot (que não pode rodar nada nem dar erro). O CI faz os dois bancos vazios.

## Deploy

Três serviços no Railway, declarados em `.railway/railway.ts` e aplicados pela CLI
(`railway config plan`, depois `apply`; o README tem o passo a passo e o contorno do Windows):

- **`WEB`** (`web/`): Caddy com `web/site`. Dono do domínio `rpggrimorio.com.br` (Registro.br, DNS no
  Cloudflare com a nuvem cinza, "DNS only") e do antigo `grimorio-rpg.up.railway.app`, que continua ligado e o Caddy
  manda para o novo com 301 (menos `/api`, `/midia` e `/saude`). Os dois ficam no painel do Railway, não na IaC; trocar
  de domínio é mudar `DOMINIO` em `railway.ts` (vira `URL_PUBLICA`) e o host antigo no `web/config/Caddyfile`. Repassa `/api/*` e `/midia/*` para
  `API_URL` com `flush_interval -1` (SSE e download do pacote em fluxo) e espera até 30 s se a api
  estiver acordando ou trocando de deploy. Healthcheck `/saude`, que não depende da api.
- **`API`** (`api/`): a api. **A IaC acha serviço e volume pelo nome**: renomeie no painel primeiro e só depois em
  `railway.ts`; renomear só no arquivo faz o `plan` apagar e recriar o serviço, e o volume junto (aconteceu em
  01/12/2026, com `Grimório`→`API` e `web`→`WEB` trocados só no painel). Volume `api-volume` em `/data`, sem domínio
  público, `URL_PUBLICA` apontando para o domínio do web. Healthcheck `/api/ping`.
- **`Postgres`**: template do Railway.

Cada serviço tem `watchPatterns` na própria pasta: `git push` na `main` só reconstrói quem mudou.
Mexer na tela não reinicia a JVM. Volume e banco não são tocados por deploy. Antes do `apply`,
leia o `plan`: mudança no volume, no `volumeMounts` ou no nome de serviço aparece como destrutiva.

Estático (JS, CSS, templates, fontes, pdf.js) sai do Caddy com `Cache-Control: no-cache`, `ETag` e
`Last-Modified`: o navegador guarda e pergunta se mudou (304). Não troque por `max-age` enquanto os
arquivos não levarem hash no nome: quem abriu antes de um deploy ficaria com o JS velho. A mídia sai
da api `private` com `Last-Modified`: imagem (`MiniaturaController`) com `max-age` de 5 minutos e PDF/áudio com 1 dia, porque um arquivo pode ser trocado no mesmo caminho e, com prazo longo, o navegador mostrava o velho.

O Caddy confia no `X-Forwarded-*` de quem chega (`trusted_proxies`, só o proxy do Railway alcança o
web) e repassa para o Spring (`server.request.header.forwarded.strategy: framework`, o antigo
`forward-headers-strategy`): é assim que o IP de quem pediu chega ao freio de login e o `https` original aos links.

**A api só responde 401, nunca manda ao login.** A sessão anda só por cookie (`tracking-modes: cookie`): antes, o
redirect do `formLogin` saía como `/pages/login.html;GRIMORIO=…`, com o id da sessão na barra e no histórico, e o
Caddy ainda tira o `;GRIMORIO=` de link antigo.

O `-Xmx512m` no `api/Dockerfile` é de propósito: sem ele a JVM enxerga o teto do plano,
assume dezenas de gigas de heap e nunca devolve memória.

- **Bucket `midia`**: os arquivos originais (ver "Modelo de dados"). Declarado em `railway.ts` com
  `bucket("midia", { region: "iad" })` (região não muda depois de criado), e as credenciais chegam à api
  por referência (`S3_ENDPOINT`, `S3_BUCKET`, `S3_KEY`, `S3_SECRET`): nenhum segredo no repositório. O
  CI roda o teste de API também contra um S3 de teste (`adobe/s3mock`).

Upload pelo app morre em arquivo que leve mais de 5 minutos subindo, limite do proxy
do Railway. Para livro grande: `railway volume -s "API" files upload "livro.pdf"
/midia/c1/pdf/LB.pdf` e depois **Reescanear o volume** em Biblioteca › Livros › Avançado: o
reescanear cataloga e copia para o bucket, e o **Liberar o volume** tira a cópia do disco depois.
