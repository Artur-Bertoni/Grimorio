# Funcionalidades: andamento

Prompt 3 da série (Design, Segurança, Funcionalidades, Organização). Ordem pedida pelo dono: 2, 3, 4, 1. O prompt 2
(segurança) terminou antes deste começar; o que ele deixou para cá está em `../CROSS_FINDINGS.md` (X-01 a X-03).

Decisões do dono que valem aqui (19/12/2026):

- **Git**: tudo na `main`, sem branch e sem commit (quem commita é o dono). O prompt pedia a branch
  `functional/execution`; vale a decisão do dono. O campo "Commit" do CHANGELOG fica "—".
- Mudança de comportamento (o que a tela faz) se pergunta antes; migração, cálculo de dinheiro (não existe aqui), remoção
  de funcionalidade e contrato de API usado por terceiros (não existe: a api só serve o próprio app) também.

## Fase 0: descoberta

### Stack e ferramentas de teste

| Camada | O quê |
|---|---|
| Backend | Java 25, Spring Boot 4.2, Spring Security 7, Spring Data JPA (Hibernate, `ddl-auto: validate`), Liquibase em SQL |
| Banco | PostgreSQL 17 em produção, H2 em arquivo na máquina e no CI |
| Front | app em React 19 + Motion + TypeScript (Vite) em `web/app`; páginas públicas em HTML e JS puro em `web/site` |
| Borda | Caddy 2 (serviço WEB), que serve as telas e repassa `/api` e `/midia` à api |
| Arquivos | bucket S3 (originais) e volume (derivados) |
| Integrações | API da Anthropic (perguntas e ficha por IA), SMTP ou API de e-mail (suporte e redefinição de senha) |
| Tempo real | SSE (`/api/c/{cid}/eventos` e `/api/c/{cid}/mapas/eventos`) |
| Teste de API | `scripts/api-test/test.mjs`: Node contra o jar de verdade, pelo Caddy; 24 seções |
| Teste de tela | `scripts/ui-test/test.mjs`: Playwright (Edge ou Chrome) contra o stub em Node (`stub.mjs`) com o app construído; 14 áreas |
| Unitário | não existe suíte JUnit nem Vitest (decisão anterior do projeto, descrita no CLAUDE.md) |
| Cobertura | nenhuma no projeto. Para este trabalho: JaCoCo 0.8.14 como agente do jar (sem mudar o `pom.xml`) e a cobertura V8 do Playwright, traduzida pelos source maps do build (`scripts/ui-test/coverage.mjs`, ligada por `COBERTURA=`) |
| CI | `.github/workflows/tests.yml`: API em H2, Postgres e S3 falso; tela no Chrome do runner; varredura de segurança |

**Como rodar** (detalhe no CLAUDE.md, "Como testar"):

- **API.** Execute `mvn -f api/pom.xml -DskipTests package` e suba o jar numa pasta vazia, na porta 8123. A variável
  `IA_ENDPOINT=http://127.0.0.1:8125/v1/messages` é opcional e serve para a seção da IA. Depois suba o Caddy na 8124
  pelo compose e rode `BASE=http://127.0.0.1:8124 IA_FALSA=8125 node scripts/api-test/test.mjs`.
- **Tela.** Execute `npm run build` em `web/app` e `node stub.mjs` em `scripts/ui-test`. Depois rode
  `node test.mjs`, ou `AREAS=map` para uma área só, ou `COBERTURA=c.json` seguido de `node coverage.mjs c.json`.

**Dados de teste**: não há seed. O teste de API cria tudo pela própria api, a partir de um banco vazio: a primeira conta
vira a administração. O stub da tela lê `scripts/ui-test/test-campaign.json` e gera as imagens na hora. Nenhum dado de
produção foi usado.

### Mapa de funcionalidades (do código)

São 21 controllers e 116 rotas sob `/api` e `/midia`. O app tem as telas Campanhas, Campanha, Sessões, Sessão, Elenco,
Biblioteca, Índice do livro, Mesa, Fichas, Mapa e Configurações (17 seções, 9 delas do grupo Sistema). As páginas
públicas são início, sobre e apoio, novidades, guias, privacidade, termos, login e 404.

**Marcadores de trabalho incompleto**: nenhum `TODO`, `FIXME`, `HACK`, `XXX` nem handler vazio em `api/src`,
`web/app/src` e `web/site/js`. Não há rota que responda "não implementado" nem botão sem ação.

### Matriz de funcionalidades

O sistema tem uma marca só, então a coluna "marca" do prompt não se aplica. O isolamento é por campanha: cada uma é
um tenant, e a mesma conta pode ser mestre numa e jogadora em outra.

Papéis nas colunas:

