# Design de produto: andamento

Prompt 1 da série (Design, Segurança, Funcionalidades, Organização). Ordem pedida pelo dono: 2, 3, 4, 1. Os prompts 2,
3 e 4 terminaram antes deste começar. Correções uma a uma em `CHANGELOG.md`; o fechamento, com as notas, em `REPORT.md`.

Decisões do dono que valem aqui:

- **Git**: tudo na `main`, sem branch e sem commit. O prompt pedia a branch `design/execution` e Conventional Commits
  por lote; vale a decisão do dono, e o campo "Commit" do CHANGELOG fica "—".
- **Identidade**: o dourado é só do botão primário; os efeitos de cada tema ficam; cada tema é um mundo; quatro níveis
  de imersão. Refinar um tom semântico (o `--blood2`) é permitido; trocar a cor da marca, não.
- **Mudança de comportamento se pergunta antes** (CLAUDE.md). O que muda o que a tela faz ficou em "Depende do dono".
- **Comentário no código** só de organização e `// NOSONAR`.
- **Storybook não entra** (o prompt pede para não instalar). O sistema de design está em `docs/design-system.md`.
- **Lighthouse não está instalado** e é uma dependência pesada. No lugar dele: axe-core (dependência só do teste de
  tela, em `scripts/ui-test`) para a acessibilidade e `scripts/ui-test/perf.mjs` (LCP, CLS, INP e quadros por segundo)
  para a performance visual.

## Fase 0: descoberta e linha de base

### Stack

| Parte | O quê |
|---|---|
| App (`web/app`) | React 19, TypeScript 7, Vite 8, Motion; PixiJS no mapa, pdf.js na biblioteca, Three e cannon-es nos dados (sob demanda) |
| Páginas públicas (`web/site`) | HTML e JS puro, modelos do Caddy, `css/site.css` |
| Estilo | CSS puro em `web/app/src/styles/` (ordem da cascata em `main.tsx`), tokens em `tokens.css`, paleta por tema em `theme/themes.ts`, efeitos em `immersion/themes/*/theme.css` |
| Biblioteca de componentes | nenhuma; peças próprias em `shared/ui`, `shared/layers`, `shared/forms` e `shared/edit` |
| Rotas | hash (`shared/navigation/routes.ts`): a lista de campanhas, Configurações e as 8 telas de uma campanha (`View`), cada uma com as suas sub-abas; páginas públicas pelo Caddy |
| Testes | teste de tela (stub + Playwright, 668 conferências), teste de API (jar + Caddy), `npm run check` (tipos, lint, Prettier, ciclos) |

### Rotas auditadas (53)

| Grupo | Rotas |
|---|---|
| Site (7) | `/inicio`, `/sobre`, `/novidades`, `/privacidade`, `/termos`, `/login`, 404 |
| Fora de campanha (19) | `#/campanhas`; Configurações e as 17 seções (Aparência, Imersão, Privacidade e acessibilidade, Conta, Suporte, Sobre, e as 11 do Sistema) |
| Mestre, campanha 1 (19) | Configurações da campanha (Campanha, Mesa e convites, Vocabulário, Busca, Guias); Campanha, Sessões, Sessão, Elenco (Personagens, Fichas, NPCs, Locais, Evidências), Biblioteca (Livros, Trilha, Imagens), Mesa, Mapa |
| Campanha vazia (1) | Campanha 2 (primeiros passos) |
| Jogador, campanha 3 (8) | Mesa (Resumos, Evidências, Quem é quem, Regras, Fichas, Notas, Mural), Mapa |

Cada rota foi capturada e auditada nos **11 temas** em 1366px (583 capturas) e nas **11 larguras** pedidas (320, 360,
390, 430, 768, 820, 1024, 1280, 1366, 1440, 1920) no tema Sangue (583 capturas), com o movimento desligado para a
captura sair estável. Ferramenta: `scripts/ui-test/design-audit.mjs` (`MODO=temas` ou `larguras`, `SAIDA=` para o JSON,
`FOTOS_AUDIT=` para as capturas, `ROTAS=` para filtrar).

### Temas

| Estilo | Temas | Esquema |
|---|---|---|
| terror | Sangue, Abismo | escuro |
| fantasia | Floresta, Taverna; Pergaminho | escuro; claro |
| ficção | Neon, Aço | escuro |
| mistério | Véu, Luar | escuro |
| investigação | Noir; Dossiê | escuro; claro |

