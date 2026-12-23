# Segurança: relatório final

Revisão de segurança de aplicação do Grimório, feita em 19/12/2026 sobre o `HEAD` `25044be` mais a árvore de trabalho
do dono, com as correções aplicadas direto no código (sem commit, por decisão do dono). O andamento está em
`PROGRESS.md`, cada correção em `CHANGELOG.md` e o que cabe a outros prompts em `../CROSS_FINDINGS.md`.

## Ações manuais urgentes

Não há segredo exposto (gitleaks no histórico inteiro e na árvore de trabalho, sem achado), nada a rotacionar e nenhuma
reescrita de histórico. A única ação obrigatória antes do deploy da api (S-19) **já foi feita em 22/12/2026**:

- ~~Criar a variável `CHAVE_CONFIG` no serviço `API` do Railway.~~ Criada pela CLI com 32 bytes aleatórios
  (`railway variable set CHAVE_CONFIG --stdin -s API --skip-deploys`, sem reiniciar a versão no ar; valor mascarado
  `IRxr****YwM=`). O `railway.ts` a declara com `preserve()` e o `railway config plan` diz que está tudo em dia. O valor
  pode ser visto no painel do Railway (serviço API › Variables); vale guardar uma cópia fora dele. Perder ou trocar a chave
  esvazia a chave da IA, a senha do SMTP e a chave da API de e-mail (grave-as de novo em Configurações › Sistema) e desloga
  todo mundo uma vez. Se a chave se perder, quem tem as duas etapas não entra mais com o código: no banco,
  `update usuario set totp_segredo = null, totp_passo = null where login = '…'` desliga as duas etapas da conta, que entra
  só com a senha e liga de novo.

Recomendado depois do deploy:

1. **Ligar as duas etapas** na conta de administração de produção (Configurações › Conta › *Ligar as duas etapas*).
2. **Conferir o IP do freio**: no log do Railway, os eventos `grimorio.auditoria` de login devem mostrar o IP de quem
   acessa, não o do proxy (o Caddy agora lê o `X-Real-IP` que o Railway grava).
3. **Ler o `railway config plan`** antes do `apply`, como sempre: esta rodada não mudou a infraestrutura, só o
   `Caddyfile` (que vai com o deploy do WEB).

## Resumo

O Grimório já tinha uma base boa para o tamanho do projeto: o corte entre mestre e jogador é feito no servidor e
testado, o CSRF está certo, a autorização da administração é lida do banco a cada pedido, não há SQL montado à mão nem
HTML de pessoa no front, e a CSP não aceita script de fora nem `eval`. Os dois problemas sérios estavam na mídia:
qualquer arquivo enviado como imagem era servido como página na origem do app (XSS armazenado, S-01), e a autorização
e a entrega liam o caminho de jeitos diferentes, o que deixava o jogador ver o mapa inteiro sem a névoa (S-02). Os dois
foram fechados, junto com o cookie de sessão sem `Secure` (S-03), o freio de login burlável pelo `X-Forwarded-For`
(S-04), a conta tomável a partir de uma sessão aberta (S-05, S-06), o custo sem teto da IA (S-07) e a falta de
registro de auditoria (S-13). A administração ganhou verificação em duas etapas (S-11).

Foram 17 itens tratados (16 correções e 1 falso positivo descartado) e 2 riscos aceitos pelo dono. As duas pendências da
primeira rodada (S-16 e S-19) foram feitas em 22/12/2026, a pedido do dono. Cada
correção tem teste de regressão que falha no código de antes e passa no de agora. O S-07 ficou sem teste aqui e o ganhou no prompt 3 (F-06).

## Modelo de ameaças (resumo)

O inventário completo (stack, ativos, atores, pontos de entrada e fronteiras) está na Fase 0 de `PROGRESS.md`.

| Ameaça | Quem | Alvo | Antes | Agora |
|---|---|---|---|---|
| Jogador vendo o que é do mestre | jogador curioso | guia, PDF privado, mapa sem névoa, rolagem fechada | corte no servidor, com o furo do mapa por `+` (S-02) | corte no servidor, caminho lido uma vez só |
| Script na origem do app | mestre malicioso ou pacote de fora | sessão de quem é da campanha | possível por `/midia` (S-01) | conteúdo conferido no envio e mídia em `sandbox` |
| Adivinhar senha | script | contas | freio por conta+IP burlável (S-04) | freio pelo IP real, por conta e por IP |
| Tomar conta de sessão aberta | quem pegou um aparelho | conta | troca o e-mail e redefine a senha (S-05) | e-mail pede a senha; senha nova derruba as outras sessões |
| Tomar a administração | quem tem a senha | o sistema inteiro | só senha | senha e código (S-11), quando ligado |
| Gasto e derrubada | conta qualquer | IA paga, memória da api | sem teto (S-07, S-09) | limite por conta e teto de tamanho |
| Configuração errada no deploy | o próprio dono | banco e arquivos | subia com H2 vazio (S-10) | o boot recusa |
| Dependência ou ação comprometida | terceiros | build e CI | ações por etiqueta, sem varredura (S-14) | ações por SHA, varredura no CI |

