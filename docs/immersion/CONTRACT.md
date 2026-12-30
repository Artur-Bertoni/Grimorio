# Contrato de tema da imersão

Todo tema da imersão segue este contrato. Ele vale para quem escreve um tema novo e para quem mexe num que existe.
O código comum (`web/app/src/immersion/*.ts`, `styles/world.css`, `shared/layers/`, `features/map/engine/`) é de quem integra: um tema não
o edita, pede a mudança no relatório.

## 1. Onde o tema mora

```
web/app/src/immersion/themes/{pasta}/
  index.ts     o manifesto (export default), que importa ./theme.css e ./ambient
  ambient.ts   o ambiente em Canvas 2D (export default: Ambiente)
  theme.css    a matéria e as reações em CSS, sempre sob html[data-tema="{id}"]
  sounds.ts    opcional: receitas de som do tema (Partial<Record<Som, Receita>>)
  *.ts         opcional: outros arquivos só do tema (cinemáticas, desenhos)
```

| id | pasta | estilo | esquema |
|---|---|---|---|
| floresta | forest | fantasia | escuro |
| pergaminho | parchment | fantasia | **claro** |
| taverna | tavern | fantasia | escuro |
| dragao | dragon | fantasia | escuro |
| ouro | gold | fantasia | **claro** |
| sangue | blood | terror | escuro |
| abismo | abyss | terror | escuro |
| veu | veil | misterio | escuro |
| luar | moonlight | misterio | escuro |
| maldicao | curse | misterio | escuro |
| noir | noir | investigacao | escuro |
| dossie | dossier | investigacao | **claro** |
| cinza (Aço) | steel | steampunk | escuro |
| neon | neon | ficcao | escuro |
| alien | alien | ficcao | escuro |
| vapor | steampunk | steampunk | escuro |

O registro (`immersion/registry.ts`) carrega a pasta sob demanda ao vestir o tema: o tema vira um pedaço próprio do
build, e o CSS dele só desce com ele. Nada do tema pode ser importado por código comum.

## 2. O manifesto (`immersion/types.ts`, tipo `Manifesto`)

Comece de `MANIFESTO_PADRAO` (`immersion/default.ts`) e troque o que o tema precisa:

```ts
const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id, materia, revela, ambiente,
  movimento: { entra, sai, enfase, micro, base, painel, cinema, mola },
  transicoes: { tela, janela, aviso, travessia },
  cursor: { base, ponteiro, texto },   // opcional, por cursorDoTema (immersion/cursor-shape.ts)
  sons,                                // opcional
  eventos: { ...MANIFESTO_PADRAO.eventos, 'dado:critico': {...}, ... },
  rotulos: { ...MANIFESTO_PADRAO.rotulos, critico: '...' },
  dicas: [...], vazio: [...], prologo: '...',
  dado: SkinDado, quique?: Rajada, mapa: EstiloMapa,
}
```

### 2.1 Movimento (a assinatura)

- `entra`, `sai`, `enfase`: curvas cúbicas `[x1, y1, x2, y2]`. `micro` (0,12–0,20 s), `base` (0,25–0,45 s), `painel`
  (0,3–0,6 s), `cinema` (1,5–4 s), `mola` (Motion).
- O registro grava `--mo-entra`, `--mo-sai`, `--mo-enfase`, `--mo-micro`, `--mo-base`, `--mo-painel`, `--mo-cinema` e
  troca `--ease` pela curva de entrada. O CSS do tema usa esses tokens.
- Regra da frequência: hover, foco e digitação usam `--mo-micro`; abrir janela e trocar de tela, `--mo-base` ou
  `--mo-painel`; só evento raro usa `--mo-cinema`.

### 2.2 Ambiente (`ambient.ts`)

`Ambiente = { fundo, frente?, miniatura?, bloco? }`. Cada um é uma fábrica `(c: ContextoAmbiente) => PintorAmbiente`:

- `c.ctx`, `c.w`, `c.h` (em px CSS; o dpr já está no transform), `c.intensidade`, `c.densidade` (multiplicador:
  Épico 2,2, Equilibrado 1, Mínimo e Desligado 0), `c.claro` (tema claro), `c.cor(token, alfa)` (a cor do tema em
  `rgb(r g b / a)`), `c.mouse` (`{x, y, ativo}`), `c.clima()` (`normal`, `combate`, `descanso`, `luto`).
- O pintor tem `quadro(dt, t)` (segundos), `redimensiona?(w, h)` e `fim?()`. O motor limpa nada: o pintor limpa o
  próprio canvas (`clearRect`) a cada quadro.
