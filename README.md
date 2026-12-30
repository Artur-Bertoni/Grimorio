# Grimório

Painel de mesa de RPG para mestres e jogadores, para qualquer sistema: campanha, sessões, elenco,
fichas, livros com busca, mapa, dados e mural.

Java 25 · Spring Boot 4.2 · PostgreSQL (H2 no local) com Liquibase · app em React, TypeScript e Motion (Vite),
mapa em PixiJS · páginas públicas em HTML e JS puro, montadas pelo Caddy.

## Funcionalidades

**Mestre**
- **Campanha**: apresentação, seções livres, vocabulário e consulta rápida de regras.
- **Sessões**: cenas num quadro, roteiro, iniciativa e o que liberar para a mesa.
- **Elenco**: personagens, NPCs, locais e evidências.
- **Biblioteca**: livros em PDF com busca, trilha sonora e imagens.
- **Fichas**: modelo de campos e rolagem editáveis, importação de PDF e esboço montado pelos livros.
- **Mapa**: tokens, desenhos, paredes, névoa, medição, iniciativa e moldes prontos (masmorra, taverna, nave…).
- **IA**: perguntas respondidas com base nos livros da campanha.
- **Pacote**: exporta e importa a campanha inteira num `.zip`.

**Jogador**
- Resumos, evidências, quem é quem e locais liberados pelo mestre.
- Busca nos livros liberados, consulta rápida, anotações privadas e mural.
- Fichas próprias e token no mapa.

**Para todos**
- Dados com fórmulas (`2d6+3`, `2d20kh1`, `4d6dl1`), abertos ou só para o mestre.
- Mudanças na mesa, rolagens e mapa em tempo real.
- 23 temas (quatro deles festivos, que abrem na época de cada data), com imersão épica, equilibrada, mínima ou desligada, iguais no app e nas páginas públicas.
- Guias por aba, busca que também faz ações (Ctrl+K), atalhos de teclado e layout para celular.
- Agenda da mesa, com quem vai, lembrete e o encontro no calendário do celular.
- Perfil, amigos, conversas e grupos (guardados cifrados), conquistas e campanhas abertas no Descobrir, que se vê sem conta.
- Denúncia, bloqueio de conta e registro de tudo o que a administração lê.
- Em português, inglês e espanhol, trocados na hora pela bandeira do topo.
- Recuperação de senha por e-mail, suporte pela tela e painel de administração.

O repositório não traz livros, arte nem modelos de campanha: livros e arte entram pela Biblioteca de
cada campanha, e modelos pela Administração. Tudo fica guardado no próprio app. Os guias de `/guias/` são arquivos
`.md` em `web/site/texts/pt/guides/` (e em `en/` e `es/`).

## Rodar na máquina

```bash
cd api && mvn spring-boot:run                    # a api, em http://localhost:8080
cd web/app && npm install && npx vite            # o app, em http://localhost:5173
```

Sem `DATABASE_URL` a api usa H2 em `api/dados`.

- **O app** (`web/app`) se desenvolve no Vite: a tela muda sozinha a cada arquivo salvo, e `/api` e `/midia` vão
  para a api (outro endereço com `API_URL=http://…`). `npm run build` confere os tipos e gera `web/app/dist`.
- **Antes de enviar**: `npm run check` em `web/app` roda tipos, testes de unidade, lint, formato, ciclos de import e textos dos idiomas, como o CI. Texto novo entra em
  português, inglês e espanhol: `npm run i18n` no app e `npm run i18n:site` nas páginas públicas mostram o que falta traduzir. O lint e o
  Prettier moram em `scripts/lint` (`npm install` lá uma vez). Os scripts e as convenções estão em
  [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).
- **O site inteiro** (as páginas públicas, o login e o app construído, pelo mesmo Caddy de produção) sobe pelo compose,
  em http://localhost:8000, depois de construir o app:

  ```bash
  cd web/app && npx vite build --watch             # refaz web/app/dist a cada arquivo salvo
  docker compose -f config/docker-compose.yaml up web
  ```

  Mudanças em `web/site` e no app valem no F5.

