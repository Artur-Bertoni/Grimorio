# Design de produto: relatório

Prompt 1 da série, executado depois dos prompts 2 (segurança), 3 (funcionalidades) e 4 (organização), na ordem pedida
pelo dono. O andamento, a linha de base e o backlog estão em `PROGRESS.md`; cada correção, com problema, impacto e
verificação, em `CHANGELOG.md`; o sistema de design em `docs/design-system.md`.

## Resumo executivo

O Grimório chegou a este prompt com uma base visual forte: tokens de letra, espaço, canto, sombra, camada e tempo já
existiam; os 11 temas tinham contraste testado; o movimento tinha quatro níveis e respeitava o pedido do sistema; nenhuma
tela estourava na horizontal em nenhuma das 11 larguras. O que faltava estava menos à vista:

- **acessibilidade de nome e de estrutura**: o link da marca tinha um nome diferente do texto visível em todas as 46
  telas do app; o cartão de cena do quadro e o cabeçalho da cena no roteiro tinham controles dentro de controles; dois
  cartões e dois botões trocavam o texto visível por `aria-label`;
- **um tom semântico abaixo de 4,5:1**: o vermelho de perigo sobre o botão destrutivo em cinco temas;
- **o site sem os tokens do app**: `site.css` repetia valores à mão e tinha oito tamanhos de letra fora da escala;
- **estabilidade da página**: Novidades pulava ao abrir (CLS 0,33) e o quadro da sessão abria ilegível com o movimento
  desligado;
- **estados escritos à mão**: 16 "Carregando…" e 13 mensagens de erro, cada tela com a sua.

Foram 16 correções no primeiro lote, nenhuma P0. A auditoria automática (axe-core, WCAG 2.0, 2.1 e 2.2 A/AA e boas práticas) passou de
**cinco regras sérias e uma moderada em todas as telas** para **nenhuma violação, de nenhum impacto**, nas 53 rotas ×
11 temas e nas 53 rotas × 11 larguras. Os três itens que dependiam do dono (erro com "Tentar de novo", avisos sobre o
mapa, mapas de código publicados), a página de erro 500 e o cartão de campanha entraram depois, a pedido dele
(D-17 a D-21), e a auditoria passou a reprovar o push no CI (D-22): 22 correções ao todo.

## Correções por severidade e categoria

| Severidade | IDs | Quantas |
|---|---|---|
| P0 | — | 0 |
| P1 | D-01 marca, D-02 cena do roteiro, D-03 quadro sem movimento, D-04 cor de perigo, D-14 cartão do quadro | 5 |
| P2 | D-05 títulos de Novidades, D-06 carregando, D-08 valores soltos, D-09 título das páginas legais, D-15 nomes dos cartões, D-16 CLS de Novidades, D-17 erro com "Tentar de novo", D-18 avisos sobre o mapa, D-20 página de erro do servidor, D-22 auditoria no CI | 10 |
| P3 | D-07 token de foco, D-10 descrição da página inicial, D-11 maiúscula, D-12 `.m0`, D-13 "?" no toque, D-19 mapas de código, D-21 capa dentro do botão | 7 |

| Categoria | IDs |
|---|---|
| Acessibilidade | D-01, D-02, D-03, D-05, D-14, D-15, D-21, D-22 |
| Cor e contraste | D-04 |
| Tokens e sistema de design | D-06, D-07, D-08, D-17 |
| Consistência e espaço | D-11, D-12, D-13, D-18 |
| Lançamento e SEO | D-09, D-10, D-19, D-20 |
| Performance visual | D-16 (e D-03, que é estabilidade de enquadramento) |

## Mudanças estruturais e sistêmicas

- **`--foco`**: o anel de foco tem um token próprio, no app e no site. Um tema pode trocar a cor do foco sem tocar o
  primário, e o dourado deixa de ser usado fora do papel dele por acidente.
- **O site fala a mesma escala do app**: `site.css` ganhou os tokens de letra, entrelinha, peso, espaço, canto e tempo
  (com os mesmos valores de `tokens.css`, porque o site não tem build). Mudar a escala agora é mudar dois `:root`, e não
  caçar valores soltos.
- **Padrões de interação documentados e testados**: cartão clicável com botões dentro (botão de título estendido),
  abre e fecha com controles ao lado (botão com `aria-expanded`), nome acessível que começa pelo texto visível. Estão
  em `docs/design-system.md` e no CLAUDE.md, e o teste de tela confere os dois cartões e a cena.
- **`CarregandoLista` e `ErroAoCarregar`**: o carregamento dentro de uma seção é um componente, com `role="status"`, e
  o erro ao carregar também, com "Tentar de novo" e `role="alert"`, nas 13 telas que tinham uma frase solta.
- **Cabeçalhos de segurança num trecho só do `Caddyfile`** (`(cabecalhos)`), usado também pelas páginas de erro, que
  saíam sem a CSP.
- **O contraste do tom de perigo entrou no teste**: `quality` mede `--blood2` sobre `bg4` e sobre o fundo tingido do
  botão destrutivo, nos 11 temas.