- `fundo` vai atrás do conteúdo (dentro de `.atmo`); `frente` vai por cima do conteúdo e embaixo das janelas
  (`--z-frente`), e só para coisa leve e rara (chuva no vidro, folha que cai na frente). `miniatura` é a prévia no
  cartão do tema na Aparência (canvas pequeno, mesma API): se faltar, usa-se `fundo`.
- `bloco` é a cena do bloco sob o mouse (`FabricaBloco`, um canvas atrás do conteúdo dele): desenha nas bordas, nunca
  atrapalha o texto, e usa `q.p` (0 a 1) para nascer e sumir.
- As passagens entram com `comPassagem(fabrica, (c) => passagem(c, a, b, d))`: três por tema, 110 a 240 s entre elas, sem mexer em `FORCA` nem `RITMO`. Só a criatura do Abismo (`themes/abyss/devourer.ts`, um shader de volume) usa `forca`, a força própria de uma passagem, porque ela escurece o fundo ao engolir a tela.
- A imersão é um extra: devagar, pouco saturada, nas bordas e no pé. Se chama mais atenção que o conteúdo, está forte demais.
- **Orçamento**: no máximo 60 partículas vivas × `densidade` somando fundo e frente (Equilibrado ≤ 60, Épico ≤ 132),
  nenhuma alocação por quadro (pré-aloque arrays), sem `filter` nem `shadowBlur` no canvas (brilho é gradiente radial
  pré-desenhado num canvas pequeno e reaproveitado com `drawImage`), e o quadro inteiro abaixo de 2 ms num notebook
  médio. Com `densidade === 0` o pintor não desenha nada.
- Cor só por `c.cor(token)`. Nada de cor escrita no código.
- O clima muda o ritmo: `combate` acelera e adensa, `descanso` acalma e aquece, `luto` esvazia e desbota.
- Efeito em Épico que o Equilibrado não tem é normal (veias no Sangue, tentáculos no Abismo).

### 2.3 Transições (`transicoes`)

Todas devolvem uma `Animation` da Web Animations API (`el.animate(...)`) ou `null`. Animam só `transform`, `opacity`,
`filter` leve e `clip-path`. Nunca mudam layout, nunca deixam o elemento escondido no fim (use `fill: 'backwards'` na
entrada e deixe a saída terminar invisível só no que vai sair da tela). Só rodam em Épico e Equilibrado: no Mínimo e no
Desligado o código comum faz o esmaecimento curto.

- `tela.entra(el, c)`: a tela nova. `c.dir` é `{tipo:'lado', sinal: 1 | -1}` (aba à direita é 1), `{tipo:'dentro'}` (abriu um item), `{tipo:'fora'}` (voltou) ou `{tipo:'nenhuma'}`,
  `c.atraso` (ms) é quanto esperar a velha sair. Até `--mo-painel`.
- `tela.sai(el, c)`: a tela velha. Curta (≤ 70% da entrada).
- `tela.cortina(veu, c)`: opcional. `veu` é `#veuTela`, um `div` fixo, `aria-hidden`, sem ponteiro, que cobre a tela
  e começa invisível. O tema pode dar fundo e `clip-path` a ele no CSS e animá-lo (a folhagem que abre, o sangue que
  escorre, as portas blindadas). Devolve as animações. Tem de terminar invisível e não pode passar de 600 ms.
- `janela.entra(caixa, c)` / `janela.sai(caixa, c)`: a caixa da janela (`.sheet`). `c.origem` é o retângulo do botão
  que abriu (ou `null`), `c.documento` é `true` para documento (PDF, ficha, cena, página cheia): é aí que o pergaminho
  desenrola, a pasta abre, a carta vira. A caixa recebe foco ao abrir: a animação não pode atrasar o foco nem
  bloquear clique.
- `aviso.entra(el, c)`: o aviso (`.toast`), no canto de cima à direita. Bilhete, carta, transmissão. A saída é a mesma
  animação tocada ao contrário (`saiAviso` em `immersion/index.ts`). Enquanto o aviso está na tela, o `theme.css` anima a
  `.toast .tamb` (três `<i>` e os dois pseudo-elementos, atrás do texto), só no Épico e no Equilibrado.
- `travessia`: `{ sai(c): Keyframe[], entra(c): Keyframe[], ms }`, a troca de mundo na Aparência. `sai` são os quadros
  do mundo velho (aplicados a um retrato dele) e `entra` os do novo (aplicados ao `<html>`). `ms` até 1200.

### 2.4 Eventos (`eventos`)

`Partial<Record<EventoJogo, ReacaoEvento>>`. Comece de `MANIFESTO_PADRAO.eventos` e troque. Uma reação tem:

