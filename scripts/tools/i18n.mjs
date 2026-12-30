import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mensagensDoServidor } from './server-messages.mjs';

/* ---------- TEXTOS DO APP ---------- */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'web', 'app', 'src');
const LOCALES = join(RAIZ, 'shared', 'i18n', 'locales');
const CHAMADA = /(?<![\w.])(?:t|traduz|chave)\(\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")/g;
const confere = process.argv.includes('--confere');

function arquivos(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /(?<!\.test|\.d)\.tsx?$/.test(nome) ? [caminho] : [];
  });
}

const chaves = new Map();
for (const arq of arquivos(RAIZ)) {
  const texto = readFileSync(arq, 'utf8');
  for (const m of texto.matchAll(CHAMADA)) {
    const chave = (m[1] ?? m[2]).replaceAll('\\n', '\n').replace(/\\(['"\\])/g, '$1');
    if (!chaves.has(chave)) chaves.set(chave, relative(RAIZ, arq).replaceAll('\\', '/'));
  }
}

for (const m of mensagensDoServidor()) if (!chaves.has(m)) chaves.set(m, 'api');

/* ---------- DICIONARIOS ---------- */

const ordenadas = [...chaves.keys()].sort((a, b) => a.localeCompare(b, 'pt'));
const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, '');
const lacunas = (x) => [...x.matchAll(/\{\{\w+\}\}|<\/?\d+>/g)].map((m) => m[0]).sort().join(' ');
let atrasado = false;
let incompleto = false;

for (const idioma of ['en', 'es']) {
  const arq = join(LOCALES, idioma + '.json');
  const antes = JSON.parse(readFileSync(arq, 'utf8'));
  const depois = {};
  for (const k of ordenadas) {
    const formas = Object.keys(antes).filter((x) => x !== k && base(x) === k);
    if (!formas.length) depois[k] = antes[k] ?? '';
    for (const f of formas) depois[f] = antes[f];
  }
  const falta = Object.values(depois).filter((v) => !v).length;
  if (falta && confere) incompleto = true;
  for (const [k, v] of Object.entries(depois)) {
    const pt = new Set(lacunas(base(k)).split(' '));
    const sobra = v ? lacunas(v).split(' ').filter((x) => x && !pt.has(x)) : [];
    if (sobra.length) {
      incompleto = true;
      console.error(`${idioma}: ${JSON.stringify(k)} tem ${sobra.join(' ')} a mais`);
    }
  }
  const texto = JSON.stringify(depois, null, 2) + '\n';
  const mudou = texto !== readFileSync(arq, 'utf8').replaceAll('\r\n', '\n');
  if (mudou && !confere) writeFileSync(arq, texto);
  if (mudou && confere) atrasado = true;
  if (process.argv.includes('--lista')) for (const [k, v] of Object.entries(depois)) if (!v) console.log(chaves.get(base(k)) + '\t' + JSON.stringify(k));
  console.log(`${idioma}: ${Object.keys(depois).length} textos, ${falta} por traduzir${mudou ? (confere ? ', desatualizado' : ', atualizado') : ''}`);
}
if (incompleto) {
  console.error('Todo texto de tela nasce nos tres idiomas: traduza os que faltam em en.json e es.json (--lista mostra quais).');
  process.exitCode = 1;
}
if (atrasado) {
  console.error('Rode "npm run i18n" para atualizar os dicionarios.');
  process.exit(1);
}