### Inventário de componentes

| Família | Peças | Duplicação |
|---|---|---|
| Botões | `.btn` (4 variantes × 3 alturas), `.ibtn`, `.tbtn`, `.edb`, `.addbtn`, `.backb`, `.x`, `.delx`, `.selmini`, `.pbtn` | Não: cada classe é um papel (ícone do topo, barra, lápis, acrescentar, voltar, fechar). Todas partem da mesma regra base em `controls.css`. Documentadas em `docs/design-system.md` |
| Campos | `.inp`, `.nl` (edição no lugar), `.sfield` (busca), interruptor `.sw` | Não |
| Cabeçalho de página | `Cabeca` | Não. Sessão, Campanha e Mapa montam o próprio cabeçalho com as mesmas classes |
| Estados | `Vazio`, `Carregando`, `EsqueletoLista`; **antes**: 16 "Carregando…" escritos à mão | Sim: unificado em `CarregandoLista` (D-06). Erro: 13 textos escritos à mão, sem "Tentar de novo"; unificado em `ErroAoCarregar` (D-17) |
| Camadas | `janela`, `menu`, `confirmar`, `aviso`, `tarefaLonga`, `formulario` | Não: tudo passa por `shared/layers/layers.ts` |
| Abre e fecha | `<details>` (painel da sessão, resumos, Avançado) e a cena do roteiro | Corrigido (D-02) |

### Extração de valores (literais fora de token no CSS)

Contagem de números com unidade escritos à mão em letra, espaço, canto e tempo, fora de `var()` (o script está no
scratchpad da sessão; a regra é a mesma do teste `quality`, mais larga):

| Categoria | Antes | Depois | Onde está o que sobrou |
|---|---|---|---|
| Letra | 100 | 65 | 32 nos efeitos de tema (`theme.css`), 12 no site (os títulos com `clamp()`), 21 no app (ícones e o quadro) |
| Espaço | 276 | 184 | 60 nos efeitos de tema, 32 no site, 24 na sessão e 17 no quadro (coordenadas do quadro em px), ajustes óticos de 1 a 3px |
| Tempo | 274 | 262 | 152 nos efeitos de tema e 33 em `immersion.css`: fora da escala de propósito (CLAUDE.md) |
| Canto | 60 | 51 | 36 nos efeitos de tema; o resto é `50%` (círculo) e cantos de 1 a 2px de traço |

O que ficou fora da escala e por quê:

- **Efeitos de tema e momentos** (`immersion/themes/*/theme.css`, `immersion.css`, `moments.css`): o CLAUDE.md os deixa fora
  da escala; um tremor de 1,1 s ou um gotejar de 2,4 s não cabem em `--dur-1/2/3`.
- **Ajuste ótico** de 1 a 3px (traço, sublinhado, alinhamento de ícone): a escala começa em 4px.
- **Coordenadas do quadro da sessão** (`board.css`, `session-board.tsx`): são posições no plano que se amplia, não espaço
  de interface.
- **`env(safe-area-inset-*)`** e `calc()` com `--barra-h` e `--hh`: medida do aparelho.
- **Títulos do site com `clamp()`**: tipografia fluida da página inicial e dos guias, que o app não tem.

### Linha de base: auditoria antes

| Regra (axe) | Impacto | Onde | Nós |
|---|---|---|---|
| `label-content-name-mismatch` | sério | link da marca, as 46 telas do app nos 11 temas | 583 |
| `color-contrast` | sério | texto de perigo sobre o botão tingido, Pergaminho e Dossiê | 21 |
| `nested-interactive` | sério | cartões de cena do quadro da sessão (e, no roteiro, o `<summary>` da cena) | 2 por tema |
| `target-size` | sério | botões dos territórios no quadro da sessão (9px) | 3 por tema |
| `heading-order` | moderado | Novidades (h3 depois do h1) | 1 por tema |
| `document-title`, `html-has-lang`, `landmark-one-main`, `page-has-heading-one`, `region` | — | 404 do stub (texto puro, não a página do Caddy); a rota da auditoria passou a `/pages/404.html` | — |