- `som` (nome de `Som`), `flash: {cor, forca}` (força 0–1; o código comum limita a um clarão a cada 450 ms), `tremor`
  (px, 2–8; só treme a tela de quem causou), `rajada` (partículas, ver `Rajada`) e `onde`, `clima`, `abafa` (ms em que
  a trilha abaixa), `banner(d)` e `cinema(palco, d, kit)`.
- `banner(d)` devolve `{titulo, sub?, classe?, ms?, solene?}` ou `null`. A faixa é `.evfaixa[data-evento="..."]` com
  `.evcorpo > .evsub, .evtit, .evorn`: o tema a veste no CSS, sem mudar a estrutura.
- **`sessao:inicio` mantém `classe: 'capitulo'` e `ms ≤ 1600`** (o teste confere que a faixa aparece e some). A
  cinemática dele só roda no Épico; no Equilibrado vale a faixa.
- `cinema(palco, d, kit)`: monta o que quiser dentro de `palco` (`.evcena`, que já fecha no clique, no Esc e no
  Espaço), chama os efeitos por `kit` (`flash`, `tremor`, `rajada`, `banner`, `som`, `abafaTrilha`, `revela`,
  `clima`) e devolve `{fim, pula}`: `fim` é a Promise que resolve quando acaba (1,5–4 s), `pula()` encerra na hora e
  resolve `fim`. Só em evento raro (crítico, falha, combate, nível, queda, sessão). Nada de clique dentro do palco:
  o palco inteiro pula.
- Pode haver `d.minha === false` (evento de outra pessoa) e `d.remoto`: aí sem tremor e com rajada menor.
- `salvou` não tem som nem banner: é só o carimbo ou o bip visual no `.savest.salvo` (CSS).
- `queda` é solene: sem humor, sem rajada festiva, sem tremor forte.
- `dano` com `d.fracao` (0–1, quanto da barra perdeu) pode escalar o tremor; `d.x`, `d.y` (px) é onde a barra está.

### 2.5 Texto, palavras, dado e mapa

- `revela`: o modo de revelação de título (`tinta | maquina | decodifica | nevoa | embaralha | entalhe | escorre |
  emerge`), já implementado em `immersion/text-reveal.ts`. O tema escolhe e estiliza as letras (`.rvch`) no CSS.
- `rotulos`: os textos de evento no tom do mundo (curtos, sem RPG específico: nada de "d20", "HP", "PV" ou nome de
  sistema; o app é universal).
- `dicas`: 6 a 10 dicas reais do app, no tom do tema (aparecem no carregamento). Têm de ser verdade: atalhos e
  funções que existem (consulte `shared/lib/shortcuts.ts`, `tour/guides.ts`).
- `vazio`: 4 a 8 frases para lista vazia ("Este baú está vazio."), curtas, sem ponto de exclamação.
- `prologo`: uma frase de convite ao mundo, para o "Escolha seu mundo".
- `dado: SkinDado`: tokens do corpo, número, borda, `rugosidade`, `metal`, `transparencia`, `brilho` e uma
  `textura(ctx, w, h, cor)` opcional desenhada em canvas (veio da madeira, rachaduras do osso, circuito).
- `mapa: EstiloMapa`: a névoa (`forma: fumaca | escuridao | estatica | persiana | nevoa`, `tinta`, `alfa`,
  `velocidade`, `borda`), a poeira ao soltar um token (`Rajada`), o rastro, o ping e a aura do token da vez.
  `estatica` e `persiana` não piscam (o código comum troca a estática a cada 350 ms).

### 2.6 Cursor

`cursor: { base, ponteiro, texto }` (seta, mão e barra de texto, nas formas do padrão e no material do tema, por `cursorDoTema`) são valores de CSS `cursor` com SVG em `data:` (URL-encoded) e o ponto quente certo,
mais o reserva: `url("data:image/svg+xml,...") 2 2, auto`. Até 32×32. Só vale com mouse (`pointer: fine`); campo de
texto e o mapa voltam ao cursor do sistema sozinhos. A lanterna do Noir não é cursor: é efeito (`--mx`/`--my`).

### 2.7 Sons (`sounds.ts`)

Receitas `(s: Sintetizador) => void` com `s.nota`, `s.chiado`, `s.acorde`, sem arquivo. Volume de cada parte ≤ 1,
duração ≤ 2,5 s (fora `queda` e `capitulo`), sem frequência abaixo de 40 Hz nem acima de 6 kHz contínua. Nada toca
sozinho: som só sai de ação ou evento.

