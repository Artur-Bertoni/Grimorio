# ADR 0001: estrutura de pastas do app

- **Estado**: aceito pelo dono em 22/12/2026 (opção B, em lotes); feito no mesmo dia (ver "Como ficou")
- **Contexto do pedido**: prompt 4 (organização do código), Fase 1

## Contexto

O app (`web/app/src`, 255 arquivos, 45 mil linhas) é organizado por camada técnica:

| Pasta | Arquivos | Conteúdo |
|---|---|---|
| `core/` | 38 | estado e regras sem tela |
| `components/` | 19 | peças de tela |
| `layers/` | 22 | o que abre por cima |
| `forms/` | 7 | janelas de edição |
| `screens/` | 37 | telas, Configurações inclusive |

Ao lado delas, cinco pastas já são de um assunto só: `map/`, `immersion/`, `tour/`, `theme/` e `motion/`.

Uma área de jogo fica espalhada. O mapa está em seis lugares:

- `core/map-state.ts`, `map-geometry.ts`, `map-templates.ts` e `map-turn.ts`;
- `map/`;
- `components/map-panel.tsx`;
- `forms/map-forms.tsx`;
- `layers/map-templates.tsx`;
- `screens/Map.tsx`.

A sessão está em cinco: `core/session.ts` e `sessions.ts`; `components/scene.tsx`, `session-board.tsx`,
`session-panel.tsx` e `initiative.tsx`; `layers/scene.tsx`; `forms/session-forms.tsx`; `screens/Session.tsx` e
`Sessions.tsx`.

Na prática:

- quem mexe numa área abre arquivos em várias pastas;
- não há fronteira: qualquer arquivo importa qualquer outro (até a Fase 0, 4 ciclos de import rodavam na carga);
- `core/` mistura a infraestrutura de todos (`api`, `store`, `text`) com regras de uma área só (`map-templates.ts`,
  com 3 mil linhas, só serve o mapa).

O projeto tem um desenvolvedor e um agente, e o `CLAUDE.md` é o mapa do código: cita uns 200 caminhos de arquivo.

## Opções

| | A. Ficar por camada | B. Por feature (híbrida) | C. Só juntar o mapa e a sessão |
|---|---|---|---|
| O que é | Manter as pastas; só documentar e adicionar regras | `features/{área}/` com tela, estado, janelas e formulários da área; `shared/` com o que três ou mais áreas usam; a casca e as ilhas de hoje (`immersion`, `motion`, `theme`, `tour`) ficam | Mover só as duas áreas mais espalhadas para `features/map` e `features/session` |
| Arquivos movidos | 0 | ~150 | ~35 |
| Coesão | baixa (área em até 6 pastas) | alta | alta nas duas áreas, baixa no resto |
| Fronteiras verificáveis | não | sim (regra de lint por pasta) | parcial |
| Apagar uma área inteira | difícil | uma pasta | só nas duas |
| Custo agora | nenhum | alto: imports de quase todos os arquivos e o `CLAUDE.md` inteiro mudam, numa árvore que já tem os prompts 2 e 3 sem commit | médio |
| Risco | nenhum | baixo em comportamento (o `tsc`, o build e os dois testes pegam caminho errado), alto em atrito: o histórico de cada arquivo só segue se o git detectar a renomeação no commit | baixo |
| Consistência | uma regra só | uma regra só | duas regras convivendo |

## Recomendação

**B**, em lotes por área: primeiro o mapa, depois sessão, fichas, biblioteca, elenco, dados, trilha, mesa e
Configurações. Cada lote passa por `tsc`, build, verificação de ciclos e teste de tela, e atualiza o `CLAUDE.md` no
mesmo passo.

As alternativas perdem pelo seguinte:

- **A** deixa o problema principal (a área espalhada, sem fronteira) como está.
- **C** cria duas convenções no mesmo app.

Para fazer bem, a **B** depende de:

- uma regra de fronteira no lint (ver as perguntas sobre linter);
- o alias `@/`, que tira os `../../../` e deixa a mudança de pasta mais barata depois.

