# Segurança: registro das correções

Cada correção tem um teste de regressão que falha no código de antes (o `HEAD` de 19/12/2026, `25044be`, num worktree à
parte, com o mesmo roteiro) e passa no de agora. "Teste de API" é `scripts/api-test/test.mjs`, seção
`=== seguranca (regressao) ===`, rodado pelo Caddy como em produção. Por decisão do dono, nada foi commitado: o campo
**Commit** fica "—" até ele commitar.

Severidade: P0 crítico, P1 alto, P2 médio, P3 baixo.

---

## S-01 · Envio de mídia aceitava qualquer conteúdo (XSS armazenado)

- **Categoria:** OWASP A03 Injeção / A04 Design inseguro · CWE-434 (upload sem restrição), CWE-79 (XSS)
- **Onde:** `service/media/MidiaService.java` (`salvarImagem`, `gravaImagem`, `salvarAudio`, `salvarPdf`),
  `service/PacoteService.java` (importação de imagens), `web/MidiaArquivoController.java`; novo `service/media/TipoDeArquivo.java`
- **Descrição:** imagem e áudio aceitavam qualquer extensão e conteúdo (`.html`, `.js`, SVG com script), e `/midia`
  servia com o tipo deduzido da extensão, na mesma origem do app.
- **Impacto:** um mestre (ou um pacote importado) gravava uma página com script; quem da campanha a abrisse rodava código
  na origem do Grimório, com a sessão dele (ler o guia, trocar e-mail, apagar coisa).
- **Severidade:** P1
- **Correção:** lista fechada de extensões por pasta e conferência dos primeiros bytes de cada formato (PNG, JPEG, GIF,
  WebP, AVIF, SVG; MP3, M4A, OGG, WAV; `%PDF-`). O pacote pula a imagem que não passa (antes de entrar na transação) e
  importa o resto. Toda resposta de `/midia` sai com `Content-Security-Policy: default-src 'none'; … sandbox`, o tipo vem
  de uma tabela por pasta e extensão (o que não está nela sai como download) e continua o `nosniff`.
- **Teste de regressão:** teste de API, `S-01: …` (11 conferências: `.html`, `.js`, `.png` falso, áudio `.html`, `.mp3`
  falso, `.pdf` falso, CSP em `sandbox` no SVG, `nosniff`, pacote hostil com página, imagem falsa e nome oculto).
- **Como verifiquei:** antes, 9 das 11 falham (o envio devolvia 200 e a página era servida); depois, todas passam.
- **Commit:** —
- **Ação manual:** nenhuma. Mídia antiga já gravada não foi reexaminada: a CSP em `sandbox` neutraliza o que existir.

## S-02 · Autorização e entrega da mídia liam o caminho de jeitos diferentes

- **Categoria:** OWASP A01 Controle de acesso · CWE-863, CWE-178/CWE-22 (normalização)
- **Onde:** `security/MidiaAutorizacao.java`, `web/MidiaArquivoController.java`; novo `service/media/CaminhoDeMidia.java`
- **Descrição:** a autorização decodificava `+` como espaço e o controller não (ou o contrário), e o PDF era conferido
  pela sigla, não pelo arquivo pedido.
- **Impacto:** o jogador baixava a imagem inteira de um mapa (que só deve chegar recortada pela névoa) trocando o espaço do
  nome por `+`, e podia pedir um caminho diferente do conferido.
- **Severidade:** P1
- **Correção:** um só leitor de caminho (`CaminhoDeMidia.de`, `UriUtils.decode`, sem `+`→espaço), usado pelos dois lados;
  recusa segmento vazio, oculto (`.mini`), barra invertida e NUL; imagem de mapa negada ao jogador por `existsByCampanhaIdAndImagem`;
  PDF conferido pelo caminho exato e por `publico`; o controller só serve o caminho já conferido, da mesma campanha.
- **Teste de regressão:** teste de API, `S-02: …` (imagem com espaço vira mapa; `%20`, `+`, `.mini` e PDF em subpasta).
- **Como verifiquei:** antes, `+` devolvia 200 com a imagem do mapa; depois, 403/404 em todos.
- **Commit:** —
- **Ação manual:** nenhuma.

