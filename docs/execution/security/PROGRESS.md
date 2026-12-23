# Segurança: andamento

Prompt 2 da série (Design, Segurança, Funcionalidades, Organização). Ordem pedida pelo dono: 2, 3, 4, 1.

Decisões do dono para este trabalho (19/12/2026):

- **Git**: tudo na `main`, sem branch e sem commit (quem commita é o dono). O campo "Commit" do CHANGELOG fica "—".
- **Política de senha**: fica como está (6 caracteres com letra, número e especial). Risco aceito, ver o relatório.
- **Trocar o e-mail pede a senha atual**: aprovado.
- **Trocar ou redefinir a senha derruba as outras sessões**: aprovado.
- **Duas etapas (TOTP) para administração**: aprovado, com migração nova.
- **Caddy usa o X-Real-IP do Railway como IP do cliente**: aprovado.
- **Containers sem root**: não aprovado (nem o web nem a api). Risco aceito.

## Fase 0: descoberta

### Stack

| Camada | O quê |
|---|---|
| Linguagem | Java 25 (api), TypeScript 5 (app), JS puro (páginas públicas) |
| Framework | Spring Boot 4.2, Spring Security 7, Spring Data JPA (Hibernate), Liquibase |
| Banco | PostgreSQL 17 (produção, Railway), H2 em arquivo (local e CI) |
| Autenticação | própria: `formLogin` do Spring Security, senha em BCrypt (custo 10), sessão do Tomcat em cookie `GRIMORIO`, remember-me assinado (`GRIMORIO_LEMBRAR`, SHA-256) |
| Front | React 19 + Motion, build pelo Vite; páginas públicas sem build |
| Proxy / hospedagem | Caddy 2 (serviço WEB) na frente da api (serviço API, só rede privada), Railway |
| Storage | bucket S3 do Railway (originais, chave = sha256 do conteúdo) e volume `/data` (derivados) |
| CDN | nenhuma (Cloudflare só DNS, nuvem cinza) |
| Filas / jobs | nenhum broker; tarefas de boot em segundo plano (`migrarParaCofre`) e SSE na memória |
| Integrações externas | API da Anthropic (IA), SMTP / Brevo / Resend (e-mail) |
| Mobile | não existe (N/A) |
| GraphQL / RPC / webhooks recebidos | não existem (N/A) |

### Ativos

- **Dados pessoais (LGPD)**: login, nome, e-mail opcional, data do aceite dos termos, anotações privadas, fichas, mensagens de suporte (com contato e contexto), mural. Métrica de uso é anônima (dia e evento).
- **Credenciais**: hash da senha (BCrypt), hash do token de redefinição (SHA-256, 1 h), chave do remember-me (`seguranca.lembrar` na tabela `config`).
- **Segredos de integração** na tabela `config`: chave da API da Anthropic, senha SMTP, chave de API de e-mail. Nunca voltam ao navegador.
- **Segredos de infraestrutura** só em variável de ambiente do Railway: `DATABASE_URL`, `S3_KEY`, `S3_SECRET`.
- **Conteúdo de cada campanha** (o "tenant" deste sistema): guia (só mestre), mesa, mídia (PDF, áudio, imagem), índice de busca, fichas, mapas, rolagens.
- **Dados financeiros**: nenhum. O apoio é por Pix e Apoia.se, só links.

### Atores

Anônimo; conta autenticada sem campanha; JOGADOR de uma campanha; MESTRE de uma campanha (o dono é um mestre que não pode ser removido); administração do sistema (`usuario.admin`); serviços externos (Anthropic, SMTP); o borda do Railway; o Caddy.

Cada campanha é um tenant: a mesma conta pode ser mestre numa e jogadora em outra. O isolamento é `membro(campanha, usuario, papel)`, conferido no servidor a cada pedido.

### Pontos de entrada (do código)