- **Ferramentas novas de verificação**: `scripts/ui-test/design-audit.mjs` (axe em todas as rotas, temas e larguras,
  com capturas) e um teste de CLS das páginas públicas na área `site`.
- **Fontes pedidas cedo**: `site-theme.js` pede as fontes do tema da pessoa antes do CSS chegar, no site e no app.

## Ganhos rápidos

D-01 (uma linha de marcação corrigiu 583 nós), D-05, D-10, D-11, D-12 e D-13 custaram minutos cada.

## Verificação final

| Item pedido | Resultado |
|---|---|
| Build, tipos, lint, formato, ciclos | `npm run build` e `npm run check` passam; lint com 0 erros e os 6 avisos justificados de sempre (`docs/CONTRIBUTING.md`) |
| Testes | teste de tela inteiro: 673 conferências, 0 falhas, 0 erros de página (eram 668; entraram o quadro sem movimento, a cena pelo teclado, o cartão pelo teclado e o CLS do site, mais as conferências de título da privacidade e de contraste) |
| Capturas depois × antes | 583 + 583 capturas nas mesmas rotas, temas e larguras; comparadas nas telas tocadas (quadro, cena, fichas, cabeçalhos no celular, páginas públicas) |
| axe sem sério nem crítico | **0 violações de qualquer impacto** em 53 rotas × 11 temas e 53 rotas × 11 larguras |
| Estouro horizontal | 0 de 583 |
| Lighthouse a11y ≥ 95 | não medido: o Lighthouse não está instalado e é dependência pesada; o axe-core é o motor de regras de acessibilidade do próprio Lighthouse, e passou sem nenhuma violação |
| Teclado | conferido pelo teste de tela: Enter no título da cena e no cartão do quadro (`session`), Esc que fecha e devolve o foco a quem abriu e setas na reordenação (`campaignHome`), Tab preso no cartão do guia (`guides`). O atalho para pular ao conteúdo existe no site e no app, mas nenhum teste o aciona |
| Movimento reduzido | a área `site` (`semMovimento`) e a auditoria inteira rodam com o movimento desligado; `motion.css` zera as animações |
| Contraste em todos os temas | `quality`: 4,5:1 de `fg/fg2/fg3/gold/blood2` sobre `bg`…`bg4` e o fundo tingido, 3:1 de `--campo-borda`, nos 11 temas |
| LCP | 2,0 s na lista e na campanha (Edge sem janela, que segura o primeiro quadro por ~1 s, ver CLAUDE.md); meta 2,5 s |
| CLS | app 0,001 a 0,003; páginas públicas 0 a 0,018 (Novidades era 0,327) |
| INP | maior interação 32 ms; meta 200 ms |
| Quadros por segundo | 155 a 160 parado, rolando, com o mouse e arrastando o mapa; p95 de 6 ms |
| Problems e Sonar nos arquivos tocados | zero |
| Caddy de verdade | `/privacidade`, `/termos` e `/novidades` montados pelo Caddy (imagem `caddy:2-alpine`) com o título, o `h1` e o canonical certos; as sete fontes respondem 200 com `font/woff2` |

O teste de API não rodou inteiro: as mudanças no servidor foram só o modelo `legal.html`, conferido no Caddy de verdade
acima, e o roteiro do teste ganhou duas conferências (título, `h1` e canonical das páginas legais) que o CI vai rodar.

## Lista de lançamento

| Item | Estado |
|---|---|
| 404 | `pages/404.html`, com `noindex`, o opt-in da troca entre documentos e os cabeçalhos de segurança |
| 500 | `pages/500.html` para 500, 502, 503 e 504 do Caddy, só para quem navega e fora de `/api` e `/midia` (o app conta com os 5xx de lá para esperar a api acordar) |
| Título (50 a 60) | início 57; privacidade 58; termos 50; sobre, novidades e guias mais curtos, mas descritivos (a marca vai junto) |
| Descrição (150 a 160) | início 153 (era 182); privacidade 154; termos 153; sobre, novidades e guias entre 110 e 140 |
| OG 1200×630 | `images/preview.png` com 1200×630, nas páginas que se compartilham (início, sobre, novidades, guias, login); as páginas legais não têm OG, de propósito |
| Favicon | `favicon.ico`, `icon.svg`, `icon-180`, `icon-192`, `icon-512` e `icon-512-maskable`, todos gerados do `Logo.tsx` |
| robots e sitemap | `meta/robots.txt` e `meta/sitemap.xml`, montados pelo Caddy, com os guias |
| Privacidade e termos | existem como texto da administração com um padrão no servidor (`TextosService`); o conteúdo jurídico é do dono (ver TODO) |
| Banner de cookies | não se aplica: os três cookies são necessários, e o guia de cookies da ANPD dispensa consentimento (CLAUDE.md) |
| Análise só depois do consentimento | não se aplica: a contagem de uso é anônima, sem cookie, sem terceiros e desligável em Configurações › Privacidade e acessibilidade |

## Pendências

