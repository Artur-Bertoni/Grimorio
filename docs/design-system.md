# Design System

O Grimório não usa biblioteca de componentes nem Storybook. O sistema é uma camada de tokens em CSS, um conjunto pequeno
de classes de controle e alguns componentes React compartilhados.

Este documento é a referência de **o que usar**. As regras de **por que** (decisões do dono, o que já quebrou) estão no
`.claude/CLAUDE.md`, em "Escalas, controles e camadas" e "Tema, estilo e movimento".

## Tokens

Os tokens estão em três lugares:

- **as escalas** (tamanho, espaço, camada, tempo): `web/app/src/styles/tokens.css`;
- **a paleta de cada tema**: `TEMAS` em `web/app/src/theme/themes.ts`, gravada no `<html>` por `aplicarTema()`;
- **o que depende do estilo** (cantos, sombras, ornamento): `web/app/src/styles/skin.css`.

As páginas públicas não carregam as folhas do app: `web/site/css/site.css` repete as escalas no próprio `:root`, com os
mesmos nomes. Mudou uma escala, mude nos dois.

### Cor

A paleta não tem uma camada de primitivas separada da camada semântica: cada tema já grava direto os tokens por papel.
O que varia entre temas é só o valor.

| Token | Papel |
|---|---|
| `--bg` | o fundo da página (canvas) |
| `--bg2` | superfície: cartão, painel, campo |
| `--bg3` | superfície elevada: menu, janela, linha em destaque |
| `--bg4` | superfície selecionada ou pressionada (alternância ligada, item ativo) |
| `--line`, `--line2` | divisória e borda (sutil, forte) |
| `--borda-bloco` | borda de bloco, com 3:1 contra o fundo |
| `--campo-borda` | borda de campo, com 3:1 contra o fundo |
| `--fg` | texto principal |
| `--fg2` | texto secundário |
| `--fg3` | texto apagado (dica, data, rótulo menor) |
| `--gold`, `--gold2` | destaque: o botão primário (só ele tem o dourado de fundo), o foco e o link ativo |
| `--sobre-gold` | texto sobre `--gold` |
| `--blood`, `--blood2`, `--blood-dim` | perigo e erro; em vários temas, também a cor da marca |
| `--sobre-blood` | texto sobre `--blood` |
| `--ok` | sucesso |
| `--warn` | aviso |
| `--foco` | o contorno de foco (hoje igual a `--gold`) |

O teste de tela confere, nos 15 temas:

- 4,5:1 de `--fg`, `--fg2`, `--fg3` e `--gold` sobre `--bg` até `--bg4`;
- 3:1 de `--campo-borda`;
- o texto sobre `--blood` e sobre `--gold`.

Ele também falha com cor solta (`rgba(`, `hsl(`, hex fora de definição de token). Transparência é sempre
`color-mix(in srgb, var(--x) N%, transparent)`.

Cor escolhida pelo mestre (território, categoria de trilha) nunca é cor de texto. Ela entra como `--cor` na borda e num
ponto, e o texto fica em `--fg`.

### Tipografia

| Token | Valor | Uso |
|---|---|---|
| `--fs-1` | 12px | rótulo em caixa alta, chip, data (é o piso) |
| `--fs-2` | 13px | dica, legenda, texto de apoio |
| `--fs-3` | 14px | interface: botão, campo, aba, menu, tabela |
| `--fs-4` | 16px | texto corrido |
| `--fs-5` | 20px | título de cartão e de seção |
| `--fs-6` | 26px | título de janela |
| `--fs-7` | 30 a 44px (fluido) | título da página (`h1`) |

- **Entrelinha:** `--lh-titulo` 1,15 · `--lh-ui` 1,35 · `--lh-texto` 1,6 · `--lh-solida` 1.
- **Peso:** `--fw-texto` 400 · `--fw-enfase` 600 · `--fw-titulo` 800.
- **Espaçamento de letra:** `--tr-fino` .04em · `--tr-caixa` .1em (rótulo em caixa alta) · `--tr-caixa-larga` .2em
  (eyebrow).

A família de cada estilo (fantasia, terror, mistério, investigação, ficção, steampunk) é identidade e não muda. As fontes moram em
`web/site/vendor/`.

Caixa alta só em rótulo curto (eyebrow, chip, rótulo de campo). Número que se compara (contador, tabela, iniciativa,
uso) leva `font-variant-numeric: tabular-nums`.

### Espaço

