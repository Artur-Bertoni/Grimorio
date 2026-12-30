import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/* ---------- MENSAGENS QUE A API DEVOLVE ---------- */

const JAVA = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'api', 'src', 'main', 'java');
const COMECO =
  /new (?:\w+\.)?(?:IllegalArgumentException|IllegalStateException|SemAcessoException|LimiteDeMovimento|Falhou)\(|\bfalha = (?=")|"erro", |super\(|(?:ERRO|MSG|NAO|SO)_?\w* = (?=")|return (?="[a-zà-ú]+ [^"]*";)|case \d+ -> /g; // NOSONAR
const FORA = /Railway|SHA-256|HMAC|base64|CHAVE_CONFIG|S3_|^\{\{1\}\}$|^[A-Z_]+$|^(campanha|mapa|conflito|personagens|aviso)$|senhas comuns|cifrar|^application|\.json$|indisponível/; // NOSONAR

function arquivos(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return nome.endsWith('.java') ? [caminho] : [];
  });
}

function literal(s, i) {
  let texto = '';
  let j = i + 1;
  for (; s[j] !== '"'; j++) {
    if (s[j] === '\\') j++;
    texto += s[j];
  }
  return { texto, fim: j };
}

function argumentoCru(s, inicio) {
  let fundo = 0;
  let i = inicio;
  while (i < s.length) {
    const c = s[i];
    if (c === '"') i = literal(s, i).fim;
    else if ('([{'.includes(c)) fundo++;
    else if (')]}'.includes(c)) fundo--;
    if (fundo < 0 || (fundo === 0 && (c === ',' || c === ';'))) break;
    i++;
  }
  return s.slice(inicio, i);
}

function primeiroArgumento(s, inicio) {
  const cru = argumentoCru(s, inicio);
  const partes = [];
  let fundo = 0;
  let expr = '';
  const solta = () => {
    if (expr.trim()) partes.push({ expr: expr.trim() });
    expr = '';
  };
  const poe = (l) => {
    if (fundo === 0 && !expr.trim()) partes.push({ texto: l.texto });
    else expr += '"' + l.texto + '"';
    return l.fim;
  };
  let i = 0;
  while (i < cru.length) {
    const c = cru[i];
    if (c === '"') i = poe(literal(cru, i));
    else if (fundo === 0 && c === '+') solta();
    else expr += c;
    if (c !== '"') fundo += Number('([{'.includes(c)) - Number(')]}'.includes(c));
    i++;
  }
  solta();
  return partes;
}

function frases(partes) {
  if (partes.length === 1 && partes[0].expr) {
    return partes[0].expr.includes('?') ? [...partes[0].expr.matchAll(/"([^"]{8,})"/g)].map((m) => m[1]) : [];
  }
  let n = 0;
  return [partes.map((p) => p.texto ?? `{{${++n}}}`).join('')];
}

export function mensagensDoServidor() {
  const achadas = new Set(['pedido inválido', 'algo deu errado; tente de novo']);
  for (const arq of arquivos(JAVA)) {
    const s = readFileSync(arq, 'utf8').replaceAll('\r\n', '\n');
    for (const m of s.matchAll(COMECO)) {
      for (const f of frases(primeiroArgumento(s, m.index + m[0].length))) {
        if (/[a-zà-ú]{3}/.test(f) && !FORA.test(f)) achadas.add(f);
      }
    }
  }
  return achadas;
}
