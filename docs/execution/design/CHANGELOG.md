# Design: registro das correções

Uma linha por correção do prompt 1 (design de produto). O campo "Commit" fica "—": tudo está na `main`, sem commit, e
quem commita é o dono. Severidade: P0 (quebra ou bloqueia), P1 (fere acessibilidade ou consistência em várias telas), P2
(defeito localizado), P3 (refinamento).

"Auditoria" quer dizer `scripts/ui-test/design-audit.mjs`, que roda o axe-core (WCAG 2.0/2.1/2.2 A e AA e as boas
práticas) em 53 rotas, nos 11 temas e em 11 larguras.

## D-01 · Nome da marca no topo

- **Página / rota**: todas as telas do app (46 rotas auditadas)
- **Componente**: `Topo`, link `#brandHome`
- **Arquivo(s)**: `web/app/src/app/TopBar.tsx`
- **Categoria**: acessibilidade (WCAG 2.5.3, rótulo no nome)
- **Problema**: o nome acessível do link vinha do `title` ("Página inicial"), mas o texto visível era "Grimório" mais o
  "20" do d20 em SVG. O axe acusou `label-content-name-mismatch`, sério, em 583 nós (as 46 telas nos 11 temas). Quem
  usa controle por voz e diz "Grimório" não acionava o link.
- **Impacto**: alto. Afeta toda tela e quem navega por voz.
- **Severidade**: P1
- **O que foi feito**: o texto visível e o d20 ficaram `aria-hidden`, e o nome acessível passou a ser um `sr-only`
  "Grimório, página inicial", que começa pelo texto que a pessoa vê.
- **Justificativa UX/UI**: o desenho não muda e o nome falado coincide com o visível.
- **Como foi verificado**: na auditoria "depois", a regra não aparece em nenhuma rota.
- **Commit**: —

## D-02 · Título da cena dentro de um `<summary>` com controles

- **Página / rota**: Sessão (`#/c/{id}/sessao/{s}`), modo roteiro
- **Componente**: `CenaRoteiro`
- **Arquivo(s)**: `features/sessions/Session.tsx`, `styles/session.css`, `styles/pages.css`, `styles/skin.css`,
  `tour/guides.ts`, `scripts/ui-test/areas/session.mjs`
- **Categoria**: acessibilidade (WCAG 4.1.2), padrão APG *Disclosure*
- **Problema**: a cena era um `<details>` cujo `<summary>` tinha dentro a alça, a caixa de feito, os botões de mapa e de
  editar e, na edição, os campos do título. Isso é um controle dentro de outro (`nested-interactive`, sério): o leitor
  de tela anuncia um botão que contém outros e o Espaço dentro do campo podia fechar a cena.
- **Impacto**: alto para quem usa teclado ou leitor de tela na tela principal do mestre durante o jogo.
- **Severidade**: P1
- **O que foi feito**: a cena virou um bloco com cabeçalho (`.scnhd`), no qual o número e o título formam um botão
  (`.scnab`) com `aria-expanded` e `aria-controls`, e os outros controles são irmãos dele. O corpo (`.scncorpo`) fica
  `hidden` quando fechado. O clique no resto do cabeçalho continua abrindo a cena com o mouse; a classe `aberta` faz o
  papel do `[open]` no CSS.
- **Justificativa UX/UI**: o desenho e o comportamento ficam os mesmos, e o padrão passa a ser o *Disclosure* da APG.
- **Como foi verificado**: a área `session` do teste de tela passa (os seletores foram trocados de `details.scn` para
  `.scn`) e ganhou uma conferência: o título é um botão com `aria-expanded` e não há controle dentro de outro. A
  auditoria "depois" não acusa `nested-interactive`. Sonar em zero (o clique do cabeçalho leva `// NOSONAR`, porque o
  teclado tem o botão do título).
- **Commit**: —

## D-03 · Quadro da sessão abria pequeno sem movimento

- **Página / rota**: Sessão, modo quadro
- **Componente**: `QuadroSessao` (`enquadra`)
- **Arquivo(s)**: `features/sessions/session-board.tsx`, `scripts/ui-test/areas/session.mjs`
- **Categoria**: responsividade, acessibilidade (WCAG 2.5.8, alvo mínimo)
- **Problema**: com a imersão em Desligado, o primeiro enquadramento rodava antes de o quadro ter o tamanho final, e a
  vista ficava em 0,61 em vez de 1,6. Os botões dos territórios ("+ cena", editar, marcar feita) apareciam com 9 px e o
  axe acusou `target-size`, sério. Nos outros níveis uma animação posterior escondia o defeito.
