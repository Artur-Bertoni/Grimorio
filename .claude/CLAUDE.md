# Grimório

Painel de mesa de RPG, agnóstico de sistema. O app serve várias campanhas e
vários mestres. Spring Boot 4.2 / Java 25 no backend (`api/`); no front, o app em React 19 + TypeScript + Motion,
construído pelo Vite (`web/app/`), e as páginas públicas em HTML e JS puro (`web/site/`), tudo servido pelo Caddy.
PostgreSQL em produção e H2 em arquivo no local, esquema pelo Liquibase, deploy no
Railway em três serviços declarados em `.railway/railway.ts` (ver "Deploy").

O `README.md` apresenta o projeto e como subi-lo. Este arquivo é para quem mexe no
código: é o que não dá para descobrir lendo os arquivos, e principalmente o que já
quebrou em produção.

## Decisões do dono que não se refazem

- Os efeitos de cada tema ficam, inclusive nos blocos de leitura. Otimizar só o que não muda o desenho.
- O nome das faixas da trilha sonora não muda (o guia e a mesa citam o caminho).
- Mudança de comportamento (o que a tela faz, não só como fica) se pergunta ao dono antes.
- **Uma nota nas Novidades por dia, no máximo, sempre em dia** (18/12/2026; em dia desde 19/12/2026): ao fim de cada
  pedido que muda o que a pessoa vê, cria a nota do dia em `web/site/texts/updates/` ou, se ela já existe, só a atualiza, para
  ela estar pronta quando o dono commitar; curta, em linguagem de quem usa e dizendo onde cada coisa está
  (ver "Novidades"). **Um commit leva uma nota só** (22/12/2026): se já há uma nota sem commit (`git status` mostra `??`),
  de um dia anterior, ela vira a de hoje (data atual, itens novos somados), em vez de nascer outra.
- Dourado é do botão primário; nada mais usa o dourado como fundo.
- **O app é React + Motion em TypeScript, com build pelo Vite** (12/12/2026), em `web/app/`. As páginas públicas
  continuam sem build (modelos do Caddy, HTML e JS puro em `web/site/`). Biblioteca nova no app se combina antes
  (as que entraram: `libphonenumber-js` e `country-flag-icons`, no campo do WhatsApp, em 24/12/2026; as bandeiras são
  arquivos à parte, nunca embutidas no JS, por `assetsInlineLimit` no `vite.config.ts`).
- **A CSP não tem `unsafe-eval`** (12/12/2026; só o petite-vue do app antigo precisava). O PixiJS entra pelo
  `pixi.js/unsafe-eval` (o módulo que dispensa o eval) e o pdf.js 6 não usa eval. Biblioteca que precise de eval ou de
  worker criado por `blob:` não entra.
- **Imersão tem quatro níveis** (16/12/2026): Épico, Equilibrado (o antigo Completo, padrão), Mínimo (o antigo Suave,
  padrão de quem pediu menos movimento no sistema) e Desligado (Configurações › Imersão). Mínimo troca deslocamento por
  esmaecimento curto. Escolha explícita da pessoa vale mais que o pedido do sistema.
- **Cada tema é um mundo** (16/12/2026): ambiente vivo, movimento, transições, reações aos eventos do jogo, sons e
  palavras próprios, em `web/app/src/immersion/` (ver "Imersão"). Dados em 3D com Three.js + cannon-es, sob demanda.
- **A tela é toda usada, sem limite de largura** (23/12/2026): nada de faixa central com bordas vazias, nem em monitor
  ultralargo. O `main`, o topo do app e o do site e o `.larg` das páginas públicas não têm `max-width`. O que sobra vira
  colunas (`repeat(auto-fill, minmax(min(100%, Nrem), 1fr))` ou `columns: Nrem`), nunca linha de texto comprida: o texto
  corrido guarda a largura de leitura (`.prose`, `.lead`, `.sectxt`), e Novidades, Privacidade, Termos e os guias mantêm a
  coluna no meio, larga (23/12/2026, pedido do dono: menos quebras de linha): `.novidades`, `.nvfiltro` e `.perguntas` em
  64rem, `.artigo` em 60rem, `.lead` e `.sub` em 56rem, e o `h1` do site em `--h1-larg` (por estilo, uns 19 a 23em, com
  `text-wrap: balance`). Em Configurações, cada parte (`.fld`) é uma célula da grade de `.ajbody .parte`; tabela, grade larga e o
  que não é parte ocupam a linha toda. Tela nova: confira em 2560px que o espaço vira colunas. A exceção é Configurações ›
  Conta e as Configurações da campanha (23/12/2026): uma coluna só, com a prévia ao lado (`ColunaComPrevia`, em
  `features/settings/column-preview.tsx`): na Conta, o cartão do perfil como os outros o veem; na campanha, o cartão do Descobrir.
- **Social** (23/12/2026): perfil (foto, bio, sistemas que conheço), amigos, conversa e campanhas abertas no Descobrir
  (ver "Social" em "Modelo de dados"). Ninguém lista as contas: amigo se acha pelo login exato ou clicando em quem divide
  mesa, e só vira amigo com o pedido aceito. A conversa é só texto, um a um, guardada por um ano, com Bloquear. O perfil
  mostra as campanhas que a pessoa escolher (todas, ou só as abertas e as em comum). Tornar a campanha pública pede
  e-mail, confirmado por link (sem SMTP, vale sem confirmar). O Descobrir é só para quem tem conta. **Grupos, contato e
  Discord** (23/12/2026): grupo de conversa com nome e foto, de até 20 pessoas, administrado por quem criou (renomeia,
  troca a foto, chama e tira gente, passa a administração; qualquer um sai), onde só entram amigos e quem divide mesa com
  quem chama. WhatsApp e Discord no perfil, vistos só por amigos e quem divide mesa (o *Contatar*). O Discord liga por
  OAuth, e quem ligou também entra por ele; conta nova pelo Discord vale (com o aceite dos termos). **Entrar com o Google**
  (23/12/2026) vale do mesmo jeito, e o e-mail verificado do Google entra na conta (ver "Contato, Discord e Google").
- **Textos fixos do site moram no repositório** (23/12/2026): privacidade, termos, apoiadores e as notas de Novidades são
  `.md` em `web/site/texts/`, e só quem mexe no código os muda; não há tela para editá-los nem cópia no banco (a migração
  `007-texts-to-repository.sql` apagou as chaves `texto.*` da `config`). Os guias públicos continuam no banco.
- Pastas e arquivos têm nome em inglês, componente React inclusive (`TopBar.tsx`); identificadores, textos e rotas
  continuam em português (`function Topo`). Endereços públicos (`/sobre`, `/privacidade`, `/termos`, `/guias/…`,
  `/apoie`), o cookie `GRIMORIO_LEMBRAR` e as chaves `grim_*` do `localStorage` não mudam de nome.

## Interface pronta

Mexeu em HTML, CSS, TS ou JS da interface? Antes de dar por pronto: olhe em 390px, 1366px e numa tela
larga; confira o estado vazio e o carregando; ande só com o teclado (foco visível, Esc, Tab preso nas
janelas); e confira o toque (área de 40px, nada que dependa de passar o mouse). As regras estão em
"Escalas, controles e camadas" abaixo.

## Rodar

```bash
cd api
mvn -DskipTests package     # gera api/target/grimorio.jar
mvn spring-boot:run         # a api em http://localhost:8080 (só /api e /midia)
cd ../web/app && npm install && npx vite   # o app em http://localhost:5173, com /api e /midia repassados à api
```