- **A**: anônimo.
- **J**: jogador.
- **M**: mestre.
- **Adm**: administração do sistema.

Símbolos nas células de papel:

- **✓**: o papel usa a funcionalidade.
- **✗**: o papel é barrado (403 ou 404), e um teste confere isso.
- **—**: a funcionalidade não se aplica ao papel.

Status:

- **OK**: a funcionalidade é exercida por teste automático.
- **OK\***: foi corrigida neste trabalho.
- **Parcial**: tem teste em parte, ou só foi conferida lendo o código.

| Área | Funcionalidade | A | J | M | Adm | Teste | Status |
|---|---|---|---|---|---|---|---|
| Conta | Cadastro com aceite dos termos | ✓ | — | — | — | API, tela | OK |
| Conta | Login, lembrar, sair, freio de tentativas | ✓ | ✓ | ✓ | ✓ | API, tela | OK |
| Conta | Duas etapas (TOTP) | — | — | — | ✓ | API, tela | OK |
| Conta | Esqueci e redefinir a senha | ✓ | — | — | — | API | OK |
| Conta | Perfil: nome, e-mail (com senha), senha (derruba as outras sessões) | ✗ | ✓ | ✓ | ✓ | API, tela | OK |
| Campanhas | Lista com a sessão da vez no cartão | ✗ | ✓ | ✓ | ✓ | API, tela | OK\* (F-02) |
| Campanhas | Criar em branco, de modelo ou de pacote | ✗ | ✓ | ✓ | ✓ | API, tela | OK |
| Campanhas | Editar, arquivar, capa, apagar | ✗ | ✗ | ✓ | — | API, tela | OK |
| Mesa e convites | Convite: usos, validade, rótulo, aceitar, apagar | ✓ (aceitar) | ✗ | ✓ | — | API | OK |
| Mesa e convites | Membros: lista, trocar papel, remover, sair | ✗ | ✓ (lista, sair) | ✓ | — | API, tela | OK\* (F-01) |
| Guia | Campanha, seções, consulta rápida, edição no lugar | ✗ | ✗ | ✓ | — | API, tela | OK |
| Guia | Versão otimista (409), cópia no aparelho, recuperar | ✗ | ✗ | ✓ | — | API, tela | OK |
| Guia | Formato antigo abre com aviso e não é regravado | — | — | ✓ | — | tela | OK |
| Elenco | Personagens, NPCs, locais, pistas (formulário, desfazer, arrastar) | ✗ | — | ✓ | — | tela | OK |
| Sessões | Sessões, cenas, territórios, painel, encerrar | ✗ | — | ✓ | — | tela | OK |
| Mesa | Recorte do jogador: resumos, evidências, quem é quem, locais | ✗ | ✓ | ✓ | — | API, tela | OK |
| Biblioteca | PDF: enviar, índice, público/privado, reler, renomear, apagar | ✗ | ✗ | ✓ | — | API, tela | OK |
| Biblioteca | Imagens e faixas: enviar, conferir o conteúdo, apagar | ✗ | ✗ | ✓ | — | API, tela | OK |
| Biblioteca | Procurar arquivos novos | ✗ | ✗ | ✓ | — | API | OK |
| Busca | Busca nos livros, no elenco e nas fichas; páginas certas | ✗ | ✓ (público) | ✓ | — | API, tela | OK |
| Leitor | Leitor de PDF (pdf.js) | ✗ | ✓ (público) | ✓ | — | tela | OK |
| Trilha | Tocar para a mesa, ouvir junto, trilha do mundo | ✗ | ✓ (ouvir) | ✓ | — | API, tela | OK |
| Dados | Rolagem por fórmula, aberta ou fechada, pedido de teste | ✗ | ✓ | ✓ | — | API, tela | OK\* (F-03) |
| Fichas | Criar, editar, apagar, dono, imagem, variações de token | ✗ | ✓ (as suas) | ✓ | — | API, tela | OK |
| Fichas | Importar ficha de PDF pela IA | ✗ | ✓ | ✓ | — | API (IA falsa) | OK |
| Fichas | Ficha pelos livros (sem IA) | ✗ | ✗ | ✓ | — | tela | OK |
| Mapa | Mapas, moldes, tokens, paredes, portas, desenho | ✗ | ✓ (os seus tokens) | ✓ | — | API, tela | OK |
| Mapa | Névoa, visão, memória da névoa, imagem só em pedaços | ✗ | ✓ | ✓ | — | API, tela | OK |
| Mapa | Iniciativa, deslocamento, desfazer, histórico, medir, clima | ✗ | ✓ | ✓ | — | API, tela | OK |
| Mapa | Levar a visão de todos | ✗ | — | ✓ | — | tela | OK (teste estabilizado, F-05) |
| Mural e notas | Mural (postar, apagar o seu, mestre apaga qualquer) e notas privadas | ✗ | ✓ | ✓ | — | API, tela | OK\* (F-02) |
| Tempo real | Aviso ao vivo da campanha e do mapa (SSE) | ✗ | ✓ | ✓ | — | API, tela | OK |
| Momentos | Momentos do mestre (para todos ou para uma pessoa) | ✗ | — | ✓ | — | API, tela | OK |
| IA | Perguntar à IA com trechos dos livros | ✗ | ✓ | ✓ | — | API (IA falsa) | OK |
| Pacote | Exportar e importar campanha | ✗ | ✗ | ✓ | — | API, tela | OK |
| Modelos | Modelos de campanha (cadastrar, capa, usar) | ✗ | ✓ (usar) | ✓ (usar) | ✓ | API, tela | OK |
| Suporte | Mensagem ao suporte (gravada; e-mail se configurado) | ✗ | ✓ | ✓ | ✓ | API, tela | Parcial: o envio por SMTP de verdade não tem teste |
| Configurações | Aparência e tema por campanha, imersão, privacidade, atalhos, guias | — | ✓ | ✓ | ✓ | tela | OK |
| Sistema | Visão geral, armazenamento, migrar e liberar volume | — | ✗ | ✗ | ✓ | API, tela | Parcial: "liberar volume" com arquivo legado não tem teste |
| Sistema | Contas, integrações, textos legais, guias do site, apoiadores, uso, Bestiário | — | ✗ | ✗ | ✓ | API, tela | OK |
| Site | Início, sobre e apoio, novidades, guias, privacidade, termos, 404 | ✓ | ✓ | ✓ | ✓ | API (Caddy), tela | OK |
| Métricas | Contagem anônima de telas e páginas | ✓ | ✓ | ✓ | — (não conta) | API, tela | OK |