- `web/config/Caddyfile`: páginas públicas (`/`, `/inicio`, `/sobre`, `/novidades`, `/privacidade`, `/termos`, `/login`, `/guias/…`), o app (`/app/…`), os estáticos, `/saude`, e o repasse de `/api/*` e `/midia/*` para a api. Cabeçalhos lidos: `Cookie` (`GRIMORIO_LEMBRAR`), `X-Forwarded-*`, `Accept`, `Host`.
- api: 21 controllers, cerca de 110 rotas (matriz abaixo). Uploads: PDF, áudio, imagem, imagem de ficha, pacote zip, modelo zip, capa de modelo, guia `.md`. SSE: `/api/c/{cid}/eventos` e `/api/c/{cid}/mapas/eventos`.
- Cabeçalhos lidos pela api: `X-Forwarded-For/Proto/Host` (estratégia `framework`), `Range`, `If-Range`, `If-None-Match`, `If-Modified-Since`, `X-XSRF-TOKEN`.
- Saída da api para fora: `api.anthropic.com` (fixo) e o servidor SMTP / API de e-mail que a administração configura.

### Fronteiras de confiança

1. Navegador → borda do Railway (TLS) → Caddy (HTTP). A borda grava `X-Real-IP` e `X-Forwarded-Proto`.
2. Caddy → api pela rede privada (`grimorio.railway.internal:8080`); a api não tem domínio público.
3. api → Postgres, bucket S3 e volume, por credencial em variável de ambiente.
4. api → Anthropic e SMTP (o texto do usuário sai para fora: pergunta e trechos de livro na IA, mensagem no suporte).
5. Páginas montadas pelo Caddy com `httpInclude` da api (guias), com os cookies de quem pediu.

### Matriz de autorização (esperado = implementado, salvo o que o backlog lista)

Legenda: A = anônimo, C = qualquer conta logada, J = jogador da campanha, M = mestre da campanha, D = dono da campanha, ADM = administração. "Próprio" = só o que é da pessoa.

| Rota | A | C | J | M | ADM | Onde se confere |
|---|---|---|---|---|---|---|
| `GET /api/ping`, `POST /api/registrar`, `/api/publico/**` | sim | sim | sim | sim | sim | `SecurityConfig` (permitAll) |
| `POST /api/login`, `/api/logout` | sim | sim | sim | sim | sim | Spring Security |
| `GET /api/sessao`, `PUT /api/perfil`, `POST /api/metrica`, `POST /api/suporte` | não | próprio | próprio | próprio | próprio | `anyRequest().authenticated()` + `Atual` |
| `GET/POST /api/campanhas` | não | próprio | próprio | próprio | próprio | `membros.findByUsuarioId` |
| `PUT /api/campanhas/{cid}`, membros (PUT/DELETE), convites | não | não | não | sim | só se mestre | `CampanhaService.exigeMestre` |
| `DELETE /api/campanhas/{cid}` | não | não | não | só D | só se D | `ApagaCampanhaService` (`exigeDono`) |
| `GET /api/campanhas/{cid}/membros`, `POST …/sair` | não | não | sim | sim | só se membro | `exigeMembro` |
| `POST /api/convites/{token}` | não | sim (token) | sim | sim | sim | token de 22 caracteres (~128 bits), usos e validade |
| `GET/PUT /api/c/{cid}/guia` | não | não | **não** | sim | só se mestre | `exigeMestre` |
| `GET /api/c/{cid}/mesa`, `/mesa/versao`, `/eventos`, `/indice`, `/mural`, `/notas`, `/rolagens`, `/trilha` (GET) | não | não | sim | sim | só se membro | `exigeMembro`; índice só público para J; rolagem fechada de outro some para J |
| `PUT /mesa`, `/rolagens/pedido`, `/trilha` (PUT), `/momentos`, `/midia/**` (escrita), `/pacote`, `/modelo/{id}` | não | não | não | sim | só se mestre | `exigeMestre` |
| `DELETE /mural/{id}` | não | não | próprio | sim | só se membro | autor ou mestre |
| `/api/c/{cid}/fichas` | não | não | próprio (404 no alheio) | sim | só se membro | `minhaOuDoMestre` |
| `PUT /fichas/{id}/dono` | não | não | não | sim | só se mestre | `exigeMestre` |
| `/fichas/{id}/tokens` | não | não | próprio e regras | sim | só se membro | `MapaFichas` |
| `/api/c/{cid}/mapas/**` | não | não | só mapa ativo, só o que a névoa e a visão mostram, só o próprio token | sim | só se membro | `MapaService` / `MapaBase.visivelPara` / `MapaVisao` |
| `POST /api/c/{cid}/ia`, `/fichas/importar` | não | não | sim | sim | só se membro | `exigeMembro` |
| `GET /api/modelos`, `/api/modelos/{id}/capa` | não | sim | sim | sim | sim | autenticado |
| `/api/admin/**` (contas, campanhas, config, sistema, textos, métricas, guias, modelos, suporte) | não | não | não | não | sim | `AdminAutorizacao` (lê `admin` e `ativo` no banco a cada pedido) |
| `/midia/c{cid}/img/…` | não | não | sim, menos imagem de mapa | sim | só se membro | `MidiaAutorizacao` |
| `/midia/c{cid}/audio/…` | não | não | só a faixa que o mestre toca | sim | só se membro | `MidiaAutorizacao` + `TrilhaDaMesa` |
| `/midia/c{cid}/pdf/…` | não | não | só PDF público | sim | só se membro | `MidiaAutorizacao` |

