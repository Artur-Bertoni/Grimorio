# Organização do código: registro de mudanças

Prompt 4. Cada entrada é uma refatoração que não muda o comportamento.

O campo **Commit** fica "—" em todas, por decisão do dono: tudo na `main`, sem commit no meio; quem commita é ele, de
uma vez.

**Garantias usadas**:

| Garantia | O que cobre |
|---|---|
| `tsc -b` | estrito, com `noUnusedLocals` |
| build do Vite | o app constrói |
| `scripts/tools/cycles.mjs` | nenhum ciclo de import na carga |
| teste de tela (`scripts/ui-test/test.mjs`) | o app num navegador, contra o stub |
| lint | regras e fronteiras |
| `format:check` | o formato do Prettier |

Quando uma entrada usou outra garantia, ela está dita na própria entrada.

---

### R-01: ciclos de import que rodavam na carga

- **Área**: app, estado.
- **Arquivos**: `shared/state/app-store.ts` (novo), `shared/state/live-status.ts` (novo), `shared/state/state.ts`,
  `shared/state/live.ts`, `shared/state/catalog.ts`, `shared/lib/media.ts`, `immersion/moments.ts`,
  `immersion/moment-effects.tsx`, `features/dice/dice-window.tsx`.
- **Problema**: quatro ciclos rodavam na carga:
  - `library` ↔ `state`;
  - `state` → `sheets` → `media` → `state`;
  - `immersion/moments` ↔ `live`;
  - a janela dos dados ↔ os efeitos de momento.
- **Impacto**: a ordem de avaliação dependia de quem era importado primeiro. Uma troca de import podia deixar uma loja
  `undefined` na partida, uma tela branca sem erro de tipo.
- **Severidade**: alta.
- **Refatoração**:
  - A loja e os tipos da sessão foram para `app-store.ts`, sem dependências, que `state.ts` reexporta.
  - O estado do fluxo SSE foi para `live-status.ts`.
  - O botão "Rolar" do pedido de teste recebe a função de rolar de quem avisa (`avisaPedido(r, rolaPedido)`) em vez de
    importar a janela dos dados.
- **Garantia**: o verificador de ciclos (4 → 0) e o teste de tela inteiro (668 conferências, 0 falhas, antes do
  Prettier e da mudança de pastas).
- **Commit**: —

### R-02: ciclos no grafo inteiro

- **Área**: app.
- **Arquivos**: `shared/navigation/routes.ts` e os mesmos do R-01.
- **Problema**: o grafo tinha 136 ciclos. Quase todos passavam por um `import type` de `app/routes.ts` em
  `core/state.ts`, que puxava a casca inteira para o grafo do estado.
- **Impacto**: nenhum na carga (`import type` some no build), mas o grafo não dizia nada sobre camadas.
- **Severidade**: média.
- **Refatoração**: `routes.ts` passou a importar o tipo `Papel` de `app-store.ts`. Os 24 ciclos que restam são só
  `import type` ou `import()` sob demanda, nenhum na carga.
- **Garantia**: o verificador de ciclos.
- **Commit**: —

### R-03: exports e funções sem uso

- **Área**: app.
- **Arquivos**: entre outros, `cast`, `map-state`, `map-turn`, `pages`, `search`, `engine/renderer`,
  `immersion/{moments,colors,bus,registry,index}`, `motion/level`, `tour/music`, `features/dice/dice.ts`,
  `features/map/map-geometry.ts`, `features/sessions/scene-window.tsx`, `features/soundtrack/player.ts` e
  `features/sheets/sheets.ts`.
- **Problema**: o knip achou 55 exports e 33 tipos exportados sem uso fora do próprio arquivo, e 21 funções mortas.
- **Impacto**: a API de cada módulo parecia maior do que era, e código morto parecia vivo.
- **Severidade**: média.
- **Refatoração**:
  - 19 funções, constantes e objetos apagados, cada uma conferida por busca no repositório inteiro (scripts e testes inclusive) e
    pelo `tsc`. Ver "Removidos" no relatório.
  - Uns 75 nomes deixaram de ser exportados.
  - As duas linhas de reexport do barril `immersion/index.ts` sem uso saíram.
  - `PASTAS` (registro dos temas) saiu também do passo a passo de `docs/immersion/README.md`.
- **Garantia**:
  - `tsc` com `noUnusedLocals`;
  - knip (88 → 3, todos justificados: `mudaEm` e `comIndice` são API documentada no `CLAUDE.md`, e `rola` é usado por
    `import()`);
  - teste de tela.