O Vite serve o app com a tela atualizando a cada arquivo salvo, mais `web/site` como pasta pública e o `/login`;
as páginas públicas que usam modelo do Caddy saem cruas nele. Para ver tudo como em produção: `npx vite build --watch`
em `web/app` e `docker compose -f config/docker-compose.yaml up web` (http://localhost:8000), que é a imagem do Caddy
com o `Caddyfile`, as pastas de `web/site` e o `web/app/dist` montados: F5 basta. `API_URL` aponta outra api nos dois.
O compose não constrói imagem de propósito: com um antivírus que inspeciona o HTTPS (o Norton faz isso), o `npm`
dentro do Docker não confia no certificado e o build para.

A api sozinha não serve tela nenhuma: quem serve o app, as páginas públicas e a 404 é o Caddy
(`web/config/Caddyfile`), que repassa `/api` e `/midia` para ela. Sem `DATABASE_URL` ela cai para H2 em
arquivo dentro de `api/dados`. Nenhuma conta é criada no boot: abra o site e clique em **Criar uma conta**,
e a primeira vira a administradora do sistema.

Não existe suíte JUnit. O que existe (teste de unidade do app pelo Vitest, teste de API contra o jar de verdade e teste de tela)
é descrito em "Como testar". `npm run build` em `web/app` roda o `tsc -b` antes do Vite: é ele que pega tipo errado. `npm run
check` roda os cinco guardas que o CI também roda: tipos, testes de unidade (`npm run test:unit`), lint (ESLint, com a fronteira
entre áreas), formato (Prettier) e ciclos de import. O lint e o Prettier
moram em `scripts/lint/` (um `npm install` lá, uma vez): o `typescript-eslint` ainda não aceita o TypeScript 7, então o
pacote do lint traz o 6.0 só para ler o código, e o app continua compilando com o 7. `npm run format` formata o TS, o TSX e o CSS do
app e o `site.css` (desde 23/12/2026, a pedido do dono; a configuração é `web/app/.prettierrc.json`). Um `/* NOSONAR */` no CSS vai
na linha da declaração, não depois da chave. Não há hook de commit: o CI confere.

## Mapa do código

```
.claude/CLAUDE.md     este arquivo
.github/workflows/tests.yml   o CI
.railway/railway.ts   os serviços do Railway (WEB, API, Postgres), o volume, o bucket e as variáveis
api/                  serviço "API": pom.xml, Dockerfile, docker-entrypoint.sh, src/
web/                  serviço "WEB": Dockerfile (constrói o app e copia o dist para o Caddy), config/Caddyfile, app/, site/
config/docker-compose.yaml   o web (Caddy com web/site e o app construído montados) e um Postgres opcional
scripts/api-test/     teste de API (test.mjs)
scripts/ui-test/      teste de tela: stub, harness, áreas, capturas e gerador de ícones
scripts/tools/        pix.mjs (gera o Pix copia e cola; o teste de API usa o CRC dele) e cycles.mjs (ciclos de import na carga)
scripts/lint/         ESLint e Prettier do app (pacote próprio, com o TypeScript 6.0 só para o lint)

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
              SuporteService, ModelosDeEmail (monta os e-mails), GuiaService, MetricaService, CanalSse,
              CampanhaEventos e TrilhaDaMesa (a faixa que o mestre toca para a mesa, na memória)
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
  service/social/ PerfilService (foto, bio e quem pode ver o perfil), AmizadeService (amigos, bloqueio e conversa),
              DescobrirService (campanhas abertas, divulgação e pedidos de entrada), Notificador (o aviso de cada
              coisa: SSE da conta, push e e-mail), ContaEventos (o SSE de cada conta), PushService (Web Push),
              GrupoService (grupos de conversa) e EntradaExterna, a base do OAuth de DiscordService e GoogleService
  web/        um controller por área, todos sob /api; MidiaArquivoController serve /midia
api/src/main/resources/application.yml
api/src/main/resources/seguranca/senhas-comuns.txt   as senhas comuns que o cadastro recusa (SecLists, MIT; a licença vai no topo)
api/src/main/resources/emails/   os modelos HTML dos e-mails (base.html e um arquivo por e-mail, ver "Suporte")
api/src/main/resources/db/changelog/   changelog.yaml (a lista, em ordem) e sql/ (as migrações do Liquibase)

web/app/      o app: index.html, vite.config.ts, package.json e src/
  src/main.tsx     a partida: o CSS na ordem da cascata, o nível de movimento, os eventos da página, o tema,
                   a navegação e o render
  src/app/         a casca: App (que tela para cada rota), TopBar, lazy (telas sob demanda), page-events (conexão,
                   fundo parado, detalhes que abrem, erro sem dono), SaveStatus
  src/shared/      o que várias áreas usam, e que não importa de nenhuma área (a regra de fronteira do lint confere):
    state/         as lojas e o estado da campanha: store (a loja), app-store e state (sessão, campanha, mesa), guide
                   (o guia), catalog (livros, faixas e imagens da campanha), live e live-status (SSE), saving, undo,
                   pages (paginação), wakeup, usage
    lib/           api, transfer (envio e download), text, paths, viewport, vocab, media (IMG), shortcuts
    navigation/    routes (endereço ↔ rota) e navigation (histórico, Voltar, rolagem)
    ui/            peças de tela: page (Cabeca, Campo), pagination, sortable, subnav, floating-panel, masonry, hint
                   (o ⓘ), icons, Logo, empty, loading, guide-button, guide-gate e stage (a entrada direcional das telas)
    layers/        o que abre por cima: layers.ts (a pilha de janelas, menus e avisos), LayerHost (quem desenha),
                   confirm, chooser, task (tarefa longa), focus, unsaved-guide, wakeup, news-notice
    forms/         form.tsx (o formulário genérico) e image-picker
    edit/          inline.tsx, a edição no lugar
  src/features/    uma pasta por área, com a tela, as regras, as janelas e os formulários dela:
    campaigns/     CampaignList, CampaignHome, PendingScreen, package, Discover e discover-window (o Descobrir)
    sessions/      Sessions, Session, session-state, session-list, summaries, scene, scene-window, session-board,
                   session-panel, initiative, session-forms
    cast/          Cast, cast-state, cast-forms, viewer
    library/       Library, BookIndex, open-book, pdf, pdf-compat, pdf-reader, refs, search, search-window,
                   library-forms
    sheets/        SheetList, sheets, sheet (a janela da ficha), sheet-import, sheets-from-books (e a -window)
    map/           Map, a loja do mapa em quatro (map-options: ferramentas e listas; map-state: estado, seleção, camadas,
                   visão e leitura; map-live: SSE e polling; map-actions: o que grava), map-geometry, map-templates (o
                   catálogo de moldes, e a -gallery), templates/ (a
                   planta, a pintura e um arquivo por molde), map-turn, map-panel, map-forms e
                   engine/ (o motor em PixiJS: renderer, input, fog, paint, weather, effects, colors, theme-fx), num
                   pedaço próprio
    dice/          dice e dice-window
    soundtrack/    player e soundtrack (a janela)
    table/         Table, Players (Mesa › Jogadores) e release
    social/        social-state (amigos, grupos, conversas e o SSE da conta), social-panel (a barra lateral), chat-view
                   (a conversa, de amigo e de grupo), group-window (novo grupo e os detalhes), profile-window (com o
                   *Contatar*), photo (recorta a foto em 320px), PendingNotice (os pedidos no canto, na entrada) e push
    support/       support e storage-full
    settings/      Configurações, uma seção por arquivo (Profile e Divulgation entram na Conta e na campanha;
                   phone-field é o WhatsApp com a bandeira e a máscara, sob demanda); system/ é o grupo Sistema,
                   só para quem administra
  src/theme/       themes.ts (TEMAS e ESTILOS), apply.ts (aplicar e trocar o tema), preference.ts, scoped.ts (o tema de um
                   pedaço da tela só, como o do perfil)
  src/immersion/   a imersão: o manifesto de cada tema (themes/{pasta}/), o motor do ambiente, os eventos do jogo e as
                   reações, os Momentos do mestre, as preferências, os dados em 3D (dice3d/) e o ambiente do site (site.ts)
  src/motion/      level.ts (os quatro níveis), tokens.ts (durações, curvas, molas), sounds, vibration, Counter
  src/tour/        os guias: guides.ts (os passos), state.ts, Tour.tsx (o cartão), music.ts
  src/styles/      o CSS do app

web/site/     as páginas públicas, sem build
  pages/       home, about, legal (privacidade e termos), login, guides, guide, news (as novidades), 404 e 500 (o erro do
               Caddy, para quem navega, nunca em /api e /midia: o app conta com os 502, 503 e 504 de lá para esperar a api)
  components/  site-header, site-footer e site-guide-list, os pedaços das páginas
  css/site.css a folha das páginas públicas
  js/          site-*.js (a CSP não aceita script inline). site-theme.js também roda no app: veste o tema, resolve
               o nível de movimento e cuida da troca entre documentos; site-nav.js troca as páginas públicas no lugar
  images/      toda imagem: favicon e ícones (icon-*, gerados por scripts/ui-test/icons.mjs a partir do
               Logo.tsx), preview.png (a prévia do link), logo-* e pix-qr.png
  texts/       os textos que só se mudam no repositório: privacy.md, terms.md, supporters.md e updates/ (as novidades,
               um .md por atualização, ver "Novidades")
  meta/        manifest.webmanifest, robots.txt e sitemap.xml (os dois últimos são templates do Caddy)
  sw.js        o service worker do push, na raiz para valer no site inteiro (o compose o monta à parte)
  vendor/      as fontes (fonts.css e os .woff2), que o app também usa
```

Os endereços públicos não são os caminhos dos arquivos: o Caddy reescreve `/` (com o cookie de lembrar, o app em
`/app/index.html`; sem ele, `pages/home.html`), `/inicio`, `/sobre`, `/novidades`, `/privacidade`, `/termos`, `/login`, `/guias/`,
`/guias/{nome}`, `/favicon.ico`, `/robots.txt`, `/sitemap.xml` e `/manifest.webmanifest` para os arquivos. `/app/` e o
antigo `/pages/app.html` redirecionam para `/`; `/login.html` e o antigo `/pages/login.html`, para `/login`; o antigo
`/icons/…`, para `/images/…`. `components/site-*` e `texts/*` dão 404 pelo endereço. Os templates do Caddy (`templates`) valem só
nas páginas que a lista `@modelos` cita (o login, a privacidade e os termos inclusive).

Os nomes curtos abaixo (`shared/state/guide.ts`, `styles/tokens.css`) são relativos a `web/app/src/`; os das páginas públicas
(`pages/…`, `js/site-…`), a `web/site/`.

### O app: lojas, telas e pedaços

- **Cada área mora numa pasta de `features/`** (tela, regras, janelas e formulários dela); `shared/` tem o que várias usam e
  não importa de nenhuma área; `immersion/`, `motion/`, `theme/` e `tour/` são o núcleo, usado por todos (ADR
  `docs/adr/0001-estrutura-de-pastas.md`, e o resumo em `docs/ARCHITECTURE.md`). Import dentro da própria pasta é relativo (`./`);
  fora dela é `@/` (`@/shared/state/guide`), nunca `../`. De outra área só se importam os arquivos públicos dela (`PUBLICOS` em
  `scripts/lint/eslint.config.mjs`): arquivo novo que outra área precise entra lá, e o lint barra o resto. Não há barril
  (`index.ts` que reexporta): ele puxaria a tela de uma área para o pedaço de outra. Quando `shared/` precisa avisar uma
  área, a área se inscreve (`soltaAoSairDaCampanha` em `shared/state/state.ts`, `ouveATrilhaDaMesa` em `live-status.ts`),
  e nunca o contrário. Ciclo de import que roda na carga reprova o CI (`npm run cycles`).
- **Estado global mora em lojas pequenas** (`criaLoja` em `shared/state/store.ts`), lidas no componente por
  `useLoja(loja, seletor)` ou pelo gancho de cada uma (`useApp`, `useGuia`, `useNav`, `useCamadas`, `useEdicao`…) e
  fora dele por `loja.get()`. Nada de contexto do React para estado global.
- **A loja troca o objeto, nunca o muta.** `mudaGuia(g => …)` devolve um guia novo (`shared/lib/paths.ts` tem `grava`,
  `mudaEm`, `moverNaLista`, `uid`); devolver o mesmo objeto quer dizer "não mudou".
- **Telas descem sob demanda** (`preguicosa` em `app/lazy.ts`) e o build separa react e motion (`codeSplitting` em
  `vite.config.ts`): nenhum pedaço passa de 500 kB. Biblioteca grande só desce quando alguém abre o que a usa: o
  pdf.js por `carregaPdfjs()` (`features/library/pdf.ts`, que aponta o worker), o renderer do mapa no pedaço dele.
- **Troca de tela anima a saída**: a tela velha desmonta depois que a nova montou. Efeito que mexe em algo global
  (conexão, gancho de teste) não pode só desfazer no fim: conta quem usa (`usaConexao` em `features/map/map-live.ts`) ou
  confere que o global ainda é o seu. Pelo mesmo motivo `IMG()` usa a última campanha quando `cid` já é nulo.
- **O primeiro quadro já traz o topo**: o script do app sai com `blocking="render"` (plugin `primeiroQuadroComOApp` no
  `vite.config.ts`, porque o Vite tira o atributo) e `main.tsx` monta com `flushSync`. É isso que deixa o topo e o d20
  passarem do site para o app na troca entre documentos (ver "Tema, estilo e movimento").
- **Texto de pessoa nunca vira HTML**: o JSX escapa sozinho e o app não usa `dangerouslySetInnerHTML`. O destaque do
  termo achado na busca sai de `partesMarcadas()` em pedaços, não em HTML.
- **A ordem dos `import` de CSS em `main.tsx` é a cascata**: `tokens.css` primeiro, as folhas de layout, `controls.css`
  antes de `skin.css`, de `skin.css` em diante o tema (`styles.css`, `immersion.css`, `moments.css`), `app.css` (o que
  só o app novo tem) e `motion.css` (os níveis de movimento) sempre por último.
- **Escuta global da página** (conexão caiu e voltou, `html.quieto` depois de 20 s parado, `abriu` no `<details>`
  aberto, aviso de erro sem dono) mora em `app/page-events.ts`. O CSS conta com essas classes: o app antigo as ligava
  e elas quase ficaram para trás na troca.

### Escalas, controles e camadas

- **Valor solto não entra em regra nova.** Letra é `--fs-1`…`--fs-7` (12px é o piso), espaço é
  `--s-1`…`--s-8` (base de 4px), canto é `--r-xs`/`--rb`/`--rc`/`--r-pill`, sombra é `--e1`
  (cartão) / `--e2` (menu, painel, aviso) / `--e3` (janela), camada é `--z-*` e tempo é
  `--dur-1/2/3` com `--ease`. Tudo em `styles/tokens.css` (as sombras em `skin.css`, porque dependem
  de `--sh`); no TS, o tempo vem de `DUR`, `CURVA` e `MOLA` (`motion/tokens.ts`). Efeito longo de momento ou de tema
  fica fora da escala de propósito. Ponto de quebra só 360, 600, 900 e 1280, sempre `max-width` (no TS, `CELULAR` e
  `ESTREITA` de `shared/lib/viewport.ts`, com `useMedia`); a escala está comentada em `tokens.css`. Entrelinha é `--lh-*`,
  espaçamento de letra `--tr-*` e peso `--fw-*`.
- **Botão, aba, campo, chip e aviso moram só em `styles/controls.css`.** Quatro variantes (`.btn`,
  `.btn.sec`, `.btn.dang`, `.btn.fant`) em três alturas (40, 32, 24px); o pequeno ganha área de
  toque invisível. Não crie outra classe de botão: use uma variante e um tamanho (`.btn.m`).
- **Campo tem uma altura só (32px, letra de 14px)** em janela, Configurações e ficha. **Liga/desliga é
  interruptor** (`<label className="sw"><input type="checkbox" role="switch">`); caixa de marcar fica para
  escolher vários itens de uma lista. Os dois têm o desenho do site (nunca o do navegador) e, ligados,
  clareiam em `--fg2`, sem dourado. Página de Configurações com várias partes tem um primário no máximo:
  o "salvar" de cada parte é `.btn.sec.m`. **Dado sensível que já foi salvo** (telefone, e-mail, senha) volta preenchido:
  `Campo` com `sensivel` (`shared/ui/page.tsx`) mostra o valor embaçado e um olho ao lado que o revela (na senha, o olho
  troca o `type`); `antes` põe um controle à esquerda do campo, dentro do mesmo grupo (a bandeira do telefone).
- **O primário é preenchido** (`.btn`: fundo dourado, texto `--sobre-gold`) e há no máximo um por
  região. Alternância ligada (`.ibtn.on`, `aria-pressed`) usa fundo `--bg4`, nunca dourado, para
  não competir com o primário. Ação destrutiva numa barra é `.tbtn.d.encerra` (texto, sem borda).
  Brilho de destaque é `--brilho`; borda de bloco é `--borda-bloco` (3:1 contra o fundo). O contorno de foco é `--foco`
  (hoje o dourado), nunca `--gold` direto.
- **Cor escolhida pelo mestre nunca é cor de texto** (território, categoria de trilha): passa como
  `--cor` para a borda e para um ponto; o texto fica em `--fg`.
- **Camada fixa no celular respeita `--barra-h`**: nada fixo ocupa a área da barra de abas (o
  teste confere). A altura do topo é `--hh`, que o `Topo` mede sozinho.
- **Caixa alta só em rótulo curto**: eyebrow, chip, rótulo de campo. Botão, aba, aviso e título
  de seção em caixa normal, e o texto do botão começa com maiúscula no próprio JSX (`Vm()`, não `vmin()`, no
  começo de um botão).
- **Controle nunca fica dentro de outro** (o axe acusa `nested-interactive`, e o leitor de tela se perde). Cartão que abre
  ao clicar e tem botões dentro é um bloco com um botão no título cujo `::after` cobre o cartão (`.cadabre` na lista de
  campanhas, `.cabre` no quadro da sessão), e os outros botões ficam acima dele. Cabeçalho que abre e fecha com
  controles ao lado não é `<summary>`: é um botão de título com `aria-expanded` (a cena do roteiro, `.scnab`). Nome
  acessível começa pelo texto visível: em vez de `aria-label`, complete com um `sr-only`.
- **Carregando dentro de uma seção é `CarregandoLista`** (`shared/ui/loading.tsx`, linhas de esqueleto com
  `role="status"`); a tela inteira esperando o guia é `EsqueletoLista`. Nada de "Carregando…" escrito à mão. **Lista que
  não carregou é `ErroAoCarregar`** (`shared/ui/load-error.tsx`): a mensagem e "Tentar de novo", que limpa o erro e pede de
  novo; erro de uma ação (salvar, enviar) continua sendo `aviso`.
- **Contraste é testado.** O teste de tela calcula 4,5:1 de `fg/fg2/fg3/gold` sobre `bg…bg4`,
  3:1 de `--campo-borda`, o texto sobre `--blood` e `--gold` e o `--blood2` sobre `bg4` e sobre o fundo tingido do
  botão de perigo nos 15 temas, nas duas paletas de cada um (a `v` e a `alt`), e falha com `rgba(`, `hsl(`
  ou hex fora de definição de token, também no `theme.css` de cada tema (hex só dentro de `url("data:…")`). Tema novo
  precisa de `sobre-blood`, `campo-borda` e da paleta do outro esquema (`alt`).
- **Tudo que abre por cima passa por `shared/layers/layers.ts`**, e `LayerHost.tsx` desenha. `janela(titulo, corpo, o)` já é
  um diálogo (role, aria-modal, foco preso, fundo `inert`, foco devolvido a quem abriu); com `o.origem` ela nasce do
  elemento que a abriu e volta para ele, e no celular é uma folha de baixo que fecha arrastando. Menu solto é
  `menu(ancora, titulo, itens, escolheu)`; o que não tem volta usa `confirmar(texto, {titulo, sim})`, que devolve
  Promise (nunca `confirm()`/`prompt()` do navegador); o resto usa `comDesfazer(msg, fn)` (`shared/state/undo.ts`).
  **Ação demorada** (enviar PDF, faixa ou imagem pela Biblioteca, procurar arquivos novos, reler capítulos, importar ou
  exportar pacote, criar campanha de modelo ou pacote, enviar modelos, importar ficha de PDF) passa por
  `tarefaLonga(titulo, texto)` (`shared/layers/task.tsx`): janela com a barra (`<progress>`), sem X, Esc nem Voltar, e o
  navegador pergunta antes de fechar a aba até terminar. `t.passo(texto, fração)` (fração `null` é barra sem medida),
  `t.envio(texto)` devolve o progresso do `upload()` (`shared/lib/transfer.ts`) e passa a "processando" ao chegar a 100%, e
  `t.fim(msg, tipo, erros, depois)` mostra o resultado com Ok (`depois` roda ao fechar). Download grande usa
  `baixarComProgresso(url, nome, t)`; o zip do pacote não tem tamanho, então o servidor manda `X-Tamanho-Estimado`.
  Aviso é `aviso(msg, "ok"|"erro"|"aviso")` (sem tipo, ele adivinha pelo começo da frase; `avisoAcao(msg, rótulo, faz, {tipo,
  duracao})` leva um botão) e fica numa pilha no canto de cima à direita (no mapa, abaixo da barra, que o mapa mede em
  `--barra-mapa`: o aviso não cobre o *Mais*). Um traço em volta do aviso (`.tcontorno`, com a
  ponta do tema correndo por ele, `.tponta`) mostra quanto tempo falta e para com o mouse ou o foco em cima. A entrada é a
  `aviso.entra` do tema e a saída, a mesma animação ao contrário; enquanto ele está na tela, cada `theme.css` anima a
  `.tamb` (decisão do dono, 18/12/2026). Atalho de teclado é `atalho({tecla, ctrl, quando, faz})`, ou
  `useAtalho(...)` dentro de componente (`shared/lib/shortcuts.ts`): ele já respeita campo de texto, janela aberta, guia e a
  preferência `grim_atalhos`. Tecla de navegação dentro de janela confere `teclaDaCamada(e, id)`.
- **Cada tela tem endereço** (`shared/navigation/routes.ts`, hash: `#/c/{id}/elenco/npcs`). `navega(rota)` grava o endereço; o
  Voltar do navegador fecha o guia ou a janela de cima antes de voltar uma tela (`aoVoltar` em `shared/navigation/navigation.ts`), e
  o F5 reabre onde a pessoa estava. Sem endereço (quem acaba de entrar no site) a partida é sempre a lista de campanhas
  (`#/campanhas`), nunca a última mesa aberta; a exceção é o link de convite, que entra direto na campanha que convidou.
  Tela nova entra em `View` e `NOME_TELA` (`routes.ts`), em `abasDaCampanha` se tiver aba, na escolha de tela do
  `App.tsx` (com `preguicosa`), em `tituloDaTela` e em `telasDeUso()`. Na troca de tela o foco vai ao `h1`.
- **No celular, a sessão tem barra de jogo** (`.sessbarra`: Painel, Iniciativa, Liberar e ⋯) acima
  das abas, e o painel abre como gaveta com véu. Rolando para baixo as duas barras descem para fora da tela e
  voltam ao rolar para cima, perto do topo e do fim, com o painel aberto ou com o foco numa delas (classe
  `barras-fora` no `body`, em `features/sessions/Session.tsx`); cada botão aciona o controle de verdade (`#iniBtn`, `#libBtn`),
  que continua existindo. Configurações até 900px é uma lista de seções, cada uma numa tela com voltar (o endereço
  sem seção é a lista). Na tela larga a grade da Campanha se acomoda por `useArranjo(ref)` (`shared/ui/masonry.ts`)
  enquanto o navegador não tiver `masonry`. Painel solto (quadro, rolagens) é `PainelSolto`
  (`shared/ui/floating-panel.tsx`), com o botão "Posição e tamanho" como alternativa ao arraste.
- **Abaixo de 900px as abas viram a barra de baixo** e Trilha, Dados, Rolagens e Configurações
  vão para o menu "Mais" (`#btnMais`). O jogador não tem aba "Mesa": as seções da mesa são as
  abas dele; na barra de baixo cabem 4 e o resto vai para a aba "Mais". Entre 901 e 1280px, com mais de oito abas (as do jogador), da oitava em diante elas vão para uma aba "Mais" no topo (`limiteDeAbas` em `app/TopBar.tsx`). Ícone de aba novo é um
  ramo de `IconeAba` em `shared/ui/icons.tsx`.
- **Com uma faixa tocando (`#nowbar`) o topo cede espaço numa ordem** (`styles/base.css`): primeiro o nome da faixa
  (reticências; a faixa encolhe antes de tudo), depois o rótulo de Trilha e o `/` da busca; até 1280px também o Repetir
  (que fica na janela da trilha), a palavra "Grimório", que some inteira e nunca corta no meio (fica o d20), a largura
  guardada do "Salvo" e os botões, que passam de 44 a 40px. O nome da faixa não conta no tamanho mínimo do topo
  (`contain: inline-size` no `.nbname`). Peça nova
  no topo se confere com a trilha tocando, de 900 a 1440px.
- **Lista que pode crescer sem limite é paginada**: `usePaginacao(nome, lista, porPagina, rotulo)`
  (`shared/ui/pagination.tsx`) devolve `{itens, ini, pagina, nav}`, e o `nav` vai depois da lista. Índice que aponta
  para a lista inteira vem de `comIndice(lista)` (o índice do `map` conta só a página). Busca ou filtro novo chama
  `paginaInicial(nome)`; item criado no fim da lista, `paginaFinal(nome)` (`shared/state/pages.ts`). A página de cada lista
  zera ao entrar em outra campanha. Não pagina o que se reordena arrastando nem os painéis do mapa.
- Imagem em lista ou miniatura usa `IMG(caminho, "mini")` (`shared/lib/media.ts`): o servidor gera e guarda a versão de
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
  `shared/state/guide.ts`): guia gravado num formato anterior abre a tela de erro e **não é regravado**,
  para nunca sobrescrever conteúdo que o código atual não entende.