- Postgres local: `docker compose -f config/docker-compose.yaml --profile postgres up -d postgres` e
  `DATABASE_URL=postgresql://postgres:pg@localhost:55432/grim`.
- Gerar o jar: `mvn -f api/pom.xml -DskipTests package` → `api/target/grimorio.jar`.

Abra o site e clique em **Criar uma conta**: a primeira conta vira a administradora.

## Primeiros passos

1. Crie a conta e uma campanha (em branco, de exemplo, de um modelo ou de um pacote), ou entre numa com convite.
2. **Campanha**: escreva a apresentação e as seções.
3. **Elenco**: cadastre personagens e NPCs (cada um já nasce com a ficha), locais e evidências.
4. **Biblioteca**: envie livros, trilha e imagens. Abra o olho nos livros que a mesa pode consultar.
5. **Configurações da campanha › Jogadores e convites › Adicionar jogadores**: convide amigos, alguém pelo login ou mande
   o link da campanha.
6. **Configurações da campanha › Avançado › Vocabulário** ajusta os nomes, e **Suas configurações › Aparência**, o tema.

## Como roda

Quatro serviços no Railway, declarados em [`.railway/railway.ts`](.railway/railway.ts):

| Serviço | Pasta | O que é | Domínio público |
|---|---|---|---|
| `WEB` | [`web/`](web/) | O site (as páginas públicas e o app já construído), servido por Caddy, que repassa `/api` e `/midia` para a api | `rpggrimorio.com.br` |
| `API` | [`api/`](api/) | A api Spring Boot, com volume em `/data` para índice de busca, miniaturas e cache | não |
| `RELOGIO` | — | Uma tarefa que roda às 17h10 (Brasília), acorda a api para mandar os lembretes de sessão e termina | não |
| `Postgres` | — | O banco | não |
| `midia` (bucket) | — | Os arquivos enviados: PDFs, trilha, imagens e modelos | não |

```
navegador ──https──▶ WEB (Caddy) ──┬── /api, /midia ──▶ API (Spring) ──▶ Postgres
                                   │                     ├── bucket midia
                                   │                     └── volume /data
                                   └── o resto: web/site e o app (/app)
```

Todo push na `main` publica em produção, e cada serviço só é refeito quando a pasta dele muda.

## Deploy no Railway

O `railway.ts` é aplicado pela CLI:

```bash
cd .railway && npm install && cd ..
railway login
railway link            # projeto Grimório, ambiente production
railway config plan     # mostra o que vai mudar
railway config apply
```

Leia o `plan` antes do `apply`: ele avisa quando algo vai ser apagado. Para renomear um serviço,
troque no painel primeiro e só depois no `railway.ts`.

> **No Windows**, aponte para o executável da CLI antes do `plan` e do `apply`, uma vez por terminal:
>
> ```powershell
> $env:_ = "$env:APPDATA\npm\node_modules\@railway\cli\bin\railway.exe"
> ```

O domínio e os valores de `DATABASE_URL`, `DB_HOST`, `DB_PORT` e `CHAVE_CONFIG` ficam no painel. A `CHAVE_CONFIG` se cria
uma vez, antes do primeiro deploy da api que a pede, e se guarda também fora do Railway:

```bash
railway variables -s API --set "CHAVE_CONFIG=$(openssl rand -base64 32)"
```

### Subindo do zero

1. Railway › **New Project › Empty Project**, com o nome `Grimório` e o GitHub conectado.
2. **New › Database › Add PostgreSQL**, com o nome `Postgres`.
3. `railway link` e `railway config apply`. Na api, `DATABASE_URL` vale `${{Postgres.DATABASE_URL}}`, e a
   `CHAVE_CONFIG` se cria como acima.
4. No `WEB`: **Settings › Networking › Generate Domain**, porta **8080**. Com outro domínio, troque
   `DOMINIO` no `railway.ts` e aplique de novo.

### Livros muito grandes

Envios que passam de 5 minutos são cortados. Para um livro grande, envie direto ao volume e use
**Procurar arquivos novos** em Biblioteca › Livros › Avançado:

