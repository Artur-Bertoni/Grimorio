# Funcionalidades: registro das correções

Cada correção tem um teste que falha no código de antes e passa no de agora. "Teste de API" é
`scripts/api-test/test.mjs`, rodado pelo Caddy contra o jar, como em produção; "teste de tela" é `scripts/ui-test/test.mjs`.
Por decisão do dono, nada foi commitado: o campo **Commit** fica "—" até ele commitar.

Severidade: P0 crítico, P1 alto, P2 médio, P3 baixo.

---

## F-01 · A lista de quem está na mesa punha os jogadores antes do mestre

- **Funcionalidade:** Configurações › Mesa e convites (lista de membros) e Configurações › Sistema › Contas
- **Rota:** `GET /api/campanhas/{id}/membros`; `GET /api/admin/usuarios`
- **Arquivos:** `api/.../service/CampanhaService.java` (`membrosDe`), `api/.../service/UsuarioService.java` (`todos`)
- **Categoria:** lista e ordenação
- **Como reproduzir:** numa campanha com mestre e dois jogadores, abrir a lista de membros.
- **Esperado:** o mestre primeiro (é a ordem do enum `Papel { MESTRE, JOGADOR }`), depois por ordem de entrada.
- **Obtido:** `[ana JOGADOR, beto JOGADOR, mestre MESTRE]`.
- **Causa raiz:** `findByCampanhaIdOrderByPapelAscIdAsc` ordena no banco, onde o papel é texto (`varchar`): `'JOGADOR'` vem
  antes de `'MESTRE'`. A intenção do código (a ordem do enum) só valeria com a coluna guardando o ordinal. A lista de
  contas da administração (`findAllByOrderByPapelAscNomeAsc`) tinha o mesmo defeito.
- **Impacto:** o mestre aparece no fim da lista da mesa; na administração, as contas saem fora da ordem pensada.
- **Severidade:** P2
- **Correção:** ordenar em Java pela ordem do enum e depois pelo id; a lista de contas, pelo papel e pelo nome com o
  `Collator` do português (o nome vazio usa o login), para "Álvaro" não ir para depois de "Zé".
  Nenhuma migração: o banco não muda.
- **Teste:** teste de API, "jogador ve quem esta na mesa, com o mestre primeiro" (seção
  `mesa: membros, papeis, convites e a lista de campanhas`).
- **Como verifiquei:** antes, falha com a lista acima; depois, passa (586 conferências, 0 falhas).
- **Commit:** —

## F-02 · Texto cortado no limite podia partir um emoji ao meio

- **Funcionalidade:** cartão da campanha (sessão da vez), mural, suporte, nome de ficha, nome de mídia, modelos, rótulo de
  rolagem, momentos, textos do mapa, IA, pacote, log de auditoria; no app, o trecho da busca, os campos da ficha, a ficha
  importada e o rótulo do arrastar
- **Rota:** `GET /api/campanhas` (campo `sessao`), `POST /api/c/{cid}/mural` e as outras que gravam texto com limite
- **Arquivos:**
  - novo `api/.../service/CorteDeTexto.java`;
  - `UltimaSessao`, `MidiaService`, `ModeloService`, `SuporteService`, `RolagemService`, `IaService`, `IndexadorPdf`,
    `PacoteService`, `MapaRegras`, `Auditoria`, `MomentoController`, `ConteudoController`, `FichaController`;
  - no app, `web/app/src/core/text.ts` (`corta`, `fatia`, `primeiraLetra`), `core/search.ts`, `core/sheets.ts`,
    `core/sheet-import.ts`, `core/map-geometry.ts` e `components/sortable.tsx`.
- **Categoria:** validação e casos de borda (Unicode)
- **Como reproduzir:** dar a uma sessão encerrada um título de 118 letras seguidas de um emoji (🐉) e abrir a lista de
  campanhas.
- **Esperado:** o título cortado em até 120 caracteres, com reticências, sem caractere quebrado.
- **Obtido:** o fim do título era `A A \uD83D …`: a primeira metade do par do emoji, sozinha, seguida das reticências.
- **Causa raiz:** os cortes usavam `substring(0, n)` (Java) e `slice(0, n)` (TS), que contam unidades UTF-16. Quando o
  limite cai entre as duas metades de um emoji, sobra meia letra, que vira "�" na tela, `?` no banco ou JSON inválido
  em alguns leitores. As iniciais do token e o avatar (`charAt(0)`) também pegavam meia letra de um nome que começa com
  emoji.
