import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

/* ---------- ARQUIVOS ---------- */

const raiz = resolve(process.argv[2] ?? 'web/app/src');
const EXTENSOES = ['.ts', '.tsx'];

function arquivos(pasta) {
  const lista = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) lista.push(...arquivos(caminho));
    else if (EXTENSOES.some((e) => nome.endsWith(e)) && !nome.endsWith('.d.ts')) lista.push(caminho);
  }
  return lista;
}

function resolveImport(de, alvo) {
  if (!alvo.startsWith('.') && !alvo.startsWith('@/')) return null;
  const base = alvo.startsWith('@/') ? resolve(raiz, alvo.slice(2)) : resolve(dirname(de), alvo);
  const tentativas = [base, ...EXTENSOES.map((e) => base + e), ...EXTENSOES.map((e) => join(base, 'index' + e))];
  return tentativas.find((t) => existsSync(t) && statSync(t).isFile() && EXTENSOES.some((e) => t.endsWith(e))) ?? null;
}

/* ---------- IMPORTS QUE RODAM NA CARGA ---------- */

const COM_FROM = /^\s*(import|export)\s+(type\s+)?([^;]*?)\s+from\s+['"]([^'"]+)['"]/gm;
const SO_EFEITO = /^\s*import\s+['"]([^'"]+)['"]/gm;

function soTipos(lista) {
  const chaves = /^\{([^{}]*)\}$/.exec(lista.trim());
  if (!chaves) return false;
  const nomes = chaves[1].split(',').map((n) => n.trim()).filter(Boolean);
  return nomes.length > 0 && nomes.every((n) => n.startsWith('type '));
}

function dependencias(arquivo) {
  const texto = readFileSync(arquivo, 'utf8');
  const alvos = new Set();
  for (const m of texto.matchAll(COM_FROM)) {
    if (m[2] || soTipos(m[3])) continue;
    const r = resolveImport(arquivo, m[4]);
    if (r) alvos.add(r);
  }
  for (const m of texto.matchAll(SO_EFEITO)) {
    const r = resolveImport(arquivo, m[1]);
    if (r) alvos.add(r);
  }
  return [...alvos];
}

/* ---------- CICLOS (TARJAN) ---------- */

const grafo = new Map(arquivos(raiz).map((a) => [a, dependencias(a)]));
let contador = 0;
const indice = new Map();
const menor = new Map();
const pilha = [];
const naPilha = new Set();
const ciclos = [];

function visita(v) {
  indice.set(v, contador);
  menor.set(v, contador);
  contador++;
  pilha.push(v);
  naPilha.add(v);
  for (const w of grafo.get(v) ?? []) {
    if (!indice.has(w)) {
      visita(w);
      menor.set(v, Math.min(menor.get(v), menor.get(w)));
    } else if (naPilha.has(w)) {
      menor.set(v, Math.min(menor.get(v), indice.get(w)));
    }
  }
  if (menor.get(v) !== indice.get(v)) return;
  const grupo = [];
  let w;
  do {
    w = pilha.pop();
    naPilha.delete(w);
    grupo.push(w);
  } while (w !== v);
  if (grupo.length > 1 || (grafo.get(v) ?? []).includes(v)) ciclos.push(grupo);
}

for (const v of grafo.keys()) if (!indice.has(v)) visita(v);

/* ---------- RESULTADO ---------- */

const nome = (a) => relative(raiz, a).replaceAll('\\', '/');
if (ciclos.length === 0) {
  console.log(`Sem ciclos de import na carga (${grafo.size} arquivos).`);
} else {
  console.log(`${ciclos.length} grupo(s) de arquivos que se importam em ciclo na carga:`);
  for (const grupo of ciclos) {
    const membros = new Set(grupo);
    console.log('');
    for (const a of grupo.sort((x, y) => nome(x).localeCompare(nome(y)))) {
      const para = grafo.get(a).filter((b) => membros.has(b)).map(nome);
      console.log(`  ${nome(a)} -> ${para.join(', ')}`);
    }
  }
  process.exitCode = 1;
}