## S-03 · Cookie da sessão sem `Secure` atrás do HTTPS

- **Categoria:** OWASP A02 Falhas criptográficas / A05 Configuração · CWE-614
- **Onde:** novo `config/ProtocoloDoProxy.java`
- **Descrição:** o Spring sabia do HTTPS pelo `X-Forwarded-Proto`, mas o Tomcat (que monta o cookie `GRIMORIO`) não;
  o `XSRF-TOKEN` e o `GRIMORIO_LEMBRAR` saíam com `Secure`, a sessão não.
- **Impacto:** o id da sessão podia viajar em HTTP claro se alguém fosse levado a um endereço `http://` do domínio.
- **Severidade:** P1
- **Correção:** `RemoteIpValve` do Tomcat lendo só o `X-Forwarded-Proto` (IP e lista de proxies por cabeçalhos que
  ninguém manda, para não mexer no IP que o Spring já resolve).
- **Teste de regressão:** teste de API, `S-03: …` (sem o cabeçalho, sem `Secure`; com `X-Forwarded-Proto: https`, com).
- **Como verifiquei:** antes, `GRIMORIO=…; Path=/; HttpOnly; SameSite=Lax`; depois, com `Secure`.
- **Commit:** —
- **Ação manual:** nenhuma.

## S-04 · O IP do freio vinha de um cabeçalho que o cliente escolhe

- **Categoria:** OWASP A04 Design inseguro / A07 Falhas de autenticação · CWE-290, CWE-307
- **Onde:** `web/config/Caddyfile`
- **Descrição:** o Caddy confiava em qualquer `X-Forwarded-For` e o repassava; o freio de login por IP, o de cadastro e a
  contagem de visitas usavam o primeiro valor.
- **Impacto:** trocando o cabeçalho a cada tentativa, um script fugia do freio por conta+IP (5) e do de cadastro por IP.
- **Severidade:** P2
- **Correção:** o IP passa a ser o `X-Real-IP` que o proxy do Railway grava (`client_ip_headers X-Real-IP`, documentado
  em docs.railway.com, *Public networking › Specs and limits*), e o Caddy reescreve o `X-Forwarded-For` para a api com ele.
  Decisão do dono (19/12/2026).
- **Teste de regressão:** teste de API, `S-04: …` (6 senhas erradas com `X-Forwarded-For` diferentes: a sexta dá 429).
- **Como verifiquei:** antes, `[401,401,401,401,401,401]`; depois, a sexta é 429.
- **Commit:** —
- **Ação manual:** depois do deploy, conferir no log de auditoria (`login-falhou`/`login-freado`) ou no painel que o IP
  visto é o de quem acessa, não o do proxy. Se o Railway parar de mandar `X-Real-IP`, o Caddy cai para o IP da conexão (o do
  proxy) e o freio por IP vira um freio geral: as contagens por conta continuam.

## S-05 · Trocar o e-mail não pedia a senha

- **Categoria:** OWASP A07 Falhas de autenticação · CWE-620
- **Onde:** `web/SessaoController.java` (`/perfil`), `web/app/src/screens/settings/Account.tsx`
- **Descrição:** com uma sessão aberta (computador emprestado, cookie roubado), trocava-se o e-mail de recuperação e
  depois a senha pelo "esqueci".
- **Impacto:** tomada de conta a partir de uma sessão momentânea.
- **Severidade:** P2
- **Correção:** mudar o e-mail (sem contar caixa) exige `senhaAtual`; sem ela, 403 `senha-atual`. A tela mostra o campo
  *Senha atual* assim que o e-mail digitado muda. Decisão do dono (19/12/2026).
- **Teste de regressão:** teste de API, `S-05: …` (sem senha, com senha errada, com a certa, mesma caixa), e teste de tela
  (`trocar o e-mail pede a senha atual`, `senha errada nao troca o e-mail`).
- **Como verifiquei:** antes, 200 sem senha; depois, 403.
- **Commit:** —
- **Ação manual:** nenhuma.

