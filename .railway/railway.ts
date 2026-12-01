import { bucket, defineRailway, github, postgres, preserve, project, ref, service, volume } from "railway/iac";

// Aplicado pela CLI, nao pelo push (ver README, "Deploy no Railway"):
//   railway config plan     mostra o que vai mudar, sem mudar
//   railway config apply
// O codigo continua indo pelo git push na main; cada servico so redeploya quando a pasta dele muda.

const REPOSITORIO = "Artur-Bertoni/Grimorio";
// dominio proprio (Registro.br, DNS no Cloudflare); o grimorio-rpg.up.railway.app continua ligado no painel
// e o Caddy manda quem chega por ele para ca (301)
const DOMINIO = "rpggrimorio.com.br";
const REGIAO = "us-east4-eqdc4a";

const codigo = (pasta: string) => github(REPOSITORIO, { branch: "main", rootDirectory: pasta });

const dockerfile = (pasta: string) => ({
  builder: "DOCKERFILE" as const,
  dockerfilePath: "Dockerfile",
  watchPatterns: [`/${pasta}/**`],
});

export default defineRailway(() => {
  const banco = postgres("Postgres", { region: REGIAO });
  // o banco dorme quando ninguem usa, como ja estava; postgres() nao tem opcao para isso
  Object.assign(banco, { deploy: { ...banco.deploy, sleepApplication: true } });

  // Livros, trilhas, imagens e modelos de campanha. Volume so se prende a um servico: por isso a
  // midia mora na api, e o web so repassa /midia para ela. O nome e o do painel: a IaC acha cada recurso
  // pelo nome, e um nome diferente daqui vira "apagar o que existe e criar outro" no plan.
  const midia = volume("api-volume", {
    region: REGIAO,
    sizeMB: 5000,
    allowOnlineResize: true,
    alerts: { usage: { "80": {}, "95": {}, "100": {} } },
  });

  // Bucket S3 do Railway: para onde os arquivos vao, para nao depender do tamanho de um volume.
  // A regiao nao muda depois de criado (iad = leste dos EUA, perto do us-east4 do resto).
  const arquivos = bucket("midia", { region: "iad" });

  // A api (Spring Boot, pasta api/). Os nomes API e WEB sao os do painel. Renomear um servico se faz
  // no painel primeiro e aqui depois: renomear so aqui apagaria e recriaria o servico, e o volume junto. Sem dominio publico: so o web fala com ela,
  // pela rede privada (grimorio.railway.internal).
  const api = service("API", {
    source: codigo("api"),
    build: dockerfile("api"),
    deploy: {
      healthcheckPath: "/api/ping",
      healthcheckTimeout: 120,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 5,
      sleepApplication: true,
    },
    networking: { privateNetworkEndpoint: "grimorio" },
    volumeMounts: { "/data": midia },
    env: {
      // valores que ja estao no Railway e apontam para o Postgres; ficam como estao
      DATABASE_URL: preserve(),
      DB_HOST: preserve(),
      DB_PORT: preserve(),
      PORT: "8080",
      // link de redefinir senha: o endereco publico e o do web
      URL_PUBLICA: `https://${DOMINIO}`,
      // credenciais do bucket: referencias, o Railway preenche (nenhuma senha no repositorio)
      S3_ENDPOINT: ref(arquivos, "ENDPOINT"),
      S3_BUCKET: ref(arquivos, "BUCKET"),
      S3_KEY: ref(arquivos, "ACCESS_KEY_ID"),
      S3_SECRET: ref(arquivos, "SECRET_ACCESS_KEY"),
    },
  });

  // O front (pasta web/): Caddy com os arquivos, sem build. Repassa /api e /midia para a api.
  const web = service("WEB", {
    source: codigo("web"),
    build: dockerfile("web"),
    deploy: {
      healthcheckPath: "/saude",
      healthcheckTimeout: 60,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 5,
      sleepApplication: true,
    },
    // os dominios (DOMINIO e o *.up.railway.app antigo, porta 8080) ficam no painel, nao na IaC
    env: {
      PORT: "8080",
      // referencia ao endereco privado da api: acompanha se ele mudar, e o canvas mostra a ligacao
      API_URL: "${{API.RAILWAY_PRIVATE_DOMAIN}}:8080",
      URL_PUBLICA: `https://${DOMINIO}`,
    },
  });

  return project("Grimório", {
    environments: ["production"],
    resources: [banco, midia, arquivos, api, web],
  });
});