### 2.8 Murmúrio (`murmur.ts`)

A voz sem palavras do tema (`VozMurmurio`, em `immersion/murmur-plan.ts`; `export default`), só dados: fonte (`voz`,
`sopro` ou `bipe`), tom, naipes (semitons de cada voz, até 6), vogais, sílaba, vibrato, sopro, folga (0 coro, acima de
0,6 multidão que fala solta), sala (eco), banda, anel, aspereza e volume, mais `contornos` para trocar a melodia de um
momento. Soa só no crítico, na falha crítica, nos Momentos do mestre (menos a mensagem) e no *Ver um crítico* de
Configurações › Imersão, nunca no nível Desligado, de 0,8 a 2 s, sem grave
abaixo de 40 Hz e abaixo dos efeitos (o volume do tema iguala a altura entre os temas). O teste de unidade confere
todos. Sem arquivo o `VOZ_PADRAO` (`immersion/default.ts`) vale.

## 3. O CSS do tema (`theme.css`)

- **Tudo sob `html[data-tema="{id}"]`.** Nada global, nada de outro tema.
- **Cor só por token**: `var(--bg)`, `var(--fg2)`, `var(--blood)`, `var(--gold)`... e `color-mix(in srgb, var(--x)
  30%, transparent)`. Nada de `rgba(`, `rgb(`, `hsl(` nem `#hex` (o teste de qualidade lê estes arquivos e falha).
  Exceção: dentro de `url("data:image/svg+xml,...")` a cor do SVG é `%23` + hex, porque a máscara não lê token; use o
  SVG como `mask-image` e pinte o elemento com token sempre que der.
- Escalas do app: `--fs-*`, `--s-*`, `--r*`, `--e1/2/3`, `--z-*`. Tempo: `--mo-*` do tema.
- **Não mexa no que já existe** em `styles/immersion.css` (o `::before` de cada bloco é do tema, o `::after` é do
  estilo, e os efeitos que estão lá ficam). Some a eles; não os desligue.
- **Dourado é do botão primário**: nada mais usa `--gold` como fundo.
- **Legibilidade**: nenhum efeito por trás ou por cima de texto de ficha, documento (`.pdfsheet`, `.fichasheet`,
  `.cenasheet`, `.pgsheet`) ou campo reduz o contraste. Ruído e textura sobre texto ficam abaixo de 6% de opacidade.
- **Fotossensibilidade**: nada pisca mais de 3 vezes por segundo, e todo piscar some com `html.imx-sem-flashes`.
- **Tremor** some com `html.imx-sem-tremor`; partícula em CSS some com `html.imx-sem-particulas`.
- **Níveis**: `html[data-int="epico"]`, `equilibrado`, `minimo`, `desligado`. No `minimo` e no `desligado` não há
  animação contínua nem efeito de hover que se mova (só cor). Todo bloco de animação tem o par
  `@media (prefers-reduced-motion: reduce)` com o mesmo seletor desligando a animação (o Sonar confere).
- Efeito é `pointer-events: none` e, se for elemento, `aria-hidden`. Pseudo-elemento novo só onde não for o
  `::before`/`::after` de bloco.
- **Tema claro** (Pergaminho, Dossiê): nada de brilho que só funciona no escuro. Use tinta, sombra, relevo,
  carimbo, papel, sobreposição multiplicada (`mix-blend-mode: multiply`).
- Animar só `transform`, `opacity`, `filter` leve, `clip-path`, `background-position` e `stroke-dashoffset`.

### 3.1 Ganchos para vestir