## S-06 · Trocar a senha não derrubava as outras sessões

- **Categoria:** OWASP A07 · CWE-613 (expiração de sessão insuficiente)
- **Onde:** `security/ContaDoPedido.java`, `security/SecurityConfig.java`, `web/SessaoController.java`
- **Descrição:** a sessão do Tomcat dura 30 dias e continuava valendo depois de trocar ou redefinir a senha (o cookie de
  lembrar já caía, a sessão não).
- **Impacto:** quem trocava a senha porque desconfiava de alguém continuava com esse alguém dentro.
- **Severidade:** P2
- **Correção:** a sessão guarda uma digital do hash da senha (16 bytes do SHA-256); se a do banco muda, o pedido seguinte
  responde 401 `sessao-encerrada` e a sessão é invalidada. Quem trocou recebe a digital nova. Vale para a troca pela
  Administração e pelo "esqueci". Decisão do dono (19/12/2026).
- **Teste de regressão:** teste de API, `S-06: …` (duas sessões; a que troca continua, a outra cai; troca pela
  Administração também derruba).
- **Como verifiquei:** antes, a outra sessão seguia com 200; depois, 401 `sessao-encerrada`.
- **Commit:** —
- **Ação manual:** nenhuma. No deploy, sessões já abertas ganham a digital no primeiro pedido (ninguém é deslogado).

## S-07 · IA sem limite de uso nem de tamanho

- **Categoria:** OWASP A04 · CWE-770 (alocação sem limite), OWASP LLM10 (consumo sem limite)
- **Onde:** `web/IaController.java`, `web/FichaController.java`, `service/IaService.java`
- **Descrição:** qualquer membro de campanha podia mandar perguntas sem fim e de qualquer tamanho para a API paga.
- **Impacto:** custo na conta da Anthropic do dono.
- **Severidade:** P2
- **Correção:** 60 perguntas e 20 importações de ficha por conta por hora (`Freio.recusaSeExcedeu`, 429 com
  `Retry-After`), pergunta com até 4000 caracteres.
- **Teste de regressão:** no fim deste prompt, **não automatizado**: testar exigiria chamar a API real da Anthropic.
  **Fechado no prompt 3 (F-06):** o endereço da IA passou a vir de `IA_ENDPOINT` (só variável de ambiente), e o teste
  de API ganhou a seção "IA (com um servidor falso no lugar da Anthropic)": a 61ª pergunta da hora é freada, com
  `Retry-After`; a pergunta de mais de 4000 caracteres é recusada; o máximo de 4 páginas vai para a IA.
- **Como verifiquei:** neste prompt, leitura do código e compilação; no prompt 3, a seção acima passa (648 conferências, 0 falhas).
- **Commit:** —
- **Ação manual:** nenhuma.

## S-08 · (descartado) Suporte sem limite

- **Situação:** falso positivo da Fase 1. `SuporteService` já limitava a 8 mensagens por conta por hora, contando no
  banco. O freio extra que cheguei a adicionar foi desfeito. O teste de API ganhou a conferência
  `o suporte recusa a partir da 9a mensagem na hora`, que passa antes e depois (documenta o controle que existe).

## S-09 · Imagem lida inteira na memória sem teto próprio

- **Categoria:** OWASP A04 · CWE-400, CWE-770
- **Onde:** `service/media/MidiaService.java`, `service/media/TipoDeArquivo.java` (`MAX_IMAGEM`)
- **Descrição:** a imagem era lida com `readAllBytes` até o limite geral do envio (2 GB), com a JVM em 512 MB.
- **Impacto:** um mestre derrubava a api com uma "imagem" grande.
- **Severidade:** P2
- **Correção:** imagem tem teto de 80 MB, conferido antes de ler.
- **Teste de regressão:** teste de API, `S-09: …` (81 MB com cabeçalho de PNG).
- **Como verifiquei:** antes, 200 (o arquivo era aceito como imagem); depois, 400.
- **Commit:** —
- **Ação manual:** nenhuma.