Se o dono preferir não pagar o custo agora, **A** é aceitável para o tamanho da equipe, desde que a verificação de
ciclos fique no CI (já está) e o `ARCHITECTURE.md` diga onde cada coisa mora.

## Árvore alvo (opção B)

```
src/
  main.tsx
  app/                      a casca (igual hoje): App, TopBar, rotas, navegação, palco, lazy, eventos, SaveStatus
  shared/
    state/                  store, app-store, state, guide, saving, undo, pages, live, live-status, wakeup, usage
    lib/                    api, transfer, text, paths, viewport, vocab, refs, media, shortcuts
    ui/                     page, pagination, sortable, subnav, hint, icons, Logo, masonry, floating-panel,
                            empty, loading, guide-gate, guide-button
    layers/                 layers, LayerHost, focus, confirm, chooser, task, storage-full, unsaved-guide,
                            wakeup, news-notice
    forms/                  form, image-picker
    edit/                   inline
  features/
    campaigns/              CampaignList, CampaignHome, PendingScreen, package.ts
    sessions/               Sessions, Session, session.ts, sessions.ts, summaries.ts, scene (componente e janela),
                            session-board, session-panel, initiative, session-forms
    cast/                   Cast, cast.ts, cast-forms, viewer
    library/                Library, BookIndex, library.ts, pdf.ts, pdf-compat.ts, search.ts, pdf-reader, search,
                            library-forms
    table/                  Table, release
    sheets/                 SheetList, sheets.ts, sheet-import.ts, sheets-from-books (regra e janela), sheet
    map/                    Map, map-state, map-geometry, map-templates (regra e galeria), map-turn, map-panel,
                            map-forms, engine/ (o motor PixiJS de hoje: renderer, input, fog, paint, weather,
                            effects, colors, theme-fx)
    dice/                   dice.ts, dice.tsx
    soundtrack/             player.ts, soundtrack.tsx
    support/                support.tsx
    settings/               Settings e as seções; system/ (o grupo Sistema)
  immersion/                igual (moments.tsx de layers/ entra aqui), dice3d/, themes/
  motion/  theme/  tour/    iguais (theme-preview.tsx entra em theme/)
  styles/                   igual
```

Regras que vêm com ela:

- Uma feature importa de `shared/`, `immersion/`, `motion/`, `theme/` e `tour/`.
- De outra feature, só pelos arquivos públicos dela (na decisão final, uma lista no lint em vez de barril).
- `shared/` não importa de `features/`.

## Mapa de migração (opção B)

| De | Para |
|---|---|
| `core/{store,app-store,state,guide,saving,undo,pages,live,live-status,wakeup,usage}.ts` | `shared/state/` |
| `core/{api,transfer,text,paths,viewport,vocab,refs,media,shortcuts}.ts` | `shared/lib/` |
| `components/{page,pagination,sortable,subnav,hint,icons,Logo,masonry,floating-panel,empty,loading,guide-gate,guide-button}` | `shared/ui/` |
| `layers/{layers,LayerHost,focus,confirm,chooser,task,storage-full,unsaved-guide,wakeup,news-notice}` | `shared/layers/` |
| `forms/{form,image-picker}.tsx`, `edit/inline.tsx` | `shared/forms/`, `shared/edit/` |
| `screens/{CampaignList,CampaignHome,PendingScreen}.tsx`, `core/package.ts` | `features/campaigns/` |
| `screens/{Sessions,Session}.tsx`, `core/{session,sessions,summaries}.ts`, `components/{scene,session-board,session-panel,initiative}.tsx`, `layers/scene.tsx` (vira `scene-window.tsx`), `forms/session-forms.tsx` | `features/sessions/` |
| `screens/Cast.tsx`, `core/cast.ts`, `forms/cast-forms.tsx`, `layers/viewer.tsx` | `features/cast/` |
| `screens/{Library,BookIndex}.tsx`, `core/{library,pdf,pdf-compat,search}.ts`, `layers/{pdf-reader,search}.tsx`, `forms/library-forms.tsx` | `features/library/` |
| `screens/Table.tsx`, `layers/release.tsx` | `features/table/` |
| `screens/SheetList.tsx`, `core/{sheets,sheet-import,sheets-from-books}.ts`, `layers/{sheet,sheets-from-books}.tsx` (a janela vira `sheets-from-books-window.tsx`) | `features/sheets/` |
| `screens/Map.tsx`, `core/{map-state,map-geometry,map-templates,map-turn}.ts`, `components/map-panel.tsx`, `forms/map-forms.tsx`, `layers/map-templates.tsx` (vira `map-templates-gallery.tsx`) | `features/map/` |
| `map/*` | `features/map/engine/` |
| `core/dice.ts`, `layers/dice.tsx` | `features/dice/` (a janela vira `dice-window.tsx`) |
| `core/player.ts`, `layers/soundtrack.tsx` | `features/soundtrack/` |
| `forms/support.tsx` | `features/support/` |
| `screens/settings/**` | `features/settings/**` |
| `layers/moments.tsx`, `layers/prologue.tsx` | `immersion/` |
| `components/theme-preview.tsx` | `theme/` |