```bash
railway volume --service "API" files upload "Livro.pdf" /midia/c1/pdf/LB.pdf
```

`c1` é o número da campanha e o nome do arquivo é a abreviação do livro.

### Entrar com o Google e o Discord

Os dois botões só aparecem no login depois que a administração cola o Client ID e o Client Secret de cada um em
**Administração › Integrações**. Essa tela mostra o endereço de volta exato a cadastrar em cada provedor
(em produção, `https://rpggrimorio.com.br/api/publico/google/volta` e `…/discord/volta`): ele precisa bater letra por
letra, com `https` e sem barra no fim. Trocou o domínio, troque o endereço nos dois.

**Google** ([console.cloud.google.com](https://console.cloud.google.com)):

1. Crie um projeto (por exemplo, "Grimório").
2. Em **Google Auth Platform** (ou APIs e serviços › Tela de permissão OAuth), clique em **Começar**: nome do app, e-mail
   de suporte, público **Externo** e um e-mail de contato.
3. Em **Branding**, preencha a página inicial (`https://rpggrimorio.com.br`), a política de privacidade (`/pt/privacidade`),
   os termos (`/pt/termos`) e o domínio autorizado (`rpggrimorio.com.br`). Deixe sem logotipo: enviar um logotipo pede a
   verificação da marca pelo Google, que leva dias.
4. Em **Acesso a dados**, acrescente os escopos `openid`, `.../auth/userinfo.email` e `.../auth/userinfo.profile`. São
   escopos básicos: não passam por revisão.
5. Em **Público**, clique em **Publicar app** (de "Em teste" para "Em produção"). Em teste, só os usuários de teste
   cadastrados ali conseguem entrar.
6. Em **Clientes**, crie um cliente do tipo **Aplicativo da Web** e acrescente o endereço de volta em **URIs de
   redirecionamento autorizados**. Copie o ID do cliente e a chave secreta na hora: o console pode não mostrar a chave de
   novo.
7. Cole os dois na parte **Google** de Integrações e clique em **Salvar**.

**Discord** ([discord.com/developers/applications](https://discord.com/developers/applications)):

1. **New Application**, com o nome "Grimório".
2. Em **General Information**, preencha a política de privacidade e os termos (opcional, mas aparece para quem autoriza).
3. Em **OAuth2**, copie o **Client ID**; em **Client Secret**, clique em **Reset Secret** e copie (ele só aparece uma vez).
4. Ainda em **OAuth2 › Redirects**, acrescente o endereço de volta e clique em **Save Changes**. Bot e gerador de URL não
   são usados.
5. Cole os dois na parte **Discord** de Integrações e clique em **Salvar**.

Para testar, saia da conta e abra `/login`: os botões **Entrar com o Google** e **Entrar com o Discord** aparecem embaixo.
Quem já tem conta liga os dois em **Configurações › Conta**. Os segredos ficam cifrados com a `CHAVE_CONFIG`: trocar a
variável apaga os dois, e é preciso colá-los de novo.

## Variáveis

Da `API`:

| variável | padrão | para quê |
|---|---|---|
| `DATABASE_URL` | — | Postgres. Sem ela, H2 em arquivo |
| `JDBC_URL`, `JDBC_USER`, `JDBC_SENHA` | — | alternativa ao `DATABASE_URL` |
| `MIDIA_DIR` | `/data/midia` no Docker, `./dados/midia` fora | índice, miniaturas e cache |
| `PORT` | `8080` | porta |
| `DB_POOL` | `5` | conexões do pool |
| `URL_PUBLICA` | `https://` + `RAILWAY_PUBLIC_DOMAIN` | endereço dos links enviados por e-mail |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_KEY`, `S3_SECRET` | — | o bucket. Sem elas, a pasta `dados/objetos` |
| `S3_REGIAO`, `S3_PATH_STYLE` | `auto`, `false` | para outro S3 |
| `CACHE_ARQUIVOS_MB` | `1024` | tamanho do cache de arquivos |
| `CHAVE_CONFIG` | — | 32 bytes em base64 que cifram os segredos da Administração e o das duas etapas. Obrigatória no Railway |

Do `WEB`:

| variável | para quê |
|---|---|
| `PORT` | porta do Caddy (`8080`) |
| `API_URL` | onde está a api (`grimorio.railway.internal:8080` no Railway, `host.docker.internal:8080` no compose) |
| `URL_PUBLICA` | domínio público do site |

E-mail, chave da IA, Discord e Google se configuram em Administração › Integrações. Os textos legais, as novidades e os guias moram em `web/site/texts/` e os modelos dos e-mails em `api/src/main/resources/emails/`, uma pasta por idioma.

## Modelo de dados

```
Usuario      conta; admin cuida do servidor
Campanha     uma mesa
Membro       pessoa na campanha, como MESTRE ou JOGADOR
Convite      link de entrada, com papel, usos e validade
Documento    "guia" (do mestre) e "mesa" (dos jogadores) de cada campanha
Anotacao     caderno privado
MuralPost    recados
Midia        PDFs, áudio e imagens
Rolagem      dados rolados e pedidos de teste
Ficha        ficha de personagem
Mapa         mapa, elementos e histórico
Chamado      mensagens de suporte
Config       ajustes do servidor
```

## Endpoints

| rota | quem |
|---|---|
| `POST /api/login` · `/api/logout` · `/api/registrar` · `GET /api/ping` · `/api/publico/**` | aberto |
| `GET /api/sessao` · `GET /api/convites/{token}` · `/api/suporte` · `/api/descobrir/**` | com conta |
| `GET/POST /api/campanhas`, `PUT/DELETE /api/campanhas/{id}` | dono ou mestre |
| `/api/campanhas/{id}/membros` · `/link` · `/convidar` · `/divulgacao` · `/sair` | mestre da campanha |
| `GET/PUT /api/c/{id}/guia` | mestre |
| `/api/c/{id}/mesa` · `/indice` · `/mural` · `/notas` · `/ia` · `/rolagens` · `/fichas` · `/mapas` · `/eventos` | membro |
| `/api/c/{id}/midia/**` · `/pacote` · `/modelo/{modelo}` | mestre |
| `/api/modelos` · `/api/modelos/{id}/capa` | com conta |
| `/api/admin/**` | administração |
| `/midia/c{id}/**` | conforme o papel na campanha |

## Testes

Dois testes de ponta a ponta, os dois rodados no CI a cada push na `main`, junto com os guardas do app (`npm run check`,
que inclui os testes de unidade do Vitest: `npm run test:unit` em `web/app`), a auditoria de acessibilidade
(`scripts/ui-test/design-audit.mjs`, em modo curto) e a varredura de segurança.

### API (`scripts/api-test/test.mjs`)

Roda contra o jar de verdade, com o `WEB` na frente, num servidor sem contas:

```bash
mvn -f api/pom.xml -DskipTests package
cd pasta-vazia && PORT=8123 "$JAVA_HOME/bin/java" -jar /caminho/api/target/grimorio.jar &
docker build -t grimorio-web web
docker run -d --name grim-web -p 8124:8080 -e API_URL=host.docker.internal:8123 \
  -e URL_PUBLICA=http://localhost:8124 grimorio-web
BASE=http://127.0.0.1:8124 node scripts/api-test/test.mjs
```

Com a api na mesma máquina, `IA_FALSA=8125` (com `IA_ENDPOINT=http://127.0.0.1:8125/v1/messages` no jar), `SMTP_FALSO=8127`,
`DISCORD_FALSO=8128` e `GOOGLE_FALSO=8129` (com `DISCORD_URL=http://127.0.0.1:8128` e `GOOGLE_URL=http://127.0.0.1:8129` no jar)
e `MIDIA_LOCAL=pasta-vazia/dados/midia` ligam as seções da IA, do e-mail, do Discord, do Google e do volume, como no CI.

No Git Bash do Windows, rode `export MSYS_NO_PATHCONV=1` antes do `docker run`. Se a imagem não construir na
máquina (um antivírus que inspeciona HTTPS barra o `npm` dentro do Docker), o compose faz o papel do `WEB` com o
app construído no host:

```bash
cd web/app && npm run build && cd ../..
API_URL=host.docker.internal:8123 WEB_PORTA=8124 URL_PUBLICA=http://localhost:8124 \
  docker compose -f config/docker-compose.yaml -p grimteste up -d web
BASE=http://127.0.0.1:8124 node scripts/api-test/test.mjs
```

### Tela (`scripts/ui-test/`)

Um servidor de mentira responde a api e serve o app construído e as páginas públicas, e um navegador de
verdade anda pelas telas. Só precisa de Node e do Edge ou do Chrome da máquina (ou `NAVEGADOR=caminho/do/executavel`).

```bash
cd web/app && npm install && npm run build && cd ../..   # o stub serve web/app/dist
cd scripts/ui-test
npm install                 # uma vez
node stub.mjs &             # http://127.0.0.1:8099
node test.mjs               # AREAS=map,site roda só essas partes
```

| script | o que faz |
|---|---|
| `stub.mjs` | o servidor de mentira; `GET /api/zerar` volta ao estado inicial |
| `test.mjs` | o roteiro completo; com `FOTOS=pasta`, grava uma captura de cada tela |
| `theme-screenshots.mjs` | as telas principais em um tema de cada estilo (`FOTOS=pasta`) |
| `form-screenshots.mjs` | cada janela de edição e seção de Configurações (`LARGURA=390` para o celular) |
| `icons.mjs` | refaz favicon, ícones e a prévia do convite a partir da logo do app (`DESTINO=pasta` grava em outro lugar) |

O roteiro passa por todas as telas do mestre e do jogador, pelo mapa, pelos guias, pelas páginas públicas
e pela troca entre elas e o app, pelo layout de 600 a 1440px e no celular, pelas janelas, pelo Voltar e pelo
F5, e confere o contraste dos 23 temas. O stub lê a campanha de `test-campaign.json` e gera as imagens
na hora.

Depois de mexer em layout, rode com `FOTOS=` e olhe as capturas.

## Estrutura

```
.claude/CLAUDE.md         guia para quem mexe no código
.github/workflows/        o CI
.railway/railway.ts       serviços, volume e variáveis do Railway
api/                      a api: pom.xml, Dockerfile, src/
web/                      o site: Dockerfile, config/Caddyfile, app/ e site/
  app/                    o app (React, TypeScript, Vite), servido em /app depois do build
  site/pages/             as páginas públicas (início, sobre, guias, login, privacidade e termos, 404), uma pasta por idioma
  site/components/        pedaços das páginas públicas (topo, rodapé, lista de guias)
  site/texts/             os textos em .md: privacidade, termos, apoiadores, novidades (updates/) e guias (guides/)
  site/css/, site/js/     o que é só das páginas públicas (o resto do CSS vem do app, em /app/estilo.css)
  site/images/            todas as imagens: ícones, logo, prévia do link
  site/meta/              manifest, robots.txt e sitemap.xml
  site/vendor/            as fontes
config/                   docker-compose.yaml (o site e um Postgres opcional na máquina)
scripts/api-test/         teste de API
scripts/ui-test/          teste de tela
scripts/lint/             ESLint e Prettier do app
scripts/tools/            utilitários (pix.mjs, cycles.mjs)
docs/                     arquitetura, como contribuir, ADRs e os relatórios de execução
```

Para quem mexe no código: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) e
[.claude/CLAUDE.md](.claude/CLAUDE.md).

## Licença

Código disponível sob a [PolyForm Noncommercial 1.0.0](LICENSE): pode ser lido, estudado, modificado
e usado para fins não comerciais, como a sua mesa de jogo. Para uso comercial, incluindo oferecer o
app como serviço, entre em contato: artur_b_santos@hotmail.com.

As fontes em `web/site/vendor/` (Almendra, Barlow Condensed, Cinzel, Cormorant Garamond, Oxanium,
Special Elite e Spectral) seguem as licenças de cada uma, incluídas ao lado dos arquivos. As bibliotecas
do app (React, Motion, PixiJS e pdf.js) entram pelo npm, cada uma com a sua licença.