- **mesa** (`chave = "mesa"`): o recorte que o jogador vê. Resumos, evidências
  liberadas, quem é quem, locais, vocabulário, referência, tema, nome da IA.

O app guarda o guia em `lojaGuia` (`shared/state/guide.ts`) e a mesa inteira em `lojaApp.mesaBruta` (`shared/state/state.ts`). O guia
muda por `mudaGuia(fn)` ou `mudaCampanha(fn)`; a mesa, por `salvarMesa(mudancas)` (só o mestre). Os dois gravam depois de
uma pausa (700 e 500 ms) com PUT e versão; em 409 pegam a versão nova e repetem uma vez. Carregar normaliza o guia
(`carregaGuia`): o que faltar ganha o padrão, e uma campanha em branco abre numa tela de primeiros passos.

**O guia que não salvou fica no aparelho**: cada mudança grava uma cópia em `grim_gm_{cid}` (`{copia:1, base, em, guia}`,
com `base` = a versão do servidor de que ela partiu), e a gravação que dá certo a apaga. Ao abrir a campanha, cópia
diferente do servidor abre "Mudanças não salvas" (`shared/layers/unsaved-guide.tsx`): Recuperar grava a cópia, Descartar a
apaga, Esc deixa para depois; se a versão do servidor não é mais a `base`, a janela avisa que recuperar troca a versão
de agora. Cada envio leva o guia de quando foi pedido (sair da campanha logo depois de mudar ainda grava), e `carregaGuia`
espera a fila de envios antes de ler. A cópia do app antigo (o guia cru, sem `copia`) é apagada ao abrir o app.

**O cartão da lista de campanhas mostra a sessão da vez** sem abrir os documentos: cada gravação do guia
ou da mesa (`DocumentoService.gravar`) resume a última sessão encerrada, ou a próxima, em
`campanha.sessao_guia` e `sessao_mesa` (`UltimaSessao`), e `/api/campanhas` manda a do papel de quem
pede. Coluna nula é campanha de antes delas: a lista calcula uma vez e guarda.

A mesa também carrega o que o jogador precisa para as partes de jogo: `tema` (o tema
sugerido pelo mestre), `ini` (o espelho público da iniciativa, com NPC oculto virando
"???") e `fichaModelo`/`fichaFormula` (os campos e a rolagem das fichas). A mesa é lida e regravada inteira
(`mesaBruta`), então chave nova não some; `derivaMesa()` só tira dela o que a casca usa (tema, título, vocabulário).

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
  plano, o que ainda não foi (`migrarParaCofre`, só copia). **Liberar o volume** (Configurações › Sistema ›
  Visão geral) apaga do volume o que o cofre já tem com o mesmo tamanho. O "Procurar arquivos novos" da Biblioteca
  segue o mesmo caminho: arquivo posto direto no volume (`railway volume files upload`) é catalogado e copiado.
- `/midia/c{id}/…` é servido por `MidiaArquivoController`, depois de `MidiaAutorizacao`: trecho por
  trecho do cofre (Range, que o pdf.js e o `<audio>` usam), ETag = hash, `private`. O caminho é lido uma vez só, por
  `CaminhoDeMidia.de()` (a autorização e o controller usam o mesmo: decodificar diferente nos dois já deixou o jogador
  baixar imagem de mapa trocando o espaço por `+`). Toda resposta leva uma CSP própria com `sandbox` e o tipo vem de
  `TipoDeArquivo.paraServir()`, pela pasta e pela extensão (extensão fora da lista sai como download).
- **O envio confere o conteúdo** (`TipoDeArquivo`, 19/12/2026): imagem só com extensão da lista e os primeiros bytes
  do formato (SVG inclusive, que só é aberto direto com a CSP em `sandbox`), áudio idem, PDF começa com `%PDF-`. O
  pacote deixa de fora a imagem que não passa e importa o resto; quem confere antes de chamar método `@Transactional`
  é o próprio pacote, porque a exceção lá dentro marcaria a transação inteira para desfazer.
- PDF repetido não é reprocessado: `IndexadorPdf.copiarIndiceDoGemeo()` copia o índice de busca da cópia
  já indexada, trocando sigla, nome e `publico` para a campanha que recebe.
- O painel do administrador (`/api/admin/sistema`) mostra onde os arquivos estão, o que falta copiar
  e o que o volume pode liberar (mídia e zips de modelo somados); nada disso aparece para mestre ou jogador.
  Um bucket S3 não tem capacidade: o Railway cobra por GB guardado (o Hobby vai até 1 TB). A barra do cartão
  do bucket mede contra o limite que a administração define nele (`cofre.limiteGb` na tabela `config`).

Antes de gravar, o servidor confere o espaço livre no disco onde o envio passa (o cache). Sem
espaço responde **507** com `codigo: "armazenamento-cheio"`, e a tela mostra `avisoArmazenamento()`
(`features/support/storage-full.tsx`) com o caminho para o suporte.

**Senha** (NIST SP 800-63B, 23/12/2026): 8 caracteres ou mais, sem regra de composição (letra, número, símbolo), e
`UsuarioService.validaSenha` recusa a igual ao login, a só de espaços, a acima de 72 bytes (o teto do BCrypt) e a que está em
`senhas-comuns.txt` (`SenhasComuns`, sem diferença de maiúsculas). A lista fica no jar: consultar um serviço de senhas
vazadas mandaria dado para fora e mudaria a política de privacidade. A tela repete só o que dá para conferir sem a lista
(`faltaNaSenha` em `features/settings/Account.tsx` e em `js/site-login.js`, com as mesmas frases).

**Conta**: o e-mail é opcional e só serve para redefinir a senha (`/api/publico/senha/esqueci` e
`/redefinir`, token de uma hora guardado só como hash; sem SMTP a tela manda pedir à
administração). A resposta do "esqueci" é a mesma exista a conta ou não. Tours vistos ficam na
conta (`usuario.tours`). **Trocar o e-mail pede a senha atual** (`senhaAtual` no `PUT /api/perfil`, senão 403
`codigo: "senha-atual"`), e **trocar a senha derruba as outras sessões** (19/12/2026): `ContaDoPedido` guarda na sessão uma
digital do hash da senha e, se ela mudou, responde 401 `sessao-encerrada`; quem trocou ganha a digital nova
(`ContaDoPedido.lembraSenha`). Vale também para a senha trocada pela Administração. **Verificação em duas etapas** (só
para quem administra, 19/12/2026): TOTP de 6 dígitos (`DuasEtapasService`, `usuario.totp_segredo` e `totp_passo`, que
impede usar o mesmo código duas vezes), ligada em Configurações › Conta (`/api/admin/duas-etapas/iniciar|confirmar|desligar`;
desligar pede senha e código). No login, `LoginComDuasEtapas` (o único provedor de autenticação) responde 401
`duas-etapas` quando falta o código e `codigo-errado` quando ele não confere; o login (`js/site-login.js`) mostra o
campo do código. O QR é SVG gerado no servidor pelo ZXing (`com.google.zxing:core`); com `URL_PUBLICA` em https, o
endereço `otpauth` leva `image=` com o ícone do site, que só alguns aplicativos mostram (o Google Authenticator e o da
Microsoft mostram as iniciais), e só quem liga as duas etapas de novo ganha o endereço novo. **Aceite**: o cadastro exige marcar "li e aceito os termos e a privacidade" (`aceite: true` em `/api/registrar`; sem ele, 400
`codigo: "aceite"`) e grava `usuario.termos_aceitos_em`, a prova do aceite; conta criada pela Administração fica sem data.
**Não há banner de cookies de propósito**: os três cookies (sessão, `GRIMORIO_LEMBRAR`, `XSRF-TOKEN`) são necessários e o guia
de cookies da ANPD dispensa consentimento para eles. Cookie, script ou serviço de terceiros novo (análise, anúncio, pagamento)
muda isso e entra também em `texts/privacy.md`. **Privacidade e termos** moram no repositório (`web/site/texts/privacy.md` e
`terms.md`, cabeçalho com `titulo` e `atualizado`, corpo em Markdown) e só se mudam pelo código: o Caddy os monta em
`pages/legal.html` (`readFile`, `splitFrontMatter`, `markdown`) e eles abrem sem login em `/privacidade` e `/termos`, com o
topo e o rodapé do site. **Uso** (`metrica`) é contagem anônima por dia e evento, sem pessoa
nem campanha. **Conta cada entrada numa tela feita pela pessoa** (decisão do dono, 18/12/2026: o objetivo é saber as telas
mais e menos usadas). Conta o clique e o Voltar/Avançar, inclusive voltar a uma tela já vista no dia (Mesa, Sessões, Mesa
são duas na Mesa); não contam a mesma tela duas vezes seguidas, as trocas automáticas (`navega` com `substitui`, que o guia
e os redirecionamentos usam), nem a abertura do documento que não é de verdade (`aberturaDeVerdade()` em `shared/state/usage.ts` e
em `js/site-count.js`: F5, aba restaurada ou em segundo plano). A primeira contagem do dia em cada aparelho vai com
`novo: true` (o registro `grim_uso` = `{d}`, dividido entre o app e o site), que soma também o evento `pessoas`: é ele o
número de "Pessoas por dia". O dia é o de Brasília (`MetricaService.FUSO`), dos dois lados. A conta de administração não
conta (`atual.admin()` e `adminSeLogado()` em `SessaoController`), nem navegador automatizado ou robô. As linhas de antes
(cada carregamento contava, F5 e administração inclusive) saíram na migração `003-usage-count-reset.sql`, a pedido do dono. O app manda `tela:{nome}` (`shared/navigation/navigation.ts`) e as páginas
públicas mandam `site:{pagina}` por `POST /api/publico/visita` (sem conta, a única rota sem CSRF, só as páginas de
`PAGINAS_DO_SITE` em `MetricaService`, 120 por IP por hora). Quem quiser desliga em Configurações › Privacidade e acessibilidade
(`grim_metricas=0`, que o site também respeita). Configurações › Uso mostra o catálogo de `telasDeUso()`
(`features/settings/system/Usage.tsx`), zeradas inclusive, e cada nome leva à tela: tela ou página pública nova entra nos dois lugares.

**Social** (migração `006-social.sql`): `amizade` (quem pediu, para quem, pendente ou aceita), `bloqueio`,
`mensagem_chat`, `pedido_entrada` e `push_inscricao`, mais colunas em `usuario` (`foto`, `bio`, `sistemas`, `perfil_todas`,
`email_confirmado` e o token da confirmação, guardado só como hash, por dois dias) e em `campanha` (`publica`, `vagas`,
`resumo_publico`, `frequencia`, `esconde_lotada`).

- **Perfil**: a foto (até 512 KB, WEBP, PNG ou JPG, conferida por `TipoDeArquivo`; a tela recorta e reduz a 320px antes de
  enviar) mora no cofre como `perfil/{sha256}` e sai por `/api/usuarios/{id}/foto`, com a CSP em `sandbox`. Quem vê o perfil
  é `PerfilService.podeVer`: a própria pessoa, quem divide mesa, o amigo, quem tem pedido entre as duas e, quando ela
  mestra uma campanha aberta, qualquer conta; o bloqueio fecha. Fora disso, 404. Mesa › Jogadores e a barra lateral
  abrem o perfil numa janela (`abrePerfil`, `features/social/profile-window.tsx`).
- **Amigos e conversa** (`/api/amigos`, `/api/conversas/{id}`, `SocialController`): o botão ao lado da engrenagem
  (`#btnAmigos`, com o número do que não foi lido) abre a barra lateral (`janela` com `classe: "lateral"`, que entra pela
  direita e não vira folha no celular). Mensagem só entre amigos, sem bloqueio; a de mais de um ano sai na limpeza que
  `AmizadeService` faz a cada 12 h. Freio: 30 pedidos de amizade por hora e 40 mensagens por minuto, por conta.
- **Descobrir** (`/api/descobrir`, `DescobrirController`; a aba *Descobrir* em Campanhas, `#/campanhas/descobrir`): a
  campanha aberta é a que o mestre publicou em Configurações da campanha › Divulgação (capa, resumo, sistema, vagas,
  frequência e esconder quando lotar). O pedido de entrada leva uma mensagem opcional (20 por conta por dia); o mestre
  aceita ou recusa no aviso do canto, no link do e-mail ou em Configurações › Mesa e convites, e aceitar põe a pessoa
  como JOGADOR. Lotada, o botão vira "Sem vagas" e o servidor recusa.
- **Grupos** (migração `008-chat-groups.sql`: `grupo`, `grupo_membro` com `lida_ate`, `mensagem_grupo`; `/api/grupos`,
  `GrupoController`, `GrupoService`): até 20 pessoas (`MAX_MEMBROS`); quem entra é amigo ou divide mesa com quem chama, sem
  bloqueio entre os dois (`/api/grupos/candidatos`). Só quem administra (`grupo.dono_id`) renomeia, troca a foto
  (`grupo/{sha256}` no cofre, pelo mesmo `PerfilService.guardaImagem` da foto do perfil), chama, tira e passa a
  administração. Quem administra e sai passa o grupo a quem está nele há mais tempo; sem ninguém, o grupo e as mensagens
  somem. Mensagem e foto de grupo de que a pessoa não é parte respondem 404. O SSE da conta avisa `grupo` (mudou) e
  `mensagem-grupo`; o push leva a marca `grupo-{id}`. Conta apagada pela Administração sai de todos (`saiDeTodos`, chamado
  pelo `AdminController`: o `UsuarioService` não pode depender do `GrupoService`, que depende do `PerfilService`).