## S-10 · Configuração incompleta passava calada

- **Categoria:** OWASP A05 Configuração · CWE-1188 (padrão inseguro)
- **Onde:** `config/BancoConfig.java`, `config/CofreConfig.java`
- **Descrição:** no Railway, sem `DATABASE_URL` a api subia com um H2 vazio (a primeira conta criada vira a administração);
  com as variáveis `S3_*` pela metade, ela usava a pasta e os arquivos sumiam no deploy.
- **Impacto:** tomada da administração por quem chegasse primeiro; perda de arquivos.
- **Severidade:** P2
- **Correção:** com `RAILWAY_ENVIRONMENT` e sem banco, o boot para; com 1 a 3 das 4 `S3_*`, também.
- **Teste de regressão:** CI, passo `Configuracao incompleta nao sobe` (o jar tem de sair com `IllegalStateException` nos
  dois casos).
- **Como verifiquei:** o jar antigo subiu nos dois casos (saída 124 do `timeout`, `Started GrimorioApplication`); o novo
  sai com 1 e a mensagem.
- **Commit:** —
- **Ação manual:** nenhuma (as variáveis de produção estão completas).

## S-11 · Duas etapas para a administração

- **Categoria:** OWASP A07 · CWE-308 (autenticação de um fator)
- **Onde:** novos `service/DuasEtapasService.java`, `web/DuasEtapasController.java`, `security/LoginComDuasEtapas.java`,
  `screens/settings/TwoFactor.tsx`; `security/SecurityConfig.java`, `model/Usuario.java`, `repo/UsuarioRepo.java`,
  `js/site-login.js`, `pages/login.html`; migração `004-admin-two-factor.sql`; dependência `com.google.zxing:core` 3.5.3
- **Descrição:** a conta que controla tudo (chave da IA, SMTP, contas, campanhas) entrava só com a senha.
- **Impacto:** senha vazada = sistema inteiro.
- **Severidade:** P2
- **Correção:** TOTP (RFC 6238, 6 dígitos, 30 s, ±1 passo), opcional, só para quem administra: Configurações › Conta ›
  *Ligar as duas etapas* mostra o QR (gerado no servidor) e a chave, e liga com um código; desligar pede senha e código.
  No login, a senha certa sem código responde 401 `duas-etapas` e a tela mostra o campo; código errado conta no freio de
  login. O mesmo código não vale duas vezes (`totp_passo`, atualizado por um `update … where totp_passo < :passo`).
  O provedor de login é um só (o padrão do Spring não é registrado ao lado, para não haver caminho sem o código).
  Decisão do dono (19/12/2026: "Fazer agora").
- **Teste de regressão:** teste de API, `S-11: …` (13 conferências, com o código calculado no teste) e teste de tela
  (ligar, código errado, desligar; o login pede o código e o código errado avisa no campo).
- **Como verifiquei:** antes, `/api/admin/duas-etapas/iniciar` não existe (404); depois, tudo passa. Migração testada no
  Postgres e no H2: banco vazio, banco da versão anterior e segundo boot.
- **Commit:** —
- **Ação manual (recomendada):** ligar as duas etapas na conta de administração de produção depois do deploy.

## S-12 · "Esqueci a senha" demorava mais quando a conta existia

- **Categoria:** OWASP A07 · CWE-208 (discrepância de tempo), CWE-204
- **Onde:** `web/PublicoController.java`
- **Descrição:** o e-mail saía dentro do pedido; com SMTP configurado, a conta que existe respondia segundos depois.
- **Impacto:** descobrir quais logins existem, apesar da resposta igual.
- **Severidade:** P3
- **Correção:** o token e o e-mail são feitos numa thread virtual; a resposta sai na hora nos dois casos.
- **Teste de regressão:** teste de API, `S-12: …` (SMTP apontado para `192.0.2.1`, endereço reservado que não responde:
  nada sai da máquina para terceiros).
- **Como verifiquei:** ver o resultado da rodada final no relatório.
- **Commit:** —
- **Ação manual:** nenhuma.

## S-13 · Sem registro de eventos de segurança nem id de pedido

