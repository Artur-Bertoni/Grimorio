# Funcionalidades: relatório

Prompt 3 da série, executado em 19/12/2026 na `main`, sem commit (decisão do dono). Andamento e matriz em
`PROGRESS.md`; cada correção, com causa e teste, em `CHANGELOG.md`; o que é de outro prompt em `../CROSS_FINDINGS.md`.

## Resumo executivo

Não há funcionalidade pela metade no Grimório: nenhum `TODO`, nenhum botão sem ação, nenhuma rota que responda "não
implementado". As 116 rotas e as telas fazem o que prometem, e as duas suítes de teste já exercitavam a maior parte
delas. O trabalho aqui foi procurar o que elas não viam.

Foram achados quatro defeitos, todos corrigidos com um teste que falha antes e passa depois:

- **F-03 (P2), perda de dados.** As rolagens de uma mesa sumiam quando as outras mesas do servidor rolavam muito. O
  limite de 2000 contava pelo id global, não dentro da campanha. Quanto mais mesas no servidor, pior.
- **F-01 (P2), ordem da lista.** Na lista de quem está na mesa, o mestre vinha depois dos jogadores. O banco ordena o
  papel como texto.
- **F-02 (P3), corte de texto.** Em 16 lugares do servidor e 6 do app, o corte de texto partia um emoji ao meio, o que
  deixava um símbolo quebrado ou um `?` gravado.
- **F-04 (P3), log.** Cada pedido de navegador numa rota da api deixava um aviso falso no log.

Além disso, a integração com a IA, que não tinha nenhum teste, ganhou 25 conferências contra uma IA falsa (F-06). Isso
também fecha a pendência S-07 do prompt de segurança. Outras 62 conferências entraram para rotas que nada exercitava
(F-07). Um teste de tela que falhava só na máquina (X-03) foi estabilizado (F-05): o app estava certo, era um aviso que
cobria o botão.

No fim, o teste de API tem 648 conferências (antes, 555) e o de tela 668, nenhum dos dois com falha. A cobertura do
Java subiu de 83% para 88% das linhas e de 61% para 66% dos ramos. O front ganhou uma medida de cobertura, que não
existia. Nada mudou no banco (nenhuma migração), em contrato de API ou em regra de negócio. A única mudança que quem usa
percebe é a do F-01, e ela está na nota do dia em Novidades.

## Matriz final

A matriz completa, funcionalidade por papel, está em `PROGRESS.md`. Em resumo:

| Status | Funcionalidades |
|---|---|
| OK, com teste automático | 38 (com as duas partes que eram parciais, cobertas em 22/12/2026 pelo P-02) |
| OK, corrigida neste trabalho | 4 (lista de campanhas, membros, rolagens, mural) |
| Parcial (falta teste de uma parte) | 0 |
| Incompleta ou quebrada | 0 |

## Defeitos por severidade e categoria

| ID | Sev. | Categoria | O quê | Teste |
|---|---|---|---|---|
| F-01 | P2 | listas e ordenação | mestre depois dos jogadores na lista da mesa e da administração | API |
| F-03 | P2 | integridade de dados | rolagens apagadas pelas de outras campanhas | API |
| F-06 | P2 | integrações e testes | IA sem nenhum teste (endereço fixo) | API, com IA falsa |
| F-02 | P3 | validação e borda (Unicode) | corte de texto partindo emoji, em 22 lugares | API |
| F-04 | P3 | tratamento de erros | aviso falso no log a cada `Accept: text/html` | log do servidor |
| F-05 | P3 | teste instável | aviso do passo anterior cobria o botão *Mais* do mapa | tela |
| F-07 | — | cobertura | 62 conferências em rotas sem teste | API |

Nenhum P0 ou P1. Nenhum defeito de permissão: as conferências novas de papel (membros, convites, mural, reler livro,
chave da IA, SSE) passaram de primeira, o que confirma a matriz do prompt de segurança.

## Causas raiz sistêmicas

1. **Confiar no banco para uma regra do Java.** O enum `Papel` tem uma ordem (MESTRE, JOGADOR), mas a coluna guarda o
   nome. Todo `OrderByPapel` ordenava pelo texto (F-01). Ordem que depende do enum se faz em Java, e o CLAUDE.md agora
   diz isso.