## Matriz de autorização

Está em `PROGRESS.md` (Fase 0), com onde cada regra é conferida. O que mudou nesta rodada: a imagem de um mapa deixou de
sair para o jogador por `/midia` em qualquer grafia do caminho, e `/api/admin/duas-etapas/**` entrou sob
`AdminAutorizacao` (só administração). A seção de regressão do teste de API cobre as duas.

## Correções por severidade

| ID | Sev. | Categoria | Achado | Teste |
|---|---|---|---|---|
| S-01 | P1 | A03 / CWE-434, CWE-79 | Mídia aceitava e servia qualquer conteúdo | API (11 conferências) |
| S-02 | P1 | A01 / CWE-863 | Autorização e entrega liam o caminho diferente | API (5) |
| S-03 | P1 | A02, A05 / CWE-614 | Cookie da sessão sem `Secure` | API (2) |
| S-04 | P2 | A07 / CWE-290, CWE-307 | IP do freio vinha do cliente | API (1) |
| S-05 | P2 | A07 / CWE-620 | Trocar e-mail sem senha | API (4) e tela (3) |
| S-06 | P2 | A07 / CWE-613 | Senha nova não derrubava sessões | API (5) |
| S-07 | P2 | A04 / CWE-770, LLM10 | IA sem limite | teste de API com uma IA falsa (acrescentado no prompt 3, F-06) |
| S-09 | P2 | A04 / CWE-400 | Imagem inteira na memória sem teto | API (1) |
| S-10 | P2 | A05 / CWE-1188 | Configuração incompleta subia calada | CI (2 boots) |
| S-11 | P2 | A07 / CWE-308 | Administração só com senha | API (13) e tela (6) |
| S-12 | P3 | A07 / CWE-208 | "Esqueci" mais lento quando a conta existe | API (1) |
| S-13 | P3 | A09 / CWE-778 | Sem auditoria nem id de pedido | API (1) e conferência do log |
| S-14 | P3 | A08 / CWE-829 | CI com ações móveis e sem varredura | o próprio job |
| S-15 | P3 | A05 / CWE-538 | `.env.*` fora do `.gitignore` | `git check-ignore` |
| S-08 | — | — | Suporte sem limite: **falso positivo**, já havia 8 por hora | conferência do controle que existe |

Por categoria: controle de acesso 1, injeção e upload 1, criptografia e cookies 1, autenticação e sessão 5, design
(abuso de recurso) 2, configuração 2, integridade do CI 1, registro 1.

## Resultado dos testes

Rodada final, 19/12/2026, nesta máquina (Windows, Edge), a api atrás do Caddy como em produção.

| Suíte | Antes (`25044be`) | Agora |
|---|---|---|
| Teste de API, H2, banco vazio | 544 conferências, **21 falhas**, todas na seção de regressão | **555, 0 falhas** |
| Teste de API, Postgres 17, banco vazio | — | **555, 0 falhas**, sem erro de DDL no log |
| Migração 004, Postgres | — | banco da versão anterior: só a 004 roda; segundo boot: nada roda |
| Migração 004, H2 | — | banco da versão anterior: só a 004 roda; segundo boot repete a 004 sem erro (armadilha 2 do CLAUDE.md: o processo foi morto à força) |
| Teste de tela (todas as áreas) | — | 667 conferências, 1 falha que **já existia** (X-03 em `../CROSS_FINDINGS.md`: passa no CI, falha igual no código de antes) |
| Teste de tela (Configurações, site, Sistema), depois dos ajustes | — | 0 falhas, 0 erros de página |
| Boot com configuração incompleta (S-10) | sobe nos dois casos | recusa nos dois |
| gitleaks (histórico e árvore) | 0 | 0 |
| osv-scanner (Maven e três lockfiles) | 0 | 0 |
| semgrep `p/default`, ERROR, no código | — | 0 |
| semgrep `p/default`, todas as severidades, arquivos novos inclusive | 7 (CI e Dockerfiles) | 10 WARNING, todas revisadas e sem risco: 8 `RegExp` montada com texto fixo do código ou do próprio usuário na própria tela, 1 *prototype pollution* em `core/paths.ts` (o caminho vem do código e o objeto é copiado, não mutado) e 1 em script de teste |

