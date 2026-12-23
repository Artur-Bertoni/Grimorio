# Arquitetura

Visão de cima do Grimório para quem vai mexer no código. O detalhe de cada parte (e o que já quebrou em produção)
está no `.claude/CLAUDE.md`; as decisões de estrutura, em `docs/adr/`.

## Peças

```
navegador ──► WEB (Caddy) ──┬─► páginas públicas (web/site, HTML e JS puro, modelos do Caddy)
                            ├─► app (web/app/dist, React, construído pelo Vite)
                            └─► /api e /midia ──► API (Spring Boot, rede privada) ──┬─► Postgres
                                                                                   └─► bucket S3 (originais)
```

- **WEB** (`web/`): o Caddy serve o app, as páginas públicas e a 404, aplica a CSP e repassa `/api` e `/midia` à api.
- **API** (`api/`): não tem domínio público. Confere sessão e papel em todo pedido, e é ali que se separa o que o
  mestre e o jogador veem.
- **Banco**: o esquema é do Liquibase (`api/src/main/resources/db/changelog/`), e o Hibernate só confere.

## API (`api/src/main/java/br/com/grimorio/`)

Organizada por camada, com subpacotes de domínio onde a área é grande:

| Pacote | Papel |
|---|---|
| `web/` | um controller por área, todos sob `/api` |
| `service/` | regra de negócio; `service/map/` (o mapa) e `service/media/` (arquivos, cofre, índice de PDF) |
| `repo/` | um repositório Spring Data por entidade |
| `model/` | entidades JPA |
| `security/` | cadeia de segurança, freios, autorização de admin e de mídia, auditoria |
| `config/` | banco, cofre, boot, propriedades |

A dependência vai de `web` → `service` → `repo` → `model`, sem ciclo entre pacotes. Cinco controllers ainda leem o
repositório direto (ver o backlog em `docs/execution/refactor/PROGRESS.md`).

## App (`web/app/src/`)

```
main.tsx        a partida
app/            a casca: que tela para cada rota, o topo, telas sob demanda, eventos da página
features/       uma pasta por área: campaigns, sessions, cast, library, sheets, map, dice, soundtrack, table, support, settings
shared/         o que várias áreas usam: state, lib, navigation, ui, layers, forms, edit
immersion/      o mundo de cada tema (ambiente, reações, momentos, dados em 3D)
motion/         níveis de movimento, tempos, sons, vibração
theme/          temas e estilos
tour/           os guias
styles/         o CSS, na ordem da cascata que o main.tsx importa
```

### Fronteiras

O lint (`scripts/lint/eslint.config.mjs`) confere quem pode importar de quem:

| De | Pode importar |
|---|---|
| `app/` | tudo |
| `features/{área}` | a própria área, `shared/`, o núcleo (`immersion`, `motion`, `theme`, `tour`) e os **arquivos públicos** de outra área |
| núcleo | `shared/`, o núcleo e os arquivos públicos das áreas |
| `shared/` | `shared/` e o núcleo; nunca uma área nem `app/` |

Os arquivos públicos de cada área estão na lista `PUBLICOS` do mesmo arquivo. Não há barril (`index.ts` que reexporta):
as telas descem sob demanda, e um barril puxaria a tela de uma área para o pedaço de outra.

Quando `shared/` precisa avisar uma área, a área se inscreve. Exemplos: as fichas limpam a lista ao sair da campanha
por `soltaAoSairDaCampanha`, e a trilha ouve o aviso do mestre por `ouveATrilhaDaMesa`. Nenhum ciclo de import roda na
carga; o CI confere com `scripts/tools/cycles.mjs`.

### Fluxo de dados

- **Estado global** mora em lojas pequenas (`criaLoja`, `shared/state/store.ts`), lidas por ganchos (`useApp`, `useGuia`…).
  A loja troca o objeto, nunca o muta.
- **O conteúdo da campanha** são dois documentos JSON:
  - o **guia**, que é do mestre (`shared/state/guide.ts`);
  - a **mesa**, que é o que o jogador vê (`shared/state/state.ts`).

  Os dois gravam com versão otimista depois de uma pausa.
- **Tempo real** é SSE (`shared/state/live.ts`). Ele só avisa que algo mudou; a tela lê pelas rotas de sempre.
- **Arquivos** saem por `/midia/c{id}/…`, sempre por `IMG()` (`shared/lib/media.ts`).
- **O que abre por cima** (janela, menu, aviso, tarefa longa) passa pela pilha de `shared/layers/layers.ts`.

### Telas e endereços

Cada tela tem endereço (`shared/navigation/routes.ts`) e desce sob demanda (`app/lazy.ts`). O motor do mapa (PixiJS), o
pdf.js e os dados em 3D (Three e cannon-es) também ficam em pedaços próprios.

## Testes

As regras puras do app têm teste de unidade (Vitest, `*.test.ts` ao lado do módulo, no `npm run check`). O comportamento
de ponta a ponta é garantido por dois roteiros:

- `scripts/api-test/test.mjs`: o jar de verdade, atrás do Caddy;
- `scripts/ui-test/test.mjs`: o app construído, num navegador, contra um stub da api.

O CI roda os dois, mais a varredura de segurança, a auditoria de acessibilidade e os guardas do app (`.github/workflows/tests.yml`). Como rodar está
no `README.md` e no `CONTRIBUTING.md`.
