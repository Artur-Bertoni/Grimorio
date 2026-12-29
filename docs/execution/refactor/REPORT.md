# Organização do código: relatório final

Prompt 4 (organização do código), feito de 19 a 22/12/2026, depois dos prompts 2 (segurança) e 3 (funcionalidades).
O registro de cada mudança está no [CHANGELOG](CHANGELOG.md), o andamento no [PROGRESS](PROGRESS.md) e a decisão de
estrutura no [ADR 0001](../adr/0001-estrutura-de-pastas.md).

## Resumo executivo

**Como estava.** O app (React e TypeScript) estava organizado por camada técnica:

- uma área de jogo morava em até seis pastas;
- não havia fronteira entre áreas, linter nem formatador;
- quatro ciclos de import rodavam na carga;
- uns 90 exports não eram usados por ninguém de fora.

A api (Java) já estava em camadas sem ciclo e com a tipagem em ordem, e não precisou de reorganização.

**O que mudou:**

- **Estrutura e fronteiras:**
  - O app agora é organizado por área (`features/`), com `shared/` para o que várias usam e o núcleo (imersão,
    movimento, tema, guias).
  - O ESLint confere a fronteira: uma área só importa os arquivos públicos de outra, e `shared/` não importa área
    nenhuma.
  - Os imports usam `@/` e não sobrou nenhum `../`.
- **Ciclos:** saíram os quatro que rodavam na carga, e o CI barra um novo.
- **Código sem uso:** apagado o que estava morto, e deixou de ser exportado o que só o próprio arquivo usava.
- **Formato:** o Prettier formatou o app uma vez.
- **Gerador de mapas:** o arquivo de 3,4 mil linhas virou 21 módulos, e o resultado foi comparado com o original
  (600 plantas idênticas).
- **Documentação:** passaram a existir `ARCHITECTURE.md`, `CONTRIBUTING.md` e o ADR da estrutura.

**O que não mudou:**

- o comportamento: o teste de tela inteiro passou (668 conferências, 0 falhas, 0 erros de página);
- o tamanho do bundle: +0,09%;
- a api.

**O que falta, por ordem de valor:**

1. Teste de unidade: o projeto só tem testes de ponta a ponta, e é isso que segura as notas de testabilidade e
   manutenibilidade.
2. Os arquivos grandes de tela e de motor que restam.
3. As regras de lint que leem os tipos.
4. Cinco controllers que leem o repositório direto.

## Árvore antes e depois

**Antes** (`web/app/src`, por camada):

```
main.tsx
app/          8   casca, rotas, navegação, palco, eventos
core/        38   estado e regras de todas as áreas (lojas, api, guia, mapa, sessão, fichas, busca, trilha…)
components/  19   peças genéricas e de jogo misturadas
layers/      22   a pilha de janelas e as janelas grandes de cada área
forms/        7   formulário genérico e as janelas de edição de cada área
edit/         1   edição no lugar
screens/     37   telas, Configurações inclusive
map/          8   motor do mapa
immersion/ motion/ theme/ tour/ styles/
```

**Depois** (`web/app/src`, por área):

```
main.tsx
app/                 casca: App, TopBar, lazy, page-events, SaveStatus
shared/
  state/             lojas e estado da campanha (store, app-store, state, guide, catalog, live, live-status…)
  lib/               api, transfer, text, paths, viewport, vocab, media, shortcuts
  navigation/        routes, navigation
  ui/                peças de tela (page, pagination, sortable, stage, icons, Logo…)
  layers/            pilha de janelas, LayerHost, confirm, chooser, task…
  forms/  edit/      formulário genérico, seletor de imagem, edição no lugar
features/
  campaigns/ sessions/ cast/ library/ sheets/ dice/ soundtrack/ table/ support/ settings/
  map/               tela, estado, painel, formulários, catálogo de moldes
    templates/       planta, pintura e um arquivo por molde (15)
    engine/          motor em PixiJS
immersion/ motion/ theme/ tour/ styles/   (o núcleo, como estava)
```

Fora do app, entraram `scripts/lint/` (ESLint e Prettier) e `scripts/tools/cycles.mjs`, mais `docs/ARCHITECTURE.md`,
`docs/CONTRIBUTING.md` e `docs/adr/`.

## ADRs

| ADR | Decisão | Estado |
|---|---|---|
| [0001](../adr/0001-estrutura-de-pastas.md) | Estrutura por área (opção B, em lotes), ESLint com Prettier, sem hook de commit, alias `@/` junto com a mudança | aceito pelo dono e feito; as diferenças em relação à proposta estão em "Como ficou" |

## Medidas