Nas capturas da tela em 390, 1366 e 2200 px, a seção *Verificação em duas etapas* segue o desenho das outras partes da
Conta, o campo do código do login aparece embaixo da senha com o foco nele, e tudo funciona só com o teclado (Enter envia,
Tab segue a ordem da página).

## Pendências

- ~~**S-07 sem teste automático.**~~ Resolvido no prompt 3 (F-06): `IA_ENDPOINT` aponta para uma IA falsa no teste de API.
- ~~**S-16, CSP incompleta.**~~ Feito em 22/12/2026, valendo direto, a pedido do dono (ver o CHANGELOG). O que segura a
  troca é o teste de tela, que reprova qualquer recusa da CSP, e a auditoria de 53 rotas, que roda com a mesma política.
- ~~**S-19, segredos de integração em texto puro no banco.**~~ Feito em 22/12/2026, a pedido do dono: AES-GCM com a
  `CHAVE_CONFIG`, mais a chave do "lembrar de mim" e o segredo das duas etapas (`usuario.totp_segredo`). A variável já
  foi criada no Railway (ver o topo).

- ~~**S-17, containers como root.**~~ Feito em 23/12/2026, a pedido do dono: o WEB roda como `grimorio` (uid 10001);
  a API começa como root só para passar o volume ao mesmo usuário e troca o processo pela JVM sem capabilities. O semgrep
  olha o `web/Dockerfile`; o da API fica fora (a regra acusa o começo como root, que é de propósito) e um passo do CI
  confere o processo de verdade.
- ~~**S-18, política de senha.**~~ Feito em 23/12/2026, a pedido do dono: 8 caracteres ou mais, sem regra de composição,
  recusando senha comum (lista no jar), igual ao login ou acima de 72 bytes.

## Riscos aceitos pelo dono

Nenhum desde 23/12/2026 (S-17 e S-18 foram feitos).

## Controles adicionados ao CI

- `varredura` (job novo): gitleaks no histórico inteiro (falha com qualquer segredo), osv-scanner no Maven e nos três
  lockfiles (falha com nota 7 ou mais) e semgrep `p/default` no código (falha com severidade ERROR). As três imagens
  fixadas por digest.
- Todas as `actions/*` fixadas por SHA (com a etiqueta em comentário).
- No job `api`, o passo `Configuracao incompleta nao sobe` (S-10).
- O teste de API ganhou a seção `seguranca (regressao)`, que roda nos três bancos e cofres do CI.

## Roteiro sugerido

1. Curto prazo: ligar as duas etapas em produção; acompanhar uma semana de log de auditoria.
2. ~~CSP completa (S-16).~~ Feito em 22/12/2026.
3. ~~Segredos de integração cifrados no banco (S-19).~~ Feito em 22/12/2026, com o segredo das duas etapas.
4. ~~Endereço da IA configurável e teste do freio da IA (S-07, X-02).~~ Feito no prompt 3 (F-06).
5. ~~Política de senha pelo NIST (S-18).~~ Feito em 23/12/2026.
6. Alerta no Railway para `login-freado` e `sessao-encerrada` em sequência.

## Notas (0 a 10, antes e depois)

Notas críticas: 10 é "nada razoável a acrescentar para este porte de sistema", não "perfeito".

| Área | Antes | Depois | Por quê |
|---|---|---|---|
| Autenticação | 5 | 8 | freio pelo IP real, duas etapas para a administração e senha pelo NIST (8+, sem composição, sem senha comum); as duas etapas são opcionais e a lista de senhas é local, não a de vazamentos |
| Sessão | 5 | 8 | cookie com `Secure`, sessões derrubadas na troca de senha; a sessão de 30 dias continua longa |
| Controle de acesso | 7 | 9 | o furo do mapa fechou e o caminho é lido uma vez só; a matriz já era bem testada |
| Entrada e upload | 3 | 8 | conteúdo conferido por formato, teto de imagem, pacote filtrado |
| XSS e injeção | 6 | 9 | mídia em `sandbox`; a CSP prende tudo ao próprio site (o estilo inline continua aceito: as páginas de erro e o login o usam) |
| Segredos e configuração | 5 | 8 | boot recusa configuração incompleta, há `.env.example` e os segredos de integração e das duas etapas ficam cifrados; a chave depende de quem guarda a variável |
| Abuso e disponibilidade | 4 | 7 | IA e imagem com teto; o freio é na memória e zera a cada deploy |
| Registro e monitoramento | 1 | 6 | auditoria e id de pedido; sem alerta nem retenção definida |
| Cadeia de suprimentos e CI | 4 | 8 | SHAs fixos, três varreduras bloqueantes |
| Infraestrutura | 6 | 8 | rede privada para a api, HSTS e cabeçalhos certos; os dois containers rodam fora do root (a api começa como root só para acertar o volume) |
