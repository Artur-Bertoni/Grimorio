# Organização do código: andamento

Prompt 4 da série (Design, Segurança, Funcionalidades, Organização). Ordem pedida pelo dono: 2, 3, 4, 1. Os prompts 2
(segurança) e 3 (funcionalidades) terminaram antes deste começar.

Decisões do dono que valem aqui:

- **Git**: tudo na `main`, sem branch e sem commit (quem commita é o dono). O prompt pedia a branch
  `refactor/execution`, `git mv`, Conventional Commits e `.git-blame-ignore-revs`. Vale a decisão do dono:
  - o campo "Commit" do CHANGELOG fica "—";
  - nada é posto no índice do git.
- **Comentário no código só de organização** (`/* ---------- SEÇÃO ---------- */`) e `// NOSONAR`. O prompt
  aceita JSDoc "onde a intenção não é óbvia"; vale a regra do projeto, e o que precisaria de explicação vai para o
  `CLAUDE.md`, o `ARCHITECTURE.md` ou um ADR.
- **Biblioteca nova no app se combina antes** (CLAUDE.md). Linter, formatador e hook de commit são dependências novas
  e mudam o jeito de commitar do dono: ficam para a aprovação (ver "Perguntas ao dono").

## Fase 0: descoberta e linha de base

### Stack

| Parte | O quê | Build |
|---|---|---|
| `api/` | Java 25, Spring Boot 4.2, Spring Security 7, JPA (Hibernate, `validate`), Liquibase em SQL | Maven, `api/target/grimorio.jar` |
| `web/app/` | React 19, TypeScript 7, Vite 8, Motion, PixiJS, pdf.js, Three + cannon-es (sob demanda) | `npm run build` (`tsc -b && vite build`) |
| `web/site/` | páginas públicas em HTML e JS puro, modelos do Caddy | sem build |
| `web/config/` | Caddyfile | imagem do Caddy |
| `scripts/` | teste de API (`api-test`), teste de tela (`ui-test`: stub, Playwright, capturas, ícones), `tools/pix.mjs` | Node 24 |
| `.railway/` | IaC do Railway (`railway.ts`) | CLI do Railway |

Não é monorepo com workspaces. São três `package.json` independentes, cada um com o próprio `package-lock.json`:
`web/app`, `scripts/ui-test` e `.railway`. O gerenciador é o npm.

### Árvore atual

```
web/app/src/          255 arquivos .ts/.tsx, 45,2 mil linhas; 26 folhas de CSS, 5 mil linhas
  main.tsx            a partida
  app/          8     a casca (App, TopBar, rotas, navegação, palco, telas sob demanda, eventos da página)
  core/        38     estado e regras sem tela: lojas, api, guia, mesa, mapa, sessão, fichas, busca, trilha, texto…
  components/  19     peças de tela, genéricas (page, pagination, sortable…) e de jogo (scene, session-board…)
  layers/      22     o que abre por cima: a pilha (layers.ts, LayerHost) e as janelas grandes de cada área
  forms/        7     formulário genérico e as janelas de edição de cada área
  edit/         1     edição no lugar
  screens/     11     uma tela por arquivo; settings/ (14) e settings/system/ (12)
  map/          8     motor do mapa em PixiJS
  immersion/   16     imersão: motor, eventos, reações, momentos; dice3d/ (4) e themes/ (11 temas, 6 a 8 arquivos cada)
  motion/       5     níveis, tokens, sons, vibração
  theme/        3     temas e estilos
  tour/         4     guias
  styles/      15     CSS do app
api/src/main/java/br/com/grimorio/   123 arquivos, 13,1 mil linhas
  config/ security/ model/ repo/ service/ (map/, media/) web/
```

A organização do app é **por camada técnica** (`core/`, `components/`, `layers/`, `forms/`, `screens/`), com algumas
**ilhas por domínio** que já funcionam como feature (`map/`, `immersion/`, `tour/`, `theme/`, `motion/`). Uma área de
jogo fica espalhada em cinco pastas. O mapa, por exemplo, mora em:

- `core/map-*.ts`;
- `map/`;
- `components/map-panel.tsx`;
- `forms/map-forms.tsx`;
- `layers/map-templates.tsx`;
- `screens/Map.tsx`.

A api é por camada (`web` → `service` → `repo` → `model`), com subpacotes de domínio em `service/map` e
`service/media`.

### Medidas (linha de base, 19/12/2026, antes de qualquer mudança deste prompt)