| Medida | Antes (19/12) | Depois (22/12) | Ferramenta |
|---|---|---|---|
| Arquivos TS/TSX do app | 253 | 275 | `find` |
| Linhas TS/TSX do app | 45.280 | 59.064 (ver nota 1) | `wc` |
| Arquivos / linhas Java | 123 / 13.137 | 123 / sem mudança neste prompt | `wc` |
| Maior arquivo do app | `map-templates.ts`, 2.999 | `sheet.tsx`, 1.341 (ver nota 1) | `wc` |
| Ciclos de import na carga | 4 | **0** | madge, depois `cycles.mjs` |
| Ciclos no grafo inteiro (tipos e `import()` inclusive) | 136 | 24 | madge |
| Exports não usados | 55 | 3, todos justificados (nota 2) | knip 5 |
| Tipos exportados não usados | 33 | 0 | knip 5 |
| Dependências não usadas | 0 | 0 | knip 5 |
| `any` / `@ts-ignore` / `eslint-disable` | 0 / 0 / 0 | 0 / 0 / 0 | `grep` |
| `// NOSONAR` | 74 | 76 (nota 3) | `grep` |
| Imports com `../` | dezenas, até 3 níveis | 0 (871 com `@/`) | `grep` |
| Duplicação (app e `web/site/js`) | 0,18% (11 clones) | 0,24% (16 clones) (nota 4) | jscpd 4, 70 tokens |
| Erros / avisos de lint | sem linter | 0 / 6 (nota 5) | ESLint 10 |
| Erros do modo estrito | 0 (estrito já ativo) | 0 | `tsc -b` |
| Bundle JS | 143 arquivos, 3.076.531 B | 147 arquivos, 3.079.418 B (+0,09%) | `dist/assets` |
| CSS | 435.417 B | 435.417 B | `dist/assets` |
| Build (`tsc -b` + Vite, incremental) | 2,6 s | 2,1 s; do zero, 4,2 s (`tsc` 2,1 s + Vite 2,1 s; não medido antes) | `npm run build` |

**Notas sobre as medidas:**

1. **Linhas:** o Prettier sozinho levou o app de 45,2 mil para 58,7 mil linhas (+17.957 / −4.497 em 223 arquivos). O
   código antes era denso, com várias instruções por linha. O tamanho de arquivo não se compara pelas linhas de antes:
   `sheet.tsx` tinha 946 linhas no formato antigo e tem 1.341 no novo, sem mudar uma instrução. Fora o formato, o
   código diminuiu (19 itens mortos apagados), e os 22 arquivos a mais vêm sobretudo da divisão do gerador de mapas
   (21 módulos no lugar de um) e dos módulos que quebraram ciclos (`app-store`, `live-status`, `open-book`).
2. **Exports restantes:** `mudaEm` e `comIndice` são API documentada no `CLAUDE.md` para o código que vier, e `rola` é
   usado por `import()`, que o knip não segue. O knip também marca `news.d.ts` como arquivo sem uso: é falso positivo,
   porque o arquivo declara o módulo `virtual:novidades`.
3. **NOSONAR:** o Prettier quebrou linhas que tinham um NOSONAR para dois problemas, como a do tema Véu (dois
   `Math.random()` de enfeite), e cada linha passou a precisar do seu. Nenhuma supressão nova esconde problema novo.
4. **Duplicação:** a diferença vem do formato. As vírgulas finais e os parênteses do Prettier contam como tokens, e
   trechos que tinham menos de 70 tokens passaram do mínimo. Nenhum clone saiu de código novo. Os pares estão no
   CHANGELOG, em "Avaliados".
   - Onde há três ocorrências: a reação `queda` é declarada igual em vários manifestos de tema. São dados declarativos,
     e o contrato da imersão quer cada tema dono das suas reações; extrair amarraria os temas, e o primeiro ajuste num
     deles desfaria a extração.
5. **Avisos de lint:** os 6 são do `exhaustive-deps`, em efeitos que rodam de propósito só na montagem. Estão
   justificados no `CONTRIBUTING.md`, e o CI aceita no máximo esses 6.

## Removidos

Cada item foi conferido por busca no repositório inteiro (app, scripts, testes e docs) e pelo `tsc` com
`noUnusedLocals`.