`--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 20 · `--s-6` 24 · `--s-7` 32 · `--s-8` 48 (px).

Layout em grade ou flex usa `gap`, não margem nos filhos.

### Forma, elevação e camadas

**Cantos:**

| Token | Uso |
|---|---|
| `--r-xs` | detalhe pequeno: marca de seleção, barra |
| `--rb` | botão e campo; muda por estilo |
| `--rc` | bloco e cartão; muda por estilo e pode ter quatro valores (só em `border-radius` inteiro) |
| `--r-pill` | chip e etiqueta |

**Elevação:**

| Nível | Uso |
|---|---|
| 0 | sem sombra: a superfície se separa pela cor |
| `--e1` | cartão |
| `--e2` | menu, painel, aviso |
| `--e3` | janela |

As sombras dependem de `--sh`, a cor de sombra do tema.

**Camadas:**

| Token | Uso |
|---|---|
| `--z-fundo` | o ambiente vivo |
| `--z-elevado` | conteúdo que sobe dentro do fluxo |
| `--z-frente` | o topo |
| `--z-fixo` | barra fixa |
| `--z-barra` | barra de abas e barra de jogo no celular |
| `--z-painel` | painel solto |
| `--z-janela` | janela |
| `--z-menu` | menu |
| `--z-projecao` | projeção |
| `--z-momento` | efeito de momento |
| `--z-toast` | aviso |
| `--z-tour` | guia |

Variação de um ponto em volta de uma camada é `calc(var(--z-x) ± n)`, nunca outro número solto.

### Tempo e movimento

| Token | Valor | Uso |
|---|---|---|
| `--dur-1` | 120 ms | microinteração (hover, pressão) |
| `--dur-2` | 200 ms | componente (abrir menu, trocar aba) |
| `--dur-3` | 320 ms | janela e troca de tela |
| `--ease` | `cubic-bezier(.2,.7,.2,1)` | entrada e mudança de estado |
| `--ease-sai` | `cubic-bezier(.4,0,1,1)` | saída |

No TS, os mesmos valores vêm de `DUR`, `CURVA` e `MOLA` (`motion/tokens.ts`). Efeito longo de momento ou de tema fica
fora da escala de propósito.

A imersão tem quatro níveis (Épico, Equilibrado, Mínimo, Desligado), e `styles/motion.css`, que é a última folha,
zera ou suaviza cada animação. Animação nova não pode terminar num estado escondido.

### Pontos de quebra

Sempre `max-width`, só nestes quatro valores:

| Ponto | O que muda |
|---|---|
| 360 | o menor celular |
| 600 | celular |
| 900 | as abas viram a barra de baixo e Configurações vira lista |
| 1280 | o topo cede espaço |

No TS são `CELULAR` e `ESTREITA` (`shared/lib/viewport.ts`), com `useMedia`.

## Controles (`styles/controls.css`)

Botão, aba, campo, chip e aviso moram só em `controls.css`. Classe nova de botão não se cria: usa-se uma variante e um
tamanho.

| Componente | Classe | Variantes e tamanhos | Notas |
|---|---|---|---|
| Botão | `.btn` | `.sec` (secundário), `.dang` (perigo), `.fant` (fantasma); `.m` 32px, `.p` 24px, padrão 40px | um primário (`.btn`) por região; o pequeno ganha área de toque invisível |
| Botão de barra | `.tbtn` | `.d.encerra` (ação destrutiva, só texto) | texto, sem borda; usado em barras de ferramenta |
| Botão de ícone | `.ibtn` | `.on` com `aria-pressed` (alternância) | fundo `--bg4` quando ligado, nunca dourado |
| Editar | `.edb.ico` | — | só o lápis, com nome em `title` e `aria-label` |
| Acrescentar | `.addbtn` | — | o "+ Item" no fim de uma lista |
| Voltar | `.backb` | — | "‹ Tela de cima" no cabeçalho, 32px, área de toque invisível |
| Fechar / tirar | `.x`, `.delx` | — | o X da janela (40px) e o X pequeno de um item (área invisível) |
| Guia | `.ibtn.ico.guiab` | — | o "?" ao lado do título: 32px de desenho em toda tela, 44px de toque |
| Campo | `input`, `select`, `textarea` | — | uma altura só (32px), letra de 14px |
| Interruptor | `label.sw > input[type=checkbox][role=switch]` | — | liga/desliga; caixa de marcar só para escolher vários |
| Aba | `.tab` | `aria-current`/`aria-selected` | traço embaixo da atual |
| Chip | `.chip` | `--cor` para a cor do mestre | caixa alta curta |
| Aviso | `aviso(msg, tipo)` | `ok`, `erro`, `aviso`; `avisoAcao` com botão | pilha no canto de cima à direita, `aria-live` |

**Estados de todo controle:**

| Estado | Como aparece |
|---|---|
| hover | só com `(hover:hover)` |
| foco | contorno de 2px em `--foco` |
| pressionado | `scale(.96)` |
| desabilitado | `aria-disabled` com opacidade .45 |
| salvando | no formulário, o botão de salvar fica `disabled` com `aria-busy` e o texto vira "Salvando…"; um segundo clique não envia de novo |

## Componentes compartilhados (`web/app/src/shared/`)

| Componente | Onde | Para quê |
|---|---|---|
| `Cabeca` | `ui/page.tsx` | cabeçalho de página: eyebrow, título (`h1`), ações e o botão do guia |
| `Campo` | `ui/page.tsx` | rótulo, campo e dica, com `aria-describedby` |
| `Vazio` | `ui/empty.tsx` | estado vazio: o motivo, uma frase do tema e a próxima ação |
| `Carregando` | `ui/loading.tsx` | carregamento de tela inteira, com a figura do tema |
| `CarregandoLista` | `ui/loading.tsx` | carregamento dentro de uma seção: linhas de esqueleto com `role="status"` |
| `EsqueletoLista` | `ui/guide-gate.tsx` | a tela inteira enquanto o guia da campanha chega: cabeçalho de verdade e caixas de esqueleto |
| `Dica` | `ui/hint.tsx` | o ⓘ ao lado de um rótulo |
| `usePaginacao` | `ui/pagination.tsx` | lista longa paginada |
| `useOrdena` | `ui/sortable.tsx` | reordenar arrastando, com alternativa por teclado e por menu |
| `PainelSolto` | `ui/floating-panel.tsx` | painel que se arrasta, com "Posição e tamanho" como alternativa |
| `SubNav` | `ui/subnav.tsx` | abas de segundo nível |
| `Troca` | `ui/stage.tsx` | a entrada direcional das telas |
| `janela` | `layers/layers.ts` | diálogo: foco preso, fundo `inert`, Esc, foco devolvido; folha de baixo no celular |
| `menu` | `layers/layers.ts` | menu solto ancorado |
| `confirmar` | `layers/confirm.tsx` | confirmação do que não tem volta |
| `comDesfazer` | `state/undo.ts` | remoção com desfazer por 7 s, no lugar de "tem certeza?" |
| `tarefaLonga` | `layers/task.tsx` | ação demorada com barra de progresso |
| `formulario` | `forms/form.tsx` | formulário em janela, grade de 12 colunas |
| `escolherImagem` | `forms/image-picker.tsx` | o único seletor de imagem |
| edição no lugar | `edit/inline.tsx` | o bloco vira campo onde está, sem janela |

**Abre e fecha** (padrão *Disclosure* da APG): o que só esconde conteúdo de leitura é `<details>`/`<summary>`, sem
controle dentro do `<summary>`. Quando o cabeçalho tem outros controles (a cena do roteiro: alça, feita, mapa, lápis),
ele é um `div` com um botão de título (`aria-expanded`, `aria-controls`) e os controles ao lado, e o corpo fica `hidden`
fechado (`.scn`, `.scnhd`, `.scnab`, `.scncorpo`, com a classe `aberta`).

**Cartão clicável com botões dentro**: o cartão não é botão. O título é um `<button>` cujo `::after` cobre o cartão
(`.cadabre` na lista de campanhas, `.cabre` no quadro da sessão), os outros controles ficam acima dele (`z-index`), e o
foco desenha o contorno no cartão com `:has(:focus-visible)`.

**Nome acessível**: começa pelo texto visível (WCAG 2.5.3). Para dar contexto, complete com um `sr-only` em vez de
trocar o texto por `aria-label`.

**Erro ao carregar**: `ErroAoCarregar` (`shared/ui/load-error.tsx`, classe `.errocarga`), com a mensagem e o botão
"Tentar de novo" (`.btn.sec.m`), anunciado como `role="alert"`. O `tentar` limpa o erro e pede de novo. Vale para toda
lista ou painel que não carregou; erro de uma ação (salvar, enviar) continua sendo `aviso(msg, "erro")`.

## Temas

Onze temas, cada um num de cinco estilos:

| Estilo | Temas |
|---|---|
| fantasia | Floresta, Pergaminho, Taverna |
| terror | Sangue, Abismo |
| mistério | Luar, Véu |
| investigação | Noir, Dossiê |
| ficção | Neon, Aço |

O que é igual em todos é a estrutura, os componentes, o espaço, a escala tipográfica, o movimento e o comportamento. O
que varia por tema ou estilo vem de tokens no `<html>` (`data-tema`, `data-estilo`, `data-esquema`):

- a paleta;
- a família dos títulos;
- os cantos (`--rc`, `--rb`);
- o ornamento (`--gli`, `--faixa`);
- o efeito próprio de cada bloco (`::before` é do tema, `::after` do estilo);
- o mundo da imersão (`immersion/themes/{pasta}/`).

Não há componente duplicado por tema.