- **Categoria:** OWASP A09 Falhas de registro e monitoramento · CWE-778
- **Onde:** novos `security/Auditoria.java`, `security/AuditoriaAdmin.java`, `security/IdDoPedido.java`;
  `SecurityConfig`, `ContaDoPedido`, `FreioDeLogin`, `Freio`, `TratadorDeErros`, `SessaoController`, `PublicoController`,
  `application.yml`, `Caddyfile`
- **Descrição:** login errado, freio, acesso negado e mudanças da administração não deixavam rastro.
- **Impacto:** sem como investigar um incidente.
- **Severidade:** P3
- **Correção:** logger `grimorio.auditoria` com evento, usuário e detalhe curto (sem quebra de linha, até 200
  caracteres); a conta do login errado vai como pseudônimo (6 bytes do SHA-256), nunca o login; nenhum segredo. Cada
  linha do log leva o id do pedido (`X-Request-Id`, gerado pelo Caddy, conferido e devolvido pela api).
- **Teste de regressão:** teste de API, `S-13: …` (resposta com `X-Request-Id`). O conteúdo do log foi conferido à mão
  depois da rodada: os eventos aparecem e nenhuma senha de teste (`grep` pelas senhas usadas) está no log.
- **Como verifiquei:** antes, sem o cabeçalho; depois, com ele.
- **Commit:** —
- **Ação manual:** nenhuma. Opcional: um alerta no Railway para `login-freado` em sequência.

## S-14 · CI com ações sem SHA fixo e sem varredura

- **Categoria:** OWASP A08 Falhas de integridade · CWE-829, CWE-1104
- **Onde:** `.github/workflows/tests.yml`
- **Descrição:** `actions/*@v4` (etiqueta móvel) e nenhuma busca de segredo, dependência vulnerável ou SAST no CI.
- **Severidade:** P3
- **Correção:** as ações fixadas por SHA; job `varredura` com gitleaks (histórico inteiro), osv-scanner (Maven e os três
  lockfiles; falha com nota 7 ou mais) e semgrep (`p/default`, falha com severidade ERROR, no código: `api/src`,
  `web/app/src`, `web/site/js`, `scripts`, `.github`), as três imagens fixadas por digest.
- **Teste de regressão:** o próprio job; os comandos foram rodados aqui com as mesmas imagens (ver o relatório).
- **Commit:** —
- **Ação manual:** nenhuma. Os Dockerfiles ficavam fora do semgrep bloqueante porque os dois achados deles (container
  como root) eram risco aceito (S-17). Desde 23/12/2026 o do WEB entra no passo; o da API, não (ver S-17).

## S-15 · `.env.*` fora do `.gitignore` e sem exemplo

- **Categoria:** OWASP A05 · CWE-538
- **Onde:** `.gitignore`, novo `config/.env.example`
- **Correção:** `.env.*` ignorado (menos `.env.example`); o exemplo lista todas as variáveis da api, do web e do compose,
  sem valor secreto.
- **Teste de regressão:** `git check-ignore` (`.env.local` ignorado, `config/.env.example` não).
- **Commit:** —
- **Ação manual:** nenhuma.

## S-16 · CSP completa

- **Categoria:** OWASP A05 Configuração insegura · CWE-693, CWE-1021
- **Onde:** `web/config/Caddyfile` (trecho `(cabecalhos)`), `api/.../security/SecurityConfig.java`
- **Descrição:** a política só tinha `script-src`, `object-src`, `base-uri`, `frame-ancestors` e `form-action`. Imagem,
  conexão, fonte, áudio, worker e moldura podiam vir de qualquer lugar: um texto injetado podia, por exemplo, mandar dados
  para fora por `fetch` ou carregar uma moldura de outro site.
- **Severidade:** P3
- **Correção:** `default-src 'self'`, com `connect-src 'self' data: blob:`, `img-src 'self' data: blob: https:` (o guia pode
  ter imagem por endereço externo), `font-src 'self' data:`, `media-src 'self' blob:`, `worker-src 'self'` (o pdf.js) e
  `style-src 'self' 'unsafe-inline'` (o login e as páginas de erro têm `<style>` próprio). Valendo direto, a pedido do dono.
  A mídia (`/midia`) continua com a CSP própria, em `sandbox`.