| Item | Onde estava | Motivo |
|---|---|---|
| `elDe`, `guiaAgora` | `features/cast/cast-state.ts` | ninguém chamava |
| `movimentoReduzido`, `tokenDoElenco` | `features/map/map-state.ts` | ninguém chamava |
| `esqueceTokens` | `features/map/map-turn.ts` | ninguém chamava |
| `paginaDe` | `shared/state/pages.ts` | ninguém chamava |
| `invalidaIndice` | `features/library/search.ts` | ninguém chamava; o cache do índice já vence sozinho |
| `climaAgora` | `features/map/engine/renderer.ts` | ninguém chamava |
| `cicloImersao` | `immersion/moments.ts` | ninguém chamava |
| `cenaNaJanela` | `features/sessions/scene-window.tsx` | ninguém chamava |
| `escolherNivel`, `nivelEscolhido`, `tetoDaSessao` | `motion/level.ts` | ninguém chamava; o nível é lido por `nivelAgora` e `useNivel` |
| `misturaTokens` | `immersion/colors.ts` | ninguém chamava |
| objeto `imersao` e o reexport dele | `immersion/bus.ts`, `immersion/index.ts` | ninguém usava |
| `rolagensAbertas` | `features/dice/dice.ts` | ficou sem uso quando deixou de ser exportado |
| `FORMAS` | `features/map/map-geometry.ts` | idem |
| `PASTAS` | `immersion/registry.ts` (e o passo 3 de `docs/immersion/README.md`) | idem; o registro usa o mapa de carregadores |
| `musicaTocando` | `tour/music.ts` | idem |
| duas linhas de reexport | `immersion/index.ts` | nenhum import passava por elas |
| script `preview` | `web/app/package.json` | trocado por `start`, que faz o mesmo; nada citava `preview` |

## Convenções

Estão no [CONTRIBUTING.md](../CONTRIBUTING.md). Em resumo:

- **Onde adicionar:** `features/{área}/` para o que é de uma área; `shared/` para o que três ou mais usam e não depende de
  nenhuma; o núcleo para imersão, movimento, tema e guias; `app/` só para a casca.
- **Import:** `./` dentro da pasta, `@/` fora, nunca `../`. De outra área, só os arquivos públicos (`PUBLICOS` no lint).
- **Sem barril.** Quando `shared/` precisa avisar uma área, a área se inscreve.
- **Nomes:**
  - arquivos em inglês (`kebab-case`, `PascalCase` para tela e componente grande);
  - identificadores em português;
  - regra e janela com o mesmo assunto se separam por sufixo (`dice.ts` e `dice-window.tsx`; `session-state.ts` ao
    lado de `Session.tsx`).
- **Comentário:** só de seção e `// NOSONAR`.
- **Guardas:** `npm run check` antes de enviar; o CI roda o mesmo no job `qualidade`.

## Pendências

| Item | Por quê ficou | Próximo passo |
|---|---|---|
| ~~Sem teste de unidade~~ | Feito em 23/12/2026, a pedido do dono: Vitest, 74 testes (texto, caminhos, rotas, geometria, moldes e a loja do mapa) no `check` e no job `qualidade` | Cobrir as regras da ficha e do quadro da sessão antes de dividi-los; teste de unidade no Java |
| Arquivos grandes (`sheet.tsx` 1.341, `renderer.ts` 1.175, `map-forms.tsx` 1.109, `Map.tsx` 1.052, `session-board.tsx` 1.013) | A loja do mapa (1.331) foi dividida em 23/12/2026 com os testes por trás. Os outros são telas e o motor de desenho, que o teste de unidade não alcança | Um por vez, tirando primeiro as regras puras para módulos testados (os campos da ficha, o arranjo do quadro, a montagem das camadas do renderer), e o resto com o teste de tela |
| Regras do `typescript-eslint` que leem os tipos (`no-floating-promises`, `no-misused-promises`…) | Pedem o programa de tipos inteiro no lint, e o `typescript-eslint` só lê o TypeScript 6 | Ligar quando o `typescript-eslint` aceitar o 7, ou ligar já com o 6 e medir o tempo |
| ESLint no editor | A configuração mora em `scripts/lint`, fora da raiz, e o editor não a acha sozinho | Um `eslint.config.mjs` na raiz que reexporte o de `scripts/lint`, se o dono quiser o lint no editor |
| ~~Prettier no CSS~~; `web/site/js` e `scripts/` | O CSS passou ao Prettier em 23/12/2026, a pedido do dono (o CSS gerado pelo build ficou equivalente); o resto não foi pedido | Decidir com o dono |
| R-10: cinco controllers leem o repositório direto | CRUD simples; um serviço por consulta mexe no escopo das transações sem ganho | Mover quando cada um ganhar regra além da consulta |
| knip fora do CI | O knip dá o falso positivo de `news.d.ts` e não segue `import()` | Entrar com uma lista de exceções |
| 24 ciclos só de tipo ou de `import()` | Não rodam na carga | Aceitos; o verificador do CI ignora os dois de propósito |
| `.git-blame-ignore-revs` | Tudo vai num commit só (decisão do dono), então não há o commit só de formato para listar | Se o dono separar o formato num commit, listar o hash |
| ~~X-05: mapas de código publicados (13 MB em `/app/assets/`)~~ | Resolvido no prompt 1 (D-19): o JS não aponta os mapas e a imagem os apaga | — |

## Riscos