- **Impacto:** caractere quebrado no cartão, no mural, na busca e nas fichas; no pior caso, texto gravado com `?`.
- **Severidade:** P3
- **Correção:** dois ajudantes, um no servidor (`CorteDeTexto.corta` e `comReticencias`) e um no app (`corta`, `fatia`,
  `primeiraLetra`). Quando o corte cairia no meio de um par, eles recuam uma unidade. Os 16 cortes do servidor e os do
  app que recebem texto de pessoa passaram a usar esses ajudantes. Os cortes de lista (`slice` em array) e de sigla
  (só ASCII) ficaram como estavam.
- **Teste:** teste de API, "o titulo cortado nao parte um emoji ao meio" e "post longo e cortado sem partir um emoji".
- **Como verifiquei:**
  - antes, o primeiro teste falha com `["41","41","d83d","2026"]`; depois, os dois passam;
  - no app, `tsc -b` e o teste de tela inteiro.
- **Commit:** —

## F-03 · As rolagens de uma campanha sumiam quando as outras rolavam muito

- **Funcionalidade:** painel de Rolagens (Dados) da sessão
- **Rota:** `POST /api/c/{cid}/rolagens`, `GET /api/c/{cid}/rolagens`
- **Arquivos:** `api/.../service/RolagemService.java` (`rolar`), `api/.../repo/RolagemRepo.java` (`idsDaCampanha`)
- **Categoria:** integridade de dados
- **Como reproduzir:**
  1. Rolar duas vezes na campanha A.
  2. Rolar 2001 vezes na campanha B.
  3. Rolar uma vez na A e abrir as rolagens da A.
- **Esperado:** as três rolagens da A (o limite é guardar as 2000 mais novas de cada campanha).
- **Obtido:** só a última (`["nova"]`): as duas antigas foram apagadas.
- **Causa raiz:** `apagarAntigas(cid, r.getId() - 2000)` usava o id da rolagem, que é global (uma sequência para todas as
  campanhas), como se fosse a contagem da campanha. Com o servidor movimentado, cada rolagem de uma mesa quieta apagava
  todo o histórico dela, menos a última.
- **Impacto:** perda de histórico visível na mesa (o painel mostra as 60 mais novas) e de pedidos de teste em aberto,
  que a resposta do jogador deixava de ligar ao pedido. Cresce com o número de campanhas no servidor.
- **Severidade:** P2
- **Correção:** acha o id da 2001ª rolagem mais nova da própria campanha (`order by id desc`, posição 2000, pelo índice
  `ix_rolagem_campanha (campanha_id, id)`) e apaga dali para trás. O limite continua o mesmo, agora por campanha. Sem
  migração.
- **Teste:** teste de API, "rolar muito em outra campanha nao apaga o historico desta" e "a campanha que rolou muito
  continua mostrando as ultimas".
- **Como verifiquei:**
  - antes, o primeiro teste falha com `["nova"]` (588 conferências, 1 falha);
  - depois, passa (588, 0);
  - as 2001 rolagens levam cerca de 6,4 s pelo Caddy, então o corte a cada rolagem não pesa.
- **Commit:** —

## F-04 · Pedido de navegador numa rota da api deixava um aviso no log

- **Funcionalidade:** respostas de erro da api
- **Rota:** qualquer rota de `/api` pedida com `Accept: text/html` (exemplo: abrir `/api/ping` na barra do navegador)
- **Arquivos:** `api/.../web/TratadorDeErros.java` (`respostaDoSpring`)
- **Categoria:** tratamento de erros
- **Como reproduzir:** `curl -H "Accept: text/html" …/api/ping`.
- **Esperado:** 406 com `{"erro": …}` em JSON, sem ruído no log.
- **Obtido:** a resposta saía certa, mas pelo caminho de reserva. O log ganhava um
  `WARN Failure in @ExceptionHandler TratadorDeErros#pedidoMalFeito` com a pilha inteira, seguido de
  `HttpMediaTypeNotAcceptableException`.
- **Causa raiz:** o tratador devolvia um `Map` sem tipo de conteúdo. O Spring então negociava o formato com o `Accept`
  do pedido, que não aceita JSON, e o próprio tratador falhava.