2. **Usar o id como contagem.** O id de `rolagem` é uma sequência global. "Guardar as N mais novas da campanha" precisa
   contar dentro da campanha (F-03). Era o único lugar com esse padrão; o histórico do mapa nem tem limite (P-01).
3. **Cortar texto por unidade UTF-16.** `substring`/`slice` com tamanho fixo estava repetido em 22 lugares, cada um com
   o seu `corta` local (F-02). Agora há um ajudante em cada lado e a regra está no CLAUDE.md.
4. **Integração sem porta de teste.** O e-mail já tinha `EMAIL_API_BASE` e o S3 tinha o falso no CI, mas a IA não
   tinha nada. O resultado eram 11% de cobertura numa parte paga e sensível (F-06).
5. **Testes que dependem do tempo de outro passo.** O aviso de 7 s do passo anterior decidia se o seguinte passava
   (F-05). As regras de espera do CLAUDE.md já cobrem isso; o passo não as seguia.

## Funcionalidades incompletas

Nenhuma encontrada; não há nada concluído nem pendente nesta categoria.

## Propostas (não feitas: precisam do dono)

| ID | Proposta | Valor | Esforço |
|---|---|---|---|
| ~~P-01~~ | Feito em 22/12/2026: o histórico guarda os 500 registros mais novos de cada mapa (ver o CHANGELOG). | — | — |
| ~~P-02~~ | Feito em 22/12/2026: o teste de API sobe um SMTP falso (`SMTP_FALSO`) e escreve na pasta de mídia da api (`MIDIA_LOCAL`); ver o CHANGELOG. | — | — |
| ~~P-03~~ | Feito no prompt 1 (D-18): no mapa, a pilha de avisos começa abaixo da barra. | — | — |
| P-04 | Teste de unidade para a leitura de fórmula de dado e a de inventário. Hoje elas são exercidas só pela API e pela tela. | baixo: o teste de API cobre as fórmulas e os erros | baixo |

## Cobertura antes e depois

**API (JaCoCo, teste de API):**

| Pacote | Linhas antes | Linhas depois | Ramos antes | Ramos depois |
|---|---|---|---|---|
| `config` | 62% | 62% | 31% | 31% |
| `model` | 87% | 89% | 60% | 70% |
| `security` | 92% | 94% | 67% | 70% |
| `service` | 78% | 90% | 52% | 65% |
| `service.map` | 92% | 92% | 75% | 75% |
| `service.media` | 66% | 69% | 42% | 44% |
| `web` | 85% | 91% | 58% | 63% |
| **Total** | **83%** | **88%** | **61%** | **66%** |

Classes que mais subiram (linhas):

| Classe | Antes | Depois |
|---|---|---|
| `IaService` | 11% | 95% |
| `IaController` | 33% | 100% |
| `CampanhaController` | 57% | 100% |
| `CampanhaService` | 59% | 98% |
| `UltimaSessao` | 54% | 91% |
| `ConteudoController` | 84% | 100% |

O `config` não sobe localmente: `BancoConfig.Pg` e `CofreS3` só rodam no CI (Postgres e S3 falso).

Ficaram mais baixas:

- `IndexadorPdf`, com 45%: capítulos do PDF e a cópia do índice do gêmeo.
- `ArmazenamentoMidia`, com 55%: arquivos legados e "liberar volume".
- `SuporteService`, com 55%: envio por SMTP de verdade.

O envio por SMTP e o "liberar volume" ganharam teste no P-02 (22/12/2026); os capítulos do PDF continuam como estavam.

**Front (cobertura V8 do teste de tela, traduzida pelos source maps; medida nova, não havia "antes"):**