- **Commit único e grande.** Os prompts 2, 3 e 4 vão juntos. O git só segue o histórico de um arquivo movido se
  detectar a renomeação. Muitos arquivos mudaram de lugar e de formato ao mesmo tempo, e alguns podem aparecer como
  apagados e criados, o que corta o `git blame` deles.
  - Mitigação: `git log --follow -M30%` e `git blame -M -C` ajudam.
  - Se o dono quiser o histórico limpo, commitar a mudança de pastas separada do formato e do resto.
- **A lista de arquivos públicos é manual.** Arquivo novo que outra área precise e que não entre em `PUBLICOS` faz o
  lint falhar, o que está certo. O risco é o contrário: alguém adicionar na lista um arquivo interno, só para passar.
- **Duas versões do TypeScript.** O app compila com o 7 e o lint lê com o 6. Sintaxe que só o 7 entenda quebraria o
  lint, e não o build; o CI pega, mas a mensagem confunde.
- **O verificador de ciclos é por regex**, não pelo compilador. Import escrito de um jeito que ele não lê (por
  exemplo, `require`) passaria. O app não usa `require`.
- **O teste de unidade cobre só regra pura.** As telas e o motor do mapa continuam dependendo do teste de tela, que leva
  uns 11 minutos e não aponta a função que quebrou.

## Roteiro

| Prazo | O quê |
|---|---|
| Agora | Commitar. Se possível, a mudança de pastas e o formato em commits próprios, com o do formato em `.git-blame-ignore-revs` |
| Curto | ~~Vitest para as regras puras no job `qualidade`~~ (feito em 23/12/2026); knip no CI com exceções |
| Médio | ~~Dividir `map-state.ts`~~ (feito); `sheet.tsx` com testes das regras dos campos por trás; regras do lint que leem os tipos |
| Longo | Teste de unidade no Java (os serviços do mapa e da mídia); R-10 quando os controllers ganharem regra |

## Notas (0 a 10)

Antes é o estado de 19/12, depois dos prompts 2 e 3. Notas duras: 10 seria um projeto que outra equipe assume sem
conversa.

| Dimensão | Antes | Depois | Por quê |
|---|---|---|---|
| Arquitetura | 6 | 7,5 | A api já era em camadas sem ciclo. O app ganhou áreas com fronteira verificada, nenhum ciclo na carga e a inversão por inscrição onde `shared/` avisava uma área. Não passa de 7,5: as lojas globais ainda são módulos com estado no topo, difíceis de isolar, e cinco controllers furam a camada |
| Estrutura de pastas | 4 | 8 | Uma área mora numa pasta, e os nomes dizem o que cada arquivo é. Perde por `shared/state` ainda ter peças de domínio (o guia, a mesa, o catálogo), justificadas porque todas as áreas leem, e por `immersion/` ser grande |
| Modularidade e fronteiras | 3 | 7,5 | Antes qualquer arquivo importava qualquer outro; agora o lint barra. Perde porque a API pública é uma lista de arquivos, não de nomes: quem importa um arquivo público pega tudo o que ele exporta |
| Legibilidade | 6 | 7 | Formato único, nenhum `../`, e o gerador de mapas em pedaços com nome. Ainda há seis arquivos acima de mil linhas, e a regra de "sem comentário explicando" põe todo o peso nos nomes e no `CLAUDE.md` |
| Tipagem | 8,5 | 8,5 | Já era estrita, com `noUncheckedIndexedAccess`, sem `any` nem `@ts-ignore`. Não sobe porque as regras de lint que leem os tipos (promessa solta, por exemplo) não estão ligadas |
| Testabilidade | 3 | 5,5 | Há Vitest no `check` e no CI, com 74 testes das regras puras e da loja do mapa, que aponta a função que quebrou. Não passa de 5,5: as telas e o motor do mapa só têm o teste de ponta a ponta, e o Java nenhum de unidade |
| Tooling e DX | 3 | 7,5 | Lint com fronteiras, Prettier, verificador de ciclos, `npm run check` igual ao CI e scripts no padrão. Perde pelas duas versões do TypeScript, pelo lint fora do editor e pelo knip fora do CI |
| Documentação | 6 | 8 | Passaram a existir `ARCHITECTURE.md`, `CONTRIBUTING.md` e o ADR, e o `CLAUDE.md` acompanha a árvore. Perde porque o `CLAUDE.md` passa de mil linhas e mistura referência com histórico; quem chega lê os dois menores primeiro |
| Manutenibilidade Enterprise | 4 | 6 | Fronteiras, guardas no CI e documentação de entrada são o mínimo de uma equipe maior, e agora existem. O que segura em 6: teste de unidade só nas regras puras, o fluxo de commit único na `main` (sem PR nem revisão) e o conhecimento concentrado no `CLAUDE.md` |