- **Impacto:** log poluído, o que esconde aviso de verdade; nenhum efeito para quem usa.
- **Severidade:** P3
- **Correção:** a resposta do tratador declara `application/json`. O corpo e o código continuam os mesmos.
- **Teste:** o teste de API já conferia o 406 em JSON ("pedido de navegador numa rota da api recebe o erro em JSON") e
  continua passando. O defeito só aparecia no log, que o roteiro não lê.
- **Como verifiquei:** no log do jar depois do roteiro inteiro, as ocorrências de `Failure in @ExceptionHandler` foram
  de uma para zero, e não sobrou nenhum WARN fora dos esperados (os do roteiro: imagem de pacote recusada, e-mail que
  não sai, `URL_PUBLICA` ausente).
- **Commit:** —

## F-05 · Teste "Levar todos até aqui" falhava na máquina e passava no CI

- **Funcionalidade:** Mapa › Mais ações › Levar todos até aqui
- **Rota:** `POST /api/c/{cid}/mapas/{id}/leva`
- **Arquivos:** `scripts/ui-test/areas/map.mjs`
- **Categoria:** teste instável
- **Como reproduzir:** `AREAS=map node test.mjs` no Edge do Windows.
- **Esperado:** o pedido sai dentro de 4 s depois do clique.
- **Obtido:** o pedido saía aos 4,1 s. O clique em *Mais* levava 3,9 s porque o Playwright esperava o botão ficar livre.
- **Causa raiz:** o aviso "8 removidos · Desfazer" do passo anterior (7 s na tela) fica, na pilha do canto de cima à
  direita, exatamente sobre o botão *Mais* da barra do mapa. O app funcionava: o pedido saía e o aviso "Os jogadores
  foram levados até aqui" aparecia. No CI o aviso já tinha sumido. O X-03 supunha que o motor do mapa tinha sumido, e
  não era isso.
- **Impacto:** nenhum no app. Para quem usa, o aviso cobre o *Mais* do mapa enquanto está na tela. A posição da pilha
  é decisão do dono (18/12/2026), então ficou registrada para ele (X-04) e não foi mudada.
- **Severidade:** P3
- **Correção:** o passo fecha os avisos abertos (o ✕ de cada um) antes de abrir o menu, como faria uma pessoa.
- **Teste:** o próprio passo.
- **Como verifiquei:** `AREAS=map` com 0 falhas e 0 erros de página, e depois o teste de tela inteiro.
- **Commit:** —

## F-06 · A IA não tinha teste

- **Funcionalidade:** perguntar à IA (botão da IA na busca) e Fichas › Importar de PDF
- **Rota:** `POST /api/c/{cid}/ia`, `POST /api/c/{cid}/fichas/importar`
- **Arquivos:** `api/.../config/AppProps.java` (`iaEndpoint`), `api/src/main/resources/application.yml`
  (`IA_ENDPOINT`), `api/.../service/IaService.java`, `scripts/api-test/test.mjs`, `.github/workflows/tests.yml`,
  `config/.env.example`
- **Categoria:** integrações e cobertura de testes
- **Como reproduzir:** procurar um teste que chame `/ia`: não havia nenhum. `IaService` estava com 11% de linhas
  cobertas.
- **Esperado:** a integração exercida contra um falso, como o e-mail e o S3 já eram.
- **Obtido:** o endereço `https://api.anthropic.com/v1/messages` estava fixo no código, então testar exigiria chamar a
  Anthropic de verdade.
- **Causa raiz:** faltava a mesma porta de teste que o e-mail já tem (`grimorio.email-api-base`).
- **Impacto:** a regra de jogador, os trechos dos livros, o freio de 60 perguntas por hora, as mensagens de erro e a
  leitura da ficha podiam quebrar sem ninguém ver.
- **Severidade:** P2
- **Correção:**
  - O endereço vem de `grimorio.ia-endpoint` (variável `IA_ENDPOINT`), com o da Anthropic como padrão. Só a variável de
    ambiente o muda, nunca a tela, para não abrir caminho a SSRF.
  - O teste de API ganhou a seção "IA (com um servidor falso no lugar da Anthropic)", com 25 conferências:
    - sem chave;
    - a chave não volta ao navegador;
    - a instrução de jogador e a de mestre;
    - os trechos;
    - o esforço e o modelo reserva;
    - pergunta vazia ou longa;
    - recusa, erro 500 e resposta cortada;
    - a ficha, a ficha sem JSON, a ficha sem nada, o base64 ruim e o máximo de 4 páginas;
    - o freio na 61ª pergunta, com `Retry-After`, sem frear outra conta.
  - O CI sobe o jar com `IA_ENDPOINT` e roda o teste com `IA_FALSA`. Sem a variável, a seção é pulada.