- **Commit**: —

### R-04: verificação de ciclos no CI

- **Área**: tooling.
- **Arquivos**: `scripts/tools/cycles.mjs` (novo), `.github/workflows/tests.yml`.
- **Problema**: nada impedia um ciclo novo.
- **Impacto**: os quatro ciclos do R-01 entraram sem ninguém ver.
- **Severidade**: média.
- **Refatoração**: um verificador próprio, sem dependência nova: lê os imports, resolve `@/` e acha componentes fortes
  (Tarjan). Ignora `import type` e `import()`, e sai com código 1 se achar ciclo. Roda no job `qualidade`.
- **Garantia**:
  - contra a versão do `HEAD`, acha os mesmos 4 ciclos que o madge;
  - um ciclo plantado por `@/` também é achado.
- **Commit**: —

### R-05: scripts do `package.json`

- **Área**: tooling.
- **Arquivos**: `web/app/package.json`.
- **Problema**: os scripts não seguiam o padrão: `check` fazia só os tipos, e não havia `test`, `lint` nem `format`.
- **Impacto**: quem chegava não sabia o que rodar antes de enviar.
- **Severidade**: baixa.
- **Refatoração**: `dev`, `build`, `start`, `typecheck`, `lint`, `lint:fix`, `format`, `format:check`, `cycles`, `check`
  (os quatro guardas) e `test` / `test:e2e`.
  - `preview` virou `start`; nada o citava.
  - O `check`, que fazia só os tipos, passou a rodar os quatro guardas.
- **Garantia**: cada script rodado.
- **Commit**: —

### R-06: ESLint e Prettier

- **Área**: tooling.
- **Arquivos**:
  - `scripts/lint/` (novo: `package.json`, `package-lock.json`, `eslint.config.mjs`);
  - `web/app/.prettierrc.json`, `.editorconfig`, `.github/workflows/tests.yml`;
  - `scripts/api-test/test.mjs`, `features/library/Library.tsx`, `features/settings/system/Templates.tsx`,
    `immersion/themes/veil/ambient.ts`;
  - os 223 arquivos TS/TSX do app (formato).
- **Problema**: não havia linter nem formatador; só o Sonar do editor, que analisa o arquivo aberto.
- **Impacto**: regra de hooks, `console` e fronteira entre áreas sem verificação, e formato inconsistente.
- **Severidade**: média.
- **Refatoração**:
  - **Onde mora**: o ESLint (com `typescript-eslint`, `react-hooks` e `boundaries`) e o Prettier ficam num pacote
    próprio em `scripts/lint`. O `typescript-eslint` 8.77 exige TypeScript abaixo de 6.1, e o app usa o 7.0.2; o pacote
    traz o 6.0.3 só para ler o código.
  - **Formato**: o Prettier passou uma vez sobre o TS e o TSX do app, num passo só dele, sem nenhuma mudança de lógica.
  - **Achados do lint**:
    - quatro `no-useless-assignment` corrigidos (`let d = null` → `let d`, e um `r =` sem uso no teste de API);
    - três NOSONAR que o Prettier empurrou para outra linha voltaram ao lugar.
  - **Avisos**: ficam 6 do `exhaustive-deps`, justificados no `CONTRIBUTING.md`.
- **Garantia**:
  - lint: 0 erros;
  - `format:check`;
  - Sonar: 0 nos arquivos tocados;
  - teste de tela (`quality`, que lia um trecho do código como JSON, passou a importar o módulo).
- **Commit**: — (o prompt pedia o formato num commit separado, listado em `.git-blame-ignore-revs`; como tudo vai num
  commit só, não há o que listar).

### R-07: estrutura de pastas por área

- **Área**: app.
- **Arquivos**:
  - os 256 arquivos de `web/app/src`;
  - `scripts/ui-test/coverage.mjs`;
  - `.claude/CLAUDE.md`, `README.md`, `docs/immersion/CONTRACT.md`.
- **Problema**: a organização era por camada técnica. O mapa ficava em seis pastas e a sessão em cinco, sem fronteira
  entre áreas.
- **Impacto**: mexer numa área abria arquivos em várias pastas, e qualquer arquivo importava qualquer outro.
- **Severidade**: média.
- **Refatoração**:
  - `features/{área}/` para cada área, `shared/{state,lib,navigation,ui,layers,forms,edit}` para o que várias usam, e
    o núcleo (`immersion`, `motion`, `theme`, `tour`) como estava. Feito em dez lotes, cada um com `tsc`, build e
    verificação de ciclos.
  - Quatro arquivos ganharam nome novo porque colidiam, no Windows, com a tela de mesmo nome: `session-state`,
    `session-list`, `cast-state` e `catalog`.
  - `open-book.ts` saiu da biblioteca para outras áreas abrirem livro sem a tela.
  - Onde `shared/` chamava uma área, a área passou a se inscrever: `soltaAoSairDaCampanha` e `ouveATrilhaDaMesa`.
  - As diferenças em relação à árvore proposta estão no ADR 0001, em "Como ficou".