| Item | Por que ficou |
|---|---|
| Valores fora da escala nos efeitos de tema | De propósito (CLAUDE.md): tremores, gotejos e revelações não cabem em `--dur-1/2/3`; a lista do que sobrou está no PROGRESS |
| Teste com leitor de tela de verdade | Não há NVDA nem VoiceOver no ambiente; o axe pega nome, papel e estrutura, não a experiência inteira |

## O que depende do dono

- **TODO(conteudo)**: nenhum texto de conteúdo foi inventado. A descrição da página inicial foi só encurtada, com as
  mesmas funcionalidades; as descrições de privacidade e termos descrevem o que as páginas são, não o que elas dizem.
- **TODO(juridico)**: o texto padrão de privacidade e termos (`TextosService`) é do dono e precisa de revisão jurídica
  antes do lançamento; o design só garantiu que as páginas abrem com título, descrição e canonical próprios.

## Riscos

- **Mapas de código fora da imagem**: um erro em produção aponta para o JS reduzido. Para ler a pilha, gere o build da
  mesma versão localmente: os mapas saem no `dist`.
- **`Dockerfile` do web**: o `find dist -name "*.map" -delete` só roda no build da imagem (Railway e CI); nesta máquina o
  `docker build` não passa (o antivírus barra o `npm`), então ele não foi conferido aqui: o teste de API do CI, que
  usa a imagem, confere no próximo push (o JS sem `sourceMappingURL`).
- **Pré-carregar fontes**: três fontes descem cedo em toda página. Elas já desciam; se o `grim_pele` estiver velho, a
  fonte errada é pedida e o navegador avisa no console ("pré-carregada e não usada"), sem erro.
- **Cena do roteiro sem `<details>`**: quem tinha um atalho de extensão do navegador para `details` perde esse
  comportamento; o teclado e o clique continuam iguais.
- **O quadro se reenquadra até a pessoa mexer**: se ela redimensionar a janela antes de tocar no quadro, ele se
  reenquadra, que é o esperado; depois do primeiro toque, a vista dela fica.
- **O axe não vê tudo**: ordem de leitura com sentido, texto alternativo bom e anúncios no tempo certo ainda pedem
  teste humano.

## Roteiro

1. Uma rodada com NVDA no Windows e VoiceOver no iPhone nas telas de jogo (sessão, mesa, mapa).
2. Medir LCP e CLS do primeiro acesso num celular de verdade, em rede lenta, com os serviços acordando.

## Notas (0 a 10)

Antes é o estado de 22/12/2026, antes do prompt 1; depois é o de agora. Notas duras: 10 seria um produto que passa por
uma auditoria humana de acessibilidade, com estados completos e sistema de design verificado por ferramenta.

| Área | Antes | Depois | Evidência |
|---|---|---|---|
| UX | 7 | 8 | Fluxos completos, edição no lugar, desfazer em vez de "tem certeza", guias por aba. Subiu com o quadro legível em todos os níveis, a cena pelo teclado, o "Tentar de novo" em todo erro ao carregar, os avisos fora do caminho do mapa e a página de erro do servidor. Não sobe mais sem teste com pessoas |
| UI | 7,5 | 8 | Hierarquia clara, um primário por região, temas fortes. Os defeitos eram pequenos (minúscula, dica colada, "?" desigual) e saíram. O `div` dentro do botão do cartão de campanha também saiu |
| Design System | 6,5 | 8 | Tokens completos no app desde antes; faltavam o site, o foco, o carregando e a documentação. Agora há `docs/design-system.md` com papéis, estados e padrões. O erro ao carregar virou componente. Não é 9 porque não há catálogo vivo de componentes e o site repete os tokens à mão |
| Consistência | 7 | 8 | Mesma escala no site e no app, botões com a mesma regra de maiúscula, mesmos padrões de cartão. Os efeitos de tema continuam fora da escala, de propósito |
| Motion | 8 | 8 | Já tinha quatro níveis, entrada direcional, janelas que nascem de quem as abriu e respeito ao movimento reduzido. Nada mudou aqui além do quadro, que agora enquadra igual com o movimento desligado |
| Responsividade | 8 | 8,5 | Zero estouro em 11 larguras antes e depois. O quadro sem movimento e o "?" no toque eram os defeitos achados |
| Acessibilidade | 5,5 | 8,5 | Antes: cinco regras sérias, uma delas em toda tela do app (583 nós). Depois: zero violações do axe em 1166 combinações de rota, tema e largura, com testes de regressão. Não é 9 ou 10 sem um teste humano com leitor de tela e sem o Lighthouse |
| Performance Visual | 7 | 8,5 | LCP 2,0 s, INP 32 ms, 155 a 160 quadros por segundo. O CLS de Novidades caiu de 0,327 para 0,018. Não há medida em celular de verdade nem em rede lenta |
| Qualidade Enterprise | 6,5 | 8 | Agora cada correção tem teste ou medida, a auditoria é reproduzível, as convenções estão no CLAUDE.md, há página de erro do servidor e as páginas de erro levam os cabeçalhos de segurança. A auditoria de acessibilidade reprova o push no CI (D-22) |