- **Impacto**: médio. Quem desliga o movimento (inclusive quem pediu menos movimento ao sistema e depois escolheu
  Desligado) recebia um quadro ilegível.
- **Severidade**: P1
- **O que foi feito**: um `ResizeObserver` refaz o enquadramento quando o quadro muda de tamanho, até a pessoa mexer nele
  (arrastar, roda do mouse, pinça ou zoom pelos botões). Depois disso a vista dela é respeitada.
- **Justificativa UX/UI**: o quadro abre do mesmo jeito em todos os níveis, e as metas de toque ficam acima de 24 px.
- **Como foi verificado**: medido nos três níveis (0,61 → 1,6 no Desligado). Um teste novo abre a sessão com
  `grim_fx=0` e confere a escala e o botão de editar território com 24 px ou mais; ele falha no código anterior.
- **Commit**: —

## D-04 · Cor de perigo abaixo de 4,5:1 sobre o botão tingido

- **Página / rota**: toda tela com `.btn.dang`, `.tbtn.d` ou aviso de erro, nos temas claros e em três escuros
- **Componente**: token `--blood2`
- **Arquivo(s)**: `web/app/src/theme/themes.ts`, `styles/base.css`, `web/site/css/site.css`, `web/site/pages/404.html`,
  `web/site/pages/login.html`, `scripts/ui-test/areas/quality.mjs`
- **Categoria**: cor, contraste (WCAG 1.4.3)
- **Problema**: o texto de perigo sobre o fundo do botão destrutivo (9% de `--blood` sobre `bg2`/`bg3`) ficava em
  4,43:1 no Pergaminho e em 4,44:1 no Dossiê (`color-contrast`, sério, 21 nós). Medindo todas as combinações, Sangue,
  Aço e Noir também ficavam abaixo de 4,5:1 sobre `bg4`.
- **Impacto**: médio. É o texto dos botões de remover e encerrar.
- **Severidade**: P1
- **O que foi feito**: `--blood2` foi ajustado no mínimo necessário (mistura para o branco nos temas escuros e para o
  preto nos claros) até toda combinação passar de 4,6:1. Sangue `#e5455a`→`#e75064`, Aço `#5e95cd`→`#6197ce`,
  Pergaminho `#9c3b2c`→`#893427`, Noir `#da5a50`→`#de6b62`, Dossiê `#a82f23`→`#972a20`. O padrão (Sangue) foi
  copiado nos quatro lugares que o repetem.
- **Justificativa UX/UI**: é o refinamento de um tom semântico, não da cor da marca; o matiz é o mesmo.
- **Como foi verificado**: o teste `quality` passou a medir `blood2` sobre `bg4` e sobre o fundo tingido em `bg2` e
  `bg3`, nos 11 temas; ele falha com os valores antigos (Pergaminho 3,92:1 sobre `bg4`). A auditoria "depois" não
  acusa `color-contrast`.
- **Commit**: —

## D-05 · Ordem dos títulos em Novidades

- **Página / rota**: Novidades (`/novidades`)
- **Componente**: título de cada nota
- **Arquivo(s)**: `web/site/pages/news.html`, `web/site/css/site.css`
- **Categoria**: acessibilidade (WCAG 1.3.1), hierarquia
- **Problema**: o título de cada nota era um `<span>` e as seções de tópico eram `<h3>` logo depois do `<h1>`
  (`heading-order`). Quem navega por títulos não via as notas.
- **Impacto**: baixo
- **Severidade**: P2
- **O que foi feito**: o título da nota virou `<h2 class="nvtitulo">`, com margem zero e a mesma letra.
- **Justificativa UX/UI**: a estrutura h1 › h2 › h3 passa a ser a que se vê.
- **Como foi verificado**: auditoria "depois" em `/novidades`; a área `site` do teste de tela lê `.nvtitulo` e passa.
- **Commit**: —

## D-06 · Estado de carregamento das listas

- **Página / rota**: Configurações (Mesa e convites e as nove seções do Sistema), seletor de imagem, ficha, lista de
  fichas, Mesa, Mapa