- **Garantia**:
  - `tsc` e build a cada lote;
  - verificação de ciclos (0);
  - lint de fronteira (8 imports plantados, todos com o resultado esperado);
  - teste de tela inteiro.
- **Commit**: —

### R-08: alias `@/`

- **Área**: app.
- **Arquivos**: `web/app/tsconfig.app.json`, `web/app/vite.config.ts` e os imports de todo o app.
- **Problema**: os imports relativos tinham até três níveis (`../../../layers/dice`).
- **Impacto**: mudar um arquivo de pasta quebrava os imports dele e os de quem o usava.
- **Severidade**: baixa.
- **Refatoração**:
  - `@/*` aponta para `src/*` no TypeScript e no Vite.
  - Dentro da mesma pasta (ou subpasta) o import é `./`; fora dela, `@/`.
  - Restam 0 imports com `../` (871 com `@/`).
- **Garantia**: `tsc`, build e o resolvedor do ESLint (o lint de fronteira lê o `@/`).
- **Commit**: —

### R-09: barril de `immersion/`

- **Área**: app.
- **Arquivos**: `immersion/index.ts`.
- **Problema**: o barril reexportava 7 nomes que ninguém importava por ele.
- **Impacto**: parecia uma API pública que não era.
- **Severidade**: baixa.
- **Refatoração**:
  - As linhas sem uso saíram.
  - O `index.ts` continua: é a porta da imersão para o resto do app, e tem código próprio, não só reexport.
- **Garantia**: `tsc` e knip.
- **Commit**: —

### R-11: o gerador de mapas em um arquivo de 3,4 mil linhas

- **Área**: app, mapa.
- **Arquivos**:
  - `features/map/map-templates.ts`;
  - `features/map/templates/` (novo: `plan`, `paint-base`, `paint-objects`, `paint`, `molds-common` e um arquivo por
    molde: `dungeon`, `tavern`, `village`, `cave`, `castle`, `road`, `camp`, `ship`, `house`, `farm`, `hospital`,
    `city-block`, `spaceship`, `station`, `arena`);
  - `features/map/map-templates-gallery.tsx`.
- **Problema**: um arquivo só, com 3.412 linhas depois do Prettier (2.999 antes), com o sorteio, a planta, as paredes, a
  pintura, os 15 geradores e o catálogo.
- **Impacto**: achar um molde exigia rolar milhares de linhas, e tudo era privado ao arquivo, então nenhuma parte se
  testava sozinha.
- **Severidade**: média.
- **Refatoração**:
  - Cada seção do arquivo virou um módulo, sem mudar nenhuma linha de lógica.
  - Os imports entre eles saíram do próprio compilador: o script listou cada nome que faltava em cada pedaço, e só esses
    passaram a ser exportados.
  - `map-templates.ts` ficou só com o catálogo (141 linhas). O maior pedaço é o `paint-objects.ts` (639): uma tabela de
    desenho por tipo de objeto.
- **Garantia**:
  - `tsc` e build;
  - verificação de ciclos;
  - Sonar: 0 nos quatro maiores;
  - **comparação do resultado**: os 15 moldes, com 40 sementes cada, geram no código dividido as mesmas 600 plantas e os
    mesmos elementos que no original (JSON idêntico), e o catálogo e os filtros também são iguais;
  - o teste de tela do mapa (galeria e criação por molde).
- **Commit**: —

### R-12: documentação

- **Área**: documentação.
- **Arquivos**: `docs/ARCHITECTURE.md` (novo), `docs/CONTRIBUTING.md` (novo), `docs/adr/0001-estrutura-de-pastas.md`
  (novo), `.claude/CLAUDE.md`, `README.md`.
- **Problema**: não havia `ARCHITECTURE.md` nem `CONTRIBUTING.md`. Tudo estava no `CLAUDE.md`, que é a referência do
  agente e tem mais de mil linhas.