Fora do app nada muda de lugar. O que acompanha a mudança:

- `scripts/ui-test/coverage.mjs`, que agrupa a cobertura pela primeira pasta;
- o `CLAUDE.md`, os `docs/immersion/*.md` e o `README.md`, nos caminhos citados.

## Decisão

O dono escolheu a **B, em lotes por área**:

- **Ferramentas:** ESLint com Prettier. O Prettier reformata o app uma vez, num passo só dele, antes de mover arquivos.
- **Commit:** sem hook de pre-commit. O CI roda tudo a cada push.
- **Alias `@/`:** entra junto com a mudança de pastas.

## Como ficou

A árvore final difere da proposta em sete pontos, todos achados durante a mudança:

| Proposta | Como ficou | Por quê |
|---|---|---|
| `routes` e `navigation` em `app/` | `shared/navigation/` | áreas e o núcleo usam; em `app/`, a regra de fronteira barraria |
| `stage` em `app/` | `shared/ui/stage.tsx` | mesmo motivo: as telas usam a `Troca` |
| `refs` em `shared/lib/` | `features/library/refs.ts` | só a biblioteca e quem abre livro o usam, e ele abre o leitor |
| `storage-full` em `shared/layers/` | `features/support/storage-full.tsx` | leva ao suporte; vira arquivo público da área |
| `library.ts` em `features/library/` | `shared/state/catalog.ts` | o catálogo (livros, faixas, imagens) é lido por seis áreas |
| `session.ts`, `sessions.ts`, `cast.ts` | `session-state.ts`, `session-list.ts`, `cast-state.ts` | no Windows, `Session.tsx` e `session.ts` são o mesmo arquivo para o import |
| um `index.ts` por área, como barril | lista de arquivos públicos no lint (`PUBLICOS`) | o barril puxaria a tela de uma área para o pedaço sob demanda de outra |

Também saiu da `library` o `open-book.ts` (abrir um PDF ou a lista de arquivos), que outras áreas chamam sem
precisar da tela. Onde `shared/` avisava uma área, a área passou a se inscrever: `soltaAoSairDaCampanha` (fichas) e
`ouveATrilhaDaMesa` (trilha). A regra de import é `./` dentro da pasta e `@/` fora dela, sem `../`.

## Consequências

- **Se aprovado:** cerca de 150 arquivos mudam de lugar, e os imports de quase todos mudam. O comportamento não muda.
  A garantia é `tsc`, build, verificação de ciclos, teste de tela (668 conferências) e teste de API (o Caddy acha o app
  pelo `index.html`).
- **Se recusado (A):** o `ARCHITECTURE.md` passa a ser a referência de onde cada coisa mora, e este ADR fica como
  "recusado" com o motivo.