- **Componente**: novo `CarregandoLista` (`shared/ui/loading.tsx`)
- **Arquivo(s)**: `shared/ui/loading.tsx`, `styles/app.css` e 15 telas (ver PROGRESS, "Estados")
- **Categoria**: estados, sistema de design
- **Problema**: cada tela escrevia seu `<p className="muted sm">Carregando…</p>`, um texto solto que mudava a altura da
  tela quando a lista chegava e não era anunciado a quem usa leitor de tela.
- **Impacto**: médio
- **Severidade**: P2
- **O que foi feito**: componente único com linhas de esqueleto (o brilho `.esqueleto` que já existia),
  `role="status"` e um rótulo. A classe `.esqlista`, que o `EsqueletoLista` da página inteira já usava sem regra
  nenhuma (as caixas saíam coladas), ganhou a grade com espaço.
- **Justificativa UX/UI**: a lista reserva o lugar enquanto chega, igual em todas as telas.
- **Como foi verificado**: tipos, lint e teste de tela inteiro. Nenhum teste dependia do texto "Carregando…".
- **Commit**: —

## D-07 · Token de foco

- **Página / rota**: todas
- **Componente**: anel de foco
- **Arquivo(s)**: `styles/tokens.css`, `styles/base.css`, `styles/app.css`, `styles/map.css`, `styles/pages.css`,
  `styles/controls.css`, `web/site/css/site.css`
- **Categoria**: tokens, acessibilidade (WCAG 2.4.7, 2.4.11)
- **Problema**: o anel de foco repetia `var(--gold)` em oito regras. O dourado é do primário: o foco precisa de um papel
  próprio, que um tema possa trocar sem mexer no botão.
- **Impacto**: baixo (o desenho não muda)
- **Severidade**: P3
- **O que foi feito**: `--foco` (hoje igual a `--gold`) em `:root`, e todas as regras de foco do app e do site passam
  por ele.
- **Justificativa UX/UI**: separa o papel semântico do valor.
- **Como foi verificado**: contraste do dourado já é testado nos 11 temas (4,5:1 sobre `bg`…`bg4`), então o foco
  herda essa garantia.
- **Commit**: —

## D-08 · Valores soltos no CSS

- **Página / rota**: todas
- **Componente**: folhas do app e do site
- **Arquivo(s)**: `web/app/src/styles/*.css`, `web/app/src/immersion/themes/*/theme.css`, `web/site/css/site.css`
- **Categoria**: tokens, consistência
- **Problema**: valores iguais aos da escala escritos à mão (por exemplo `.5rem` em vez de `var(--s-2)`), e o
  `site.css` sem nenhum token de letra, espaço, canto ou tempo, com oito tamanhos de letra fora da escala.
- **Impacto**: médio para a manutenção; baixo para quem usa
- **Severidade**: P2
- **O que foi feito**: troca exata pelo token onde o valor já era o da escala (21 no app, 98 no site, mais 17 atalhos de
  `font`). O `site.css` ganhou um `:root` com `--fs-*`, `--lh-*`, `--fw-*`, `--s-*`, `--r-*`, `--dur-*` e `--foco`
  com os mesmos valores do app. Os oito tamanhos fora da escala foram para o degrau mais próximo (`.9375rem`→`--fs-3`,
  `1.15rem`/`1.1rem`/`1.125rem`→`--fs-5`, `1.0625rem`/`.95rem`/`1.05rem`→`--fs-4`, `1.75rem`→`--fs-6`).
- **Justificativa UX/UI**: a mesma escala no site e no app, como o topo único já pedia.
- **Como foi verificado**: contagem de literais (tabela no PROGRESS), capturas antes e depois das páginas públicas, e a
  área `site` do teste de tela.
- **Commit**: —

## D-09 · Título e descrição de Privacidade e Termos

- **Página / rota**: `/privacidade`, `/termos`
- **Componente**: `<head>` de `pages/legal.html`
- **Arquivo(s)**: `web/site/pages/legal.html`, `web/site/js/site-legal.js`, `scripts/ui-test/templates.mjs`,
  `scripts/ui-test/stub.mjs`, `scripts/ui-test/areas/site.mjs`, `scripts/api-test/test.mjs`
- **Categoria**: lançamento (SEO)
- **Problema**: as duas páginas saíam com `<title>Grimório</title>`, a mesma descrição e sem canonical; o título certo
  só aparecia depois do JavaScript, e o `h1` e o link para a outra página também.
