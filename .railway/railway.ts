import { bucket, defineRailway, github, image, postgres, preserve, project, ref, service, volume } from "railway/iac";

const REPOSITORIO = "Artur-Bertoni/Grimorio";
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
  Object.assign(banco, { deploy: { ...banco.deploy, sleepApplication: true } });

  const midia = volume("api-volume", {
    region: REGIAO,
    sizeMB: 5000,
    allowOnlineResize: true,
    alerts: { usage: { "80": {}, "95": {}, "100": {} } },
  });

  const arquivos = bucket("midia", { region: "iad" });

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
      DATABASE_URL: preserve(),
      DB_HOST: preserve(),
      DB_PORT: preserve(),
      CHAVE_CONFIG: preserve(),
      PORT: "8080",
      URL_PUBLICA: `https://${DOMINIO}`,
      S3_ENDPOINT: ref(arquivos, "ENDPOINT"),
      S3_BUCKET: ref(arquivos, "BUCKET"),
      S3_KEY: ref(arquivos, "ACCESS_KEY_ID"),
      S3_SECRET: ref(arquivos, "SECRET_ACCESS_KEY"),
    },
  });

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
    env: {
      PORT: "8080",
      API_URL: "${{API.RAILWAY_PRIVATE_DOMAIN}}:8080",
      URL_PUBLICA: `https://${DOMINIO}`,
    },
  });

  const relogio = service("RELOGIO", {
    source: image("curlimages/curl:8.21.0"),
    deploy: {
      startCommand: '/bin/sh -c "curl -fsS --retry 20 --retry-delay 10 --retry-all-errors --max-time 60 $API_PING"',
      cronSchedule: "10 20 * * *",
      restartPolicyType: "NEVER",
    },
    env: {
      API_PING: "http://${{API.RAILWAY_PRIVATE_DOMAIN}}:8080/api/ping",
    },
  });

  return project("Grimório", {
    environments: ["production"],
    resources: [banco, midia, arquivos, api, web, relogio],
  });
});