Com a marca corrigida, a rodada seguinte mostrou o que a regra da marca escondia na contagem: o mesmo
`label-content-name-mismatch` nos cartões de campanha (3), nos botões de capa dos modelos (2) e nos cartões do quadro
(2 por tema). Corrigidos em D-14 e D-15.

Larguras: **nenhum estouro horizontal** nas 583 combinações de rota e largura. Em 390px, o axe acusou as mesmas regras.

Outras observações da fase 0 (das capturas):

- Privacidade e Termos com `<title>Grimório</title>` e a mesma descrição; título só pelo JS (D-09).
- Descrição da página inicial com 182 caracteres (D-10).
- "+ sessão" e "+ cena" em minúscula (D-11).
- Dica colada nos botões em Elenco › Fichas (D-12).
- No toque, o "?" com 44px ao lado do "‹ Sessões" com 32px (D-13).
- "Minhas campanhas" em Configurações parece desalinhado do título, mas é o mesmo alinhamento de toda ação de
  cabeçalho (embaixo, com o traço): não é defeito.
- Atalhos para pular ao conteúdo existem (`.salto` no site, `.pular` no app), `lang="pt-BR"` em todas as páginas,
  `<main>` em todas.

## Backlog

| ID | Prioridade | Item | Estado |
|---|---|---|---|
| D-01 | P1 | Nome da marca no topo | feito |
| D-02 | P1 | Cena do roteiro com controles dentro do `<summary>` | feito |
| D-03 | P1 | Quadro da sessão pequeno sem movimento (alvo de 9px) | feito |
| D-04 | P1 | Contraste da cor de perigo | feito |
| D-05 | P2 | Ordem dos títulos em Novidades | feito |
| D-06 | P2 | Carregando unificado | feito |
| D-07 | P3 | Token de foco | feito |
| D-08 | P2 | Valores soltos no app e no site | feito (o que sobrou está justificado acima) |
| D-09 | P2 | Título, descrição e canonical de Privacidade e Termos | feito |
| D-10 | P3 | Descrição da página inicial | feito |
| D-11 | P3 | Maiúscula em "+ Sessão" e "+ Cena" | feito |
| D-12 | P3 | `.m0` anulando `.mt-*` | feito |
| D-13 | P3 | Altura do "?" no toque | feito |
| D-14 | P1 | Cartão de cena do quadro com controle dentro | feito |
| D-15 | P2 | Nome do cartão de campanha e dos botões de capa | feito |
| D-16 | P2 | Novidades pulava ao abrir (CLS 0,33) | feito |
| D-17 | P2 | Estado de erro com "Tentar de novo" (13 telas) | feito (pedido do dono, 22/12/2026) |
| D-18 | P2 | Avisos cobrem o *Mais* do mapa (X-04) | feito: a posição continua a do dono; só no mapa a pilha começa abaixo da barra |
| D-19 | P3 | Mapas de código-fonte publicados (X-05) | feito: gerados sem citação e fora da imagem |
| D-20 | P2 | Página de erro do servidor (e cabeçalhos de segurança nas páginas de erro) | feito |
| D-21 | P3 | `<div>` dentro do `<button>` do cartão de campanha | feito |
| D-22 | P2 | A auditoria de acessibilidade não rodava no CI: uma regressão só aparecia rodando o script à mão | feito |

## Verificação

| O quê | Resultado |
|---|---|
| `npm run build` | passa |
| `npm run check` (tipos, lint, Prettier, ciclos) | passa; lint com 0 erros e os 6 avisos justificados de sempre |
| Teste de tela inteiro | 676 conferências, 0 falhas, 0 erros de página (depois do D-17 a D-21) |
| Teste de API pelo Caddy | 652 conferências, 0 falhas (depois do D-17 a D-21) |
| Auditoria depois | 0 violações do axe (de qualquer impacto) em 53 rotas × 11 temas e 53 rotas × 11 larguras; 0 estouro horizontal |
| Performance | LCP 2,0 s, INP máximo 32 ms, CLS de 0 a 0,018, 155 a 160 quadros por segundo |
| Caddy de verdade | páginas legais e Novidades montadas certas; fontes servidas; com a api desligada, página 500 com a CSP e `/api` ainda 502 sem corpo |
| Problems e Sonar nos arquivos tocados | zero |

## Próximos passos

O backlog está fechado. O resto do roteiro está em `REPORT.md`.
