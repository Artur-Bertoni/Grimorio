# Imersão: como funciona e como estender

Cada um dos 23 temas é um mundo: tem paleta (`theme/themes.ts`), estilo (`styles.css`) e, desde 16/12/2026, um
**manifesto de imersão** com ambiente vivo, assinatura de movimento, transições, reações aos eventos do jogo, sons,
cursor e palavras próprias. O contrato completo (o que cada parte pode fazer, os limites de orçamento e a lista de
conferência) está em [CONTRACT.md](CONTRACT.md). Este arquivo é o mapa.

## Onde mora

```
web/app/src/immersion/
  types.ts        Manifesto, Ambiente, EventoJogo, Intensidade e o resto dos tipos
  registry.ts     id do tema → pasta; carrega o manifesto e o ambiente sob demanda (um pedaço por tema)
  default.ts      MANIFESTO_PADRAO: o que vale quando o tema não define
  index.ts        a porta: veste o tema, liga o ambiente, transições de tela, janela, aviso e cortina
  engine.ts       o motor do ambiente (Canvas 2D: #ambFundo, #ambFrente, #ambEfeitos), com monitor de quadros
  bus.ts          emite(evento, dados) / ouve(fn): o barramento dos eventos do jogo
  reactions.ts    o que um evento vira na tela: clarão, tremor, rajada, faixa (.evfaixa), cinema (.evcena)
  text-reveal.ts  revelar texto (máquina de escrever, tinta, decodificar…)
  moments.ts      Momentos do mestre (menu, envio pelo POST /momentos, recebimento pelo SSE) e o menu de Imersão
  prefs.ts        preferências finas (partículas, cursor, tremor, clarões, cinemas, dados 3D, murmúrio), em grim_imersao
  preview.tsx     MiniMundo: o ambiente do tema em miniatura no cartão da Aparência e do prólogo
  site.ts         o ambiente das páginas públicas (entrada própria do Vite, sai como /app/ambiente.js)
  soundscape.ts   a trilha do mundo: o motor (ruído, zumbido, eventos soltos) e a receita de cada tema
  murmur.ts       o murmúrio sem palavras (formantes, coro, eco) no crítico, na falha e nos Momentos; murmur-plan.ts
                  é a parte pura (vogais, contornos de cada momento, o plano das sílabas), testada no Vitest
  EventStage.tsx  o palco onde faixas e cinemas aparecem
  kit/            o que os temas novos dividem: manifesto, cenário, cinema, gestos, figuras em 3D (sculpt.ts), passagens ao
                  fundo (passage.ts), silhuetas (figures.ts), pincéis (paint.ts) e chão e sombra (ground.ts)
  block-scene.ts  a cena que nasce atrás do conteúdo do bloco ao passar o mouse
  theme-panels.tsx, theme-card.tsx  a escolha de tema, em painéis por estilo
  dice3d/         os dados em 3D (Three.js + cannon-es, pedaços tres, tres-nucleo e fisica, só descem ao rolar)
  themes/{pasta}/ index.ts (o manifesto), ambient.ts, sounds.ts, soundscape.ts, murmur.ts, sky.ts, passes.ts, block.ts, cursor.ts, cinema.ts, transitions.ts, theme.css e
                  extras (o Dossiê tem red-string.ts e board.ts, o quadro de pistas sobre a tela)
```

Fora da pasta: `features/soundtrack/player.ts` (quem toca a trilha do mundo e a troca pelas faixas), `motion/level.ts` (os quatro níveis), `motion/sounds.ts` (as receitas de som do tema),
`styles/world.css` (o CSS comum: palco, véu de tela, dados 3D, prólogo, prévia), `immersion/prologue.tsx`
(Escolha seu mundo), `features/settings/system/Bestiary.tsx` (Bestiário de Efeitos) e `scripts/ui-test/bestiary.mjs`.

## Os quatro níveis

`data-int` no `<html>`: `epico`, `equilibrado` (o padrão), `minimo` (o padrão de quem pediu menos movimento no
sistema) e `desligado`. Eles continuam a escala de movimento (`data-fx` = `on`, `suave`, `off`); `grim_fx` guarda
`epico`, `1`, `suave` ou `0`. Cinema só no Épico; partículas, cursor e dados 3D no Épico e no Equilibrado. Cada
preferência fina desliga uma parte sem mudar o nível. Quando a máquina não aguenta, o monitor de quadros baixa o nível até o fim da sessão e oferece Desfazer. Em navegador automatizado (`navigator.webdriver`) ele não age.

## Acrescentar um tema

1. A paleta entra em `TEMAS` (`theme/themes.ts`), como sempre (contraste testado em `quality`). Tema de data festiva leva
   `festa`, com a data em `theme/seasons.ts`.
2. Crie `immersion/themes/{pasta}/` com pelo menos `index.ts` (o `Manifesto`, `export default`) e `ambient.ts`
   (o `Ambiente`, `export default`). Copie a pasta de um tema parecido e troque; os de 29/12/2026 usam o `kit/`, o
   caminho mais curto.
3. Registre o id em `TEMAS` e `AMBIENTES` de `registry.ts`, e em `IdTema` (`types.ts`). Se o ambiente
   deve aparecer nas páginas públicas, também em `site.ts`.
4. `soundscape.ts` (a `Paisagem`, `export default`) e a linha do tema em `PAISAGENS` (`soundscape.ts`). Som baixo e
   contínuo; o que se repete vai em `p.vez` com intervalo sorteado.
5. `theme.css` só com seletores `html[data-tema="{id}"]`, cor só por token (o teste `quality` lê estas folhas também;
   hex só dentro de `url("data:…")`). Inclui a ponta da barra de tarefa (`.tarefaponta::before`/`::after`).
6. `passes.ts`, com três passagens que se revezam, e a `frase` em `TEMAS`; as fotos do cartão saem de
   `node worlds.mjs` (`TEMAS={id}`), depois de uma linha em `CENAS`.
7. Passe a lista de conferência de [CONTRACT.md](CONTRACT.md#5-lista-de-conferência-do-tema) e olhe o tema no
   Bestiário nos quatro níveis.

## Acrescentar um efeito ou evento

- **Evento novo do jogo**: entra em `EventoJogo` (`types.ts`), ganha a reação padrão em `default.ts` e é emitido por
  `emite('nome', dados)` onde acontece. Cada tema pode sobrepor em `eventos`. Evento que todos da mesa devem ver passa
  pelo servidor como Momento (`MomentoController`, só o mestre), nunca por estado local.
- **Efeito de ambiente**: dentro do `ambient.ts` do tema. Sem alocar por quadro, sem `filter` nem `shadowBlur`, cor
  por `c.cor(...)` (lê os tokens), até 60 × `densidade` partículas.
- **Efeito de CSS**: no `theme.css` do tema, terminando sempre visível (quem desligou o movimento não pode ficar sem
  ver o elemento) e com o bloco de `prefers-reduced-motion` quando mexe em posição.
- Clarão no máximo 3 por segundo (WCAG 2.3.1); com "Clarões" desligado, nada pisca.
- Todo efeito é `aria-hidden` e `pointer-events:none`; o que cobre a tela fecha com clique, Esc ou Espaço.

## Conferir

- Administração › Bestiário de efeitos: dispara cada evento no tema e nível escolhidos.
- `FOTOS=pasta node scripts/ui-test/bestiary.mjs` (com `TEMAS=`, `INT=`, `EVENTOS=`) fotografa tudo.
- `node scripts/ui-test/perf.mjs` mede LCP, quadros e INP.