- **Teste de regressão:** teste de API `S-16: a CSP prende conexao, worker, audio, fonte e o resto ao proprio site` (falha
  na política de antes, sem `default-src`). O teste de tela inteiro e a auditoria das 53 rotas rodaram com a política nova
  (o stub lê a do `Caddyfile`) sem nenhuma recusa.
- **Commit:** —
- **Ação manual:** nenhuma.

## S-19 · Segredos de integração cifrados no banco

- **Categoria:** OWASP A02 Falhas de criptografia · CWE-312
- **Onde:** novo `api/.../service/CifraDeConfig.java`, `ConfigService`, `DuasEtapasService`, `Usuario`, `UsuarioRepo`,
  `config/Inicializacao`, migração `005-two-factor-secret-size.sql`, `.railway/railway.ts`, `config/.env.example`,
  `.github/workflows/tests.yml`
- **Descrição:** a chave da IA, a senha do SMTP, a chave da API de e-mail e a chave que assina o cookie "lembrar de mim"
  ficavam na tabela `config` em texto puro, e o segredo das duas etapas na `usuario`: um backup vazado entregava as três
  integrações, o segundo fator da administração e, com os hashes das senhas, permitia forjar o cookie de qualquer conta.
- **Severidade:** P3
- **Correção:** AES-256-GCM com IV aleatório e o nome da chave como dado autenticado (um valor não pode ser trocado de
  lugar com outro), gravado como `cifra:v1:…`. A chave vem de `CHAVE_CONFIG` (32 bytes em base64). O boot cifra o que já
  estava gravado. No Railway, sem a variável (ou com ela fora do formato) a api não sobe; na máquina, sem ela, fica como
  antes. Valor que não decifra (a chave mudou) vira vazio, com erro no log, sem derrubar a api. O segredo das duas etapas
  usa a mesma cifra, com `totp:{id da conta}` como dado autenticado; a migração 005 alarga `usuario.totp_segredo` de 64
  para 200 caracteres (o valor cifrado tem 89).
- **Teste de regressão:** no CI, o job de Postgres sobe com `CHAVE_CONFIG` e confere no banco que a chave do "lembrar" está
  `cifra:v1:` (falha antes); o passo `Configuracao incompleta nao sobe` ganhou o Railway sem a chave e a chave fora do
  formato. A seção da IA do teste de API passa com a chave cifrada (a IA falsa confere a chave recebida). Conferido aqui num
  Postgres vazio: boot sem chave (valor em claro), boot com chave ("Segredos de integração cifrados: 1"), boot com outra
  chave (sobe e avisa), Railway sem chave e chave curta (recusados). Para as duas etapas: o teste de API deixa a conta
  `seg-cifra` com elas ligadas e o CI confere o segredo `cifra:v1:` no banco; o login com código (S-11) passa com o segredo
  cifrado. A 005 foi conferida num Postgres vazio, num Postgres na versão anterior (coluna de 64, com um segredo em
  claro: ela roda, e o boot cifra 2 valores), num H2 vazio e no segundo boot dos dois (nada roda).
- **Commit:** —
- **Ação manual:** feita em 22/12/2026: `CHAVE_CONFIG` criada no serviço `API` pela CLI, sem deploy (ver o relatório).

## S-17 · Containers sem root

- **Categoria:** OWASP A05 Configuração insegura · CWE-250
- **Onde:** `web/Dockerfile`, `api/Dockerfile`, novo `api/docker-entrypoint.sh`, `.github/workflows/tests.yml`
- **Descrição:** o Caddy e a JVM rodavam como root dentro dos containers: uma falha que desse execução de código no
  processo entregava o container inteiro.