- **Contato, Discord e Google** (migrações `009-contact-and-discord.sql`: `usuario.telefone`, `discord_id` único,
  `discord_nome`, `sem_senha`; e `010-google-login.sql`: `google_id` único, `google_nome`): o WhatsApp é gravado com o código
  do país (sem `+`, vale `+55`) e o perfil manda `contato` só para a própria pessoa, o amigo e quem divide mesa
  (`PerfilService.contato`). **Entrar com** (pedido do dono, 23/12/2026): o Discord e o Google são OAuth atrás de uma base só,
  `EntradaExterna` (`DiscordService`, escopo `identify`; `GoogleService`, escopos `openid email profile`, lendo a conta pelo
  `userinfo`), e um controller só, `EntradaExternaController`, com o provedor no caminho (`{p:discord|google}`):
  `/api/{p}/ligar` (com conta) e `/api/publico/{p}/entrar` levam ao provedor com um estado guardado na sessão, por provedor
  (10 min, vale uma vez); a volta (`/api/publico/{p}/volta`) troca o código, liga a conta ou abre a sessão por `LoginDireto`
  (com o cookie de lembrar, pelo bean `TokenBasedRememberMeServices` do `SecurityConfig`), e sem conta guarda a identidade
  por 15 min para `/api/publico/{p}/criar` (login e aceite, na página de login). Os avisos voltam como `?{p}=código` (no login
  ou em `/#/configuracoes/conta`). Conta com duas etapas não entra por eles. Conta criada assim nasce `sem_senha` (uma senha
  sorteada que ninguém sabe): cria a senha sem a atual, troca o e-mail sem senha e só desliga o provedor depois de ter
  senha. **O e-mail do Google entra na conta** (decisão do dono, 23/12/2026), só se o Google o dá por verificado: a conta sem
  e-mail passa a usá-lo, já confirmado; a que tem o mesmo e-mail o confirma; a que tem outro continua com o dela. Google
  sem conta ligada cujo e-mail já é de outra conta não cria conta nem entra nela (`?google=email-em-uso`: entre com a senha
  e ligue o Google), para ninguém tomar conta alheia por um e-mail não confirmado. **O que o perfil mostra** (migração
  `011-profile-display.sql`, pedido do dono, 24/12/2026): `usuario.mostra_whatsapp`, `mostra_discord` (ligados de saída) e
  `mostra_google` (desligado), um interruptor cada em Configurações › Conta; o do Google põe no *Contatar* o e-mail da conta
  Google (`google_email`, gravado ao ligar e atualizado a cada entrada por ele, mesmo diferente do e-mail da conta).
  `perfil_tema` é o tema com que os outros veem o perfil (a janela e a prévia ao lado do formulário, por `theme/scoped.ts`:
  `peleLocal` monta as cores do tema no esquema de quem olha, `vestePele` as põe no elemento); vazio, vale o de quem abre. O
  Client ID e o Client Secret de cada um ficam em Configurações › Sistema › Integrações (`discord.clientId`,
  `discord.segredo`, `google.clientId`, `google.segredo`, os segredos em `SEGREDOS`), que mostra o endereço de volta a
  cadastrar. Os endereços dos provedores vêm de `DISCORD_URL` e `GOOGLE_URL` (só o teste os troca; `GOOGLE_URL` vazia é o
  Google de verdade). Provedor novo é uma classe que estende `EntradaExterna`, o nome dele no padrão do caminho e um ramo
  em `UsuarioService.poeFora`/`achaPorFora`.
- **Avisos da conta**: `Notificador` decide, para cada coisa, o evento `conta` pelo SSE da conta (`/api/eu/eventos`,
  `ContaEventos`, com uma fila de envio por conexão, como o `CanalSse`), o push e, no pedido de entrada, o e-mail ao mestre. O que
  ficou pendente (`/api/eu/pendencias`) aparece no canto na entrada seguinte (`AvisosDePedidos`) e é marcado visto.
- **Push** (Configurações › Privacidade e acessibilidade › *Notificações*): Web Push sem biblioteca (VAPID ES256 e
  `aes128gcm`, em `PushService`). O par de chaves nasce no primeiro uso, em `push.vapid.*` na `config` (a privada em
  `SEGREDOS`). O endereço da inscrição só é aceito nos serviços de push conhecidos (`SERVICOS`, `SUFIXOS`), para a api não
  virar ponte para outro endereço; até 10 inscrições por conta (a seguinte tira a mais velha), e a que o serviço dá por morta sai.

**Suporte** (`/api/suporte`, Configurações › Suporte): a mensagem é gravada na tabela `chamado`
sempre e enviada por SMTP quando ele está configurado em Configurações › Sistema (`smtp.*` na tabela
`config`; a senha nunca volta para o navegador). O destino padrão é `grimorio.suporte-email`.
A biblioteca de e-mail entra direto (`jakarta.mail` + `angus-mail`), sem o starter, com
versão fixa no `pom.xml`.

**Todo e-mail sai de um modelo HTML** (pedido do dono, 24/12/2026) em `api/src/main/resources/emails/`: `base.html` (a moldura,
com a logo `{site}/images/icon-192.png`, o título e o rodapé) e um arquivo por e-mail (`confirmar-email`, `redefinir-senha`,
`pedido-de-entrada`, `suporte`, `teste`), cujo `<title>` é o assunto. `ModelosDeEmail.monta(nome, dados)` preenche: `{{x}}`
escapado (quebra de linha vira `<br>`), `{{{x}}}` cru (só para o que o próprio servidor monta) e `{{#x}}…{{/x}}` some quando
`x` está vazio. Valor inserido nunca é relido como modelo. A versão em texto sai do próprio HTML, e o envio leva as duas
(`multipart/alternative` no SMTP, `html` e `text` no Resend e no Brevo). E-mail novo é um arquivo na pasta e uma chamada a
`SuporteService.enviarModelo(para, nome, dados)`. Os modelos são HTML de e-mail: tabela, estilo inline e cor em hex (não há
token nem folha de estilo), largura até 600px. O endereço do site é `URL_PUBLICA`; sem ela, o de quem pediu (a logo e o
rodapé somem se nenhum dos dois existe). O avatar do remetente na caixa de entrada não sai do e-mail: o Outlook mostra as
iniciais do nome, e o BIMI (que só Gmail, Yahoo e Apple leem) pede certificado de marca pago. **O envio em produção**
(24/12/2026) é pelo Resend, como `Grimório <nao-responda@rpggrimorio.com.br>`, com o domínio autenticado (DKIM em
`resend._domainkey`, retorno em `send`) e o rastreio de cliques e aberturas desligado: o Brevo reescrevia os links, e o da
senha passava pelo servidor dele. O que chega ao domínio (`contato@`, `nao-responda@`) o Email Routing do Cloudflare
encaminha para o Gmail da administração.

**Mapa (tabletop)**: fora do guia e da mesa, em três tabelas (`mapa`, `mapa_elemento` com `tipo`
TOKEN/DESENHO/PAREDE/FOG, `mapa_historico`, que guarda os 500 registros mais novos de cada mapa: `MapaBase.registra` poda
a cada 50 mudanças, por ação inteira) mais `mapa_explorado` (memória da névoa por jogador). A aba abre para todos (a trava WIP saiu em
01/12/2026). O pacote leva os mapas (`MapaPacote`: entram desligados e
sem dono nem ficha); modelos de campanha nunca os levam. Imagem de mapa não sai pela mídia para o jogador, só em
pedaços cortados pela névoa (`MapaTiles`). Na tela, o mapa é desenhado pelo PixiJS (`features/map/engine/`): luz e sombra das paredes,
névoa que se dissolve ao revelar, o clima que o mestre escolhe (`clima` nas regras do mapa: chuva, tempestade, neve,
neblina, cinzas) e os efeitos do tema; nada disso revela o que a névoa esconde. O mestre pode levar a visão de todos
até um ponto (`POST /mapas/{id}/leva`, aviso pelo SSE).
**Moldes de mapa** (o catálogo em `features/map/map-templates.ts`, a planta, a pintura e cada gerador em
`features/map/templates/`, galeria em `features/map/map-templates-gallery.tsx`): "Novo mapa" abre uma galeria de geradores (masmorra, taverna, nave…). Cada
um monta uma planta em casas com semente (a prévia, o "Gerar outro" e o mapa criado saem iguais); as paredes saem das
divisas entre zonas. O chão é pintado no navegador e enviado como imagem (o repositório não carrega arte); paredes,
portas, móveis que barram, marcações e tokens vão em `elementos` no `POST /mapas`, gravados na mesma transação do mapa.
O desenho tem a forma `livre` (traço à mão, até 100 pontos, sem encaixe); `traco` é do pincel de névoa, que tem largura.

**Ficha e token**: a ficha guarda o ícone em `img` e as **variações de token** em `tokens` (`[{id, nome, img}]`, a primeira
é a padrão; ficha antiga com uma imagem só em `token` vale como uma variação). O token ligado guarda a cópia delas em
`dados.vars` e a escolhida em `dados.variante` (no pôr, no ligar, no token que nasce de ficha pelo
mapa e a cada gravação da ficha via `MapaVida.imagemDaFicha`). No mapa, com só esse token selecionado, uma faixa em cima dele
troca a variação com um clique (`Variantes`, em `features/map/Map.tsx`); o servidor aceita só `variante`, do mestre ou do dono, e tira a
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

**Ficha pelos livros** (`features/sheets/sheets-from-books.ts`, janela em `features/sheets/sheets-from-books-window.tsx`, só o mestre): lê o índice de busca que o mestre já recebe e monta um
esboço de ficha sem IA, guiado pelos termos da campanha (`campanha.fichaBusca` no guia, editáveis; sem eles vale `FL_PADRAO`).

## Separação mestre/jogador

Isso é requisito, não detalhe. O corte é **no servidor**, nunca escondendo elemento na
tela:

- `/api/c/{cid}/guia` exige MESTRE naquela campanha.
- `MidiaAutorizacao` casa `/midia/c{id}/{pdf|audio|img}/…` contra o papel: mestre
  sempre; `img` para qualquer membro, menos a imagem de um mapa da campanha; `audio` para o jogador só a faixa que o mestre está tocando para a mesa
  (`TrilhaDaMesa.permite`, mais a anterior por 30 s, para o esmaecimento da troca); `pdf` só se `Midia.publico`.
  Caminho com segmento vazio, oculto (`.mini`), barra invertida ou NUL é recusado antes de tudo.
- **Trilha para a mesa** (`/api/c/{cid}/trilha`, `TrilhaController` e `TrilhaDaMesa`, decisão do dono, 18/12/2026): o
  mestre manda por PUT a faixa (o `id` da `midia`, nunca o caminho), se toca, a posição e o repetir; o servidor guarda na
  memória (um deploy esquece, e o jogador para de ouvir) e avisa `trilha` pelo SSE da campanha. O jogador lê por GET, já
  com a posição de agora, e toca junto (`ouveAMesa`, em `features/soundtrack/player.ts`); o volume e o pausar dele são só dele. Na
  janela da trilha, "Tocar para a mesa" (`grim_trilha_mesa`, ligado de saída) desliga isso para o mestre.
- O índice de busca é marcado por `publico` arquivo a arquivo. O jogador recebe só a
  parte pública.
- Rolagem de dado (`/api/c/{cid}/rolagens`): o servidor lê a fórmula (`2d6+3`, `2d20kh1`,
  `4d6dl1`), sorteia e decide quem vê. A de jogador segue `campanha.rolagensAbertas`; a do
  mestre, o que ele marcou na hora. Rolagem fechada de outra pessoa não sai do servidor para
  o jogador. Rolagem não vai para o mural, de propósito: ela tem o painel próprio
  (`features/dice/dice-window.tsx`). Pedido de teste do mestre é uma linha da mesma tabela com
  `pedido = true`.
- **Aviso em tempo real da campanha** (`/api/c/{cid}/eventos`, `CampanhaEventos`): SSE que só diz
  "a mesa mudou" (com a versão), "saiu rolagem" e "a trilha mudou", nunca o conteúdo; a tela lê pelas rotas de sempre.
  Rolagem fechada de outra pessoa não gera aviso para o jogador. Com o fluxo aberto, a pergunta de 6 em
  6 s vira reserva de 1 por minuto (`avisosAoVivo()`, em `shared/state/live.ts`); sem ele, volta ao ritmo
  normal. Mapa e campanha dividem `CanalSse`: papel conferido no banco a cada envio e uma fila de
  envio por pessoa (thread virtual), para uma conexão travada não segurar as outras. Mudança nova que
  o jogador precisa ver na hora publica ali, depois do commit.
- **Momentos** (`POST /api/c/{cid}/momentos`, `MomentoController`): só o MESTRE dispara (início de sessão, combate, fim
  do combate, descanso, nível, queda, mensagem); nada é gravado, sai só o evento `momento` pelo SSE da campanha. Com
  `para` (o id de alguém da mesa) a mensagem vai só para essa pessoa.
- **Social**: o pedido de entrada e a divulgação são do MESTRE da campanha; quem pediu vê só o próprio pedido. O SSE
  da conta diz só que algo chegou (com o id da conversa e a mensagem de quem escreveu para ela), nunca o de outra pessoa.
  Perfil, foto e conversa de quem não pode ver respondem 404, como a ficha. O WhatsApp e o Discord só saem no perfil
  para quem é amigo ou divide mesa, e o grupo só para quem está nele.
- **CSP com `default-src 'self'`, sem `unsafe-eval`** (completa desde 22/12/2026): conexão, worker, áudio e fonte só do
  próprio site; imagem também de `https:` (o guia pode citar endereço externo, e `IMG()` o deixa passar), `data:` e `blob:`;
  estilo inline aceito (o login e as páginas de erro têm `<style>`). Recurso de outro site (fonte, script, API, moldura)
  muda a CSP. Nenhum `<script>` inline nem `onclick=` em HTML (as páginas
  públicas ligam o evento no `js/site-*.js`). Ela sai em dois lugares que precisam andar juntos: o
  `web/config/Caddyfile` (páginas e estáticos, no trecho `(cabecalhos)`, que as páginas de erro também importam: o
  `handle_errors` não herda os cabeçalhos do bloco principal) e o `SecurityConfig` (respostas da api). O stub do teste de
  tela lê a mesma CSP do `Caddyfile`, e o teste falha com qualquer violação.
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
  disso a visita só não conta), a IA (60 perguntas e 20 fichas importadas por conta por hora; a pergunta tem até 4000
  caracteres) e o suporte (8 mensagens por conta por hora, contadas no banco). O IP é o `X-Real-IP` que o proxy do
  Railway põe: o Caddy o lê (`client_ip_headers`) e reescreve o `X-Forwarded-For` com ele, então o `X-Forwarded-For`
  que o cliente manda não escapa do freio. A contagem só por conta continua. `Freio.recusaSeExcedeu` devolve o 429
  pronto. Rota pública nova que crie algo ou mande e-mail entra no freio.
- **Registro de auditoria** (`security/Auditoria`, logger `grimorio.auditoria`): login, login errado ou freado (a conta
  vai como pseudônimo, nunca o login), senha e e-mail trocados, sessão derrubada, duas etapas, CSRF recusado, acesso
  negado e toda escrita em `/api/admin/**` (`AuditoriaAdmin`). Nunca senha, token, código ou segredo. Cada linha do
  log leva o id do pedido (`IdDoPedido`, que o Caddy manda em `X-Request-Id` e a api devolve).
- **No Railway a api não sobe sem banco nem com o bucket pela metade** (`BancoConfig`, `CofreConfig`): sem isso ela
  caía no H2 do disco ou na pasta, e os dados sumiam no deploy seguinte.
- **O cadastro é sempre aberto** (a opção de fechá-lo saiu em 01/12/2026); o freio por IP acima é o que segura
  script criando conta. O convite só decide em que campanha a conta nova entra.
- **Link que sai por e-mail usa `AppProps.urlPublicaResolvida()`** (`URL_PUBLICA` ou
  `RAILWAY_PUBLIC_DOMAIN`), nunca o cabeçalho Host: montar pelo Host deixava qualquer um receber o
  token de redefinição da senha alheia.