- **Impacto**: quem chega não tinha uma visão de cima nem as convenções num lugar só.
- **Severidade**: baixa.
- **Refatoração**:
  - `ARCHITECTURE.md`: as peças, as camadas da api, a estrutura e as fronteiras do app, o fluxo de dados.
  - `CONTRIBUTING.md`: os scripts, onde adicionar o código, nomes, comentários, o lint e os avisos aceitos, os testes.
  - O `CLAUDE.md` e o README ganharam o mapa novo, o `@/`, os arquivos públicos, a inversão por inscrição, os guardas e o
    job `qualidade`.
- **Garantia**: leitura e os caminhos citados conferidos contra a árvore.
- **Commit**: —

## R-12 · Teste de unidade com Vitest

- **Área**: qualidade do app.
- **Arquivos**: `web/app/package.json` (Vitest 5.1.2, `test:unit`, no `check`), novo `web/app/vitest.config.ts`,
  `tsconfig.node.json`, `.github/workflows/tests.yml` (passo no job `qualidade`), `*.test.ts` em `shared/lib`,
  `shared/navigation` e `features/map`.
- **Problema**: só havia testes de ponta a ponta; uma regra pura quebrada aparecia como uma tela errada, minutos depois.
- **Refatoração**: Vitest no Node, com configuração própria (sem os plugins do build) e os testes ao lado do módulo.
  74 testes: `text` (corte sem partir emoji, inicial, lista), `paths` (gravar sem mutar, mover na lista), `routes` (ida e
  volta do endereço, abas por papel, chave da tela, direção da troca), `map-geometry` (encaixe, distância pelas três
  regras de diagonal, paredes e visão), os moldes (cada um sai igual com a mesma semente) e a loja do mapa (seleção,
  camadas, trava, mapa ativo), com o estado global trocado por `vi.mock`.
- **Garantia**: `npm run check` e o job `qualidade` rodam os testes; dois erros plantados (no corte de texto e na
  seleção do mapa) reprovaram e, desfeitos, voltaram a passar.
- **Commit**: —

## R-11 · A loja do mapa em quatro arquivos

- **Área**: mapa.
- **Arquivos**: `features/map/map-state.ts` (1.331 linhas) virou `map-options.ts` (ferramentas e listas, 87),
  `map-state.ts` (estado, papel, camadas, seleção, visão, câmera, deslize e leitura, 589), `map-live.ts` (SSE e polling,
  230) e `map-actions.ts` (o que grava: elementos, lote, desfazer, mapas, parede e névoa, rota do jogador, turno, 503); os
  oito consumidores importam de cada um o que usam.
- **Problema**: a loja inteira num arquivo só misturava a leitura, o tempo real e as gravações.
- **Refatoração**: corte pelas seções que já existiam, sem mudar corpo de função. Cada parte importa só as anteriores
  (opções ← estado ← tempo real; estado ← gravar), sem ciclo. As peças que o estado tinha como privadas e as outras partes
  usam passaram a ser exportadas; o único elo de volta (`ativa` chamava o tratador do evento `ativo`) virou
  `marcaAtivo` no estado, com o mesmo corpo, usado pelos dois; limpar a campanha (`zeraTudo`) e levar a câmera
  (`levaCameras`) foram para o estado, que é quem guarda os deslizes, o cache da visão e os ouvintes.
- **Garantia**: os testes de unidade da loja e da geometria; `tsc`, lint, ciclos e o teste de tela inteiro (a área do
  mapa inclusive).
- **Commit**: —

---

## Avaliados e deixados como estão

| ID | O quê | Por quê |
|---|---|---|
| R-10 | Cinco controllers leem o repositório direto (`AdminController`, `AdminSistemaController`, `ConteudoController`, `FichaController`, `MidiaArquivoController`) | São consultas simples de CRUD (mural, anotações, fichas, chamados, a linha da mídia). Passar cada uma por um serviço novo mexe no escopo das transações sem ganho de comportamento, e a camada não tem ciclo. Fica como dívida, no relatório |
| R-11 (resto) | `engine/renderer.ts`, `sheet.tsx`, `session-board.tsx`, `engine/input.ts`, `Table.tsx` | Cada um é uma coisa só (a loja do mapa, o desenho, a janela da ficha, o quadro, a entrada do mapa, a tela da Mesa), com muitas partes que dividem estado local. Dividir sem um teste de unidade por trás é mais risco do que ganho; fica no roteiro |
| Duplicação | 11 pares no front e 6 no Java, nenhum com três ocorrências | O prompt pede para extrair a partir da terceira |
| Java | Pacotes por camada, com subpacotes de domínio em `service/map` e `service/media` | Já é a forma que o prompt pede para a api: sem ciclo entre camadas |
