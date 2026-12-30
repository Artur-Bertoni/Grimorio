# Como contribuir

Convenções do código do Grimório. O que já quebrou em produção, e as decisões do dono que não se refazem, estão no
`.claude/CLAUDE.md`: leia antes de mexer.

## Preparar

```bash
cd web/app && npm install                # o app
cd ../../scripts/lint && npm install     # ESLint e Prettier (pacote próprio, ver abaixo)
cd ../ui-test && npm install             # teste de tela
```

A api precisa do JDK 25 e do Maven. Como subir tudo está no `README.md`.

## Scripts do app (`web/app`)

| Script | O quê |
|---|---|
| `npm run dev` | o app em http://localhost:5173, com `/api` e `/midia` repassados à api |
| `npm run build` | `tsc -b` e o build do Vite em `dist/` |
| `npm start` | serve o `dist/` construído |
| `npm run typecheck` | só os tipos |
| `npm run test:unit` | os testes de unidade (Vitest, `src/**/*.test.ts`) |
| `npm run lint` / `lint:fix` | ESLint no app, em `web/site/js` e em `scripts/` (com a fronteira entre áreas) |
| `npm run format` / `format:check` | Prettier no TS, no TSX e no CSS do app, e no `site.css` |
| `npm run cycles` | ciclos de import que rodam na carga |
| `npm run i18n` | junta os textos do `t` nos dicionários; com `-- --confere`, só diz se falta rodar |
| `npm run check` | tipos, testes de unidade, lint, formato, ciclos e textos juntos: é o que o CI roda no job `qualidade` |
| `npm test` / `test:e2e` | o teste de tela (precisa do stub rodando: `node stub.mjs` em `scripts/ui-test`) |

O lint mora em `scripts/lint/` e traz o TypeScript 6.0 só para o `typescript-eslint`, que ainda não aceita o 7. O app
compila com o 7. Não há hook de commit: o CI confere tudo a cada push.

## Onde adicionar o código

| Pasta | O que vai nela |
|---|---|
| `features/{área}/` | o que é de uma área só: tela, regras, janelas, formulários |
| `shared/` | o que três ou mais áreas usam, e que não depende de nenhuma |
| `immersion/`, `motion/`, `theme/`, `tour/` | o núcleo (imersão, movimento, tema, guias) |
| `app/` | só a casca |

Regras:

- **Import:** relativo (`./`) dentro da própria pasta; fora dela, `@/`; nunca `../`.
- **Outra área:** só pelos arquivos públicos dela. A lista `PUBLICOS` fica em `scripts/lint/eslint.config.mjs`; se outra
  área precisa de um arquivo novo, ele entra lá.
- **Sem barril:** nada de `index.ts` que só reexporta.
- **`shared/` avisando uma área:** a área se inscreve; `shared/` nunca importa a área.
- **Mesmo nome de arquivo:** a regra e a janela de uma área não podem ter o mesmo nome. A janela ganha sufixo
  (`dice.ts` e `dice-window.tsx`). Arquivo que só difere em maiúscula também não: no Windows, `Session.tsx` e `session.ts`
  viram o mesmo import, e a regra fica `session-state.ts`.

## Nomes

| O quê | Como | Exemplo |
|---|---|---|
| Pasta e arquivo | inglês, `kebab-case` | `session-board.tsx`, `map-state.ts` |
| Arquivo de tela e de componente grande | inglês, `PascalCase` | `Session.tsx`, `LayerHost.tsx` |
| Identificador, texto, rota | português, sem acento no Java | `function Topo`, `lojaGuia` |
| Componente React | `PascalCase` em português | `PainelSolto` |
| Gancho | prefixo `use` | `useBloco`, `useApp` |
| Loja | prefixo `loja` | `lojaMapa` |
| Constante de módulo | `UPPER_SNAKE_CASE` | `TEMAS`, `CURVA` |
| Tipo | `PascalCase` | `Rolagem`, `Campanha` |

Booleano lê como afirmação ou pergunta em português: `aberto`, `temAvisoDoTema`, `ehTema`. O `is`/`has` do inglês não se
usa, porque o resto do código é em português.

Endereços públicos, o cookie `GRIMORIO_LEMBRAR` e as chaves `grim_*` do `localStorage` não mudam de nome.

## Comentários

Só cabeçalho de organização (`/* ---------- SEÇÃO ---------- */`) e `// NOSONAR`. A intenção que não é óbvia vai para o
`.claude/CLAUDE.md`, para este arquivo ou para um ADR, não para o código.

O `// NOSONAR` vale na linha onde o problema começa. Depois de formatar, confira no Sonar que ele continua lá.

## Lint

O lint dá zero erros. Os únicos avisos são 6 do `react-hooks/exhaustive-deps`, e o CI aceita no máximo 6. São efeitos que
rodam de propósito só na montagem, ou a cada desenho no caso do quadro da sessão. Incluir as dependências mudaria quando
eles rodam:

| Arquivo | Efeito |
|---|---|
| `features/dice/dice-window.tsx` | liga a janela dos dados e rola o pedido de abertura uma vez |
| `features/sessions/session-board.tsx` | mede os territórios a cada desenho (o `setAuto` só muda quando a medida muda) |
| `immersion/moment-effects.tsx` | a carta de revelação anima uma vez por carta |
| `shared/layers/LayerHost.tsx` (2) | a entrada da janela e a do visualizador tocam uma vez, ao abrir |
| `shared/ui/sortable.tsx` | encerra o arraste ao desmontar (o `encerra` só lê refs) |

As regras do React Compiler (`react-hooks/refs`, `immutability`, `set-state-in-effect`…) ficam de fora: o app não usa o
compilador. Se ele entrar, elas entram junto. `eslint-disable`, `@ts-ignore` e `any` não se usam.

## Testes

- **Onde moram:** o teste de unidade fica ao lado do módulo (`paths.ts` e `paths.test.ts`), roda no Node pelo Vitest e
  cobre regra pura; estado global entra por `vi.mock` (ver `features/map/map-state.test.ts`). Os de ponta a ponta moram em
  `scripts/`: `api-test/test.mjs` bate no jar de verdade; `ui-test/` tem o stub, o roteiro de Playwright (`test.mjs`, uma
  área por arquivo em `areas/`) e as ajudas (`harness.mjs`).
- **Antes de dividir um arquivo grande:** escreva os testes das partes puras dele e corte pelas seções, sem mudar corpo de
  função; cada parte importa só as anteriores.
- **Dados de teste:** o stub lê `ui-test/test-campaign.json`, no formato do guia de verdade, e gera as imagens na hora. O
  teste de API cria tudo pela própria api, a partir de um banco vazio.
- **Nome de conferência:** descreve o comportamento, em português (`ok(..., 'o jogador nao ve a rolagem fechada')`).
- **Correção de segurança:** ganha um teste na seção `seguranca (regressao)` do teste de API.

## Commits e Novidades

Quem commita é o dono, na `main`.

Mudança que a pessoa vê entra na nota do dia em `web/site/texts/pt/updates/` (uma por dia, no máximo). O formato está no
`.claude/CLAUDE.md`, em "Novidades".