- A chave da API da Anthropic fica na tabela `config` e só o servidor usa. O navegador
  nunca a recebe, nem o do mestre.
- **Segredo guardado no banco é cifrado** (22/12/2026): a chave da IA, a senha do SMTP, a chave da API de e-mail, os segredos do Discord e do Google e a do
  "lembrar de mim" (`SEGREDOS` em `ConfigService`), mais o segredo das duas etapas (`DuasEtapasService`), passam por
  `CifraDeConfig` (AES-GCM, `cifra:v1:…`) com a chave da
  variável `CHAVE_CONFIG`; o boot cifra o que estiver em claro. No Railway a api não sobe sem ela; na máquina, sem ela,
  fica em claro. Segredo novo na `config` entra em `SEGREDOS`. Trocar a `CHAVE_CONFIG` esvazia esses valores (e desloga
  todos uma vez); quem tem as duas etapas perde o código e só entra depois de `update usuario set totp_segredo = null,
  totp_passo = null` na conta. A variável existe no Railway desde 22/12/2026 (`preserve()` no `railway.ts`).

Ao mexer em qualquer rota nova que devolva conteúdo, pergunte primeiro: um jogador
pode pedir isso? Se não, exija MESTRE no controller.

**Guias públicos**: não moram no repositório. A administração envia os `.md` em Configurações › Sistema › Guias do site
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
redirect, com `Vary: Cookie`), mais `/sobre`, `/privacidade`, `/termos` e os **guias** (`/guias/`, ver "Guias públicos" acima). Login, app e 404 continuam `noindex`. Quem já usou o app
neste aparelho (`grim_pele` no `localStorage`) e chega de fora pula da página inicial para o login (`js/site-home.js`;
vindo de um link do próprio site, fica), e `/?convite=`
sem cookie vai direto ao login com o token.
**O site tem cinco abas** no topo das páginas públicas (`components/site-header.html`): Início, Campanhas, Guias, Novidades e Sobre. O Caddy lê o
cookie de lembrar no modelo (`.Cookie`): com ele, Início é `/inicio` (o `/` dessa pessoa é o app), Campanhas abre o app e
aparece a engrenagem (`/#/configuracoes`); sem ele, Campanhas leva ao login e aparece o Entrar. A logo do app leva a `/inicio`
(decisão do dono, 02/12/2026), e a lista de campanhas fica na aba Campanhas. **O topo é um só** (decisão do dono, 03/12/2026):
nas páginas públicas, na lista de campanhas e dentro de uma campanha ele tem a mesma faixa, largura (a tela toda), altura, marca
(sempre "Grimório"; o nome da campanha fica no sobretítulo de cada página), abas no meio com o traço embaixo da atual e
botões sem borda à direita, com a engrenagem por último e só ícone. **As abas ficam no centro da tela** (decisão do dono,
23/12/2026): o topo é uma grade `1fr auto 1fr` (`.topin` no app, `.topo` no site), marca na primeira coluna, abas na do
meio (nunca encolhem: `min-width: max-content`) e as ações na última (no app a faixa tocando mora dentro de `.acts`). Sem
espaço para as duas laterais iguais, as abas saem do centro em vez de cobrir a marca ou as ações. Só as abas mudam: fora de uma campanha, `AbasDoSite` em
`app/TopBar.tsx` (com `body.fora`, em `styles/base.css`) mostra as cinco do site, e Campanhas troca de tela sem recarregar.
Entre as páginas e o app o topo fica parado (ver "Troca entre documentos"). O site não carrega os tokens do app:
`css/site.css` repete os valores de `base.css`, `skin.css` e `controls.css`, então mudança no topo vai nos dois, e aba nova
do site entra em `components/site-header.html` e em `AbasDoSite`. A página inicial se monta ao abrir (`.heroi`) e revela as
seções ao rolar (`html.revela` e `.visto`, em `js/site-home.js`). Texto da página inicial e dos guias é promessa pública:
funcionalidade que sair do app sai deles também.

**Novidades** (`/novidades`, `pages/news.html`; pedido do dono, 18/12/2026): **no máximo uma nota por dia**, mantida
em dia: ao fim de cada pedido que muda o que a pessoa vê, revisa-se a nota (ferramenta só da administração, teste e código
não entram). **Antes de criar, confira se há nota sem commit** (`git status web/site/texts/updates`): o trabalho que dura mais
de um dia sobe num commit só, então a nota sem commit de um dia anterior é atualizada e passa a ter a data de hoje, nunca
somada a uma segunda (decisão do dono, 22/12/2026). Sem nota sem commit nem nota com a data de hoje, cria um arquivo como
um changeset do Liquibase,
`web/site/texts/updates/NNN-nome-em-ingles.md` (o número seguinte); com ela, mesmo que já tenha ido num commit anterior do dia, só
a atualiza, ajustando título, itens e tópicos para o dia inteiro. O cabeçalho tem `titulo`, `data` (`AAAA-MM-DD`) e
`topicos`, e o corpo é uma lista curta, em linguagem de quem usa (sem falar de servidor, código ou teste). Cada
item diz onde a coisa está: aba, página, janela e botão pelo nome que a tela mostra, em itálico (`*Elenco › Fichas*`,
`*Criar evidência*`), com link quando o lugar tem endereço fixo (`[*Configurações › Imersão*](/#/configuracoes/movimento)`,
`[*Novidades*](/novidades)`; aba dentro de uma campanha não tem). **`topicos` são três**, separados por vírgula, as áreas
mais mexidas no update, com nome curto e repetindo o de notas anteriores quando é a mesma área (`Trilha`, `Elenco`,
`Biblioteca`, `Temas`, `Dados`, `Sessão`…): viram as etiquetas de cada nota e as opções do filtro *Tópico* da página
(`js/site-news.js`, que monta a lista das etiquetas, esconde as notas de outros tópicos e destaca a seção do escolhido).
**O corpo é dividido por tópico**: uma seção `### {tópico}` para cada um, com o nome exato e na ordem de `topicos`, e os
itens dela embaixo; o que não cabe em nenhum vai numa última `### Outras mudanças`. **Todo item começa com o tipo**:
`- [adicionado] …`, `- [alterado] …` ou `- [removido] …` (o que a pessoa percebe: coisa nova, coisa que já existia e mudou
de jeito, coisa que saiu). `pages/news.html` troca o marcador por uma etiqueta (`.nvtipo-*`, verde, laranja e vermelho
pelos tokens `--ok`, `--warn` e `--blood2`), e o teste de tela falha com item sem tipo. O Caddy lê a pasta
(`listFiles`, `readFile`, `splitFrontMatter`, `markdown`, que dá `id` aos títulos: o modelo os tira, senão *Outras mudanças*
repetiria o mesmo `id` em cada nota) e monta a página da mais nova para a mais antiga (pelo número do arquivo, com
`sortAlpha`: o `listFiles` do Caddy devolve a ordem do disco, e a nota velha chegou a abrir em cima), cada uma num
`<details name="novidades">` (só uma aberta, a mais nova já aberta). O YAML do cabeçalho lê a data como data: o modelo
aceita os dois jeitos (`kindIs`). O app sabe qual é a última pelo módulo `virtual:novidades` (plugin `novidades` em
`vite.config.ts`; o `web/Dockerfile` copia a pasta para o build) e, na primeira entrada depois dela, mostra o aviso no canto
de cima (`AvisoDeNovidades`, `shared/layers/news-notice.tsx`), que leva a `/novidades`. Visto fica na conta como
`novidades-{arquivo}` (só a última; `UsuarioService.marcarTour` troca a anterior) e no navegador; conta sem nenhum guia visto é
nova e não recebe o aviso. O teste de tela começa com a última marcada (`novoContexto({novidades:true})` deixa aparecer).
Aba no topo do site (e fora de uma campanha no app), link no rodapé e em Configurações › Sobre o Grimório.

**Apoio** (a parte `#apoie` de `/sobre`, `pages/about.html`; o antigo `/apoie`, que está no link da campanha do Apoia.se,
redireciona para ela): link no rodapé das páginas públicas e do app, em Configurações › Sobre o Grimório
(que também leva aos guias e à página inicial) e › Suporte, e uma linha na janela de sessão encerrada, uma vez por conta, na
terceira encerrada (`aviso-apoio`, guardado como os guias). Doação voluntária,
que não libera nada no app (os termos dizem isso). O Pix copia e cola e o QR (`images/pix-qr.png`) são os do app do banco
(`scripts/tools/pix.mjs` gera um código equivalente se a chave mudar; o teste de API confere o CRC); o QR aparece quando o arquivo existe, e o cartão do apoio mensal quando `$apoiase`, no topo da página, tiver o
endereço. Só links: widget ou script de plataforma de pagamento muda a CSP e a política de privacidade.
A parte "Quem apoia" (`#apoiadores`) sai de `web/site/texts/supporters.md` (um nome por item de lista, `- Fulana`), montada
pelo Caddy em `pages/about.html`; com o arquivo sem nomes, a parte não aparece. Só entra quem autorizou: a privacidade diz isso.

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

**3. Toda página (o `web/app/index.html` inclusive) precisa de `<!doctype html>` e `<meta charset="utf-8">`.** Sem
isso o navegador adivinha Windows-1252 e corrompe o JS que tem regex com acento (`norm()`, em `shared/lib/text.ts`): tela
branca depois do login. Os `.js`, `.mjs`, `.css` e o `.webmanifest` dependem do `Content-Type` com `charset=utf-8` que
o `web/config/Caddyfile` grava (matchers `@js`, `@css`, `@manifesto`): o worker do pdf.js sai do build como `.mjs`, e
arquivo de front de texto com outra extensão precisa entrar lá.

**4. Caminho de imagem sempre passa por `IMG()`.** O guia guarda caminho relativo
(`img/foo.webp`), nunca URL. `IMG()` (`shared/lib/media.ts`) prefixa com `/midia/c{cid}/`.
Um `src` cru resolve na raiz do site e dá 404 silencioso. Foi exatamente isso que
quebrou a foto de hover dos personagens.

**5. Id ou classe que começa com "ad" some para quem usa bloqueador de anúncio.** O Opera (que vem
com bloqueador ligado), o uBlock e as listas como a EasyList escondem `#adMod`, `.admod` e parecidos. A
lista de modelos da Administração sumiu inteira em produção (01/12/2026), sem erro no console e passando
em todos os testes. O grupo Sistema usa o prefixo `sis` (`.sis-tab`); nome novo no DOM não
começa com "ad" (nem `banner`, `sponsor`, `promo`).

**6. Maven Central pode estar bloqueado em ambiente de agente.** Se `mvn` não resolver
dependência, é egress, não o `pom.xml`.

**7. SVG com atributo repetido não abre.** O `images/icon.svg` saiu com `xmlns` duas vezes e a logo do topo do site
apareceu quebrada em produção (corrigido em 15/12/2026; o `icons.mjs` não repete mais). Imagem nova de logo: abra o
arquivo sozinho no navegador antes.

**8. O pdf.js 6 usa JavaScript mais novo que o de muitos navegadores** (`Map.prototype.getOrInsertComputed`,
`Promise.try`, `URL.parse`, `Math.sumPrecise`…). No Edge daqui tudo abria; no Chrome do CI (e em quem tem navegador menos
novo) o livro mostrava "Falha ao abrir o PDF.", e o teste de tela falhou de 16 a 18/12/2026 sem ninguém ver o motivo.
`carregaPdfjs()` carrega antes `features/library/pdf-compat.ts` (complementos que só entram quando falta o recurso) e o worker vem do
build `legacy` do pdf.js (arquivo à parte, sem o limite de 500 kB; o legacy inteiro na página passava dele). Atualizou o
pdf.js: procure recurso novo em `node_modules/pdfjs-dist/build/pdf.mjs` e rode o leitor num Chromium mais velho (ver "Como testar").

**9. Reduzir imagem estoura o heap da api** (23/12/2026). A Biblioteca pediu umas 48 miniaturas de WebP grandes de uma vez;
o leitor WebP do TwelveMonkeys 3.12 gastava uns 22 bytes por pixel (12 MP passava de 256 MB), o `-Xmx512m` estourou, e o
`OutOfMemoryError` matou a thread `Poller` do Tomcat: a JVM ficou de pé, o Railway a dava por acordada, e nenhum pedido era
mais atendido (o app preso em "Religando a rede…" até reiniciar o serviço). Agora a 3.15 gasta uns 5 bytes por pixel, e
`Miniaturas` reserva de um orçamento de memória (metade do heap, `MEMORIA`) o custo estimado antes de ler, espera a vez até
20 s e, sem vez ou grande demais, devolve vazio (o controller serve o original); a falha fica lembrada (`FALHAS`). WebP
nunca se corta em faixas no `MapaTiles` (cada faixa decodificaria a imagem inteira): o mapa a converte antes. No app, a
miniatura que falha troca sozinha para o original (`ligaMiniaturas`, em `app/page-events.ts`). Código novo que decodifica
imagem passa por esse orçamento.

## Convenções

- **Identificadores, textos e comentários em português**, sem acento em identificador Java; pastas e
  arquivos em inglês (classe Java leva o nome dela, então o arquivo segue o identificador; componente React tem o
  arquivo em inglês e o nome em português). Comentário só de organização (`/* ---------- SEÇÃO ---------- */`) e
  `// NOSONAR`; nada de comentário explicando código. O `// NOSONAR` vale só na linha onde o problema começa, e o Prettier pode
  empurrá-lo para a linha de baixo: depois de formatar, confira o Sonar no arquivo (em 22/12/2026 isso aconteceu com um
  `await` dentro de laço, resolvido pondo o callback numa constante para o `await` caber numa linha).
- **Texto de pessoa se corta por `CorteDeTexto.corta`/`comReticencias` (Java) e `corta`/`fatia` (`shared/lib/text.ts`)**, nunca
  por `substring(0, n)`/`slice(0, n)`, que partiam o emoji no limite e deixavam meia letra; a primeira letra de um nome é
  `primeiraLetra`, não `charAt(0)`. **Ordem por papel é a do enum, em Java**: no banco o papel é texto e `JOGADOR` vinha
  antes de `MESTRE`. **Limite "guardar as N mais novas" conta dentro da campanha**, nunca pelo id, que é global.
- **Nada de texto fixo de nenhum sistema de RPG.** O app é
  universal. Rótulo que o mestre possa querer trocar passa por `V("chave")` /
  `Vm("chave")` / `vmin("chave")` (`useVocab()`, ou `vocabAgora()` fora de componente), o vocabulário configurável.
  Estrutura de campanha é toda opcional: o guia é normalizado ao carregar, e uma campanha em branco abre numa tela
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
  a administração (Configurações › Sistema › Modelos de campanha: enviar pacotes, vários de uma vez, ou salvar
  uma campanha que ela mestra; pôr ou tirar a capa do cartão); qualquer conta escolhe um em "Como
  começar" ao criar campanha. A capa é só do cartão (`{id}.capa`): não entra no pacote, então a
  campanha criada não ganha imagem. Aplicar é a importação
  com "substituir", e depois o título do guia e da mesa vira o nome que a pessoa deu: o modelo é
  estrutura, não campanha. Pelo mesmo motivo nenhum modelo (nem guia) vem no repositório.
- **Cores só por token CSS** (`var(--bg)`, `var(--gold)`, …). Hex fixo quebra os temas
  claros. Já aconteceu no gradiente do header. Precisa de transparência ou de um tom
  intermediário? `color-mix(in srgb, var(--blood) 20%, transparent)`, nunca `rgba()` com
  número. O que não é CSS (o mapa no PixiJS) lê as cores do tema pelos tokens (`features/map/engine/colors.ts`).

## Tema, estilo e movimento