| Módulo (`web/app/src/`) | Arquivos | Linhas | Cobertas |
|---|---|---|---|
| `app` (casca, rotas, navegação) | 8 | 862 | 94% |
| `components` | 19 | 2830 | 87% |
| `core` (estado e regras) | 36 | 6943 | 88% |
| `edit` (edição no lugar) | 1 | 178 | 100% |
| `forms` | 7 | 1454 | 69% |
| `immersion` (temas, efeitos, sons) | 100 | 10964 | 60% |
| `layers` (janelas, avisos) | 22 | 3423 | 87% |
| `map` (motor do mapa) | 8 | 2598 | 80% |
| `motion` | 5 | 261 | 84% |
| `screens` | 37 | 5451 | 90% |
| `theme` | 3 | 428 | 100% |
| `tour` (guias) | 4 | 792 | 99% |
| **Total** | **251** | **36218** | **79%** |

O que fica abaixo:

- Os cinemas e os sons de cada tema (`immersion/themes/*/cinema.ts` e `sounds.ts`, de 0% a 12%). Eles só tocam no Épico
  e com som, e o teste de tela roda no Equilibrado e sem som. O Bestiário (`bestiary.mjs`) os percorre, mas fica fora do
  roteiro.
- Na interface:
  - o aviso de espaço cheio (`layers/storage-full.tsx`, 5%), que precisa de um 507;
  - os complementos do pdf.js (`core/pdf-compat.ts`, 40%), que só entram em navegador velho;
  - a janela de envio da Biblioteca (`forms/library-forms.tsx`, 45%);
  - os modelos de campanha da administração (`screens/settings/system/Templates.tsx`, 46%).

O "antes" é igual ao "depois" a menos de um passo, porque o teste de tela quase não mudou neste prompt. Mudaram o passo
do mapa (F-05) e as conferências de login e conta do prompt 2. A primeira coleta saiu errada e foi refeita: o V8
descarta a cobertura de um documento quando a página navega, então o harness passou a recolher antes de cada `goto` e
`reload`.

A medida conta as linhas de `web/app/src` que o navegador rodou durante o teste de tela, inclusive os pedaços que
nunca desceram (que entram como 0%). O CSS não entra.

## Pendências que dependem do dono

1. ~~**X-04 / P-03**~~: resolvido no prompt 1 (D-18).
2. ~~**P-01**~~: feito em 22/12/2026.
3. Commitar. O CI passa a subir a api com `IA_ENDPOINT` e o teste com `IA_FALSA=8125`
   (`.github/workflows/tests.yml`).

## Roteiro sugerido

1. Commitar este trabalho e acompanhar o primeiro CI: a seção da IA roda lá pela primeira vez, com a IA falsa na 8125
   do runner.
2. ~~Decidir o X-04~~ (D-18) e ~~fazer o P-01~~: feitos.
3. ~~Fazer o P-02~~: feito em 22/12/2026.

## Notas (0 a 10, antes e depois)

Notas críticas: 10 é "nada razoável a acrescentar para este porte de sistema", não "perfeito".

| Área | Antes | Depois | Por quê |
|---|---|---|---|
| Completude funcional | 9 | 9 | nada incompleto antes nem depois; o que faltava era teste, não funcionalidade |
| Confiabilidade | 7 | 8 | rolagens não somem mais, nenhum 5xx nos roteiros, teste de tela estável na máquina |
| Integridade de dados | 6 | 8 | o F-03 era perda real e crescia com o uso; texto não é mais gravado com meia letra; o histórico do mapa sem limite segue aberto (P-01) |
| Validação | 8 | 8 | já era firme no servidor; ganhou testes de borda (espaços, limites, emoji, base64) |
| Tratamento de erros | 7 | 8 | erro de IA, recusa e resposta cortada viram mensagem clara (agora testado); o log não tem mais aviso falso |
| Casos de borda | 6 | 8 | convite gasto, aceite repetido, dono que sai, id inexistente, outra campanha, Unicode, 2001 rolagens |
| Integrações | 5 | 7 | IA testada de ponta a ponta contra um falso; SMTP de verdade ainda sem teste |
| Cobertura de testes | 6 | 8 | API de 83% para 88% das linhas; o front ganhou uma medida (79% das linhas); nenhuma suíte de unidade (decisão anterior do projeto) |
| Qualidade enterprise | 6 | 7 | regras escritas no CLAUDE.md para as três causas sistêmicas; o CI passa a cobrir a IA |