Testes que cobrem a matriz: `scripts/api-test/test.mjs` (seções "separacao mestre/jogador", "fichas", "mapa…", "midia, PDF e indice", "administracao e suporte") e a seção nova "seguranca" (regressão de cada correção daqui).

### Ferramentas (antes)

| Ferramenta | Como rodou | Resultado |
|---|---|---|
| `npm audit` (`web/app`, `scripts/ui-test`) | local | 0 vulnerabilidades |
| osv-scanner (Maven transitivo + 3 lockfiles npm) | Docker `ghcr.io/google/osv-scanner` | 0 vulnerabilidades conhecidas |
| gitleaks (histórico, 68 commits, e a árvore de trabalho) | Docker `zricethezav/gitleaks` | nenhum segredo |
| semgrep (`p/owasp-top-ten`, `p/java`, `p/typescript`, `p/javascript`, `p/secrets`, `p/dockerfile`, `p/github-actions`; 211 regras, 483 arquivos) | Docker `semgrep/semgrep` | 7: 5 actions sem SHA fixo, 2 containers como root |
| OWASP ZAP baseline | não rodou | o Docker desta máquina passa por um antivírus que intercepta o TLS; os cabeçalhos foram conferidos direto na resposta (curl e teste de API) |

Observação: nesta máquina o Docker precisa do certificado do antivírus para sair para a internet (`SSL_CERT_DIR` / `REQUESTS_CA_BUNDLE` apontando para uma cópia de `C:\ProgramData\Norton\Antivirus\wscert.pem`).

## Fase 1: backlog