Um **tema** (`TEMAS`, em `theme/themes.ts`) é só a paleta. Cada tema aponta para um **estilo** (`ESTILOS`:
fantasia, terror, mistério, investigação, ficção científica, steampunk), e é o estilo que decide a
letra dos títulos, o arredondamento, o ornamento e o fundo. `aplicarTema()` (`theme/apply.ts`) grava os
tokens e põe `data-tema`, `data-estilo` e `data-esquema` no `<html>`.

**Claro ou escuro** (pedido do dono, 23/12/2026): cada tema tem duas paletas, `v` (a do esquema dele) e `alt` (a do outro:
clara nos treze escuros, escura no Pergaminho e no Dossiê). Configurações › Aparência › *Claro ou escuro* grava
`grim_esquema`: vazio é *Do tema* (o padrão, cada tema como foi desenhado), `escuro`, `claro` ou `sistema` (segue o
aparelho e troca sozinho quando ele muda, `ouveOSistema`). Vale para todos os temas, o sugerido pelo mestre inclusive.
`theme/scheme.ts` resolve (`esquemaDe`, `paletaDe`); `data-esquema` é sempre o esquema resolvido, então regra de CSS e
canvas que dependem de fundo claro leem dali (`esquemaClaro()`, `c.claro` no ambiente). Trocar só o esquema não troca o
tema: o motor do ambiente se refaz quando o `data-esquema` muda, e cache de cor por tema leva o esquema na chave (o do
mapa, em `features/map/engine/colors.ts`). Antes disso, os papéis do Dossiê ficavam com as cores do outro esquema. O `grim_pele` leva também a outra
paleta (`outro`) e `sistema`, para `js/site-theme.js` seguir o aparelho nas páginas públicas. O que tem cor fixa num
`url("data:…")` (a moldura do mundo) tem uma versão por esquema em `html[data-tema='…'][data-esquema='…']`.

**O mundo de cada tema** (decisão do dono, 23/12/2026: imersão nos próprios elementos, ousada, mas por nível): cada
`theme.css` define `--mundo-moldura` (moldura dos blocos, em 9 fatias de 30, por `border-image` com `border-image-width`
e sem `outset`: não muda o layout nem vaza acima do bloco), `--mundo-faixa` (o friso embaixo do topo, uma máscara) e
`--mundo-cena` (a silhueta no pé da tela, em `.atmo::before`: pinheiros, castelo, telhados, cidade…), com `--mundo-cena-cor`
e `--mundo-cena-op` opcionais. As regras são uma só, em `styles/immersion.css`: valem fora do Desligado, e a cena anda
devagar só no Épico. Os desenhos saem de um gerador (as silhuetas com semente fixa), por isso são longos e de uma linha.

Tudo isso mora em `styles/skin.css` e nas folhas seguintes (`styles.css`, `immersion.css`,
`moments.css`), que vêm depois das de layout de propósito: veste o que as folhas de cima desenharam. Regra nova de forma,
sombra, transição ou animação vai para lá; diferença entre estilos vai em
`html[data-estilo="…"]`, com os tokens `--rc` (canto de bloco), `--rb` (canto de
botão), `--gli` (glifo do ornamento, usado como máscara) e `--faixa` (a faixa do topo
dos blocos). `--rc` e `--rb` podem ter quatro valores: só servem em `border-radius`
inteiro. Tema novo é uma entrada em `TEMAS`; estilo novo é uma entrada em `ESTILOS`, um
bloco em `styles.css` e, se a fonte for nova, os `.woff2` em `web/site/vendor/fonts` com a regra em
`web/site/vendor/fonts.css` (o app e o site usam as mesmas). Cada face leva o `unicode-range` do arquivo (latin ou
latin-ext): sem ele o navegador baixava os dois, o latin-ext primeiro, e a troca tardia da letra fazia a página pular. Página
que usa muito uma face que só aparece depois de montada (o itálico em Novidades) a pede com `<link rel="preload">`.

Além do estilo, **cada tema tem um efeito próprio** (`styles/immersion.css`, por
`html[data-tema="…"]`): o que acontece no bloco quando o mouse passa (sangue escorre,
vinha cresce, LED corre na borda), o desenho da barra da música (tokens `--sk-*`) e, por
estilo, a virada de página do PDF e o jeito de o dado rolar. Três convenções seguram isso:

- **O `::before` de todo bloco é do tema, o `::after` é do estilo.** "Bloco" aqui é
  `.ccard`, `.cad`, `.pc`, `.seccols>.sec-wrap`, `.caixa` e `.sbody>.blk`. Não use
  esses pseudo-elementos para outra coisa.
- **Efeito que depende do mouse** (a lanterna do Noir) é ligado por `segue:true` no tema;
  `theme/apply.ts` só grava `--mx`/`--my` no bloco sob o mouse (no Épico e no Equilibrado) e o CSS faz o resto.
- **Nada que o efeito desenha pode vazar para cima de um bloco que mora em coluna**
  (`.seccols`, `.sbody`). O Chrome pinta errado o que sobe acima do topo de uma coluna que
  não é a primeira: o carimbo do Dossiê aparecia cortado e sem máscara só nesses blocos.
  Nos cartões (que são grade) pode vazar.

Movimento:

- **Quatro níveis** (`motion/level.ts`): `grim_fx` vale `epico`, `1` (Equilibrado), `suave` (Mínimo) ou `0`
  (Desligado); sem valor, segue o sistema (quem pediu menos movimento fica no Mínimo). O nível vai para `data-int` no
  `<html>` (`epico`, `equilibrado`, `minimo`, `desligado`) e, para o CSS de antes, `data-fx` (`on`, `suave`, `off`; o
  Épico também é `on`). `js/site-theme.js` faz a mesma conta nas páginas públicas. No TS, `useNivel()`/`nivelAgora()` e
  `intensidadeAgora()`, e `transicao`, `mola`, `desloca` e `duracao` (`motion/tokens.ts`) já devolvem o certo.
- **A tela entra pela direção da navegação** (`Troca` em `shared/ui/stage.tsx`, com a direção de `comparaRotas`): aba à
  direita entra pela direita, Voltar inverte, abrir um item vem "de dentro", grades em onda. Só toca quando muda a
  chave da tela (`chaveDaTela`): redesenhar a mesma tela não refaz a entrada, nem rola para o topo. Sub-aba troca só o
  conteúdo. Voltar e Avançar devolvem a rolagem (`shared/navigation/navigation.ts`); tela nova abre no topo.
- **Janela nasce de quem a abriu** (`origem`) e volta para ele; sem origem, do centro. Fechando, ela sai da pilha na
  hora (`lojaCamadas`) e o que fica na tela durante a saída é `inert`: o Voltar e os testes contam com isso.
- **Tudo desliga.** `prefers-reduced-motion` e Configurações › Imersão zeram ou suavizam animação e transição
  (`styles/motion.css`). Animação nova não pode terminar num estado escondido, senão quem desligou fica sem ver o
  elemento.
- **Troca entre documentos** (site, login e app): `@view-transition` em `css/site.css`, no `login.html`, na `404.html`
  e em `styles/app.css`. O topo (`topo`) fica parado e o d20 (`d20`) voa da logo de uma página para a da outra, só no
  Épico e no Equilibrado. O app só dá nome aos elementos com `html.vt-doc`, que `js/site-theme.js` põe no `pageswap`/`pagereveal`, para
  não atrapalhar a revelação circular do tema (que é transição do próprio documento). Página pública nova precisa do
  opt-in: o Chrome deixa um erro no console de quem chega a uma página sem ele vindo de uma com.
- **Entre as páginas públicas não há troca de documento** (pedido do dono, 18/12/2026): `js/site-nav.js` (nas páginas
  com o topo e no login) pega o clique num link para outra página pública, busca o HTML, troca o `<head>` (o que mudou,
  esperando a folha nova carregar) e o `<body>` (o `.ambsite` fica), grava o endereço e roda de novo os scripts da
  página, tudo dentro de um `document.startViewTransition` (o mesmo topo parado e o d20 voando). Sem documento
  novo não há o instante em que o navegador mostra o cursor comum, e a troca fica mais rápida. Fixos, que não
  rodam de novo: `site-theme.js`, `site-count.js` (ele conta a visita a cada troca), `site-nav.js` e `/app/ambiente.js`.
  Por isso **script de página pública roda mais de uma vez no mesmo documento**: nada de `DOMContentLoaded` sem conferir
  `document.readyState`, nada de `let`/`const` no topo do arquivo (use uma função ou `var`) e nada de escuta em
  `window`/`document` que se acumule. Resposta que não é página pública com o `site-nav.js` (o app no `/` de quem tem
  conta, uma 404, erro de rede) vira navegação normal. O Voltar e o Avançar trocam no lugar e devolvem a rolagem; o foco
  vai ao `h1`. Página pública nova entra em `PAGINAS` (`site-nav.js`), com o script na cabeça. Entre o site e o app a
  troca continua sendo de documento.

Som (`som("dado")`, `motion/sounds.ts`) é sintetizado com WebAudio, sem arquivo, e nasce ligado (`grim_som=0` desliga);
a vibração (`vibra`, `motion/vibration.ts`) segue o nível de movimento. Efeito de momento (`immersion/moment-effects.tsx`: cartão
de capítulo, carta de revelação, crítico na tela toda, pedido de teste) é um elemento solto que se remove sozinho e,
quando cobre a tela, tem `pointer-events:none` ou fecha no clique: nunca pode travar a mesa. Crítico e falha vão em
tela cheia para todos, e o tremor só para quem rolou.

### Imersão

Cada tema tem um **manifesto** em `immersion/themes/{pasta}/` (`index.ts`, `ambient.ts`, `sounds.ts`, `cinema.ts`,
`transitions.ts`, `theme.css`), carregado sob demanda num pedaço próprio (`immersion/registry.ts`), com o
`MANIFESTO_PADRAO` (`immersion/default.ts`) cobrindo o que faltar. O contrato, os limites e a lista de conferência
estão em `docs/immersion/CONTRACT.md`; o mapa e o passo a passo de tema ou efeito novo, em `docs/immersion/README.md`.

- **Ambiente**: Canvas 2D próprio (`immersion/engine.ts`, três telas: `#ambFundo`, `#ambFrente`, `#ambEfeitos`), sem
  `filter` nem `shadowBlur`, sem alocar por quadro. Um monitor de quadros baixa o nível sozinho (aviso com Desfazer)
  quando a máquina não aguenta (em navegador automatizado, com `navigator.webdriver`, ele não age). As páginas públicas têm o mesmo ambiente por `/app/ambiente.js`, uma segunda entrada do
  Vite (`immersion/site.ts`) com nome fixo, sem hash: o Caddy a serve com `no-cache`.
- **Eventos do jogo**: `emite('dano' | 'cura' | 'dado:critico' | …, dados)` (`immersion/bus.ts`); `immersion/reactions.ts`
  decide clarão, tremor, faixa e cinema pelo manifesto e pelo nível. Cinema só no Épico; clarão no máximo 3 por segundo.
  O que todos da mesa devem ver vem do mestre pelos Momentos (botão Momentos na sessão, `immersion/moments.ts`).
- **Preferências finas** (`grim_imersao`, `immersion/prefs.ts`): partículas, cursor, tremor, clarões, cinemas e dados
  em 3D, cada uma desligável sem mudar o nível.
- **Cursor do tema**: a forma e a regra de troca são as do padrão, o material é do tema (decisões do dono, 23/12/2026: lua e
  gota de sangue confundiam, mas textura e estilo podem ir longe). A seta, a mão e a barra de texto de sempre, com o mesmo
  ponto quente, saem de `immersion/cursor-shape.ts` (`cursorDoTema`): cada tema escolhe um `material` (`MATERIAIS`: aço
  escovado, ouro, madeira, tubo de neon, escamas, runas, sangue escorrendo…, com gradiente, textura recortada na forma, brilho
  ou sombra) e um enfeite pequeno ao lado da seta (folha, gota, engrenagem…). O contorno contrastante fica sempre, para o
  cursor não sumir em fundo nenhum. A barra vale sobre texto de leitura e campos (`--cursor-texto`).
  O de cada tema mora em `themes/{pasta}/cursor.ts`, e `immersion/cursor.ts` (a lista `CURSORES`,
  `cursorPermitido` e `vesteCursor`, que traz a própria regra de CSS) é o mesmo código no app (pelo manifesto) e nas
  páginas públicas, no login e na 404 (por `/app/ambiente.js`). Tema novo entra em `CURSORES` (o tipo exige os quinze).
  Esse código só chega depois do primeiro quadro: para o cursor não piscar o do navegador a cada troca de página,
  `vesteCursor` guarda a regra e o cursor de cada tema em `grim_cursor`, e `js/site-theme.js` (que roda antes de tudo, no
  app também) veste o do tema de `grim_pele` na hora, com as mesmas condições (`grim_imersao.cursor` e o nível).
  **O cursor mora no `html`, nunca só no `body`**: durante uma View Transition (troca de página, de tema, revelação
  circular) o navegador só usa o `cursor` do `html` e não o recalcula até o mouse mexer, então com a regra no `body` o
  cursor comum aparecia em toda troca e ficava até o mouse andar. Durante a transição (`:active-view-transition`) vale a
  mão do tema, porque quem acabou de clicar está sobre um link.
- **Dados em 3D** (`immersion/dice3d/`): o servidor sorteia como sempre; a cena simula a física antes e troca os
  números das faces para que a de cima mostre o valor do servidor. Só no Épico e no Equilibrado, com WebGL2; a janela
  dos dados mostra o resultado quando eles assentam, e só então a rolagem entra na lista de rolagens de quem rolou
  (`rolar` a guarda em `rolando`, `mostraNoHistorico` a solta, com 15 s de reserva; a lista lê `useHistorico`). Cada
  quique no chão solta, embaixo do dado, a rajada `quique` do manifesto (gota, brasa, moeda, folha…), pela colisão
  gravada na simulação; e `rolaEm3D` devolve onde o dado decisivo parou na tela, de onde saem a faixa de crítico ou de
  falha (`saiDoDado` em `immersion/EventStage.tsx`), a cena do Épico e o clarão (`.critfx.dodado`). Three e cannon-es ficam nos pedaços `tres`, `tres-nucleo` e
  `fisica` (`codeSplitting` em `vite.config.ts`), que só descem na primeira rolagem.
- **Prólogo** (`immersion/prologue.tsx`, "Escolha seu mundo"): abre uma vez antes do guia inicial, com a prévia viva de
  cada tema (`immersion/preview.tsx`); visto fica como `guia-inicio-prologo`.
- **Trilha do mundo** (`immersion/soundscape.ts` e `themes/{pasta}/soundscape.ts`): um som de fundo sintetizado por
  tema, sem arquivo, que é a primeira faixa da janela da trilha ("Do mundo") para todos, jogador inclusive (Mais ações ›
  Trilha sonora). Dentro de uma campanha ela começa sozinha depois do primeiro clique ou tecla, com o som ligado; muda
  com o tema (esmaecendo); uma faixa de verdade (a do mestre, para o jogador também) a substitui e, quando ela para ou
  acaba, a do mundo volta. Pausar ou parar
  grava `grim_trilha_base=0` (o teste de tela começa assim; `novoContexto({mundo:true})` deixa tocar). Quem toca é
  `features/soundtrack/player.ts` (`base` na `lojaPlayer`, `tocarMundo`, `iniciaTrilhaDoMundo` em `main.tsx`).
- **Ponta da barra de tarefa**: `tarefaLonga` passa o andamento como `--pc` em `.tarefatrilho`, e cada `theme.css`
  desenha a `.tarefaponta` (folha, pena, vela, gota, bolha, luz, lua, lanterna, alfinete, faísca, cursor, bola de fogo, moeda, fogo-fátuo, engrenagem).
- **Quadro de pistas do Dossiê** (`themes/dossier/board.ts`): só enfeite. Fios vermelhos entre blocos da tela, escolhidos
  ao acaso e fixos por elemento, desenhados na camada da frente (por cima dos blocos), com o alfinete na borda de cima
  de cada bloco ligado. A prévia da Aparência não tem.