- **Teste:** a seção acima. Ela também cobre o S-07 do prompt de segurança (limite da IA), que estava sem teste
  automático.
- **Como verifiquei:** 631 conferências, 0 falhas. `IaService` foi de 11% para a cobertura do relatório.
- **Commit:** —

## F-07 · Rotas sem nenhum teste

- **Funcionalidade:**
  - membros e convites;
  - mural (apagar);
  - versão da mesa;
  - aviso ao vivo (SSE);
  - Biblioteca › reler e renomear livro.
- **Rotas:**
  - membros e convites: `/api/campanhas/{id}/membros*` e `/convites*`, `/api/convites/{token}`, `PUT /api/campanhas/{id}`;
  - mural: `DELETE /api/c/{cid}/mural/{id}`;
  - mesa e aviso ao vivo: `GET /api/c/{cid}/mesa/versao` e `/eventos`;
  - livro: `PUT /api/c/{cid}/midia/{id}` e `POST /api/c/{cid}/midia/{id}/reindexar`.
- **Arquivos:** `scripts/api-test/test.mjs`
- **Categoria:** cobertura de testes
- **O que entrou:** 62 conferências novas no teste de API, além das das seções acima:
  - convite com usos, rótulo sem espaços, aceitar de novo sem gastar uso, convite gasto ou inexistente;
  - lista e ordem dos membros, trocar papel, dono protegido, remover, sair, o dono que não sai;
  - apagar convite, inclusive de outra campanha;
  - editar a campanha (espaços, capa inválida, nome em branco, quem não é mestre);
  - os campos da lista de campanhas;
  - mural: autor e data, post vazio, quem pode apagar, 404, anônimo;
  - a versão da mesa subindo;
  - o SSE com `text/event-stream` e `no-store`, e o anônimo recusado;
  - reler o livro, renomear com espaços ou em branco, id que não existe sem 500.
- **Resultado:** acharam o F-01 e o F-02. O resto passou de primeira.
- **Commit:** —

## P-01 · Histórico do mapa sem limite

- **Arquivos:** `api/.../service/map/MapaBase.java`, `api/.../repo/MapaHistoricoRepo.java`, `scripts/api-test/test.mjs`
- **Categoria:** desempenho e dados
- **Problema:** cada movimento, desenho ou mudança no mapa grava uma linha em `mapa_historico`, e nada apagava. Numa
  campanha longa a tabela só crescia.
- **O que mudou:** o histórico guarda os 500 registros mais novos de cada mapa (decisão do dono). A poda roda a cada 50
  mudanças do mapa, conta dentro do mapa e corta por ação inteira (registros da mesma ação ficam ou saem juntos). O
  Desfazer usa os 20 últimos de cada pessoa e não muda.
- **Teste:** seção `mapa: historico podado` do teste de API: o jogador move uma vez, o mestre faz 560 movimentos, e o
  movimento do jogador sai do histórico enquanto os 200 mais novos continuam (falha antes: o registro do jogador ficava).
- **Commit:** —

## P-02 · SMTP e "liberar volume" sem teste

- **Arquivos:** `scripts/api-test/test.mjs`, `.github/workflows/tests.yml`
- **Categoria:** cobertura de testes
- **O que entrou:** com `SMTP_FALSO=porta`, o teste de API sobe um servidor SMTP mínimo (com `AUTH PLAIN`) e confere que o
  e-mail de teste do suporte chega ao destino, que o SMTP recebe o usuário e a senha gravados (a senha fica cifrada no
  banco desde o S-19, então isso prova a volta da cifra) e que "Esqueci a senha" manda o link `/login?redefinir=` ao
  e-mail da conta. Com `MIDIA_LOCAL=pasta` (a pasta de mídia da api), ele põe uma imagem direto no volume, confere que
  "Procurar arquivos novos" a cataloga, que "Liberar o volume" apaga o original e que a imagem continua saindo, agora do
  cofre. O CI passa as duas variáveis, e o job de Postgres confere também a senha do SMTP cifrada no banco.
- **Resultado:** tudo passou. O primeiro rascunho esperava `\0usuario\0senha` no `AUTH PLAIN`; o Jakarta Mail manda o
  usuário também como identidade de autorização, e o teste passou a conferir só usuário e senha.
- **Commit:** —
