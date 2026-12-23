import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const APP = resolve(AQUI, '../../web/app');
const SRC = join(APP, 'src');
const ASSETS = join(APP, 'dist', 'assets');
const { SourceMapConsumer } = createRequire(join(APP, 'package.json'))('source-map-js');

if (!process.argv[2]) {
  console.log('uso: COBERTURA=cobertura.json node test.mjs; depois node coverage.mjs cobertura.json [--arquivos]');
  process.exit(1);
}

/* ---------- O QUE O NAVEGADOR RODOU ---------- */

const rodou = new Map();
for (const c of JSON.parse(readFileSync(process.argv[2], 'utf8'))) rodou.set(c.nome, new Uint8Array(Buffer.from(c.cob, 'base64')));

/* ---------- DE VOLTA AOS ARQUIVOS DE src/ ---------- */

const linhas = new Map();
const marca = (fonte, linha, coberta) => {
  if (!linhas.has(fonte)) linhas.set(fonte, new Map());
  const l = linhas.get(fonte);
  l.set(linha, (l.get(linha) || false) || coberta);
};

for (const nome of readdirSync(ASSETS).filter((n) => n.endsWith('.js') && existsSync(join(ASSETS, n + '.map')))) {
  const codigo = readFileSync(join(ASSETS, nome), 'utf8');
  const inicio = [0];
  for (let i = 0; i < codigo.length; i++) if (codigo[i] === '\n') inicio.push(i + 1);
  const cob = rodou.get(nome);
  const mapa = new SourceMapConsumer(JSON.parse(readFileSync(join(ASSETS, nome + '.map'), 'utf8')));
  mapa.eachMapping((m) => {
    if (!m.source) return;
    const fonte = resolve(ASSETS, m.source);
    if (!fonte.startsWith(SRC + sep)) return;
    const pos = inicio[m.generatedLine - 1] + m.generatedColumn;
    marca(relative(SRC, fonte).split(sep).join('/'), m.originalLine, cob ? cob[pos] === 2 : false);
  });
}

/* ---------- POR MÓDULO ---------- */

const porModulo = new Map();
const porArquivo = [];
for (const [fonte, l] of linhas) {
  const total = l.size;
  const cobertas = [...l.values()].filter(Boolean).length;
  porArquivo.push({ fonte, total, cobertas });
  const partes = fonte.split('/');
  const mod = partes.length < 2 ? '(raiz)' : ['features', 'shared'].includes(partes[0]) && partes.length > 2 ? partes[0] + '/' + partes[1] : partes[0];
  const m = porModulo.get(mod) || { total: 0, cobertas: 0, arquivos: 0 };
  m.total += total;
  m.cobertas += cobertas;
  m.arquivos++;
  porModulo.set(mod, m);
}
const pc = (c, t) => (t ? Math.round((100 * c) / t) : 0);
let T = 0, C = 0;
console.log('modulo'.padEnd(22) + 'arquivos'.padStart(9) + 'linhas'.padStart(9) + '  cobertura');
for (const [mod, m] of [...porModulo].sort((a, z) => a[0].localeCompare(z[0]))) {
  T += m.total;
  C += m.cobertas;
  console.log(mod.padEnd(22) + String(m.arquivos).padStart(9) + String(m.total).padStart(9) + String(pc(m.cobertas, m.total)).padStart(10) + '%');
}
console.log('TOTAL'.padEnd(22) + String(porArquivo.length).padStart(9) + String(T).padStart(9) + String(pc(C, T)).padStart(10) + '%');
const filtro = process.argv.find((a) => a.startsWith('--so='));
if (filtro) {
  const re = new RegExp(filtro.slice(5), 'i');
  for (const a of porArquivo.filter((x) => re.test(x.fonte))) console.log('  ' + String(pc(a.cobertas, a.total)).padStart(3) + '%  ' + a.fonte + ' (' + a.total + ')');
}
if (process.argv.includes('--arquivos')) {
  console.log('\nmenos cobertos (com 30 linhas ou mais):');
  for (const a of porArquivo.filter((x) => x.total >= 30).sort((x, y) => x.cobertas / x.total - y.cobertas / y.total).slice(0, 25))
    console.log('  ' + String(pc(a.cobertas, a.total)).padStart(3) + '%  ' + a.fonte + ' (' + a.total + ')');
}