| o quê | seletor |
|---|---|
| topo e abas | `header.top`, `.topin`, `nav.tabs .tab`, `.tabtraco` (o traço da aba atual), `.tab[aria-current]` |
| abas do site (fora de campanha) | `nav.abas-site` |
| trilha tocando | `#nowbar`, `.nbdot` |
| bloco/cartão | `.ccard`, `.cad`, `.pc`, `.seccols>.sec-wrap`, `.caixa`, `.sbody>.blk`, `.ep` (sessão na lista; `.ep.done` encerrada), `.evcard`, `.qcard`, `.post` |
| botões | `.btn` (primário), `.btn.sec`, `.btn.dang`, `.btn.fant`, `.ibtn`, `.ibtn.on`, `.tbtn` |
| janela | `.ov` (o fundo), `.ov > .sheet` (a caixa), `.shead`, `.stit`; documento: `.sheet.pdfsheet`, `.fichasheet`, `.cenasheet`, `.cheiosheet`, `.pgsheet`; celular: `.ov.folha` |
| aviso | `.toasts > .toast`, `.toast.ok`, `.toast.erro`, `.toast.aviso`, `.toast .tamb` (o ambiente do aviso) |
| faixa de evento | `.palco`, `.evfaixa[data-evento]`, `.evfaixa.capitulo`, `.evfaixa.solene`, `.evfaixa.breve`, `.evfaixa.mensagem`, `.evsub`, `.evtit`, `.evorn` |
| cinemática | `.evcena` (o palco que o `cinema` recebe) |
| cortina da tela | `#veuTela` |
| clarão | `#clarao` (usa `--clarao`, já posto pelo código) |
| clima | `html[data-clima="combate" | "descanso" | "luto"]`, `.atmo::after` |
| carregando | `.carrega-tema[data-materia]`, `.ctfig` (com 3 `<i>` dentro, para a figura: semente, pena, caneca, gota, sonar, cristal, lua, bobina, carimbo, barra segmentada, anel, chama, moeda, anéis de runa, engrenagens), `.ctdica` |
| lista vazia | `.empty[data-materia]`, `.vzfig` (a ilustração: o tema a mostra com `display:block` e desenha com CSS ou máscara SVG), `.vzfrase`, `.vztexto` |
| ficha | `.fxbar`, `.fxtrilho` (`.dano`, `.cura` durante a reação), `.fxtrilho > .valor`, `.fxcond`, `.cond[aria-pressed="true"]`, `.fxinv > .inv`, `.inv.arrastando` |
| gravou | `.savest.salvo`, `.svico`, `.svtx` |
| letras reveladas | `.rvch` (uma letra), `.rv-andando` |
| foco | `:focus-visible` (foco temático com contraste ≥ 3:1) |

## 4. O que o tema não faz

- Não edita arquivo fora da própria pasta. Precisa de gancho, classe, evento, token ou mudança no motor? Escreva no
  relatório o que e por quê.
- Não usa imagem, fonte, áudio nem biblioteca de fora: tudo procedural (SVG em `data:`, CSS, canvas, WebAudio).
- Não usa nome, arte ou texto de franquia, marca ou sistema de RPG.
- Não escreve comentário explicando código (só `/* ---------- SEÇÃO ---------- */` e `// NOSONAR`). Identificadores e
  textos em português.
- Não usa `eval`, `new Function`, `innerHTML` com texto de pessoa, nem worker de `blob:`.
- Não deixa `console.log`.

## 5. Lista de conferência do tema

- [ ] Ambiente de fundo vivo no Equilibrado, mais rico no Épico, vazio no Mínimo; reage ao clima.
- [ ] Cenário na borda ou no pé, três passagens que se revezam e efeito de bloco: igual aos outros temas.
- [ ] Orçamento de partículas e de tempo por quadro respeitado; nada alocado por quadro.
- [ ] Movimento com curva e durações próprias; transição de tela, janela, documento e aviso próprias.
- [ ] Cortina da tela (se houver) termina invisível e dura ≤ 600 ms.
- [ ] Travessia (sai/entra) definida.
- [ ] Faixa de evento vestida; crítico, falha, combate, fim do combate, nível, queda, descanso e mensagem com reação
      do tema; `sessao:inicio` continua `capitulo` ≤ 1,6 s; cinemática pulável em 1–2 eventos raros.
- [ ] Sons do tema (ao menos `max`, `min`, `combate`, `abre`, `fecha`, `toque`, `mensagem`).
- [ ] Rótulos, 6–10 dicas verdadeiras, 4–8 frases de vazio, prólogo.
- [ ] Carregando e lista vazia com figura do tema.
- [ ] Ficha: barra com matéria do tema, dano e cura, condições ativas, inventário com peso.
- [ ] `.savest.salvo` com o carimbo/selo/bip do tema.
- [ ] Skin do dado e estilo do mapa.
- [ ] Cursor (se a especificação pede).
- [ ] Hover, foco e link com a microinteração do tema em `--mo-micro`.
- [ ] Cor só por token; nada de `rgba(`/hex fora de `data:`; texto continua AA.
- [ ] Nada pisca mais de 3×/s; flashes, tremor e partículas respeitam os toggles.
- [ ] `prefers-reduced-motion` e Mínimo: sem movimento contínuo.
- [ ] Tema claro sem brilho de fundo escuro (Pergaminho, Dossiê).
- [ ] `npx tsc -b` (em `web/app`) sem erro nos arquivos do tema.

## 6. Relatório do tema (curto)

1. O que foi feito, por camada (ambiente, matéria, evento).
2. Itens da lista que ficaram de fora, e por quê.
3. Pedidos de mudança no código comum (arquivo, o que, por quê).