| ID | Sev. | Achado | Status |
|---|---|---|---|
| S-01 | P1 | Envio de imagem e de áudio aceita qualquer extensão e conteúdo (`.html`, `.js`, `.svg` com script); `/midia` serve com o tipo da extensão, na origem do app: XSS armazenado contra quem é da campanha | feito |
| S-02 | P1 | `MidiaAutorizacao` decodifica o caminho diferente do `MidiaArquivoController` (`+`, PDF pela sigla e não pelo arquivo): o jogador podia pedir a imagem inteira de um mapa ou um arquivo diferente do conferido | feito |
| S-03 | P1 | Cookie de sessão `GRIMORIO` sai sem `Secure` atrás do proxy em HTTPS | feito |
| S-04 | P2 | IP do freio vem do `X-Forwarded-For`, que o Caddy aceita de qualquer um (freio de cadastro, login por IP e visitas burláveis) | feito |
| S-05 | P2 | Trocar o e-mail não pede a senha (com uma sessão roubada, troca-se o e-mail e redefine-se a senha) | feito |
| S-06 | P2 | Trocar ou redefinir a senha não encerra as outras sessões do servidor | feito |
| S-07 | P2 | IA (`/ia`, `/fichas/importar`) sem limite por conta e sem teto no tamanho da pergunta: custo sem freio | feito; teste automático acrescentado no prompt 3 (F-06) |
| S-08 | P2 | Suporte sem limite por conta: envio de e-mail em massa pelo SMTP do sistema | falso positivo: já havia 8 por hora no `SuporteService` |
| S-09 | P2 | Imagem lida inteira na memória sem teto próprio (até 2 GB com heap de 512 MB): derruba a api | feito |
| S-10 | P2 | Configuração incompleta passa calada: `S3_*` pela metade cai para a pasta, e sem `DATABASE_URL` no Railway sobe um H2 vazio onde a primeira conta vira administração | feito |
| S-11 | P2 | Sem duas etapas na conta de administração | feito |
| S-12 | P3 | "Esqueci a senha" demora mais quando a conta existe (o e-mail sai no mesmo pedido): enumeração por tempo | feito |
| S-13 | P3 | Sem registro de eventos de segurança nem id de correlação por pedido | feito |
| S-14 | P3 | Actions do CI sem SHA fixo; CI sem auditoria de dependências, busca de segredos e SAST | feito |
| S-15 | P3 | `.gitignore` sem `.env.*`; sem `.env.example` | feito |
| S-16 | P3 | CSP sem `default-src`, `connect-src`, `img-src`… (só `script-src`, `object-src`, `base-uri`, `frame-ancestors`, `form-action`) | feito (22/12/2026, a pedido do dono) |
| S-17 | P3 | Containers rodando como root | feito (23/12/2026, a pedido do dono) |
| S-18 | P3 | Política de senha fora do NIST SP 800-63B | feito (23/12/2026, a pedido do dono) |
| S-19 | P3 | Segredos de integração (IA, SMTP) em texto puro na tabela `config` | feito (22/12/2026, a pedido do dono) |

Itens conferidos sem achado: IDOR em mídia, fichas, mural, convites e mapa (todos filtram pela campanha); mass assignment (os corpos são DTOs com campos fixos; `IaService.Pergunta.mestre` é sobrescrito no servidor); SQL (só Spring Data e JPQL com parâmetro); path traversal (`..` e `\` recusados, `legado()` confere a raiz, zip sem `..` nem `/` no começo); zip bomb (limite por entrada e por arquivo); token de redefinição (32 bytes do `SecureRandom`, guardado como SHA-256, 1 h, uso único); convites (22 caracteres do `SecureRandom`); BCrypt; CSRF (cookie + cabeçalho, sem GET que muda estado); CORS (nenhum: mesma origem); sem `dangerouslySetInnerHTML`, `eval` ou `innerHTML` com dado de pessoa no front; link de e-mail por `URL_PUBLICA`; stack trace nunca vai ao cliente (`TratadorDeErros`, `ErroController`).

## Fechamento

Concluído em 19/12/2026. Correções em `CHANGELOG.md`, resultado e pendências em `REPORT.md`, achados para os outros
prompts em `../CROSS_FINDINGS.md`. Teste de API: 555 conferências, 0 falhas no H2 e no Postgres; no código de antes, 21
falhas, todas na seção de regressão. Teste de tela: 0 falhas novas (a única falha local já existia e passa no CI).

## Próximos passos

Prompt 3 (Funcionalidades), em `docs/execution/functional/`.
