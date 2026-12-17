# Imersão: recursos e licenças

Nenhum arquivo de arte, som, fonte ou modelo 3D de terceiros entrou com a imersão. Tudo é gerado no navegador ou
desenhado no próprio código do repositório, sob a licença do Grimório (`LICENSE`).

## O que é gerado

| O quê | Como | Onde |
|---|---|---|
| Ambiente de cada tema (folhas, brasas, poeira, estrelas, chuva, letreiros, papéis…) | Canvas 2D, desenhado a cada quadro | `web/app/src/immersion/themes/*/ambient.ts` e auxiliares (`particles.ts`, `moon.ts`, `drawings.ts`, `sigils.ts`, `bursts.ts`, `red-string.ts`) |
| Ornamentos, texturas e máscaras do CSS | SVG inline em `url("data:…")`, escrito à mão | `web/app/src/immersion/themes/*/theme.css` |
| Cinemas e faixas de evento | Elementos do DOM com Web Animations | `themes/*/cinema.ts`, `immersion/reactions.ts` |
| Sons de interface e de evento | Síntese WebAudio (osciladores, ruído e envelopes), sem arquivo | `themes/*/sounds.ts`, `motion/sounds.ts` |
| Dados em 3D | Poliedros calculados (`dice3d/shapes.ts`); números e faces pintados em `CanvasTexture` | `web/app/src/immersion/dice3d/` |
| Fontes | As mesmas do app, já em `web/site/vendor/fonts` (nenhuma fonte nova) | `web/site/vendor/fonts.css` |

Nenhum desenho imita marca, personagem, logotipo ou arte de franquia. O sangue do tema Sangue é estilizado
(gotas, escorridos e respingos geométricos), sem gore realista.

## Bibliotecas novas

| Pacote | Versão | Licença | Uso |
|---|---|---|---|
| `three` | 0.187.0 | MIT | Desenho dos dados em 3D (pedaços `tres` e `tres-nucleo`, só descem ao rolar) |
| `cannon-es` | 0.20.0 | MIT | Física dos dados (pedaço `fisica`, idem) |
| `@types/three` | (dev) | MIT | Tipos do TypeScript |

As duas rodam sem `eval` e sem worker criado por `blob:`, então a CSP continua a mesma.

## Ao acrescentar algo

Arquivo de terceiros (som, imagem, fonte, modelo) só entra com licença que permita redistribuir e uso comercial,
com a linha dele nesta tabela (origem, autor, licença, link). Na dúvida, gere no código.