- **Impacto**: médio para busca e para quem tem várias abas abertas
- **Severidade**: P2
- **O que foi feito**: o modelo do Caddy lê o caminho original (`.OriginalReq.URL.Path`) e escreve o título (58 e 50
  caracteres), a descrição (154 e 153), o canonical, o `h1` e o link. O script não troca mais o título da aba. O stub
  do teste aprendeu o mesmo campo do modelo.
- **Justificativa UX/UI**: cada página tem o seu nome desde o primeiro byte.
- **Como foi verificado**: a área `site` confere o título e o canonical da privacidade; o teste de API ganhou a
  conferência do título, do `h1` e do canonical das duas páginas, pelo Caddy.
- **Commit**: —

## D-10 · Descrição da página inicial

- **Página / rota**: `/` (sem conta) e `/inicio`
- **Componente**: `<meta name="description">`
- **Arquivo(s)**: `web/site/pages/home.html`
- **Categoria**: lançamento (SEO)
- **Problema**: 182 caracteres; o buscador corta perto de 160.
- **Impacto**: baixo
- **Severidade**: P3
- **O que foi feito**: 153 caracteres, com as mesmas funcionalidades citadas (só o "Organize" e o "em português"
  saíram).
- **Justificativa UX/UI**: a frase inteira aparece no resultado da busca. Nenhuma promessa sai.
- **Como foi verificado**: contagem de caracteres.
- **Commit**: —

## D-11 · "+ sessão" e "+ cena" em minúscula

- **Página / rota**: Sessões; Sessão, modo quadro
- **Componente**: botões de criar
- **Arquivo(s)**: `features/sessions/Sessions.tsx`, `features/sessions/session-board.tsx`
- **Categoria**: consistência (redação de interface)
- **Problema**: os dois botões usavam `vmin()` e saíam "+ sessão" e "+ cena", enquanto "+ Ficha" e os outros começam
  com maiúscula, como o CLAUDE.md pede.
- **Impacto**: baixo
- **Severidade**: P3
- **O que foi feito**: `Vm()`, que respeita o vocabulário do mestre e põe a maiúscula.
- **Justificativa UX/UI**: um só jeito de escrever botão.
- **Como foi verificado**: tipos e lint; teste de tela da área `session`.
- **Commit**: —

## D-12 · Utilitário `.m0` anulava `.mt-*` e `.mb-*`

- **Página / rota**: Elenco › Fichas, Mesa › Fichas, Configurações › Aparência
- **Componente**: utilitários de margem
- **Arquivo(s)**: `web/app/src/styles/pages.css`
- **Categoria**: espaçamento
- **Problema**: `.m0` vinha depois de `.mt-*` e `.mb-*`, então `className="m0 mt-2"` ficava sem margem: a dica "O PDF
  funciona melhor com ficha preenchível." encostava nos botões.
- **Impacto**: baixo
- **Severidade**: P3
- **O que foi feito**: `.m0` antes dos outros, para que a margem pedida em cima ou embaixo vença.
- **Justificativa UX/UI**: a dica fica separada da barra de botões pelo espaço da escala.
- **Como foi verificado**: medido no navegador: a distância entre os botões e a dica foi de 0 para 8 px (`--s-2`).
- **Commit**: —

## D-13 · Botão de guia "?" maior que os vizinhos no toque

- **Página / rota**: cabeçalho de toda tela com guia, em tela de toque
- **Componente**: `BotaoGuia` (`.guiab`)
- **Arquivo(s)**: `web/app/src/styles/controls.css`
- **Categoria**: consistência, toque
- **Problema**: no toque, `.ibtn.ico` cresce para 44 px, e o "?" ficava com 44 px ao lado do "‹ Sessões" de 32 px no
  mesmo cabeçalho.
- **Impacto**: baixo
- **Severidade**: P3
- **O que foi feito**: o "?" fica com 32 px de desenho e ganha uma área de toque invisível de 6 px em volta (44 px no
  total), como o `.backb` e o `.edb` já faziam.
- **Justificativa UX/UI**: mesma altura no cabeçalho e o mesmo alvo de toque.
- **Como foi verificado**: medido em 390 px com toque (`pointer:coarse`): o "?" tem 32×32, como o "‹ Sessões", e o
  `::after` tem `inset:-6px`.
- **Commit**: —

## D-14 · Cartão de cena do quadro com controle dentro

