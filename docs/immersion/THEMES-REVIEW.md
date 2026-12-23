# Revisão dos temas (23/12/2026)

O pedido foi rever os temas a partir de sete ideias: fantasia medieval, cyberpunk, steampunk, terror/horror, dragões, ouro e
magia/maldição. O dono escolheu reformular e acrescentar: os efeitos de quem já existe ficam (decisão que não se refaz), e os
mundos que faltavam entram completos, com paleta, ambiente, sons, trilha do mundo, cursor, transições, cinemas, dados, mapa e
todos os ganchos de CSS do contrato.

## Cada ideia, onde ela mora

| Ideia | Temas | Estilo | O que mudou |
|---|---|---|---|
| Fantasia medieval | Floresta, Pergaminho, Taverna | fantasia | o grupo passou a se chamar *Fantasia medieval* |
| Dragões | **Dragão** (novo) | fantasia | covil em brasas, olho que abre no crítico, asas no nível |
| Ouro | **Ouro** (novo) | fantasia | cofre de veludo escuro, moedas caindo, dado cravejado, baú que abre no crítico, coroa no nível |
| Terror/horror | Sangue, Abismo | terror | já cobertos; nenhuma mudança |
| Magia/maldição | Véu, Luar, **Maldição** (novo) | mistério | o grupo passou a se chamar *Magia e mistério* |
| Cyberpunk | Neon (e Aço) | ficção científica | já coberto pelo Neon; nenhuma mudança |
| Steampunk | **Vapor** (novo) | **steampunk** (novo) | estilo próprio: Rokkitt, rebites, engrenagem como ornamento |

Com os quatro, são 15 temas em 6 estilos. Os quatro novos são escuros (o Ouro nasceu claro e virou cofre de veludo a pedido do dono). Desde 23/12/2026 todo tema tem
também a outra paleta (`alt`), e *Claro ou escuro*, na Aparência, escolhe qual vale.

## Decisões

- **Estilo novo só onde a identidade pedia.** Dragão e Ouro são fantasia (a letra e o ornamento da fantasia já servem);
  Maldição é mistério. Só o Vapor ganhou estilo, porque nenhum dos cinco tinha metal, rebite e engrenagem. A fonte (Rokkitt
  800, OFL) está em `web/site/vendor/fonts` com a licença ao lado.
- **O dourado continua do botão primário.** No Ouro, a barra de vida da ficha é rubi, não dourada; o brilho do tema vem do
  filete, do lustro que corre no cartão ao passar o mouse e da poeira do ambiente.
- **Contraste conferido antes de tudo**: as quatro paletas passam nas mesmas contas do teste `quality` (texto 4,5:1 sobre
  `bg`…`bg4`, perigo sobre o fundo tingido do botão, texto sobre `blood` e `gold`, borda de campo 3:1).
- **Cyberpunk e terror não ganharam tema novo**: Neon e Sangue/Abismo já são mundos completos nessa linha, e um quinto
  tema escuro de neon competiria com o Neon. Fica a ideia, se o dono quiser, de uma variante clara de ficção científica.

## O que conferir na tela

- Configurações › Aparência e o prólogo: os 15 cartões, agrupados pelos seis estilos.
- Configurações › Sistema › Bestiário de Efeitos, nos quatro temas: crítico (cinema no Épico), falha, combate, nível
  (cinema no Épico), queda, descanso, dano, cura, tarefa longa, avisos e o Grimório acordando.
- O login com o tema de cada um (o título do despertar está em `DESPERTA`, `js/site-login.js`).