- **Bestiário de Efeitos** (Configurações › Sistema): dispara, no tema e nível escolhidos, cada evento do jogo e tudo
  que tem um gatilho próprio (o Grimório acordando e o Prontinho, o aviso de novidades, o prólogo, cada tipo de aviso, os
  da conexão e da imersão mais leve, pedido de teste, crítico, carta de revelação, tema sugerido, as janelas de
  confirmação, tarefa longa, mudanças não salvas, espaço cheio e sessão encerrada). Cada módulo expõe uma porta de mostra
  (`mostraRevelacao`, `mostraNovidades`, `mostraEncerrada`, `aliviaImersao`…). Gatilho novo entra lá.
- Ficha: os tipos de campo **Condições** (alternar emite `buff`/`debuff`) e **Inventário** (lista que se arrasta).

O tema ativo se resolve em `temaAtivo()` (`theme/apply.ts`). Fora de uma campanha é sempre o tema da pessoa
(`grim_tema`). Dentro: o tema que ela definiu para aquela campanha (`grim_tema_c{id}`, botão
"Definir como meu tema para esta campanha", etiqueta "escolhido"); senão o sugerido pelo mestre
(`tema` na mesa), se ela segue o tema das mesas (`grim_segue`, ligado de saída); senão o dela. Entrar
numa campanha veste o tema dela e sair volta o da pessoa, com um esmaecimento. Na Aparência, dentro
de uma campanha, clicar num tema é só prévia (`mostraPrevia`, `theme/preference.ts`): ela vale em todas as telas da campanha, com a barra
`PreviaDoTema` (`theme/theme-preview.tsx`) fixa embaixo, que define o tema para a campanha ou cancela e volta ao de
antes; sair da campanha também a desfaz;
fora, o clique define o tema da pessoa, revelado num círculo a partir do clique (`trocarTema` com `origem`). Ao lado da
lista (acima dela até 1280px) fica a **prévia do tema em uso** (`VitrineDoTema`, `features/settings/ThemeShowcase.tsx`,
pedido do dono, 23/12/2026): um bloco de verdade, campo, interruptor, botões, o dado (que rola em 3D), um aviso, a barra de
andamento, o volume e os três cursores, com botões que abrem janela, aviso e mensagem. Ela usa as classes reais, então
segue o tema que está aplicado; peça nova que o tema veste ganha um exemplo ali. A sugestão
do mestre só pergunta (`sugereTema`, em `immersion/moment-effects.tsx`) a quem escolheu usar sempre o próprio tema.

**Guias** (`tour/`): dois níveis. O **guia inicial** de cada papel (`inicio-m`, `inicio-j`) é curto, uma parada por
aba; a penúltima mostra Configurações › Guias e ele abre sozinho na primeira entrada com aquele papel. Cada aba tem um
**guia detalhado** (`GUIAS_MESTRE`, `GUIAS_JOGADOR`, mais a "Barra do topo"), que abre sozinho na primeira visita à
aba depois do inicial (`useGuiasSozinhos()`, em `Tour.tsx`), pelo botão ? ao lado do título (`BotaoGuia`, no `Cabeca`
de `shared/ui/page.tsx` e nos cabeçalhos da Campanha, da sessão e do mapa) e pela lista de Configurações › Guias.
Visto fica na conta como `guia-{id}` (o servidor só aceita esse formato, `passos-{campanha}` e
`aviso-apoio`, em `UsuarioService.marcarTour`) e no navegador (`grim_tour_guia-{id}_{usuario}`). Fechar devolve a
pessoa à tela de onde o guia saiu, e o Voltar do navegador fecha o guia. Os passos estão em `passosGuia()`
(`tour/guides.ts`): `{a: seletor, ir: troca de tela, t, x}`; `opc` marca alvo que pode não existir (lista vazia), e o
texto tem de valer sem o destaque. Funcionalidade nova que aparece na tela ganha um passo no guia da aba dela, e o
teste anda por todos os guias e falha se algum seletor sem `opc` não achar o elemento. Atalho de teclado novo precisa
respeitar o guia aberto. Enquanto um guia está aberto toca uma dança medieval sintetizada (`tour/music.ts`, WebAudio,
sem arquivo), que segue o som ligado (`grim_som`) e se cala no botão ♪ do cartão ou em Configurações › Guias
(`grim_guia_musica=0`).

**Logo**: `Logo.tsx` (`shared/ui/`) é a única fonte do d20: a marca do topo, a tela de carregamento e o favicon, que
`aplicarTema()` refaz com as cores do tema (`logoTexto`). As imagens de `images/` (favicon, ícones, `icon.svg` e a
prévia do link) saem dele por `node scripts/ui-test/icons.mjs`: mudou o desenho, gere de novo.

**Instalar o app (PWA)** (pedido do dono, 23/12/2026): o manifesto (`meta/manifest.webmanifest`, citado em todas as páginas
menos as de erro) e o `sw.js` deixam o navegador instalar. Os ícones comuns têm fundo transparente e o d20 quase do
tamanho todo; os `maskable` levam o fundo do tema e o dado em 78%, dentro da área que o Android não corta. No app,
`features/install/`: `ligaInstalacao()` (em `main.tsx`) guarda o `beforeinstallprompt`; `abreInstalar()` é a janela com o
botão *Instalar agora* quando o navegador oferece, ou o passo a passo do aparelho e do navegador, e no computador o QR do
endereço (`GET /api/publico/qr-do-site`, de `URL_PUBLICA` ou, sem ela, do endereço do pedido); `AvisoDeInstalar` aparece uma vez
(`aviso-instalar`, guardado como os guias), depois do guia e do aviso de novidades, e nunca no app já instalado nem na
conta que ainda não viu guia nenhum. O passo a passo fixo mora em Configurações › Sobre o Grimório e em `/sobre#instalar`
(link *Instalar o app* no rodapé), onde o `site-nav.js` guarda o pedido do navegador entre as trocas de página e mostra
o `[data-instalar]`. O teste de tela começa com o aviso visto; `novoContexto({instalar:true})` deixa aparecer.

A tela de login não conhece os temas: ela lê `grim_pele` do `localStorage` (`js/site-theme.js`), que o app
grava em `aplicarTema()` só fora de uma campanha, então o login veste o tema da pessoa, nunca o
clima da última mesa aberta.

## Como o front edita

**Bloco se edita no lugar, sem janela** (decisão do dono, 27/11/2026). Não existe modo edição da
página inteira, tecla `E` nem `contentEditable`: cada bloco tem o **próprio lápis**,
e só um bloco fica aberto por vez em toda a tela. Aberto, o bloco **não muda de desenho**: o texto vira um campo
(`.nl`, em `controls.css`) no mesmo lugar, com a mesma letra, só com um fundo leve e um traço embaixo. Grava
sozinho enquanto a pessoa digita; Pronto, o lápis de novo ou Esc fecham, limpam o item que ficou vazio e
redesenham. O motor é `shared/edit/inline.tsx`:

- A chave do bloco aberto está em `lojaEdicao` (`blk:{cena}:{i}`, `scn:{cena}`, `sec:{i}`, `cp`, `idx`, `rb:{caixa}`,
  `ref`, `res:{i}`; na ficha, `chaveFx(id, "topo" | "tok" | "s:" + seção)`). `abreEdicao(k, {novo})` abre e
  `fechaEdicao()` fecha; trocar de tela fecha (`App.tsx`), e o guia da aba não abre sozinho com um bloco aberto.
- O bloco chama `useBloco(k, raiz, {abre, limpa, vazio, tira, fecha})`, que diz se ele está aberto e leva o foco ao
  campo `data-nl-foco` (ou ao primeiro `data-nl`). São os mesmos elementos, com o aberto trocando o texto pelo campo
  (`TextoNl`, `LinhaNl`, com o caminho do valor em `nl`): nada de cartão de editor. O lápis é `<Lapis k rotulo>` e o
  rodapé, `<FimEdicao adds tira>`.
- Item de lista de texto usa `teclaDeLista` (Enter abre o seguinte, Backspace no começo junta com o anterior), e
  `pedeFoco(k, caminho, posição)` leva o cursor ao campo depois do redesenho.
- O que se cria já entra aberto (`novo:true`): bloco de cena, cena, seção, resumo, índice. Ficando vazio, o
  Pronto o tira.
- Vale para os blocos de cena e o cabeçalho da cena, o nome e a apresentação da Campanha, as seções, o índice dos
  livros, as caixas do painel da sessão, a **Consulta rápida** (na aba Mesa) e os resumos da Mesa. **A ficha**
  (`abrirFicha`, `features/sheets/sheet.tsx`) usa o mesmo motor, com a mesma regra de desenho: rótulo, valor e nome viram `.nl`
  onde estão, e a alça e o menu do campo (tipo, remover) aparecem ao passar o mouse. Fora do modo, a ficha é de jogo
  (número rola, barra tem + e −).

**O resto passa por formulário**: o que tem muitos campos que não aparecem na tela (Elenco, sessão, território,
as janelas do mapa, Configurações). Cada item tem um botão **editar** que abre `formulario()` (`shared/forms/form.tsx`):

```ts
formulario('Editar · npc', [
  { k: 'nome', rot: 'Nome', obrig: true },
  { k: 'img', rot: 'Retrato', tipo: 'img' },
  { k: 'desc', rot: 'O que a mesa pode saber', tipo: 'area', dica: '…' },
], npc, {
  salvar: (copia) => mudaGuia((g) => /* troca o npc pela cópia */ g),
  remover: () => comDesfazer('Removido', () => mudaGuia((g) => /* tira da lista */ g)),
  origem: botao,
})
```

- Tipos de campo: texto (padrão), `area`, `linhas` (textarea, um item por linha, vira
  array), `num`, `sel` (`ops: [[valor, rótulo]]`), `check` (é um **interruptor**, `role="switch"`),
  `faixa`, `senha`, `img`, `imgs`, `grupo` (linhas repetíveis com `campos` próprios e `novo()`) e `secao`
  (só um título entre os campos: `{tipo: 'secao', rot}`). Validação própria vai em `valida(valor, tudo)`.
- **Os campos ficam numa grade de 12 colunas e cada um ocupa o que o valor precisa** (`larg`: `p` um
  quarto, `m` metade, `mg` três quartos, `g` a linha toda). Sem `larg` vale o tamanho do tipo
  (`LARGURA_DO_TIPO`: número curto, escolha e texto curto pela metade, texto longo, lista e grupo na
  linha toda). No celular, curto vira metade e o resto a linha toda. A janela do formulário tem 40rem
  (54rem com `larga`), nunca a folha larga da ficha.
- Formulário longo se divide em `secao` e manda o que se usa pouco para **Avançado** (`av:true`), que
  abre fechado; se o erro de validação cai lá dentro, ele abre sozinho.
- **A dica vira um ⓘ ao lado do rótulo** (`Dica`, em `shared/ui/hint.tsx`: abre ao passar o mouse ou com o foco; o
  input continua descrito por ela via `aria-describedby`). Escreva a dica curta; o asterisco no rótulo basta para o
  obrigatório. `acao: {rot, faz}` põe um botão ao lado do Cancelar que abre outra janela por cima, sem fechar o
  formulário; `naPagina` monta o mesmo formulário dentro de uma página de Configurações.
- O formulário trabalha numa **cópia**. O original só muda dentro de `salvar(copia)`.
  Fechar com mudança pendente pede confirmação.
- **Remoção não pergunta "tem certeza?": faz e oferece desfazer** (`comDesfazer`), que
  guarda o guia e a mesa inteiros por 7 segundos (Ctrl+Z também desfaz). A exceção é arquivo no servidor
  (Biblioteca) e apagar a campanha: aí não tem volta, então a confirmação é de verdade.
- **Reordenar é sempre arrastar, nunca setinha de subir/descer** (`useOrdena`, em `shared/ui/sortable.tsx`): a lista
  recebe `ref={ord.lista}`, o cabeçalho de cada item `{...ord.cabeca(i)}` e a alça
  `<button {...ord.alca(i)}>{ALCA}</button>` com as três barrinhas (no toque só ela arrasta; com foco, as setas do
  teclado movem; o clique abre o menu de posição). Tudo que se arrasta na tela mostra as três barrinhas: onde a alça
  não é de reordenar (cartão e território do quadro, painéis flutuantes) ela é só enfeite,
  `<span className="alca enfeite" aria-hidden="true">`. O botão de editar é sempre só o lápis (`className="edb ico"`),
  com o nome em `title` e `aria-label`. Quem grava é o `move(de, para)` passado ao `useOrdena`, normalmente
  `moverNaLista(...)` dentro de `mudaGuia`.
- `escolherImagem(atual, {origem})` (`shared/forms/image-picker.tsx`) é o único seletor de imagem: devolve o caminho
  relativo, `""` para tirar, ou `null` se fechou sem escolher.

As abas do mestre são Campanha (`home`), Sessões (`sessoes` é a lista, `sessao` é uma
aberta), Elenco, Biblioteca, Mesa e Mapa; as fichas aparecem em dois lugares para o mestre, Mesa › Fichas e Elenco ›
Fichas (`FichasDaMesa`, de `features/sheets/SheetList.tsx`), porque é no Elenco que ele procura; a engrenagem abre Configurações (`ajustes`). Cena aberta e caixa aberta do
painel da sessão sobrevivem ao redesenho. Cada seção de Configurações é um arquivo em `features/settings/`, e
Configurações > Sistema (`features/settings/system/`) só aparece para quem administra; as tabelas de lá levam `data-rot` em cada
célula, porque no celular viram cartão e o rótulo sai dali.

## Como testar

**Teste de unidade** (`npm run test:unit` em `web/app`, Vitest, desde 23/12/2026): `*.test.ts` ao lado do módulo, em
`src/`, rodando no Node (`vitest.config.ts`, sem os plugins do build). Cobre as regras puras: texto, caminhos, rotas, a
geometria do mapa, os moldes (a mesma semente dá a mesma planta) e a loja do mapa, com o estado global trocado por
`vi.mock`. Módulo que mexe no DOM ou no canvas fica para o teste de tela. Antes de dividir um arquivo grande, escreva os
testes das partes puras dele: foi assim com a loja do mapa.

`scripts/ui-test/` tem o que existe: um stub em Node que responde os endpoints e serve o app construído
(`web/app/dist`) e as páginas públicas, e um roteiro de Playwright por cima, exercitando a tela de verdade num
navegador. Só precisa de Node; usa o Edge ou o Chrome que já estiver na máquina.

```bash
cd web/app && npm run build                # o stub serve o dist: construa antes
cd scripts/ui-test && npm install          # uma vez
node stub.mjs &                            # http://127.0.0.1:8099 (--porta N para outra; BASE=… no roteiro)
node test.mjs                              # AREAS=map,site roda só essas; FOTOS=pasta grava capturas
FOTOS=pasta node theme-screenshots.mjs     # as telas principais em um tema de cada estilo
FOTOS=pasta node form-screenshots.mjs      # cada janela de edição e seção de Configurações (LARGURA=390 para o celular)
node icons.mjs                             # refaz favicon, ícones e a prévia do convite pelo Logo.tsx (DESTINO=pasta)
FOTOS=pasta node bestiary.mjs              # o Bestiário por tema, nível e evento (TEMAS=, INT=, EVENTOS=)
node perf.mjs                              # LCP, quadros por segundo (parado, rolando, mouse, mapa) e INP (TEMA=, FX=)
MODO=temas node design-audit.mjs           # axe (WCAG 2.2 AA) em 53 rotas nos 15 temas; MODO=larguras nas 11 larguras, com estouro
                                           # horizontal; reprova com violação ou estouro (SAIDA=json, FOTOS_AUDIT=pasta, ROTAS=filtro, TEMAS=, LARGURAS=)
COBERTURA=c.json node test.mjs             # guarda a cobertura V8 de cada página; node coverage.mjs c.json [--arquivos] a traduz para src/
```