- **Página / rota**: Sessão, modo quadro (o modo que abre em tela larga)
- **Componente**: `Cartao` do quadro
- **Arquivo(s)**: `features/sessions/session-board.tsx`, `styles/board.css`, `scripts/ui-test/areas/session.mjs`
- **Categoria**: acessibilidade (WCAG 4.1.2 e 2.5.3)
- **Problema**: o cartão era um `div` com `role="button"` e `tabIndex`, e dentro dele havia o botão de marcar a cena como
  feita. O axe acusou `nested-interactive` e `label-content-name-mismatch`, sérios, nos 11 temas. O nome do botão de
  marcar era só "marcar".
- **Impacto**: alto. É a tela principal do mestre durante o jogo.
- **Severidade**: P1
- **O que foi feito**: o cartão voltou a ser um bloco simples. O título virou um botão (`.cabre`) cujo `::after` cobre o
  cartão inteiro, então clicar em qualquer ponto abre a cena, como antes; arrastar continua igual (o quadro trata o
  `.cabre` como parte do cartão). O número da cena e o "Feita" vão num `sr-only` antes do título. A caixa de marcar
  fica acima da área do título e se chama "Marcar a cena {título} como feita". O foco desenha o contorno no cartão,
  como no cartão da campanha (`.cadabre`).
- **Justificativa UX/UI**: o mesmo padrão do cartão de campanha, sem mudar desenho nem gesto.
- **Como foi verificado**: a área `session` passa, inclusive o arraste entre territórios e o clique que abre a janela.
  Um teste novo leva o foco ao título, aperta Enter, confere que a janela da cena abre e que não há controle dentro de
  outro. A auditoria "depois" não acusa o cartão.
- **Commit**: —

## D-15 · Nome do cartão de campanha e dos botões de capa

- **Página / rota**: `#/campanhas`; Configurações › Sistema › Modelos de campanha
- **Componente**: `Cartao` da lista de campanhas; botões "Adicionar capa", "Trocar capa" e "Tirar capa"
- **Arquivo(s)**: `features/campaigns/CampaignList.tsx`, `features/settings/system/Templates.tsx`
- **Categoria**: acessibilidade (WCAG 2.5.3, rótulo no nome)
- **Problema**: o `aria-label` trocava o texto visível. No cartão, ele não tinha o sistema que aparece no cartão; no
  modelo sem capa, o botão mostrava "Adicionar capa" e se chamava "Trocar a capa de…".
- **Impacto**: médio (quem usa controle por voz não acerta o nome)
- **Severidade**: P2
- **O que foi feito**: saiu o `aria-label`; o nome passa a ser o próprio texto, com um `sr-only` que completa ("Abrir"
  antes do nome da campanha; " de {modelo}" depois do texto do botão).
- **Justificativa UX/UI**: o que se ouve começa pelo que se vê.
- **Como foi verificado**: áreas `campaigns` e `system` do teste de tela; auditoria "depois".
- **Commit**: —

## D-16 · Novidades pulava ao abrir (CLS 0,33)

- **Página / rota**: `/novidades` (e, em menor grau, as outras páginas públicas e o app)
- **Componente**: carga das fontes (`js/site-theme.js`) e filtro de tópico (`.nvfiltro`)
- **Arquivo(s)**: `web/site/js/site-theme.js`, `web/site/css/site.css`, `scripts/ui-test/areas/site.mjs`
- **Categoria**: performance visual (CLS)
- **Problema**: o CLS de Novidades medido ao abrir era 0,327 com o movimento desligado e 0,17 no padrão (meta: abaixo
  de 0,1). Duas causas: as fontes (`font-display:swap`) chegavam depois do primeiro quadro, e a fonte do título, mais
  larga, quebrava o `h1` em mais uma linha; e o filtro de tópico nascia `display:none` e aparecia pelo script,
  empurrando a lista 60 px para baixo.
- **Impacto**: médio. O texto pula na primeira visita.
- **Severidade**: P2
- **O que foi feito**: `site-theme.js`, que roda antes de tudo no site e no app, pede logo as três fontes do tema da
  pessoa (título, corpo e interface, lidas do `grim_pele`, com o padrão quando não há) por `<link rel="preload">`. O
  filtro escondido passou a guardar o lugar (`visibility:hidden`), sem aparecer nem para o leitor de tela.