### Fluxos críticos

1. **Começar a jogar**: a conta nova cria uma campanha, convida pelo link, e o jogador se cadastra pelo convite e entra
   na mesa. API: "mesa: membros, papeis, convites"; tela: `campaigns`, `site`.
2. **Preparar e revelar**: o mestre monta a sessão e libera evidência ou NPC, e o jogador vê na hora pelo SSE. A
   separação entre os dois é conferida no servidor. API: "guia e mesa", "seguranca"; tela: `session`, `table`.
3. **Livro na mesa**: enviar o PDF, buscar, abrir na página certa e torná-lo público. API: "midia, PDF e indice"; tela:
   `library`.
4. **Rolagem**: aberta ou fechada, com pedido de teste do mestre. API: "rolagens"; tela: `session`.
5. **Mapa com névoa**: o jogador vê só o que foi revelado e move só o que é dele. API: as seções do mapa; tela: `map`.
6. **Levar a campanha**: exportar o pacote e importar em outra conta, inteira. API: "pacote".
7. **Não perder o trabalho**: versão otimista, 409 e cópia no aparelho com recuperação. API: "guia e mesa"; tela:
   `campaignHome`.
8. **Recuperar o acesso**: "esqueci a senha", o token de uma hora e a redefinição. API: "conta".

### Erros coletados ao rodar os fluxos

- **Console e página** (teste de tela): nenhum erro, em todas as áreas, antes e depois. A instrumentação transforma
  violação de CSP em erro.
- **Respostas 4xx e 5xx**: nenhum 5xx em nenhum dos roteiros. Os 4xx vistos são todos os que o roteiro espera.
- **Log do servidor**: um WARN a cada pedido de navegador numa rota da api. É o
  `Failure in @ExceptionHandler … pedidoMalFeito`, seguido de `HttpMediaTypeNotAcceptableException`. Ver F-04.
- **Falha do teste de tela local** ("Levar todos até aqui", X-03): não é defeito do app, ver F-05.

### Cobertura de partida (19/12/2026, antes das correções)

**API**: JaCoCo com o teste de API, 544 conferências na versão do `HEAD`, mais as que o prompt 2 acrescentou.

| Pacote | Linhas | Ramos |
|---|---|---|
| `config` | 62% | 31% |
| `model` | 87% | 60% |
| `security` | 92% | 67% |
| `service` | 78% | 52% |
| `service.map` | 92% | 75% |
| `service.media` | 66% | 42% |
| `web` | 85% | 58% |
| **Total** | **83%** | **61%** |

Classes com menos cobertura:

- `BancoConfig.Pg` e `CofreS3`, com 0%: o CI cobre os dois, em Postgres e no S3 falso.
- `IaService`, com 11%, e `IaController`, com 33%.
- `IndexadorPdf`, com 46%, e `ArmazenamentoMidia`, com 54%.
- `UltimaSessao`, com 54%, e `SuporteService`, com 56%.
- `CampanhaController`, com 57%, e `CampanhaService`, com 59%.

Métodos que nenhum teste rodava:

- **Campanha**: membros, trocar papel, remover, sair, convites, apagar convite e aceitar.
- **Conteúdo**: os eventos, a versão da mesa e apagar post do mural.
- **Mídia**: reler livro e renomear.

**Front**: o teste de tela não media cobertura. A medida (V8 mais source maps) entrou neste trabalho: 79% das linhas, detalhe no
relatório.

## Fase 1: backlog

| ID | Pri. | O quê | Origem | Status |
|---|---|---|---|---|
| F-01 | P2 | Lista de membros com os jogadores antes do mestre: a ordem era a do texto no banco (`JOGADOR` < `MESTRE`), não a do enum. O mesmo vale para a lista de contas da administração. | teste novo | corrigido |
| F-02 | P3 | Corte de texto partia emoji ao meio (meio par UTF-16 no fim). Afeta o cartão da campanha, o mural, o suporte, a ficha, a mídia, os modelos, as rolagens, os momentos, o mapa, a IA, o pacote e o log. No front, a busca, a ficha e o rótulo de arrastar. | teste novo | corrigido |
| F-03 | P2 | Rolagens de uma campanha apagadas pelas rolagens das outras: o corte usava o id global (X-01). | X-01 | corrigido |
| F-04 | P3 | Pedido com `Accept: text/html` numa rota da api deixava um WARN no log: o tratador não conseguia escrever o JSON. | log do servidor | corrigido |
| F-05 | P3 | Teste "Levar todos até aqui" instável: o aviso "Desfazer" do passo anterior cobre o botão *Mais* do mapa por 7 s (X-03). | X-03 | teste corrigido; a posição do aviso é decisão do dono (X-04) |
| F-06 | P2 | A IA não tinha teste: o endereço da Anthropic era fixo no código (X-02). | X-02 | endereço configurável só por variável de ambiente e 25 conferências com uma IA falsa |
| F-07 | P3 | Rotas sem teste (membros, convites, mural, versão da mesa, SSE, reler e renomear livro). | cobertura | testes acrescentados |
| P-01 | — | O histórico do mapa (`mapa_historico`) nunca é podado e cresce a cada movimento. | leitura | feito (22/12/2026, o dono escolheu guardar os 500 mais novos) |
| P-02 | — | O envio por SMTP de verdade e o "liberar volume" com arquivo legado não têm teste automático. | cobertura | feito (22/12/2026): SMTP falso e pasta de mídia no teste de API |

## Fase 2: execução

Registro de cada correção em `CHANGELOG.md`. Resumo do que se conferiu, área por área do checklist do prompt:

- **Formulários e validação**:
  - campo obrigatório, tamanho máximo e espaço sobrando (nome da campanha, rótulo do convite, nome do livro, pergunta da IA, post do mural);
  - texto com emoji no limite (F-02);
  - valor inválido (fórmula de dado, base64 de página, capa que não é imagem).
- **CRUD e listas**:
  - convites, membros, mural, mídia, fichas, mapas;
  - ordem das listas (F-01), limite das listas (rolagens 60, mural 200) e paginação (teste de tela).
- **Casos de borda**:
  - convite gasto ou que não existe;
  - aceitar duas vezes;
  - dono que tenta sair;
  - apagar convite de outra campanha;
  - id que não existe (404 ou 400, nunca 500);
  - 2001 rolagens em outra campanha (F-03).
- **Permissões**: cada rota nova testada com o papel que pode e com o que não pode, inclusive anônimo.
- **Integrações**:
  - IA com servidor falso: resposta, recusa, erro 500 da Anthropic, resposta cortada, ficha sem JSON, limite por hora;
  - e-mail com SMTP que não responde (prompt 2, S-12).
- **Sessão**: login, sessão derrubada e cookie de lembrar (prompt 2).
- **Navegação**: endereço por tela, Voltar e F5 (área `shell`).
- **Uploads**: conteúdo conferido (prompt 2), reler e renomear livro.
- **Tempo real**: o SSE abre para o membro e não para o anônimo.
- **Erros**: o 406 com corpo JSON e sem WARN (F-04).
- **pt-BR**: todas as mensagens novas em português e no tom da casa.
- **Desempenho**: as 2001 rolagens levam cerca de 6,4 s pelo Caddy, e o corte por campanha usa o índice
  `ix_rolagem_campanha (campanha_id, id)`.

## Fase 3: verificação

Ver `REPORT.md`.
