# Imersão: checkpoint de execução

Arquivo de retomada (não é documento para o dono). Ao receber "continue": ler isto, `git status`, `git diff --stat`,
conferir o estado real dos arquivos e seguir do "Próximo passo".

## Decisões do dono (perguntas de 16/12/2026)

1. Níveis: escala única de 4. Épico (novo) / Equilibrado (= Completo, padrão) / Mínimo (= Suave, padrão de
   quem pede menos movimento) / Desligado. Configurações › Movimento vira › Imersão, com os toggles.
2. Broadcast: menu Momentos do mestre. `POST /api/c/{cid}/momentos` (só MESTRE, nada gravado) + evento
   `momento` no SSE da campanha. Tipos: sessao, combate, fim-combate, descanso, nivel, queda, mensagem
   (`para` = uid deixa privado). Dano/cura saem das barras da ficha.
3. Dados: Three.js + cannon-es sob demanda (pedaço próprio), girado para assentar no resultado do servidor.
4. SFX: síntese WebAudio por tema, ligados (mantém o padrão de hoje), canal com volume próprio, ducking da trilha.
5. Motor: Canvas 2D próprio + SVG/CSS; Motion na UI; sem GSAP, Lottie, Rive (Rive exige wasm, barrado pela CSP).
6. Bestiário: Configurações › Sistema (só administração).
7. Site: app + todo o site (ambiente nas páginas públicas e login; 404 com dado "Role para voltar").
8. Prólogo curto antes do guia inicial, com "Escolha seu mundo".
9. Ficha: tipos de campo Condições e Inventário.

## Baseline (antes)

- Bundle inicial: JS 596 KB (197 KB gzip): index 170/57, react 218/67, motion 174/60, state 29/11, sounds 4/2.
  CSS 209 KB (38 KB gzip).
- `scripts/ui-test/perf.mjs` (stub 8099, 1366×900, Edge): LCP 1540 ms (sangue) / 1924 ms (neon);
  FPS 160 (teto do monitor) parado, rolando, mouse, mapa parado e arrastando; 0 quadros > 34 ms; INP máx 24 ms.

## Estado (17/12/2026)

- [x] Reconhecimento, baseline, perguntas, backend (Momentos), fundação, contrato
- [x] 11 temas (subagentes entregaram)
- [x] Infra das áreas: dados 3D, prólogo, prévia viva, travessia, ambiente do site (/app/ambiente.js), 404 com dado
- [x] three e cannon-es em pedaços próprios (tres 352 KB, tres-nucleo 185 KB, fisica 81 KB): nenhum pedaço passa de 500 KB
- [x] Teste de tela inteiro: 0 falhas depois de dois ajustes (esperar os dados 3D assentarem; .amb e .palco fora da
      conferência da barra de abas, como o .atmo)
- [x] Teste de API pelo Caddy: 485/485, com a seção nova "momentos" (jogador recebe 403)
- [x] perf.mjs depois: quadros e INP iguais ao antes; LCP varia por ruído do Edge sem janela (ver relatório)
- [x] Docs: README.md, ASSETS_LICENSES.md, CONTRACT.md; CLAUDE.md atualizado
- [x] Sonar zerado nos arquivos comuns (immersion/*, dice3d, prologue, Tour, apply, dice, Bestiary)
- [x] Sonar nos arquivos dos temas: 11 subagentes de limpeza (43 avisos, 2 NOSONAR de Math.random no Véu)
- [x] Depois deles: tsc -b e build limpos, teste de tela inteiro 586/586, fotos do Bestiário (pergaminho, luar, dossie,
      taverna, neon no Épico), relatório final entregue

- [x] Pedido de 17/12 (itens 4, 6 e 7 do "Não feito"): trilha do mundo por tema (soundscape.ts, 11 receitas, primeira
      faixa da trilha, toca sozinha e segue o tema), ponta da barra de tarefa nos 11 temas, quadro de pistas do Dossiê
      só visual. Testes novos na biblioteca e no sistema; monitor de quadros não age com navigator.webdriver

## Próximo passo

Nada pendente da execução. O que ficou de fora está no relatório final (seção "Não feito").