- **Justificativa UX/UI**: a página abre já no lugar. Nada muda no desenho, e as fontes são as mesmas que já
  desciam, só que mais cedo.
- **Como foi verificado**: CLS medido por `layout-shift` em 5 temas e 2 níveis; Novidades foi a 0,018 e as outras
  páginas públicas ficaram entre 0 e 0,007. Teste novo na área `site`: as cinco páginas públicas abertas do zero com
  CLS abaixo de 0,1 (falha antes da correção). As sete fontes respondem 200 com `font/woff2` pelo Caddy de verdade.
- **Commit**: —

## D-17 · Erro ao carregar sem saída

- **Página / rota**: Biblioteca, Configurações › Membros, Mesa (mural), histórico do mapa, seletor de imagem e as seções
  de Configurações › Sistema (Visão geral, Contas, Campanhas, Guias do site, Modelos, Suporte, Integrações, Uso)
- **Componente**: `ErroAoCarregar` (novo)
- **Arquivo(s)**: `web/app/src/shared/ui/load-error.tsx`, `styles/app.css` (`.errocarga`), `shared/state/catalog.ts`
  (`tentaCatalogoDeNovo`), `features/settings/system/common.ts` (`useCarga.recarrega` limpa o erro), as 13 telas acima,
  `scripts/ui-test/areas/system.mjs`
- **Categoria**: UX (estado de erro)
- **Problema**: quando a lista não carregava, cada tela escrevia uma frase solta ("Não consegui listar.") e não havia
  como pedir de novo sem recarregar a página inteira. Na Biblioteca, o erro do catálogo ainda deixava a tela no
  esqueleto de carregando para sempre.
- **Impacto**: médio. Uma falha de rede de um segundo virava uma tela morta.
- **Severidade**: P2
- **O que foi feito**: um componente só, com a mensagem, o botão "Tentar de novo" (secundário médio) e `role="alert"`;
  o botão limpa o erro e repete o pedido daquela tela.
- **Justificativa UX/UI**: todo estado de erro tem uma saída, no mesmo desenho em toda parte.
- **Como foi verificado**: teste novo na área `system` (a lista de contas falha, mostra o botão, e o clique traz a
  lista); `tsc` e `npm run check`.
- **Commit**: —

## D-18 · Avisos cobriam o *Mais* do mapa

- **Página / rota**: Mapa (`#/c/{id}/mapa`)
- **Componente**: pilha de avisos (`.toasts`) e barra do mapa (`.mpbar`)
- **Arquivo(s)**: `web/app/src/features/map/Map.tsx` (`useFundoDaBarra`), `styles/controls.css`,
  `scripts/ui-test/areas/map.mjs`
- **Categoria**: UX (sobreposição)
- **Problema**: o aviso nasce logo abaixo do topo, à direita, exatamente onde fica o botão *Mais* da barra do mapa; o
  "Desfazer" fica 7 s e para de contar com o mouse em cima (X-04, que no prompt 3 travou o *Levar todos até aqui*).
- **Impacto**: alto no mapa: a ação mais usada do canto fica inalcançável enquanto o aviso está aberto.
- **Severidade**: P2
- **O que foi feito**: a posição continua a do dono (canto de cima à direita). Só na tela do mapa a pilha começa
  abaixo da barra: o mapa mede onde a barra termina (`--barra-mapa`, que acompanha a barra quando ela quebra em duas
  linhas e quando a janela muda) e a regra `body:has(.mpbar) .toasts` usa essa medida.
- **Justificativa UX/UI**: aviso não cobre controle.
- **Como foi verificado**: teste novo na área `map`: com o aviso de *Novo turno* aberto, o centro do *Mais* é o
  próprio botão e o aviso começa abaixo da barra.
- **Commit**: —

## D-19 · Mapas de código publicados

- **Página / rota**: `/app/assets/*.map`
- **Componente**: build do app
- **Arquivo(s)**: `web/app/vite.config.ts` (`sourcemap: 'hidden'`), `web/Dockerfile`, `scripts/api-test/test.mjs`
- **Categoria**: performance (tamanho da imagem) e higiene
- **Problema**: 121 arquivos `.map` (13 MB) iam para a imagem e eram citados pelo JS (X-05).
- **Impacto**: baixo. O repositório é público; o custo é o tamanho e o navegador baixando os mapas com o DevTools aberto.
- **Severidade**: P3
- **O que foi feito**: o build continua gerando os mapas (o `coverage.mjs` precisa deles), mas sem citá-los no JS, e a
  imagem do web os apaga antes de copiar o `dist` para o Caddy.