- **Severidade:** P3
- **Correção:** o WEB ganhou o usuário `grimorio` (uid 10001), dono de `/data` e `/config` (as pastas do Caddy), com
  `USER grimorio`: ele não tem volume, painel nem HTTPS automático, e a porta 8080 não pede privilégio. Na API o volume do
  Railway é montado como root (a documentação do Railway manda rodar como root, `RAILWAY_RUN_UID=0`, a quem não é), então
  a imagem começa como root só para o `docker-entrypoint.sh`: ele passa para o usuário `grimorio` o que em `/data`
  ainda não é dele (só o que falta, para o boot não percorrer tudo a cada vez) e troca o processo pela JVM com `setpriv`,
  já como uid 10001, sem capabilities (efetivas, herdáveis e o conjunto limite zerados) e com `no_new_privs`. A JVM fica
  como PID 1, e o `docker stop` continua desligando com calma. O jar fica do root, só para leitura.
- **Teste de regressão:** passo `Containers sem root` no job da api do CI (H2, pasta): confere o uid do processo do web,
  constrói a imagem da api com o jar já gerado no lugar do estágio do Maven (`--build-context build=…`), sobe a api num
  volume com um arquivo do root e confere processo fora do root, capabilities zeradas e o arquivo passado ao usuário.
  Falha antes (o processo era uid 0). O semgrep do CI passou a olhar o `web/Dockerfile`. O da API continua fora: a regra
  `missing-user-entrypoint` lê só o Dockerfile e acusa o começo como root, que é de propósito; marcá-lo com
  `nosemgrep` seria criar uma exceção, e quem segura o comportamento é o passo acima. Conferido aqui com as duas imagens
  montadas do estágio de execução: o teste de API passou inteiro (638 conferências, 0 falhas) com a api e o Caddy fora do
  root, num volume novo com arquivos do root; o segundo boot no mesmo volume subiu sem erro de permissão.
- **Commit:** —
- **Ação manual:** nenhuma. O próximo deploy da API passa os arquivos do volume para o uid 10001 no boot (uma vez). Não
  ponha `RAILWAY_RUN_UID` no serviço.

## S-18 · Política de senha pelo NIST SP 800-63B

- **Categoria:** OWASP A07 Falhas de identificação e autenticação · CWE-521
- **Onde:** `UsuarioService.validaSenha`, novo `SenhasComuns` e `api/src/main/resources/seguranca/senhas-comuns.txt`,
  `features/settings/Account.tsx` e `system/Accounts.tsx`, `pages/login.html`, `js/site-login.js`
- **Descrição:** a regra era 6 caracteres com letra, número e especial: curta, e as regras de composição empurram para
  `Senha@1`, que passava, enquanto uma frase longa sem número não passava. Nenhuma senha comum era recusada.
- **Severidade:** P3
- **Correção:** 8 caracteres ou mais (contados por caractere, não por byte), sem regra de composição; recusa a senha igual
  ao login, só de espaços ou de uma lista de senhas comuns (2.102, as de 8 ou mais do `10k-most-common` do SecLists, MIT,
  mais o nome do site e algumas em português), sem diferença de maiúsculas; teto de 72 bytes, o limite do BCrypt, com
  mensagem em vez de erro. Vale no cadastro, na troca, na redefinição e na senha posta pela administração. A lista fica no
  jar: nada sai do servidor (uma consulta a serviço de senhas vazadas mudaria a política de privacidade). Na tela, a lista
  de regras do cadastro mostra "8 caracteres ou mais" e "diferente do login" (atualiza ao mudar qualquer um dos dois), e as
  dicas sugerem uma frase. Quem já tem conta não precisa trocar.
- **Teste de regressão:** seção `seguranca (regressao)` do teste de API: 7 caracteres com letra, número e símbolo
  recusada; senha comum recusada com outra caixa; acima de 72 bytes recusada com mensagem; frase sem número nem símbolo
  aceita, e a conta entra com ela; a administração não troca a senha por uma comum. No começo do roteiro, o cadastro recusa
  uma senha comum e uma igual ao login. Todas falham antes. O teste de tela confere a lista de regras ao vivo no cadastro
  e a mensagem em Configurações › Conta.
- **Commit:** —
- **Ação manual:** nenhuma.