O Edge sem janela às vezes segura o primeiro quadro por cerca de 1 s, até numa página só de texto: uma medida isolada
de LCP do `perf.mjs` não compara versões; repita e olhe as melhores.

O roteiro é dividido em áreas (`areas/*.mjs`, na ordem de `AREAS` em `test.mjs`): `quality` (contraste dos 15 temas
e cor só por token), `campaigns`, `campaignHome`, `cast`, `table`, `sheets`, `library`, `session`, `map`,
`settings`, `system`, `social` (amigos, conversa, pedidos, Descobrir e Divulgação), `install` (o passo a passo, o aviso e o botão do site), `guides`, `site` (páginas públicas, login e a troca entre documentos) e `shell` (endereço por
tela, Voltar e F5, rolagem, eventos da página, larguras de 600 a 1440px, celular, 320px e tela larga). `harness.mjs`
tem o navegador e as ajudas (`ok`, `titulo`, `espera`, `pausa`, `vaiPara`, `aba`, `zera`, `foto`, `arrastar`,
`novoContexto`).

- O stub lê a campanha de `test-campaign.json`, no formato do guia de verdade, e gera as imagens na hora, então roda em
  qualquer máquina sem conteúdo por perto. Ele monta as páginas públicas com o pouco dos modelos do Caddy que elas
  usam (`templates.mjs`), manda a mesma CSP do `Caddyfile`, e `/api/login` aceita só a senha `certa!1`. O roteiro
  também grava um guia em formato antigo e confere que ele abre com aviso e não é regravado.
- Erro de console ou de página reprova a seção, com a URL e a seção onde aconteceu. A instrumentação transforma
  violação da CSP em erro de console (o `eval` barrado dentro de um `try` passaria calado). O erro esperado (o 400 do
  guia com nome errado, o 401 da senha errada) se filtra em `ouve()`, pela URL.
- `novoContexto()` marca todos os guias como vistos; só a área `guides` abre os seus (`{ guias: true }`).
- `zera()` só zera o stub: a página continua com o guia na memória. Área que precisa de dados limpos espera a página
  assentar, zera e recarrega (`limpo()` em `areas/session.mjs`): sem a espera, um salvamento pendente cai depois do
  zerar e regrava o guia velho.
- O mapa expõe `globalThis.__mapa` só com `grim_teste=1` no `localStorage`. O stub dá 1400×980 a todo mapa com imagem
  enviada e devolve a mesma figura para ela.
- A troca entre documentos se confere lendo os grupos da View Transition no `pagereveal` (um script de início, que também
  embrulha o `startViewTransition` para a troca no lugar das páginas públicas) e esperando o `finished` antes de seguir
  (`areas/site.mjs`): navegar no meio de uma troca a aborta. Que a página não recarregou se confere por uma marca em
  `globalThis` que sobrevive ao clique. O stub não serve `/guias/` (os guias vêm da api).

**Falhou no CI e passa aqui?** Comece pelo log: `gh run view {id} --log-failed` (o teste de tela marca a falha com
`XX`, o de API com `FALHOU`), olhando também os runs anteriores, porque falha de tempo aparece em um e some no outro. O CI
roda no Linux com o Chrome do runner, mais lento que o Edge local. Para testar a correção num ambiente parecido: `docker run --rm --ipc=host -v "C:/Projetos/Grimorio:/repo" -w /repo/scripts/ui-test
mcr.microsoft.com/playwright:v1.55.0-noble bash -c 'CH=$(ls -d /ms-playwright/chromium-*/chrome-linux/chrome | head -1);
(node stub.mjs &); sleep 3; NAVEGADOR=$CH node test.mjs'` (no Git Bash, `MSYS_NO_PATHCONV=1` antes), com o app já construído.
Conferência que depende de animação ou de tela que desce sob demanda espera o elemento (`locator.first().waitFor`), nunca
uma `pausa` curta.

Mexeu no front, rode isso antes de dar por pronto: `tsc` pega tipo, não pega seletor que mudou de nome nem imagem que
não carrega. Mexeu em layout, rode com `FOTOS=` e olhe as capturas: teste nenhum avalia se ficou bom de usar.

Cuidado ao conferir texto com `innerText`: ele devolve o texto já com o
`text-transform` do CSS aplicado, então rótulo em caixa alta só casa com regex `/i`.

**`espera(ms)` não dorme: sai quando a página assenta**, com `ms` de teto. Uma instrumentação injetada na página conta
pedido (fetch, XHR), timer curto (até 1,5 s: a pausa antes de gravar), `toBlob`, `FileReader`, `new Image()`, quadro
pedido e animação finita. Laço de redesenho e pendência de mais de 8 s não seguram. Três regras para quem escreve passo novo:
- O que vem **de fora da página** (aviso do SSE depois de um `/__…` no stub) ou depende do **tempo passar** (o cartão
  que some sozinho, contar redesenhos) não é "assentar": espere o elemento (`locator.waitFor`, `waitForFunction`) ou
  use `pausa(ms)`, que dorme sempre. `espera(300)` não segura a gravação de 700 ms do guia.
- Ação cuja falha é engolida com `.catch()` leva `{ timeout }` curto: sem ele, elemento ausente custa os 30 s padrão
  do Playwright.
- `ESPERA=fixa` volta a dormir o tempo inteiro (para saber se algo ficou instável por causa da espera) e
  `ESPERA_DIAG=1` lista, no fim, o que fez as esperas irem até o teto, e marca a conferência que levou mais de 2 s.

**Teste de API (`scripts/api-test/test.mjs`)**: bate no jar de verdade, sem stub: cadastro e senha, login e
CSRF, guia com versão, separação mestre/jogador (guia, mídia, PDF, índice, ficha, admin, rolagem fechada),
upload, PDF no PDFBox, pacote (exportar e importar), suporte e o que o Caddy serve (o app e o worker do pdf.js achados
pelo `index.html`, charset, cache, a CSP, redirects, as páginas montadas pelos modelos). Precisa de um servidor
**sem contas** e de um `java` do JDK 25 (o do PATH pode ser mais velho que o do Maven):

O roteiro passa pelo Caddy, como em produção: as páginas, a CSP, o charset, os redirects e a 404
são dele. Contra o jar sozinho essas conferências falham.

```bash
mvn -f api/pom.xml -DskipTests package
cd pasta-vazia && PORT=8123 IA_ENDPOINT=http://127.0.0.1:8125/v1/messages DISCORD_URL=http://127.0.0.1:8128 GOOGLE_URL=http://127.0.0.1:8129 "$JAVA_HOME/bin/java" -jar /caminho/api/target/grimorio.jar &
docker build -t grimorio-web web
docker run -d --name grim-web -p 8124:8080 -e API_URL=host.docker.internal:8123 \
  -e URL_PUBLICA=http://localhost:8124 grimorio-web
BASE=http://127.0.0.1:8124 IA_FALSA=8125 SMTP_FALSO=8127 DISCORD_FALSO=8128 GOOGLE_FALSO=8129 MIDIA_LOCAL=/caminho/pasta-vazia/dados/midia node scripts/api-test/test.mjs
# IA_FALSA sobe no roteiro um servidor no lugar da Anthropic (a api só o usa com IA_ENDPOINT, que nunca vem da tela);
# sem ela a seção da IA é pulada. DISCORD_FALSO e GOOGLE_FALSO fazem o mesmo pelo Discord e pelo Google (com DISCORD_URL e GOOGLE_URL na api). SMTP_FALSO sobe um SMTP falso (suporte e "esqueci a senha"); MIDIA_LOCAL é a pasta de
# mídia da api, onde o roteiro põe um arquivo para "Procurar arquivos novos" e "Liberar o volume" (os dois só com a api
# na mesma máquina). Cobertura do Java: o agente do JaCoCo no java -jar (output=tcpserver) e "jacoco dump".
# contra Postgres: DATABASE_URL=postgresql://postgres:pg@localhost:55432/grim (docker compose -f config/docker-compose.yaml --profile postgres up -d postgres)
```

Onde o `docker build` não passa (o antivírus que inspeciona HTTPS barra o `npm` dentro do Docker), o compose faz o papel do
`WEB` com o app construído no host: `npm run build` em `web/app`, depois `API_URL=host.docker.internal:8123
WEB_PORTA=8124 URL_PUBLICA=http://localhost:8124 docker compose -f config/docker-compose.yaml -p grimteste up -d web`.
No Git Bash do Windows, `export MSYS_NO_PATHCONV=1` antes de `docker run` com caminho de Linux.

Mexeu em controller, segurança, entidade, dependência ou no `Caddyfile`: rode isto além do teste de tela. Foi ele que
pegou o `AuthorizationManager` quebrado na migração para o Spring Security 7 (`check` virou `authorize`; sem
isso `/api/admin` e `/midia` davam 500 e o app compilava e subia normal).

**CI** (`.github/workflows/tests.yml`): a cada push na `main` o teste de API roda pela imagem do web
contra H2 e contra Postgres (container de serviço), falha se o boot deixar erro de DDL no log ou se a api subir com a
configuração pela metade, e o teste de tela roda no Chrome do runner, depois de construir o app. O job `varredura` roda
gitleaks (histórico inteiro; falso positivo, como um id inventado num teste, entra pela digital em `.github/gitleaksignore`,
porque o histórico não muda), osv-scanner (falha com nota 7 ou mais) e semgrep (`p/default`, falha com ERROR, com o
`web/Dockerfile`; o da api fica fora porque a imagem começa como root de propósito, e o passo `Containers sem root` do job
da api confere o processo dos dois). Ação e imagem do CI se fixam por SHA ou digest, com a
versão num comentário; trocar de versão é trocar os dois. O teste de API tem a seção `seguranca (regressao)`: correção
de segurança nova ganha ali o teste que falha sem ela. O job `qualidade` roda os guardas do app (`typecheck`, `test:unit`, `lint` com no
máximo 6 avisos, os do `exhaustive-deps` justificados no `docs/CONTRIBUTING.md`, `format:check` e `cycles`). O job `acessibilidade` roda o `design-audit.mjs` curto (axe no Pergaminho e no Abismo,
estouro horizontal em 390, 900 e 1366px) e reprova com qualquer violação: tela nova entra em `ROTAS` no script.

Migração nova se testa contra um Postgres de verdade e contra o H2, não por leitura: num banco vazio, num banco
com a versão anterior e num segundo boot (que não pode rodar nada nem dar erro). O CI faz os dois bancos vazios.

## Deploy

Três serviços no Railway, declarados em `.railway/railway.ts` e aplicados pela CLI
(`railway config plan`, depois `apply`; o README tem o passo a passo e o contorno do Windows):

- **`WEB`** (`web/`): Caddy com `web/site` e o app em `/srv/app` (o `Dockerfile` constrói o app num estágio com Node e
  copia só o `dist`). Dono do domínio `rpggrimorio.com.br` (Registro.br, DNS no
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

**Os três serviços dormem** (`sleepApplication`) e acordam no primeiro pedido: o Caddy em 1 ou 2 s, a api e o Postgres
em dezenas de segundos. O navegador não vê esse estado; percebe pela demora (decisão do dono, 18/12/2026). No app, o
primeiro `/api/sessao` passa por `esperaAcordar` (`shared/state/wakeup.ts`): passando de 2 s, a tela inteira escurece e desfoca
e o texto flutua solto por cima, sem janela (`Despertar`, em `shared/layers/wakeup.tsx`: título por tema em `rotulos.despertando`
do manifesto, revelado pelo `revela` do tema, um círculo girando e o convite ao apoio), e fica pelo menos 3 s. 502, 503,
504 ou falha de rede com internet viram nova tentativa até 90 s. No login (`js/site-login.js`), o `/api/ping` ao abrir já
acorda a api; todo envio espera por ele (`acorda`), e o mesmo véu (`#desp`) aparece só se a pessoa enviou e a espera
passou de 2 s (os títulos por tema estão repetidos em `DESPERTA`). Tema novo entra nos dois. O texto do apoio fala de um
limite de custo de agora, nunca de algo que o apoio libera (decisão do dono).

Cada serviço tem `watchPatterns` na própria pasta: `git push` na `main` só reconstrói quem mudou.
Mexer na tela não reinicia a JVM. Volume e banco não são tocados por deploy. Antes do `apply`,
leia o `plan`: mudança no volume, no `volumeMounts` ou no nome de serviço aparece como destrutiva.

O build do app (`/app/assets/*`) leva hash no nome e sai com `Cache-Control` de um ano, `immutable`: deploy novo troca
os nomes, e o `index.html` que os cita é `no-cache`. Os mapas de código saem do build sem citação (`sourcemap: 'hidden'`,
para o `coverage.mjs`) e o `web/Dockerfile` os apaga antes de copiar o `dist`: produção não os publica. O resto do estático (as páginas públicas, `site-*.js`, CSS, fontes,
imagens) sai com `no-cache`, `ETag` e `Last-Modified`: o navegador guarda e pergunta se mudou (304). Não troque por
`max-age` o que não leva hash no nome: quem abriu antes de um deploy ficaria com o arquivo velho. A mídia sai
da api `private` com `Last-Modified`: imagem (`MiniaturaController`) com `max-age` de 5 minutos e PDF/áudio com 1 dia, porque um arquivo pode ser trocado no mesmo caminho e, com prazo longo, o navegador mostrava o velho.

O Caddy confia no `X-Forwarded-*` de quem chega (`trusted_proxies`, só o proxy do Railway alcança o
web), tira o IP do `X-Real-IP` e repassa para o Spring (`server.request.header.forwarded.strategy: framework`, o antigo
`forward-headers-strategy`): é assim que o IP de quem pediu chega ao freio de login e o `https` original aos links. O
`ProtocoloDoProxy` faz o Tomcat também ler o `X-Forwarded-Proto`: sem ele o cookie da sessão saía sem `Secure`.

**A api só responde 401, nunca manda ao login.** A sessão anda só por cookie (`tracking-modes: cookie`): antes, o
redirect do `formLogin` saía como `/pages/login.html;GRIMORIO=…`, com o id da sessão na barra e no histórico, e o
Caddy ainda tira o `;GRIMORIO=` de link antigo.

O `-Xmx512m` no `api/Dockerfile` é de propósito: sem ele a JVM enxerga o teto do plano,
assume dezenas de gigas de heap e nunca devolve memória.

**Nenhum container roda como root** (23/12/2026). O WEB tem `USER grimorio` (uid 10001, dono das pastas do Caddy). Na
api o volume do Railway chega como root, então a imagem começa como root só para o `docker-entrypoint.sh`, que passa ao
uid 10001 o que em `/data` ainda não é dele e troca o processo pela JVM com `setpriv` (sem capabilities, com
`no_new_privs`). Não ponha `RAILWAY_RUN_UID=0` (o contorno que o Railway sugere): ele faz tudo rodar como root. Pasta nova
onde a api grava fica em `/data` ou em `/app/dados`; o resto da imagem é só leitura para ela.

- **Bucket `midia`**: os arquivos originais (ver "Modelo de dados"). Declarado em `railway.ts` com
  `bucket("midia", { region: "iad" })` (região não muda depois de criado), e as credenciais chegam à api
  por referência (`S3_ENDPOINT`, `S3_BUCKET`, `S3_KEY`, `S3_SECRET`): nenhum segredo no repositório. O
  CI roda o teste de API também contra um S3 de teste (`adobe/s3mock`).

Upload pelo app morre em arquivo que leve mais de 5 minutos subindo, limite do proxy
do Railway. Para livro grande: `railway volume -s "API" files upload "livro.pdf"
/midia/c1/pdf/LB.pdf` e depois **Procurar arquivos novos** em Biblioteca › Livros › Avançado: ele
cataloga e copia para o bucket, e o **Liberar o volume** tira a cópia do disco depois.