- **Justificativa UX/UI**: nada muda para quem usa.
- **Como foi verificado**: o build gera 122 mapas e nenhum JS cita `sourceMappingURL`; teste novo no teste de API (o
  JS do app não aponta mapa).
- **Commit**: —

## D-20 · Página de erro do servidor

- **Página / rota**: qualquer página pública que falhe com 500, 502, 503 ou 504 no próprio Caddy (por exemplo, um guia
  enquanto a api não responde)
- **Componente**: `pages/500.html` (nova) e `handle_errors` do Caddy
- **Arquivo(s)**: `web/site/pages/500.html`, `web/config/Caddyfile`, `scripts/ui-test/areas/site.mjs`,
  `scripts/api-test/test.mjs`
- **Categoria**: UX (estado de erro) e segurança (cabeçalhos)
- **Problema**: o erro saía como página em branco. E as páginas de erro (a 404 inclusive) saíam sem a CSP e os
  outros cabeçalhos de segurança, que só valiam no bloco principal do `Caddyfile`.
- **Impacto**: médio. Página branca parece site fora do ar.
- **Severidade**: P2
- **O que foi feito**: página no desenho da 404 ("Falha crítica", com o d20 no 1), com "Tentar de novo" (um link para
  o mesmo endereço, sem script) e o caminho de volta. Vale só para quem navega (`Accept: text/html`) e nunca em `/api`
  ou `/midia`, porque o app conta com os 502, 503 e 504 de lá para esperar a api acordar. Os cabeçalhos de segurança
  viraram um trecho (`(cabecalhos)`) usado pelo bloco principal e pelas duas páginas de erro.
- **Justificativa UX/UI**: o erro diz o que fazer.
- **Como foi verificado**: Caddy de verdade com a api desligada: `/guias/teste` responde 500 com a página, a CSP e
  `no-store`, e `/api/ping` continua 502 sem corpo. Teste novo no teste de API (a 404 sai com a CSP, `X-Frame-Options`
  e sem `Server`; falha antes) e na área `site`.
- **Commit**: —

## D-21 · Bloco dentro do botão do cartão de campanha

- **Página / rota**: lista de campanhas (`#/campanhas`) e Configurações › Campanha
- **Componente**: `Capa`
- **Arquivo(s)**: `web/app/src/features/campaigns/CampaignList.tsx`
- **Categoria**: acessibilidade (HTML válido)
- **Problema**: a capa era um `<div>` dentro do `<button>` do cartão, e o botão só aceita conteúdo de frase.
- **Impacto**: baixo. Os navegadores desenhavam igual.
- **Severidade**: P3
- **O que foi feito**: a capa é um `<span>`; o `.ccimg` já declara `display:grid`, então o desenho não muda.
- **Justificativa UX/UI**: HTML válido é o que o leitor de tela espera.
- **Como foi verificado**: área `campaigns` do teste de tela; build do CSS idêntico.
- **Commit**: —

## D-22 · Auditoria de acessibilidade no CI

- **Página / rota**: as 53 rotas do `design-audit.mjs`
- **Componente**: —
- **Arquivo(s)**: `scripts/ui-test/design-audit.mjs`, `.github/workflows/tests.yml`
- **Categoria**: acessibilidade (processo)
- **Problema**: a auditoria só rodava à mão e nunca reprovava: o script listava as violações e saía com sucesso.
- **Impacto**: médio. Uma regressão de acessibilidade (botão sem nome, contraste de um componente novo, estouro no celular) passaria pelo CI.
- **Severidade**: P2
- **O que foi feito**: o script reprova com qualquer violação do axe e, no modo de larguras, com estouro horizontal. O CI ganhou o job `acessibilidade`, em paralelo ao de tela (que já leva 13 minutos): axe no Pergaminho (claro) e no Abismo (escuro) a 1366px, e estouro e axe em 390, 900 e 1366px no Sangue.
- **Justificativa UX/UI**: o contraste já reprovava o push; o resto da acessibilidade passa a valer do mesmo jeito.
- **Como foi verificado**: os dois modos rodados aqui, 106 e 159 telas, 0 violações e 0 estouro, em 58 s e 1 min 20 s.
- **Commit**: —