| Medida | Valor | Ferramenta |
|---|---|---|
| Arquivos / linhas TS e TSX (app) | 253 / 45.280 | `wc` |
| Arquivos / linhas Java | 123 / 13.137 | `wc` |
| `any`, `@ts-ignore`, `@ts-expect-error`, `eslint-disable` | 0 / 0 / 0 / 0 | `grep` |
| `console.log` / `warn` / `error` no app | 0 | `grep` |
| Código comentado | 0 (comentário só de seção, regra do projeto) | `grep` |
| `// NOSONAR` | 74 | `grep` |
| TypeScript estrito | já ativo: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noFallthroughCasesInSwitch`; 0 erros | `tsc -b` |
| Ciclos de import que rodam na carga | 4 | madge 8 (sem `import type` nem `import()`) |
| Ciclos no grafo inteiro | 136 | madge 8 (com tipos e `import()`) |
| Arquivos não usados | 1 (`news.d.ts`, falso positivo: declara o módulo `virtual:novidades`) | knip 5 |
| Exports não usados | 55 | knip 5 |
| Tipos exportados não usados | 33 | knip 5 |
| Dependências não usadas | 0 | knip 5 |
| Duplicação (front: app + `web/site/js`) | 0,18% (11 clones, 102 linhas) | jscpd 4, mínimo 70 tokens |
| Duplicação (Java) | 0,35% (6 clones, 46 linhas) | jscpd 4 |
| Linter / formatador | nenhum (sem ESLint, Prettier ou Biome); só `.editorconfig` e o Sonar do editor | — |
| Warnings de lint | não se aplica (sem linter). Sonar no editor: 0 nos arquivos tocados pelos prompts 2 e 3 | — |
| Build do app | 2,6 s no total (`tsc -b` + Vite; o Vite sozinho 1,2 s) | `npm run build` |
| Bundle JS | 143 arquivos, 3,08 MB (929 kB gzip); o maior é o pdf.js (444 kB), que só desce ao abrir um livro | `dist/assets` |
| CSS | 435 kB | `dist/assets` |

**Maiores arquivos do app**:

| Arquivo | Linhas |
|---|---|
| `core/map-templates.ts` | 2999 |
| `core/map-state.ts` | 1101 |
| `map/renderer.ts` | 987 |
| `layers/sheet.tsx` | 946 |
| `components/session-board.tsx` | 801 |
| `map/input.ts` | 750 |
| `screens/Table.tsx` | 681 |
| `forms/map-forms.tsx` | 639 |
| `components/scene.tsx` | 611 |
| `screens/Map.tsx` | 598 |

**Maiores classes Java**:

| Classe | Linhas |
|---|---|
| `MapaService` | 667 |
| `MidiaService` | 519 |
| `ArmazenamentoMidia` | 461 |
| `PacoteService` | 439 |
| `MapaFichas` | 352 |
| `MapaRegras` | 344 |
| `ModeloService` | 337 |
| `MapaNevoa` | 318 |

As funções mais complexas são vigiadas pelo Sonar (regra de complexidade cognitiva 15). No prompt 3 a pior delas,
`RolagemService.sortear` (complexidade 110), foi dividida.

**Dependências entre pacotes Java** (jdeps). Não há ciclo entre camadas: `web` → `service` → `repo` → `model`.

- `config` usa `service` só para montar o cofre e o boot.
- `security` usa `service` e `repo`.

Há duas exceções ao "controller só fala com serviço": cinco controllers leem o repositório direto (`AdminController`,
`AdminSistemaController`, `ConteudoController`, `FichaController`, `MidiaArquivoController`). Ficam no backlog (P2).

**Duplicação**: nenhum clone tem 3 ocorrências, que é o limite do prompt para extrair. Os pares estão listados no
CHANGELOG como avaliados.

## Backlog

| ID | P | Item | Estado |
|---|---|---|---|
| R-01 | P0 | 4 ciclos de import na carga (`library`↔`state`, `state`→`sheets`→`media`→`state`, `immersion/moments`↔`core/live`, `layers/dice`↔`layers/moments`) | feito: 0 |
| R-02 | P1 | 136 ciclos no grafo inteiro (quase todos por um `import type` de `app/routes.ts` em `core/state.ts`) | feito: 24, todos de tipo ou `import()` sob demanda |
| R-03 | P1 | 55 exports e 33 tipos exportados sem uso fora do próprio arquivo; código morto | feito: 19 itens apagados, 3 exports restantes, justificados |
| R-04 | P1 | Sem verificação de ciclos no CI | feito: `scripts/tools/cycles.mjs` no job `qualidade` |
| R-05 | P1 | Scripts do `package.json` fora do padrão | feito |
| R-06 | P1 | Sem linter nem formatador; sem hook de pre-commit | feito: ESLint e Prettier em `scripts/lint`; sem hook (decisão do dono) |
| R-07 | P2 | Organização por camada técnica: uma área de jogo em até seis pastas | feito: por área (ADR 0001) |
| R-08 | P2 | Sem alias `@/` | feito: 0 imports com `../` |
| R-09 | P2 | `immersion/index.ts` reexporta nomes que ninguém usa por ele | feito |
| R-10 | P2 | Cinco controllers acessam o repositório direto | avaliado e deixado: dívida registrada no relatório |
| R-11 | P2 | Arquivos grandes | em parte: o gerador de mapas (3,4 mil linhas) virou 21 módulos com o resultado comparado; a loja do mapa (1.331) virou quatro, com o Vitest por trás (23/12/2026); `sheet.tsx`, `renderer.ts`, `map-forms.tsx`, `Map.tsx` e `session-board.tsx` seguem |
| R-12 | P2 | Sem teste de unidade | feito (23/12/2026, a pedido do dono): Vitest, 74 testes no `check` e no CI |
| R-12 | P3 | `ARCHITECTURE.md` e `CONTRIBUTING.md` não existem | feito |

## Fases

| Fase | Estado |
|---|---|
| 0. Descoberta e linha de base | feita (19/12/2026) |
| 1. Plano, ADR e perguntas ao dono | feita; o dono respondeu em 22/12/2026 (por área em lotes, ESLint e Prettier, sem hook, `@/` junto, sem pausar para commit) |
| 2. Execução | feita (22/12/2026) |
| 3. Verificação | feita: `npm run check` (tipos, lint com 0 erros e 6 avisos justificados, formato, ciclos), build, knip, jscpd, bundle e tempo de build medidos, teste de tela inteiro |

O resultado está no [relatório](REPORT.md) e cada mudança no [CHANGELOG](CHANGELOG.md).
