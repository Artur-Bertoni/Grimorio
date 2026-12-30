#!/usr/bin/env node
import http from 'node:http';
import zlib from 'node:zlib';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErroHttp, lerCookies, montaModelo } from './templates.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = normalize(join(AQUI, '..', '..', 'web', 'site'));
const APP = normalize(process.env.DIST || join(AQUI, '..', '..', 'web', 'app', 'dist'));
const iPorta = process.argv.indexOf('--porta');
const PORTA = iPorta > 0 ? Number(process.argv[iPorta + 1]) : 8099;

/* ---------- imagens e pdfs de teste ---------- */

const TAB = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c >>> 0;
});
const crc = b => {
  let c = 0xffffffff;
  for (const x of b) {
    c = TAB[(c ^ x) & 255] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};
function png(r, g, b) {
  const bloco = (tipo, dados) => {
    const corpo = Buffer.concat([Buffer.from(tipo), dados]);
    const tam = Buffer.alloc(4); tam.writeUInt32BE(dados.length);
    const soma = Buffer.alloc(4); soma.writeUInt32BE(crc(corpo));
    return Buffer.concat([tam, corpo, soma]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(8, 0); ihdr.writeUInt32BE(8, 4); ihdr[8] = 8; ihdr[9] = 2;
  const linha = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: 8 }, () => [r, g, b]).flat())]);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr), bloco('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: 8 }, () => linha)))), bloco('IEND', Buffer.alloc(0))]);
}
const IMGS = {
  'pc-1.png': png(180, 40, 40), 'pc-1-hover.png': png(90, 20, 20),
  'pc-2.png': png(40, 120, 180), 'pc-2-hover.png': png(20, 60, 90),
  'pc-3.png': png(200, 170, 60), 'pc-3-hover.png': png(100, 85, 30),
  'ficha-1.png': png(60, 60, 60), 'npc-1.png': png(120, 60, 160), 'pista-1.png': png(30, 150, 110),
};
function pdfDeTeste(n, linhas) {
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'], kids = [];
  for (let i = 1; i <= n; i++) {
    const txt = linhas ? linhas.map((l, k) => 'BT /F1 14 Tf 60 ' + (520 - k * 30) + ' Td (' + l + ') Tj ET').join('\n')
      : 'BT /F1 48 Tf 60 400 Td (Pagina ' + i + ') Tj ET';
    const conteudo = objs.length + 1;
    objs.push('<< /Length ' + txt.length + ' >>\nstream\n' + txt + '\nendstream',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 595] /Contents ' + conteudo + ' 0 R /Resources << /Font << /F1 3 0 R >> >> >>');
    kids.push(objs.length + ' 0 R');
  }
  objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>';
  let s = '%PDF-1.4\n'; const off = [];
  objs.forEach((o, i) => { off.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = s.length;
  s += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  s += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  return Buffer.from(s, 'latin1');
}
const PDF3 = pdfDeTeste(3);
function silencio(seg) {
  const n = 8000 * seg, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const SOM = silencio(60);
const PDF_FICHA = pdfDeTeste(1, ['Nome: Lia', 'Conceito: Batedora', 'Forca: 3', 'Vida: 7/10']);
const PDF_IMAGEM = pdfDeTeste(1, []);
const MASCARA = 'data:image/png;base64,' + png(255, 255, 255).toString('base64');

/* ---------- estado ---------- */

const GUIA_TESTE = readFileSync(join(AQUI, 'test-campaign.json'), 'utf8');
const GUIA_BRANCO = JSON.stringify({ versao: 3, campanha: { titulo: '', sistema: '' },
  elenco: { personagens: [], npcs: [], locais: [], pistas: [] }, sessoes: [], trilhaCategorias: [] });

const CAMPS = [
  { id: 1, nome: 'Campanha de teste', sistema: 'Sistema de teste', papel: 'MESTRE', arquivada: false, rolagensAbertas: true,
    sessao: JSON.stringify({ tipo: 'proxima', rotulo: 'Sessão', n: 1, titulo: 'A chegada' }) },
  { id: 2, nome: 'Mesa em branco', sistema: '', papel: 'MESTRE', arquivada: false },
  { id: 3, nome: 'Onde eu jogo', sistema: 'Outro sistema', papel: 'JOGADOR', arquivada: false,
    sessao: JSON.stringify({ tipo: 'ultima', rotulo: 'Capítulo', n: 4, titulo: 'O porão' }) },
];
if (process.env.SEMENTE) {
  let s = Number(process.env.SEMENTE) || 1;
  Math.random = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}
let ST = {}, ROLAGENS = {}, FICHAS = {}, TRILHA = {};
let MAPAS = {}, TURNOS = {}, MAPA_SEQ = 500, SEM_SSE = false;
const SSE = {}, AVISOS_SSE = {};
const listaDe = (obj, k) => { obj[k] ??= []; return obj[k]; };
const conjuntoDe = (obj, k) => { obj[k] ??= new Set(); return obj[k]; };

function mapasIniciais() {
  TURNOS = {};
  const grid = { tipo: 'quadrado', tam: 70, ox: 0, oy: 0, opac: 0.35, escala: 1.5, unidade: 'm', diagonal: '121' };
  MAPAS = {
    3: [{ id: 31, nome: 'Pensao por dentro', imagem: 'img/pc-2.png', largura: 1400, altura: 980, grid, regras: { quem: 'dono' }, ativo: true, ordem: 0, seq: 3, cenaId: '',
      els: [{ id: 301, tipo: 'TOKEN', camada: 'personagens', dono: 1, visivel: true, bloqueado: false, ordem: 0, dados: { x: 455, y: 315, tam: 1, rot: 0, nome: 'Minha heroina', img: 'img/npc-1.png' } },
            { id: 302, tipo: 'TOKEN', camada: 'personagens', dono: 0, visivel: true, bloqueado: false, ordem: 1, dados: { x: 735, y: 455, tam: 1, rot: 90, nome: 'Guarda', img: '' } },
            { id: 303, tipo: 'TOKEN', camada: 'personagens', dono: 0, visivel: false, bloqueado: false, ordem: 2, dados: { x: 105, y: 105, tam: 2, rot: 0, nome: 'Emboscada', img: '', npcId: 'n1' } }] }],
  };
}
function socialInicial() {
  const jogadora = { id: 2, nome: 'Jogadora', login: 'jogadora', foto: null };
  const rubia = { id: 5, nome: 'Rúbia', login: 'rubia', foto: 'f5' };
  return {
    amigos: [{ ...jogadora, naoLidas: 1, online: true }],
    recebidos: [], enviados: [], bloqueados: [],
    outras: [{ id: 7, nome: 'Iara', login: 'iara', foto: null, naoLidas: 1, podeEscrever: false }],
    conversas: {
      2: [{ id: 1, de: 2, texto: 'Oi! Sábado tem sessão?', em: Date.now() - 36e5, lida: false }],
      7: [{ id: 3, de: 7, texto: 'Convite para A Casa no Rio', em: Date.now() - 9e5, lida: false, convite: { id: 13, nome: 'A Casa no Rio', sistema: 'Sistema de teste', capa: false, tema: 'cinza', membro: false } }],
    },
    pendencias: { pedidos: [], decididos: [], amizades: [] },
    convidada: { id: 13, nome: 'A Casa no Rio', sistema: 'Sistema de teste', resumo: 'Uma casa que só aparece na cheia.', frequencia: 'Domingos', capa: false, tema: 'cinza', vagas: 0, jogadores: 1, lotada: false, mestre: { id: 7, nome: 'Iara', login: 'iara', foto: null }, situacao: '' },
    grupos: [{ id: 51, nome: 'Mesa de sábado', foto: null, dono: 1, membros: 2, naoLidas: 1, ultima: Date.now() - 18e5 }],
    grupoPessoas: { 51: [1, 2] },
    grupoMsgs: { 51: [{ id: 1, de: 2, nome: 'Jogadora', texto: 'Quem leva os dados?', em: Date.now() - 18e5 }] },
    pedidos: { 1: [{ id: 41, usuario: { id: 6, nome: 'Tomé', login: 'tome', foto: null }, mensagem: 'Jogo há dois anos e adoro investigação.', em: Date.now() - 72e5 }] },
    publicas: [
      { id: 11, nome: 'A Torre de Cinzas', sistema: 'Sistema de teste', resumo: 'Uma torre que some ao amanhecer e um mapa que muda sozinho.', frequencia: 'Sábados à noite', capa: false, tema: 'grimorio', vagas: 5, jogadores: 2, lotada: false, mestre: rubia, situacao: '' },
      { id: 12, nome: 'Lua Cheia', sistema: 'Outro sistema', resumo: 'Lobisomens numa vila pequena.', frequencia: 'Quinzenal', capa: false, tema: 'luar', vagas: 3, jogadores: 3, lotada: true, mestre: rubia, situacao: '' },
    ],
  };
}
const CONTA_SSE = new Set();

function zera() {
  ROLAGENS = {}; FICHAS = {}; TRILHA = {}; mapasIniciais();
  for (let i = CAMPS.length - 1; i >= 0; i--) if (CAMPS[i].criada) CAMPS.splice(i, 1);
  for (const c of CAMPS) { c.capa = ''; c.rolagensAbertas = true; if (c.papel === 'MESTRE') Object.assign(c, { publica: false, vagas: 0, resumoPublico: '', frequencia: '', escondeLotada: false, jogadores: 1 }); }
  const mesaVazia = () => ({ json: JSON.stringify({ resumos: [], ev: [], npcs: [], locais: [], at: 0 }), versao: 1 });
  ST = {
    agenda: [],
    guia: {
      1: { json: GUIA_TESTE, versao: 1 },
      2: { json: GUIA_BRANCO, versao: 1 },
    },
    mesa: {
      1: mesaVazia(), 2: mesaVazia(),
      3: { json: JSON.stringify({ titulo: 'Onde eu jogo', tema: 'luar',
        locais: [{ id: 'l9', nome: 'Pensao', img: 'img/npc-1.png', desc: 'Onde todos dormem.' }], resumos: [{ n: 1, titulo: 'O começo', data: '25/01/2026', texto: 'Aconteceu muita coisa.' }],
        ev: [], npcs: [{ id: 'n9', nome: 'Liberado', img: 'img/npc-1.png', desc: 'Um rosto conhecido.' }], at: 1 }), versao: 1 },
    },
    perfil: { id: 1, login: 'mestre', nome: 'Mestre de teste', admin: true, iaConfigurada: false, termosAceitosEm: Date.now(), emailConfirmado: false, envioEmail: false, foto: null, bio: '', sistemas: [], perfilTodas: false, telefone: '', discord: null, semSenha: false, discordDisponivel: true, google: null, googleDisponivel: true, mostraWhatsapp: true, mostraDiscord: true, mostraGoogle: false, perfilTema: '' },
    senha: 'segredo123',
    imgs: Object.keys(IMGS).sort((a, b) => a.localeCompare(b)),
    docs: [{ id: 50, abrev: 'LB', nome: 'Livro de regras', paginas: 120, tamanho: 1048576, publico: false }],
    faixas: [{ id: 60, chave: 'chuva', nome: 'Chuva', cat: 'Ambiente', tamanho: 2097152 },
             { id: 61, chave: 'luta', nome: 'Luta', cat: 'Combate', tamanho: 3145728 }],
    membros: [{ usuarioId: 1, nome: 'Mestre de teste', login: 'mestre', papel: 'MESTRE', dono: true },
              { usuarioId: 2, nome: 'Jogadora', login: 'jogadora', papel: 'JOGADOR', dono: false }],
    linkConvite: 'tok1', mural: [], notas: '', seq: 100, suporte: [], cheio: false, social: socialInicial(),
    conquistas: { insignias: [], esconde: false, valores: {}, avisados: null }, apoiadores: [], denuncias: [], bloqueios: {}, registro: [], bloqueado: null,
    admCamps: [
      { id: 1, nome: 'Campanha de teste', sistema: 'd20 genérico', mestres: ['Mestre de teste'], dono: 'Mestre de teste', jogadores: 1, arquivos: 12, bytes: 9e8, conectados: 1, criadaEm: Date.now() - 864e6, acessadaEm: Date.now() - 36e5, arquivada: false },
      { id: 2, nome: 'Mesa em branco', sistema: '', mestres: ['Mestre de teste'], dono: 'Mestre de teste', jogadores: 0, arquivos: 3, bytes: 4e8, conectados: 0, criadaEm: Date.now() - 864e5, acessadaEm: Date.now() - 432e5, arquivada: false },
      { id: 9, nome: 'Mesa abandonada', sistema: '', mestres: [], dono: null, jogadores: 2, arquivos: 0, bytes: 0, conectados: 0, criadaEm: Date.now() - 3e10, acessadaEm: null, arquivada: false }],
  };
}
zera();

/* ---------- respostas ---------- */

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8', '.map': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const CSP = readFileSync(join(AQUI, '..', '..', 'web', 'config', 'Caddyfile'), 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1];
const NAO_ACHEI = 'não encontrado', TRANCADO = 'Está trancado: destranque para mexer.', NAO_E_SEU = 'este token não é seu para mover';

function envia(res, code, corpo, ct = 'application/json; charset=utf-8') {
  if (corpo !== null && typeof corpo === 'object' && !Buffer.isBuffer(corpo)) corpo = JSON.stringify(corpo);
  const b = Buffer.isBuffer(corpo) ? corpo : Buffer.from(corpo ?? '');
  const cab = { 'Content-Type': ct, 'Content-Length': b.length, 'Set-Cookie': 'XSRF-TOKEN=t0; Path=/' };
  if (ct.startsWith('text/html')) cab['Content-Security-Policy'] = CSP;
  res.writeHead(code, cab);
  res.end(b);
}
const sem = res => { res.writeHead(204, { 'Set-Cookie': 'XSRF-TOKEN=t0; Path=/' }); res.end(); return true; };
const nega = (res, code, erro, codigo) => { envia(res, code, codigo ? { erro, codigo } : { erro }); return true; };
const ok = res => envia(res, 200, { ok: true });
const lerCorpo = req => new Promise(fim => { const p = []; req.on('data', d => p.push(d)); req.on('end', () => fim(Buffer.concat(p))); });
const json = b => { try { return JSON.parse(b.toString('utf8') || '{}'); } catch { return {}; } };
const busca = req => new URLSearchParams(req.url.split('?')[1] || '');
const catalogo = cid => ({
  docs: ST.docs.map(d => ({ ...d, url: `/midia/c${cid}/pdf/${d.abrev}.pdf` })),
  faixas: ST.faixas.map(f => ({ ...f, url: `/midia/c${cid}/audio/${f.chave}.mp3` })),
  imagens: ST.imgs.map((n, i) => ({ id: i + 1, nome: n, chave: n, arquivo: 'img/' + n, tamanho: 64, url: `/midia/c${cid}/img/${n}` })),
  base: `/midia/c${cid}/`,
});
const avisa = (cid, ev) => { for (const r of (AVISOS_SSE[cid] || [])) r.write('event: campanha\ndata: ' + JSON.stringify(ev) + '\n\n'); };
const sseEnvia = (cid, ev) => { for (const r of (SSE[cid] || [])) r.write('event: mapa\ndata: ' + JSON.stringify(ev) + '\n\n'); };

/* ---------- dados ---------- */

const ESCOLHA = { kh: (o, k) => o.slice(-k), kl: (o, k) => o.slice(0, k), dl: (o, k) => o.slice(k), dh: (o, k) => o.slice(0, o.length - k) };
const somaTexto = s => {
  if (!s) return '';
  return (s > 0 ? ' + ' : ' - ') + Math.abs(s);
};
const extremoDe = (f, l) => {
  if (f.every(x => x === l)) return 1;
  return f.every(x => x === 1) ? -1 : 0;
};
function rolaStub(formula) {
  const m = /^(\d*)d(\d+)(?:(kh|kl|dh|dl)(\d+))?([+-]\d+)?$/.exec(String(formula).toLowerCase().replaceAll(/\s+/g, ''));
  if (!m) return null;
  const q = Number(m[1] || 1), l = Number(m[2]), soma = Number(m[5] || 0);
  const v = Array.from({ length: q }, () => 1 + Math.floor(Math.random() * l));
  const ficam = m[3] ? ESCOLHA[m[3]](v.slice().sort((a, b) => a - b), Number(m[4])) : v.slice();
  return { formula: q + 'd' + l + (m[3] ? m[3] + m[4] : '') + (m[5] || ''), detalhe: '[' + v.join(', ') + ']' + somaTexto(soma),
    valor: ficam.reduce((a, b) => a + b, 0) + soma, lados: l, extremo: extremoDe(ficam, l) };
}
function novaRolagem(res, cid, r) {
  listaDe(ROLAGENS, cid).unshift(r);
  avisa(cid, { tipo: 'rolagem' });
  envia(res, 200, r);
}

/* ---------- mapa: regras ---------- */

const segCruza = (a, b, c, d) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
const mestreEm = cid => CAMPS.find(x => x.id === Number(cid))?.papel !== 'JOGADOR';
const mapaJson = (m, mestre) => { const { els, hist, ...r } = m; if (!mestre) { delete r.cenaId; delete r.imagem; } return r; };
const camadaTrancada = (m, e) => (m.regras.trancadas || []).includes(e.camada);
const trancadoPorSi = (m, e) => !!e.bloqueado || camadaTrancada(m, e);
const presoPeloMapa = (m, e) => !!m.regras.trancaTudo && e.tipo !== 'FOG' && (e.tipo !== 'TOKEN' || !['personagens', 'npcs'].includes(e.camada));
const trancado = (m, e) => trancadoPorSi(m, e) || presoPeloMapa(m, e);
const soPorta = (e, b) => e.tipo === 'PAREDE' && Object.keys(b.dados || {}).every((k) => k === 'aberta') && !b.camada;
const destranca = (m, e, bloqueado) => bloqueado === false && e.bloqueado && !camadaTrancada(m, e);
const podeMover = (m, e, mestre) => mestre ? !trancado(m, e) : (e.tipo === 'TOKEN' && e.visivel && !trancado(m, e) && (e.dono === ST.perfil.id || e.dados.livre || m.regras.quem === 'todos'));
const portaAberta = w => w.dados.kind === 'porta' && w.dados.aberta;
const barraPassagem = w => w.tipo === 'PAREDE' && !portaAberta(w);
const barraVisao = w => w.tipo === 'PAREDE' && w.dados.kind !== 'janela' && !portaAberta(w);
const cruzaParede = (mp, a, b, filtro) => mp.els.filter(filtro).some(w => w.dados.pts.some((q, i) => i && segCruza(w.dados.pts[i - 1], q, a, b)));
const fogDe = m => m.regras.fog || 'nenhum';
const VE_DONO = ['desl', 'usado', 'visao', 'visaoFicha'], VE_VIDA = ['vida', 'vidaMax'];
function camposDoJogador(r, e) {
  const fica = new Set(['x', 'y', 'tam', 'rot', 'nome', 'img', 'marcas']);
  if (r.meu || r.podeMover) VE_DONO.forEach(k => fica.add(k));
  if (r.meu || e.dados.vidaPublica) VE_VIDA.forEach(k => fica.add(k));
  for (const k of Object.keys(r.dados)) {
    if (!fica.has(k)) delete r.dados[k];
  }
}
const elJson = (m, e, mestre) => {
  const r = { ...e, dados: { ...e.dados }, meu: e.dono === ST.perfil.id, podeMover: podeMover(m, e, mestre) };
  if (!mestre) {
    if (e.tipo === 'TOKEN') camposDoJogador(r, e);
    delete r.bloqueado;
  }
  return r;
};
const dentroDe = (f, x, y) => {
  const [a, b] = f.dados.pts;
  return x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]) && y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1]);
};
const tokenVe = (mp, t, x, y) => t.tipo === 'TOKEN' && t.visivel && t.dono === ST.perfil.id
  && Math.hypot(t.dados.x - x, t.dados.y - y) <= (t.dados.visao ?? mp.regras.visaoPadrao ?? 6) * mp.grid.tam
  && !cruzaParede(mp, [t.dados.x, t.dados.y], [x, y], barraVisao);
const jogadorVe = (mp, x, y) => {
  if (fogDe(mp) === 'nenhum') return true;
  let r = false;
  for (const f of mp.els.filter(e => e.tipo === 'FOG' && e.dados.forma === 'retangulo')) {
    if (dentroDe(f, x, y)) r = !!f.dados.revela;
  }
  if (r || fogDe(mp) !== 'visao') return r;
  return mp.els.some(t => tokenVe(mp, t, x, y));
};
const chegaAoJogador = (mp, e) => e.visivel && e.tipo !== 'PAREDE' && e.tipo !== 'FOG' && (e.tipo !== 'TOKEN' || e.dono === ST.perfil.id || jogadorVe(mp, e.dados.x, e.dados.y));
function vistaDe(mp) {
  const v = { modo: fogDe(mp), cel: 10, cols: Math.ceil(mp.largura / 10), lins: Math.ceil(mp.altura / 10), paredes: mp.els.some(e => e.tipo === 'PAREDE') };
  if (fogDe(mp) !== 'nenhum') v.png = MASCARA;
  if (mp.imagem) {
    const cols = Math.ceil(mp.largura / 512), lins = Math.ceil(mp.altura / 512);
    v.tiles = { lado: 512, w: mp.largura, h: mp.altura, cols, lins, v: Array.from({ length: cols * lins }, () => 'sf') };
  }
  return v;
}
const casasEntre = (mp, a, b) => {
  const T = mp.grid.tam, dx = Math.abs(b.x - a.x) / T, dy = Math.abs(b.y - a.y) / T;
  if (mp.grid.diagonal === 'eu') return Math.hypot(dx, dy);
  const p = Math.round(dx), q = Math.round(dy);
  return mp.grid.diagonal === '1' ? Math.max(p, q) : Math.max(p, q) + Math.floor(Math.min(p, q) / 2);
};
const registra = (mp, op, e, antes) => {
  mp.hist ||= [];
  mp.hist.push({ seq: mp.seq, usuario: ST.perfil.id, op, id: e.id, antes: antes ? structuredClone(antes) : null, depois: op === 'remover' ? null : structuredClone(e), desfeito: false });
};
const trocaVar = (e, v) => {
  const x = (e.dados.vars || []).find(q => q.id === v);
  if (x) { e.dados.variante = x.id; e.dados.img = x.img; }
};

/* ---------- ficha e token ---------- */

const veToken = (cid, mp, e) => mestreEm(cid) || (e.visivel && (mp.ativo || e.dono === ST.perfil.id));
function tokensDaFicha(cid, fid) {
  const out = [];
  for (const mp of MAPAS[cid] || []) {
    for (const e of mp.els.filter(x => x.tipo === 'TOKEN' && x.dados.fichaId === fid && veToken(cid, mp, x))) {
      out.push({ id: e.id, mapa: mp.id, mapaNome: mestreEm(cid) || mp.ativo ? mp.nome : null, ativo: mp.ativo, nome: e.dados.nome || '', img: e.dados.img || '',
        visivel: e.visivel, vinculo: !!e.dados.vinculo, podeSoltar: mestreEm(cid) || e.dono === ST.perfil.id });
    }
  }
  return out;
}
function variacoesDe(conteudo) {
  if (Array.isArray(conteudo.tokens)) return conteudo.tokens.filter(v => v?.img);
  return conteudo.token ? [{ id: 't', nome: '', img: conteudo.token }] : [];
}
function vesteToken(d, conteudo) {
  const vs = variacoesDe(conteudo);
  if (!vs.length) {
    delete d.vars; delete d.variante;
    if (conteudo.img) d.img = conteudo.img;
    return;
  }
  const v = vs.find(x => x.id === d.variante) || vs[0];
  d.vars = vs.map(x => ({ id: x.id, nome: x.nome || '', img: x.img })); d.variante = v.id; d.img = v.img;
}
const conteudoDe = f => { try { return JSON.parse(f.json); } catch { return {}; } };
function soltaToken(cid, id, res) {
  for (const mp of MAPAS[cid] || []) {
    for (const e of mp.els.filter(x => x.id === id)) {
      for (const k of ['fichaId', 'vinculo', 'vars', 'variante']) delete e.dados[k];
      mp.seq++;
    }
  }
  return sem(res);
}
function ligaToken(cid, f, b, res) {
  const conteudo = conteudoDe(f), mp = (MAPAS[cid] || []).find(x => x.id === Number(b.mapa));
  if (!mp || (!mestreEm(cid) && !mp.ativo)) return nega(res, 404, NAO_ACHEI);
  let e;
  if (b.elemento == null) {
    e = { id: ++MAPA_SEQ, tipo: 'TOKEN', camada: 'personagens', dono: ST.perfil.id, visivel: true, bloqueado: false, ordem: mp.els.length,
      dados: { x: mp.largura / 2, y: mp.altura / 2, tam: 1, rot: 0, nome: f.nome, img: '', fichaId: f.id, vinculo: true } };
    mp.els.push(e);
  } else {
    e = mp.els.find(x => x.id === Number(b.elemento));
    if (!e) return nega(res, 404, NAO_ACHEI);
    Object.assign(e.dados, { fichaId: f.id, vinculo: true });
  }
  vesteToken(e.dados, conteudo);
  mp.seq++;
  envia(res, 200, elJson(mp, e, mestreEm(cid)));
  return true;
}
function rotaFichaTokens(M, p, b, res) {
  const m = p.match(/^\/api\/c\/(\d+)\/fichas\/(\d+)\/(tokens|imagem)(?:\/(\d+))?$/);
  if (!m) return false;
  const cid = m[1], f = (FICHAS[cid] || []).find(x => x.id === Number(m[2]));
  if (!f) return nega(res, 404, NAO_ACHEI);
  if (m[3] === 'imagem') { envia(res, 200, { arquivo: 'img/ficha-' + f.id + '.png' }); return true; }
  if (M === 'GET') { envia(res, 200, tokensDaFicha(cid, f.id)); return true; }
  if (M === 'DELETE') return soltaToken(cid, Number(m[4]), res);
  return ligaToken(cid, f, b, res);
}

/* ---------- mapa: rotas ---------- */

function mapaEventos(c) {
  if (SEM_SSE) return nega(c.res, 404, 'sem SSE agora');
  c.res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
  conjuntoDe(SSE, c.cid).add(c.res);
  c.req.on('close', () => SSE[c.cid].delete(c.res));
  const at = c.lista.find(x => x.ativo);
  c.res.write('event: mapa\ndata: ' + JSON.stringify({ tipo: 'ola', ativo: at ? at.id : null }) + '\n\n');
  return true;
}
const camadaPadrao = x => {
  if (x.camada) return x.camada;
  if (x.tipo === 'DESENHO') return 'decoracao';
  return x.tipo === 'TOKEN' || !x.tipo ? 'personagens' : 'cenario';
};
function novoMapa(b, lista) {
  const novo = { id: ++MAPA_SEQ, nome: b.nome || 'Mapa sem nome', imagem: b.imagem || '', largura: b.imagem ? 1400 : 2100, altura: b.imagem ? 980 : 1400,
    grid: { tipo: 'quadrado', tam: 70, ox: 0, oy: 0, opac: 0.35, escala: 1.5, unidade: 'm', diagonal: '121', ...b.grid },
    regras: { quem: 'dono', ...b.regras }, ativo: false, ordem: lista.length, seq: 0, cenaId: '', els: [] };
  (b.elementos || []).forEach((x, i) => novo.els.push({ id: ++MAPA_SEQ, tipo: x.tipo || 'TOKEN', camada: camadaPadrao(x),
    dono: 0, visivel: x.tipo === 'PAREDE' || x.visivel !== false, bloqueado: false, ordem: i, dados: { ...x.dados } }));
  lista.push(novo);
  return novo;
}
function mapaLista(c) {
  if (c.M === 'GET') { envia(c.res, 200, c.lista.filter(x => c.mestre || x.ativo).map(x => mapaJson(x, c.mestre))); return true; }
  if (c.M === 'POST' && c.mestre) { envia(c.res, 200, mapaJson(novoMapa(c.b, c.lista), true)); return true; }
  return nega(c.res, 403, 'so o mestre', 'proibido');
}
function zeraUsados(mp) {
  let n = 0;
  for (const e of mp.els.filter(x => x.dados.usado > 0)) { e.dados.usado = 0; n++; }
  return n;
}
function mapaTurno(c) {
  const { M, b, cid } = c, at = c.lista.find(x => x.ativo);
  TURNOS[cid] ??= { ativo: false, rodada: 0 };
  const T = TURNOS[cid];
  let novo = M === 'POST';
  if (M === 'PUT') {
    const ativo = !!b.ativo && (b.ids || []).length > 0;
    novo = ativo && (!T.ativo || b.rodada !== T.rodada);
    T.ativo = ativo; T.rodada = ativo ? b.rodada : 0;
  }
  const n = c.mestre && at && novo ? zeraUsados(at) : 0;
  if (at && (novo || n)) at.seq++;
  const ev = { tipo: 'turno', mapa: at ? at.id : null, rodada: T.rodada, novo };
  if (at) ev.seq = at.seq;
  if (M === 'PUT') Object.assign(ev, { comIni: true, ini: b.ini || {} });
  sseEnvia(cid, ev);
  envia(c.res, 200, M === 'POST' ? { zerados: n } : { novo, rodada: T.rodada });
  return true;
}
function mapaGet(c) {
  const { mp, mestre } = c, desde = busca(c.req).get('desde');
  if (desde != null && Number(desde) === mp.seq) { envia(c.res, 200, { seq: mp.seq, igual: true }); return true; }
  const r = { seq: mp.seq, mapa: mapaJson(mp, mestre), elementos: mp.els.filter(e => mestre || chegaAoJogador(mp, e)).map(e => elJson(mp, e, mestre)) };
  if (!mestre) r.vista = vistaDe(mp);
  envia(c.res, 200, r);
  return true;
}
const juntaRegras = (velhas, novas) => ({ ...velhas, ...novas, trancadas: novas.trancadas || velhas.trancadas || [], fog: novas.fog || velhas.fog || 'nenhum' });
function mapaPut(c) {
  for (const k of ['nome', 'imagem', 'grid', 'regras', 'cenaId'].filter(x => c.b[x] != null)) {
    c.mp[k] = k === 'regras' ? juntaRegras(c.mp.regras, c.b[k]) : c.b[k];
  }
  c.mp.seq++;
  envia(c.res, 200, mapaJson(c.mp, true));
  return true;
}
function mapaSemAcao(c) {
  if (c.M === 'GET') return mapaGet(c);
  if (!c.mestre) return nega(c.res, 403, 'so o mestre', 'proibido');
  if (c.M === 'PUT') return mapaPut(c);
  if (c.M === 'DELETE') { MAPAS[c.cid] = c.lista.filter(x => x !== c.mp); return sem(c.res); }
  return false;
}
function mapaRota(c) {
  const { mp, b } = c, t = mp.els.find(x => x.id === b.id);
  if (!t || (!c.mestre && !podeMover(mp, t, false))) return nega(c.res, 403, NAO_E_SEU, 'proibido');
  const o = [t.dados.x, t.dados.y], d = [b.x, b.y];
  if (c.mestre || !cruzaParede(mp, o, d, barraPassagem)) { envia(c.res, 200, { livre: true }); return true; }
  const w = mp.els.find(x => barraPassagem(x) && x.dados.pts.some((q, i) => i && segCruza(x.dados.pts[i - 1], q, o, d)));
  const ponta = w.dados.pts.reduce((a, q) => (q[1] > a[1] ? q : a));
  envia(c.res, 200, { pts: [o, [ponta[0], ponta[1] + 35], d] });
  return true;
}
function mapaPing(c) {
  sseEnvia(c.cid, { tipo: 'ping', mapa: c.mp.id, x: c.b.x, y: c.b.y, quem: ST.perfil.nome || 'Alguem', meu: false });
  return sem(c.res);
}
function linhaHistorico(mp, h) {
  const a = h.antes?.dados, d = h.depois?.dados;
  const l = { seq: h.seq, em: new Date().toISOString(), quem: ST.perfil.nome || 'Alguem', operacao: h.op, elemento: h.id,
    nome: d?.nome || a?.nome || d?.rotulo || a?.rotulo || '', tipo: (h.depois || h.antes)?.tipo || 'TOKEN', desfeito: h.desfeito, meu: h.usuario === ST.perfil.id };
  if (a && d && (a.x !== d.x || a.y !== d.y)) l.casas = casasEntre(mp, a, d);
  return l;
}
function mapaHistorico(c) {
  const linhas = (c.mp.hist || []).filter(h => c.mestre || h.usuario === ST.perfil.id).slice().reverse().map(h => linhaHistorico(c.mp, h));
  envia(c.res, 200, linhas);
  return true;
}
const desfazivel = h => h.usuario === ST.perfil.id && !h.desfeito && ['criar', 'mudar', 'remover'].includes(h.op);
function voltaMudanca(e, h, mestre) {
  if (mestre) {
    Object.assign(e, { dono: h.antes.dono, visivel: h.antes.visivel, camada: h.antes.camada, bloqueado: h.antes.bloqueado, dados: structuredClone(h.antes.dados) });
    return;
  }
  for (const k of ['x', 'y'].filter(x => x in h.antes.dados)) e.dados[k] = h.antes.dados[k];
  e.dados.usado = Math.max(0, (e.dados.usado || 0) - Math.max(0, (h.depois.dados.usado || 0) - (h.antes.dados.usado || 0)));
}
function desfazUm(c, h) {
  const { mp } = c;
  h.desfeito = true;
  let e = mp.els.find(x => x.id === h.id), saiu = false;
  if (h.op === 'criar') { mp.els = mp.els.filter(x => x !== e); saiu = true; }
  else if (h.op === 'mudar' && e) voltaMudanca(e, h, c.mestre);
  else if (h.op === 'remover' && !e) {
    e = { ...structuredClone(h.antes), id: ++MAPA_SEQ };
    mp.els.push(e);
    for (const x of mp.hist.filter(q => q.id === h.id)) x.id = e.id;
  }
  return e ? { id: e.id, el: saiu ? null : elJson(mp, e, c.mestre) } : null;
}
function mapaDesfazer(c) {
  const { mp } = c, alvo = c.b.seq == null ? null : Number(c.b.seq);
  const h0 = (mp.hist || []).slice().reverse().find(x => desfazivel(x) && (alvo == null || x.seq === alvo));
  if (!h0) return nega(c.res, alvo == null ? 409 : 404, 'não há nada seu para desfazer');
  const rs = mp.hist.filter(x => desfazivel(x) && x.seq === h0.seq).map(h => desfazUm(c, h)).filter(Boolean);
  mp.seq++; registra(mp, 'desfazer', { id: h0.id }, null);
  const r = { seq: mp.seq, ...rs[0] };
  if (rs.length > 1) r.outros = rs.slice(1);
  envia(c.res, 200, r);
  return true;
}
function mapaAtivo(c) {
  const liga = c.b.ativo !== false;
  for (const x of c.lista) x.ativo = liga && x === c.mp;
  envia(c.res, 200, { ativo: liga ? c.mp.id : null });
  return true;
}
function mudaUmDoLote(mp, it, out) {
  const e = mp.els.find(x => x.id === it.id);
  if (!e) throw new Error('nao achado');
  if (trancado(mp, e) && !destranca(mp, e, it.bloqueado)) throw new Error(TRANCADO);
  const antes = structuredClone(e);
  if (it.remover) {
    mp.els = mp.els.filter(x => x !== e); registra(mp, 'remover', e, e); out.push({ id: e.id, removido: true });
    return;
  }
  Object.assign(e.dados, it.dados || {});
  for (const k of ['visivel', 'camada', 'bloqueado'].filter(x => it[x] != null)) e[k] = it[k];
  registra(mp, 'mudar', e, antes); out.push(elJson(mp, e, true));
}
function elementosEmLote(c) {
  const { mp } = c, antesTudo = structuredClone(mp.els);
  mp.seq++;
  try {
    const out = [];
    for (const it of c.b.itens || []) mudaUmDoLote(mp, it, out);
    for (const el of out) sseEnvia(c.cid, el.removido ? { tipo: 'some', seq: mp.seq, mapa: mp.id, id: el.id } : { tipo: 'elemento', seq: mp.seq, mapa: mp.id, el });
    envia(c.res, 200, { seq: mp.seq, itens: out });
  } catch (err) {
    mp.els = antesTudo; mp.seq--;
    envia(c.res, 409, { erro: err.message });
  }
  return true;
}
function poeElemento(c, e) {
  c.mp.els.push(e); c.mp.seq++; registra(c.mp, 'criar', e, null);
  envia(c.res, 200, elJson(c.mp, e, true));
  return true;
}
function novoDesenho(c, d) {
  if (!['linha', 'circulo', 'retangulo', 'poligono', 'marca', 'livre'].includes(d.forma) || !Array.isArray(d.pts) || !d.pts.length) return nega(c.res, 400, 'forma de desenho inválida');
  return poeElemento(c, { id: ++MAPA_SEQ, tipo: 'DESENHO', camada: c.b.camada || 'decoracao', dono: 0, visivel: c.b.visivel !== false, bloqueado: !!c.b.bloqueado, ordem: c.mp.els.length,
    dados: { forma: d.forma, pts: d.pts, cor: d.cor || 'ouro', esp: d.esp || 3, preench: d.preench || 0, rotulo: d.rotulo || '' } });
}
function dadosDaNevoa(d) {
  const r = { forma: d.forma, pts: d.pts, revela: d.revela !== false };
  if (d.forma === 'traco') Object.assign(r, { larg: d.larg || 70, ponta: d.ponta || 'redondo', suave: d.suave !== false });
  return r;
}
function novaParedeOuNevoa(c, d) {
  const { b } = c;
  const valida = Array.isArray(d.pts) && d.pts.length >= (d.forma === 'traco' ? 1 : 2) && (b.tipo === 'PAREDE' || ['retangulo', 'circulo', 'poligono', 'traco'].includes(d.forma));
  if (!valida) return nega(c.res, 400, 'forma inválida');
  return poeElemento(c, { id: ++MAPA_SEQ, tipo: b.tipo, camada: 'cenario', dono: 0, visivel: true, bloqueado: !!b.bloqueado, ordem: c.mp.els.length,
    dados: b.tipo === 'PAREDE' ? { kind: d.kind || 'parede', aberta: !!d.aberta && d.kind === 'porta', pts: d.pts } : dadosDaNevoa(d) });
}
function dadosDoToken(mp, d) {
  const r = { x: d.x ?? mp.largura / 2, y: d.y ?? mp.altura / 2, tam: d.tam || 1, rot: d.rot || 0, nome: d.nome || 'Token', img: d.img || '' };
  if (d.fichaId != null) Object.assign(r, { fichaId: d.fichaId, vinculo: d.vinculo !== false });
  if (d.npcId) r.npcId = d.npcId;
  if (d.vidaMax) Object.assign(r, { vidaMax: d.vidaMax, vida: d.vida ?? d.vidaMax });
  if (d.vidaMax && d.vidaCampo) r.vidaCampo = d.vidaCampo;
  return r;
}
function criaElemento(c) {
  const { b } = c, d = b.dados || {};
  if (b.tipo === 'DESENHO') return novoDesenho(c, d);
  if (b.tipo === 'PAREDE' || b.tipo === 'FOG') return novaParedeOuNevoa(c, d);
  return poeElemento(c, { id: ++MAPA_SEQ, tipo: 'TOKEN', camada: b.camada || (d.npcId ? 'npcs' : 'personagens'), dono: b.dono ?? 0, visivel: b.visivel !== false, bloqueado: false,
    ordem: c.mp.els.length, dados: dadosDoToken(c.mp, d) });
}
function mestreMuda(c, e, d) {
  const { mp, b } = c;
  const livre = soPorta(e, b) && !trancadoPorSi(mp, e);
  if (!livre && trancado(mp, e) && !destranca(mp, e, b.bloqueado)) { nega(c.res, 409, TRANCADO); return false; }
  const resto = { ...d };
  delete resto.variante; delete resto.vars;
  Object.assign(e.dados, resto);
  if (d.variante != null) trocaVar(e, d.variante);
  for (const k of ['visao', 'visaoFicha'].filter(x => e.dados[x] === null || e.dados[x] === '')) delete e.dados[k];
  if (e.tipo === 'PAREDE' && e.dados.kind !== 'porta') e.dados.aberta = false;
  for (const k of ['dono', 'visivel', 'bloqueado'].filter(x => b[x] != null)) e[k] = b[k];
  if (b.camada) e.camada = b.camada;
  if (e.dados.vidaMax === 0) { delete e.dados.vidaMax; delete e.dados.vida; }
  if (Array.isArray(e.dados.marcas) && !e.dados.marcas.length) delete e.dados.marcas;
  return true;
}
function jogadorMove(c, e, d) {
  const { mp } = c, x0 = e.dados.x, y0 = e.dados.y, x1 = d.x ?? x0, y1 = d.y ?? y0, desl = e.dados.desl || 0;
  if (cruzaParede(mp, [x0, y0], [x1, y1], barraPassagem) && !(c.b.trajeto || []).length) {
    nega(c.res, 409, 'Há uma parede no caminho: não há por onde passar até lá.', 'parede');
    return null;
  }
  let passou = false;
  if (desl > 0 && (x0 !== x1 || y0 !== y1)) {
    const custo = casasEntre(mp, { x: x0, y: y0 }, { x: x1, y: y1 }) * mp.grid.escala, usado = e.dados.usado || 0;
    passou = custo > desl - usado + 1e-6;
    if (passou && mp.regras.limite === 'bloqueio') {
      nega(c.res, 409, 'Esse movimento custa ' + custo + ' ' + mp.grid.unidade + ' e restam ' + (desl - usado) + ' neste turno.', 'limite-de-movimento');
      return null;
    }
    e.dados.usado = usado + custo;
  }
  e.dados.x = x1; e.dados.y = y1;
  if (fogDe(mp) !== 'nenhum') setTimeout(() => sseEnvia(c.cid, { tipo: 'vista', seq: mp.seq, mapa: mp.id }), 50);
  return passou;
}
function donoMexe(c, e, faz) {
  const antes = structuredClone(e);
  faz();
  c.mp.seq++; registra(c.mp, 'mudar', e, antes);
  envia(c.res, 200, elJson(c.mp, e, false));
  return true;
}
function mudaElemento(c, e) {
  const { mp, mestre } = c, d = c.b.dados || {}, dono = !mestre && e.dono === ST.perfil.id;
  if (dono && 'variante' in d) return donoMexe(c, e, () => trocaVar(e, d.variante));
  if (dono && ('vida' in d || 'marcas' in d)) {
    return donoMexe(c, e, () => {
      if (d.vida != null) e.dados.vida = Math.min(d.vida, e.dados.vidaMax || d.vida);
      if (d.marcas) e.dados.marcas = d.marcas;
    });
  }
  if (!mestre && !podeMover(mp, e, mestre)) return nega(c.res, 403, NAO_E_SEU, 'proibido');
  const antes = structuredClone(e);
  let passou = false;
  if (mestre) {
    if (!mestreMuda(c, e, d)) return true;
  } else {
    passou = jogadorMove(c, e, d);
    if (passou === null) return true;
  }
  mp.seq++; registra(mp, 'mudar', e, antes);
  const r = elJson(mp, e, mestre);
  if (passou) r.passou = true;
  envia(c.res, 200, r);
  return true;
}
function mapaElementos(c) {
  if (c.M === 'PUT' && c.mestre && !c.elId) return elementosEmLote(c);
  if (c.M === 'POST' && c.mestre) return criaElemento(c);
  const e = c.mp.els.find(x => String(x.id) === c.elId && (c.mestre || x.visivel));
  if (!e) return nega(c.res, 404, NAO_ACHEI);
  if (c.M === 'PUT') return mudaElemento(c, e);
  if (c.M !== 'DELETE' || !c.mestre) return false;
  if (trancado(c.mp, e)) return nega(c.res, 409, TRANCADO);
  c.mp.els = c.mp.els.filter(x => x !== e); c.mp.seq++; registra(c.mp, 'remover', e, e);
  envia(c.res, 200, { seq: c.mp.seq });
  return true;
}
const ACOES_MAPA = {
  '': mapaSemAcao,
  rota: c => c.M === 'POST' && mapaRota(c),
  ping: c => c.M === 'POST' && mapaPing(c),
  leva: c => c.M === 'POST' && c.mestre && sem(c.res),
  historico: c => c.M === 'GET' && mapaHistorico(c),
  desfazer: c => c.M === 'POST' && mapaDesfazer(c),
  ativo: c => c.mestre && mapaAtivo(c),
  elementos: mapaElementos,
};
function mapaTile(tl, res) {
  const mp = (MAPAS[tl[1]] || []).find(x => String(x.id) === tl[2]);
  if (!mp || (!mestreEm(tl[1]) && !mp.ativo)) return nega(res, 404, NAO_ACHEI);
  envia(res, 200, IMGS['pc-2.png'], 'image/png');
  return true;
}
function rotaMapa(M, p, b, req, res) {
  const tl = p.match(/^\/api\/c\/(\d+)\/mapas\/(\d+)\/tile\/(\d+)\/(\d+)$/);
  if (tl) return mapaTile(tl, res);
  const m = p.match(/^\/api\/c\/(\d+)\/mapas(?:\/(\w+))?(?:\/(elementos|ativo|desfazer|historico|ping|rota|leva))?(?:\/(\d+))?$/);
  if (!m) return false;
  const cid = m[1], c = { M, b, req, res, cid, lista: listaDe(MAPAS, cid), mestre: mestreEm(cid), alvo: m[2], acao: m[3] || '', elId: m[4] };
  if (c.alvo === 'eventos') return mapaEventos(c);
  if (!c.alvo) return mapaLista(c);
  if (c.alvo === 'turno' && (M === 'POST' || M === 'PUT')) return mapaTurno(c);
  c.mp = c.lista.find(x => String(x.id) === c.alvo);
  if (!c.mp || (!c.mestre && !c.mp.ativo)) return nega(res, 404, NAO_ACHEI);
  return ACOES_MAPA[c.acao](c) || nega(res, 403, 'sem permissão', 'proibido');
}
function moveDeOutro(cid) {
  const mp = (MAPAS[cid] || []).find(x => x.ativo);
  if (!mp) return null;
  const e = mp.els.find(x => x.id === 302);
  e.dados.x += 70; mp.seq++;
  sseEnvia(cid, { tipo: 'elemento', seq: mp.seq, mapa: mp.id, el: elJson(mp, e, mestreEm(cid)) });
  return e.dados.x;
}

/* ---------- respostas fixas ---------- */

function metricasDeTeste() {
  const porDia = {};
  for (let i = 0; i < 12; i++) porDia[new Date(Date.now() - i * 864e5).toISOString().slice(0, 10)] = 40 - i * 3;
  return { dias: 30, porDia, porEvento: { 'tela:mesa': 92, 'tela:campanha': 55, 'tela:configuracoes': 126,
    'tela:escolher': 58, 'site:inicio': 33, 'site:apoie': 4, 'acao:antiga': 2 } };
}
const sistemaDeTeste = () => ({
  armazenamento: { cofre: 'bucket midia-teste', remoto: true, pendentes: ST.migrado ? 0 : 2, noVolume: 7.5e8, limite: 5368709120, modelos: 8192, livre: 8e9, total: 10e9, usado: 1.5e9, economizado: 3.2e8, compartilhados: 4,
    porCampanha: [{ id: 1, nome: 'Campanha de teste', arquivos: 12, bytes: 9e8, compartilhados: 2 }, { id: 2, nome: 'Mesa em branco', arquivos: 3, bytes: 4e8, compartilhados: 2 }] },
  sistema: { banco: 'H2 2.2.224', volumeDir: '/data/midia', java: '25.0.1', memoriaUsada: 2e8, memoriaMax: 5.12e8, noArDesde: Date.now() - 90000000,
    contas: 3, campanhas: 3, suporteNaoEnviado: ST.suporte.length, suporteAberto: ST.suporte.filter(x => !x.resolvido).length, conectados: 2,
    urlPublica: 'https://grimorio.exemplo.com', iaConfigurada: false, emailConfigurado: true },
  deploy: { servico: 'Grimório', ambiente: 'production', commit: 'dafd2931c0ffee', ramo: 'main', mensagem: 'web acha a api pela rede privada',
    privado: 'grimorio.railway.internal' } });
const USUARIOS = [
  { id: 1, login: 'mestre', nome: 'Mestre de teste', admin: true, ativo: true, campanhas: 2, criadaEm: Date.UTC(2026, 10, 3) },
  { id: 2, login: 'jogadora', nome: 'Jogadora de teste', admin: false, ativo: true, campanhas: 1, criadaEm: Date.UTC(2026, 11, 20) },
  { id: 3, login: 'antiga', nome: 'Conta antiga', admin: false, ativo: false, campanhas: 0, criadaEm: Date.UTC(2026, 0, 15) }];
const CONFIG_ADMIN = { iaConfigurada: true, iaModelo: '', emailProvedor: 'smtp', smtpHost: 'smtp.exemplo.com', smtpPorta: '587', smtpSenhaSalva: true, emailChaveSalva: false, emailConfigurado: true, discordId: '', discordSegredoSalvo: false, discordVolta: 'http://127.0.0.1:8099/api/publico/discord/volta', googleId: '', googleSegredoSalvo: false, googleVolta: 'http://127.0.0.1:8099/api/publico/google/volta', iaLigada: true, emailLigado: true, discordLigado: true, googleLigado: true };
const ROLAGEM_BASE = { minha: false, formula: '1d20', lados: 20, extremo: 0, publica: true, pedidoId: null };

/* ---------- rotas da campanha ---------- */

function avisosAoVivo(c) {
  if (SEM_SSE) return envia(c.res, 404, { erro: 'sem SSE agora' });
  c.res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
  const cid = c.m[1];
  conjuntoDe(AVISOS_SSE, cid).add(c.res);
  c.req.on('close', () => AVISOS_SSE[cid].delete(c.res));
  c.res.write('event: campanha\ndata: ' + JSON.stringify({ tipo: 'ola' }) + '\n\n');
}
function trilhaDe(cid) {
  const t = TRILHA[cid];
  if (!t) return { tocando: false };
  const f = ST.faixas.find(x => x.id === t.id);
  if (!f) return { tocando: false };
  const pos = t.tocando ? t.pos + (Date.now() - t.em) / 1000 : t.pos;
  return { id: f.id, nome: f.nome, url: `/midia/c${cid}/audio/${f.chave}.mp3`, tocando: t.tocando, pos, repete: t.repete };
}
function trocaTrilha(cid, b) {
  ST.ultTrilha = b;
  if (b.id == null) delete TRILHA[cid];
  else TRILHA[cid] = { id: Number(b.id), tocando: !!b.tocando, pos: Number(b.pos) || 0, repete: !!b.repete, em: Date.now() };
  avisa(cid, { tipo: 'trilha' });
}
function paredesDeTeste(c) {
  const mp = (MAPAS[c.m[1]] || []).find(x => x.ativo), t = mp.els.find(x => x.id === 301), g = mp.els.find(x => x.id === 302);
  t.dados.desl = 0; mp.regras.limite = 'aviso'; g.dados.x = t.dados.x + 210; g.dados.y = t.dados.y;
  mp.els.push({ id: ++MAPA_SEQ, tipo: 'PAREDE', camada: 'cenario', dono: 0, visivel: true, bloqueado: false, ordem: mp.els.length,
    dados: { kind: 'parede', aberta: false, pts: [[t.dados.x + 105, t.dados.y - 210], [t.dados.x + 105, t.dados.y + 210]] } });
  mp.regras.fog = 'visao'; mp.seq++;
  ok(c.res);
}
function entraNoStub(c) {
  const f = new URLSearchParams(c.bruto.toString('utf8'));
  if (f.get('senha') !== 'certa!1') return nega(c.res, 401, 'login ou senha inválidos');
  if (f.get('login') === 'bloqueada') return envia(c.res, 401, { erro: 'esta conta está bloqueada', codigo: 'conta-bloqueada', motivo: 'Ofensas na conversa.', ate: Date.now() + 26 * 36e5 });
  if (f.get('login') === 'duas' && !f.get('codigo')) { ST.segundaEtapa = true; return nega(c.res, 401, 'digite o código do app autenticador', 'duas-etapas'); }
  if (f.get('login') === 'duas' && f.get('codigo') !== '123456') return nega(c.res, 401, 'código errado ou vencido', 'codigo-errado');
  c.res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Set-Cookie': ['XSRF-TOKEN=t0; Path=/', 'GRIMORIO_LEMBRAR=teste; Path=/'] });
  c.res.end('{}');
}
function levaDeTeste(c) {
  const mp = (MAPAS[c.m[1]] || []).find(x => x.ativo);
  const manda = (resta) => {
    if (mp && !SSE[c.m[1]]?.size && resta > 0) return setTimeout(() => manda(resta - 1), 100);
    if (mp) sseEnvia(c.m[1], { tipo: 'leva', mapa: mp.id, x: 140, y: 140, z: 2 });
    envia(c.res, 200, { ok: !!mp });
  };
  manda(50);
}
function deslDeTeste(c) {
  const mp = (MAPAS[c.m[1]] || []).find(x => x.ativo), e = mp.els.find(x => x.id === 301);
  e.dados.desl = 3; e.dados.usado = 0; mp.regras.limite = c.m[2]; mp.hist = []; mp.seq++;
  ok(c.res);
}
function donoDaFicha(c) {
  const f = (FICHAS[c.m[1]] || []).find(x => x.id === Number(c.m[2]));
  if (!f) return envia(c.res, 404, {});
  const quem = ST.membros.find(x => x.usuarioId === (Number(c.b.usuario) || ST.perfil.id)) || ST.membros[0];
  Object.assign(f, { donoId: quem.usuarioId, dono: quem.nome, jogador: quem.papel !== 'MESTRE', minha: quem.usuarioId === ST.perfil.id });
  envia(c.res, 200, f);
}
function visaoDe(conteudo) {
  const v = conteudo.visao;
  return v == null || v === '' ? null : Number(v);
}
function gravaFicha(c) {
  const f = (FICHAS[c.m[1]] || []).find(x => x.id === Number(c.m[2]));
  if (!f) return envia(c.res, 404, {});
  f.nome = c.b.nome || f.nome; f.json = c.b.json || f.json;
  const conteudo = conteudoDe(f), v = visaoDe(conteudo);
  for (const mp of MAPAS[c.m[1]] || []) {
    for (const e of mp.els.filter(x => x.tipo === 'TOKEN' && x.dados.fichaId === f.id && x.dados.vinculo)) {
      if (v == null) delete e.dados.visaoFicha;
      else e.dados.visaoFicha = v;
      vesteToken(e.dados, conteudo);
      mp.seq++;
    }
  }
  ok(c.res);
}
function gravaDocumento(c) {
  const [, cid, chave] = c.m;
  ST[chave][cid] ??= { json: '{}', versao: 0 };
  const d = ST[chave][cid];
  d.json = c.b.json || '{}'; d.versao += 1;
  if (chave === 'mesa') avisa(cid, { tipo: 'mesa', versao: d.versao });
  envia(c.res, 200, { versao: d.versao });
}
function mudaMidia(c) {
  const id = Number(c.m[1]), b = c.b, d = ST.docs.find(x => x.id === id), fx = ST.faixas.find(x => x.id === id);
  if (d && b.publico != null) d.publico = !!b.publico;
  if (d && b.nome) d.nome = b.nome;
  if (fx && b.categoria) fx.cat = b.categoria;
  if (fx && b.nome) fx.nome = b.nome;
  ok(c.res);
}
const CAMPOS_DO_PERFIL = {
  bio: (v) => String(v).trim(), perfilTema: String, email: (v) => v, perfilTodas: Boolean, mostraWhatsapp: Boolean, mostraDiscord: Boolean, mostraGoogle: Boolean,
};
function gravaPerfil(b) {
  for (const k of ['nome', 'idioma', 'fuso']) if (b[k]) ST.perfil[k] = b[k];
  for (const [k, vira] of Object.entries(CAMPOS_DO_PERFIL)) if (b[k] != null) ST.perfil[k] = vira(b[k]);
  if (Array.isArray(b.sistemas)) ST.perfil.sistemas = b.sistemas;
}
function gravaTelefone(t) {
  if (t && !/^\+?\d{8,15}$/.test(t)) return false;
  const comPais = t.startsWith('+') ? t : '+55' + t;
  ST.perfil.telefone = t ? comPais : '';
  return true;
}
function mudaPerfil(c) {
  const b = c.b;
  if (b.senhaNova && b.senhaAtual !== ST.senha) return envia(c.res, 403, { erro: 'a senha atual nao confere' });
  const trocaEmail = b.email != null && String(b.email).trim().toLowerCase() !== String(ST.perfil.email || '').toLowerCase();
  if (trocaEmail && !b.senhaNova && b.senhaAtual !== ST.senha) return nega(c.res, 403, 'para trocar o e-mail, confirme a senha atual', 'senha-atual');
  if (b.senhaNova) ST.senha = b.senhaNova;
  if (b.telefone != null && !gravaTelefone(String(b.telefone).replace(/[\s().-]/g, ''))) {
    return envia(c.res, 400, { erro: 'o telefone precisa do DDD e só de números, como +55 11 91234-5678' });
  }
  gravaPerfil(b);
  if (b.tourVisto) ST.perfil.toursVistos = [...new Set([...(ST.perfil.toursVistos || []), b.tourVisto])];
  envia(c.res, 200, { ...ST.perfil, senhaTrocada: !!b.senhaNova });
}
function criaCampanha(c) {
  const nome = String(c.b.nome || '').trim();
  if (!nome) return envia(c.res, 400, { erro: 'dê um nome à campanha' });
  const id = 100 + (++ST.seq);
  CAMPS.push({ id, nome, sistema: c.b.sistema || '', papel: 'MESTRE', arquivada: false, criada: true });
  ST.guia[id] = { json: '{}', versao: 0 };
  ST.mesa[id] = { json: JSON.stringify({ resumos: [], ev: [], npcs: [], locais: [], at: 0 }), versao: 1 };
  envia(c.res, 200, { id, nome });
}
function mudaCampanha(c) {
  const camp = CAMPS.find(x => x.id === Number(c.m[1])), b = c.b;
  if (camp) {
    camp.nome = b.nome || camp.nome;
    camp.sistema = b.sistema ?? camp.sistema;
    if (b.capa != null) camp.capa = b.capa;
    if (b.rolagensAbertas != null) camp.rolagensAbertas = b.rolagensAbertas;
  }
  ok(c.res);
}
function enviaMidia(c) {
  if (ST.cheio) return envia(c.res, 507, { erro: 'o armazenamento está cheio', codigo: 'armazenamento-cheio' });
  if (c.m[1] !== 'img') return envia(c.res, 200, {});
  const nome = 'enviada-no-teste.png';
  IMGS[nome] ??= png(20, 160, 90);
  if (!ST.imgs.includes(nome)) ST.imgs.push(nome);
  envia(c.res, 200, { id: 999, nome, arquivo: 'img/' + nome });
}
function rolagemNova(c) {
  const camp = CAMPS.find(x => x.id === Number(c.m[1])), mestre = camp.papel === 'MESTRE', b = c.b;
  const s = rolaStub(b.formula || ('1d' + b.lados));
  if (!s) return envia(c.res, 400, { erro: 'nao entendi a rolagem' });
  novaRolagem(c.res, c.m[1], { id: ++ST.seq, autor: ST.perfil.nome, minha: true, mestre, ...s, rotulo: b.rotulo || '',
    publica: mestre ? b.publica !== false : camp.rolagensAbertas !== false, pedido: false, pedidoId: b.pedidoId || null, em: Date.now() });
}
function pedidoNovo(c) {
  const s = rolaStub(c.b.formula);
  if (!s) return envia(c.res, 400, { erro: 'nao entendi a rolagem' });
  novaRolagem(c.res, c.m[1], { id: ++ST.seq, autor: ST.perfil.nome, minha: true, mestre: true, formula: s.formula, detalhe: '', valor: 0, lados: s.lados,
    extremo: 0, rotulo: c.b.rotulo || '', publica: true, pedido: true, pedidoId: null, em: Date.now() });
}
function importaFicha(c) {
  if (!ST.perfil.iaConfigurada) return envia(c.res, 503, { erro: 'a IA nao esta configurada' });
  const imgs = c.b.imagens || [];
  ST.ultImport = { imagens: imgs.length, tam: (imgs[0] || '').length, texto: (c.b.texto || '').length };
  envia(c.res, 200, { nome: 'Da imagem', campos: [{ sec: 'Atributos', rot: 'AGI', tipo: 'num', val: '' }, { sec: 'Atributos', rot: 'FOR', tipo: 'num', val: '' },
    { sec: 'Recursos', rot: 'PV', tipo: 'barra', val: '', max: '' }] });
}
function apagaCampanhaAdmin(c) {
  const camp = ST.admCamps.find(x => x.id === Number(c.m[1]));
  if (!camp) return envia(c.res, 404, {});
  if (camp.mestres.length) return envia(c.res, 409, { erro: 'esta campanha tem mestre' });
  ST.admCamps = ST.admCamps.filter(x => x !== camp);
  sem(c.res);
}
function apagaMidia(c) {
  const id = Number(c.m[1]);
  ST.docs = ST.docs.filter(x => x.id !== id); ST.faixas = ST.faixas.filter(x => x.id !== id);
  if (id <= ST.imgs.length) ST.imgs.splice(id - 1, 1);
  sem(c.res);
}
function imagemDaMidia(c) {
  const d = IMGS[decodeURIComponent(c.m[1])];
  if (d) envia(c.res, 200, d, 'image/png');
  else envia(c.res, 404, 'nao achei', 'text/plain');
}

/* ---------- social ---------- */

function avisaConta(x) {
  for (const r of CONTA_SSE) r.write('event: conta\ndata: ' + JSON.stringify(x) + '\n\n');
}
function eventosDaConta(c) {
  c.res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
  CONTA_SSE.add(c.res);
  c.req.on('close', () => CONTA_SSE.delete(c.res));
  c.res.write(': ola\n\n');
}
function pessoaDoStub(id) {
  const so = ST.social;
  const todos = [...so.amigos, ...so.recebidos, ...so.enviados, ...so.publicas.map(x => x.mestre), ...Object.values(so.pedidos).flat().map(p => p.usuario),
    ...ST.membros.map(m => ({ id: m.usuarioId, nome: m.nome, login: m.login, foto: m.foto || null }))];
  if (id === ST.perfil.id) return { id, nome: ST.perfil.nome, login: ST.perfil.login, foto: ST.perfil.foto };
  return todos.find(p => p.id === id);
}
function perfilDoStub(c) {
  const id = Number(c.m[1]), so = ST.social, p = pessoaDoStub(id);
  if (!p) return envia(c.res, 404, { erro: NAO_ACHEI });
  const eu = id === ST.perfil.id;
  let amizade = 'nenhuma';
  if (eu) amizade = 'eu';
  else if (so.amigos.some(x => x.id === id)) amizade = 'amigo';
  else if (so.enviados.some(x => x.id === id)) amizade = 'enviado';
  else if (so.recebidos.some(x => x.id === id)) amizade = 'recebido';
  else if (so.bloqueados.some(x => x.id === id)) amizade = 'bloqueado';
  const campanhas = eu ? CAMPS.map(x => ({ id: x.id, nome: x.nome, sistema: x.sistema || '', papel: x.papel, publica: !!x.publica, comum: false }))
    : [{ id: 1, nome: 'Campanha de teste', sistema: 'Sistema de teste', papel: 'JOGADOR', publica: false, comum: true }];
  envia(c.res, 200, { id: p.id, nome: p.nome, login: p.login, foto: p.foto || null, selos: selosDoStub(p.id), falaComAdmin: !eu && ST.perfil.admin, bio: eu ? ST.perfil.bio : 'Gosto de mistério e de mesas longas.',
    sistemas: eu ? ST.perfil.sistemas : ['Sistema de teste'], eu, todas: eu ? ST.perfil.perfilTodas : false, campanhas, amizade, desde: Date.now() - 3e10, tema: eu ? ST.perfil.perfilTema || undefined : 'floresta', insignias: insigniasDoStub(eu),
    ...(amizade === 'amigo' ? { contato: { whatsapp: '5511912345678', discord: '123456789012345678', discordNome: 'jogadora' } } : {}) });
}
const CONQUISTAS_STUB = [['sessoes', [1, 10, 50], 3], ['mestra', [1, 3, 10], 2], ['joga', [1, 3, 10], 1], ['dados', [10, 100, 1000], 42],
  ['mapas', [1, 5, 20], 2], ['fichas', [1, 5, 20], 0], ['amigos', [1, 5, 20], 1], ['mensagens', [10, 100, 1000], 0], ['guias', [1, 5, 10], 12]];
function conquistasDoStub() {
  const q = ST.conquistas;
  const conquistas = CONQUISTAS_STUB.map(([id, limiares, v]) => {
    const valor = q.valores[id] ?? v;
    return { id, valor, nivel: limiares.filter(x => valor >= x).length, limiares };
  });
  q.avisados ??= Object.fromEntries(conquistas.map(c => [c.id, c.nivel]));
  const novas = conquistas.filter(c => c.nivel > (q.avisados[c.id] || 0)).map(c => ({ id: c.id, nivel: c.nivel }));
  if (ST.apoiadores.includes(ST.perfil.id) && !q.avisados.apoio) novas.push({ id: 'apoio', nivel: 1 });
  return { conquistas, insignias: q.insignias, esconde: q.esconde, maximo: 5, novas, mostraApoio: q.mostraApoio !== false,
    selos: [{ id: 'admin', tem: ST.perfil.admin }, { id: 'apoio', tem: ST.apoiadores.includes(ST.perfil.id) }] };
}
function conquistasAvisadasStub(c) {
  ST.conquistas.avisados = { ...Object.fromEntries(conquistasDoStub().conquistas.map(x => [x.id, x.nivel])), apoio: ST.apoiadores.includes(ST.perfil.id) ? 1 : 0 };
  ok(c.res);
}
function selosDoStub(id) {
  const l = [];
  if (id === ST.perfil.id ? ST.perfil.admin : USUARIOS.find(u => u.id === id)?.admin) l.push('admin');
  if (ST.apoiadores.includes(id) && (id !== ST.perfil.id || ST.conquistas.mostraApoio !== false)) l.push('apoio');
  return l;
}
function contasDoStub() {
  return USUARIOS.map(u => ({ ...u, foto: null, denuncias: ST.denuncias.filter(d => d.alvo.id === u.id).length, apoiador: ST.apoiadores.includes(u.id),
    ...(ST.bloqueios[u.id] ? { bloqueada: true, bloqueadaAte: ST.bloqueios[u.id].ate, bloqueioMotivo: ST.bloqueios[u.id].motivo } : {}) }));
}
function comSenhaStub(c, faz) {
  if (c.b.senha !== ST.senha) return nega(c.res, 403, 'a senha não confere', 'senha-atual');
  return envia(c.res, 200, faz());
}
function registraStub(acao, alvo, motivo = '') {
  ST.registro.unshift({ id: ST.registro.length + 1, quem: ST.perfil.nome, acao, alvo, motivo, em: Date.now() });
}
function denunciaStub(c) {
  const alvo = pessoaDoStub(Number(c.m[1]));
  if (!alvo) return envia(c.res, 404, { erro: NAO_ACHEI });
  if (!c.b.tipo) return envia(c.res, 400, { erro: 'escolha o motivo' });
  const l = c.b.quantas > 0 ? (ST.social.conversas[c.m[1]] || []).slice(-c.b.quantas) : null;
  const d = { id: ST.denuncias.length + 1, tipo: c.b.tipo, texto: c.b.texto || '', alvo: { id: alvo.id, nome: alvo.nome }, quem: { id: ST.perfil.id, nome: ST.perfil.nome },
    ...(l ? { mensagens: l.map(m => ({ ...m, nome: pessoaDoStub(m.de)?.nome || ST.perfil.nome })) } : {}) };
  ST.denuncias.push(d);
  ST.suporte.push({ assunto: 'Denúncia: ' + alvo.nome, mensagem: d.texto || 'Sem texto.', contato: '', denuncia: d.id });
  ok(c.res);
}
function editaMensagemStub(c) {
  const m = (ST.social.conversas[c.m[1]] || []).find(x => x.id === Number(c.m[2]));
  if (!m || m.de !== ST.perfil.id) return envia(c.res, 404, { erro: NAO_ACHEI });
  Object.assign(m, { texto: String(c.b.texto || '').trim(), editada: true });
  envia(c.res, 200, m);
}
function mudaContaStub(c) {
  const id = Number(c.m[1]);
  if (!USUARIOS.some(u => u.id === id)) return envia(c.res, 404, { erro: NAO_ACHEI });
  if (typeof c.b.apoiador === 'boolean') {
    conquistasDoStub();
    ST.apoiadores = ST.apoiadores.filter(x => x !== id).concat(c.b.apoiador ? [id] : []);
    if (id === ST.perfil.id) avisaConta({ tipo: 'conquista' });
  }
  ST.ultConta = c.b;
  ok(c.res);
}
const nivelDoStub = id => conquistasDoStub().conquistas.find(x => x.id === id)?.nivel || 0;
function escolheConquistasStub(c) {
  if (Array.isArray(c.b.insignias)) {
    const l = [...new Set(c.b.insignias.map(String))];
    if (l.length > 5) return nega(c.res, 400, 'escolha até 5 insígnias');
    if (l.some(i => !nivelDoStub(i))) return nega(c.res, 400, 'essa insígnia ainda não foi conquistada');
    ST.conquistas.insignias = l;
  }
  if (typeof c.b.esconde === 'boolean') ST.conquistas.esconde = c.b.esconde;
  if (typeof c.b.mostraApoio === 'boolean') ST.conquistas.mostraApoio = c.b.mostraApoio;
  envia(c.res, 200, conquistasDoStub());
}
function insigniasDoStub(eu) {
  if (!eu) return [{ id: 'dados', nivel: 2 }];
  return ST.conquistas.esconde ? [] : ST.conquistas.insignias.map(id => ({ id, nivel: nivelDoStub(id) }));
}
function pedeAmizadeStub(c) {
  const so = ST.social, login = String(c.b.login || '').trim().toLowerCase();
  const alvo = c.b.id ? pessoaDoStub(Number(c.b.id)) : [...so.publicas.map(x => x.mestre), ...ST.membros.map(m => ({ id: m.usuarioId, nome: m.nome, login: m.login }))].find(p => p.login === login);
  if (!alvo || alvo.id === ST.perfil.id) return envia(c.res, 404, { erro: 'não achei ninguém com esse login' });
  if (so.amigos.some(x => x.id === alvo.id)) return envia(c.res, 400, { erro: 'vocês já são amigos' });
  so.enviados = [...so.enviados.filter(x => x.id !== alvo.id), { id: alvo.id, nome: alvo.nome, login: alvo.login, foto: alvo.foto || null }];
  so.ultimaNota = c.b.nota || '';
  envia(c.res, 200, { situacao: 'enviado' });
}
function aceitaAmizadeStub(c) {
  const so = ST.social, id = Number(c.m[1]), p = so.recebidos.find(x => x.id === id);
  if (!p) return envia(c.res, 404, { erro: NAO_ACHEI });
  so.recebidos = so.recebidos.filter(x => x.id !== id);
  so.amigos.push({ ...p, naoLidas: 0, online: false });
  ok(c.res);
}
function tiraAmizadeStub(c) {
  const so = ST.social, id = Number(c.m[1]);
  for (const k of ['amigos', 'recebidos', 'enviados']) so[k] = so[k].filter(x => x.id !== id);
  sem(c.res);
}
function bloqueiaStub(c) {
  const so = ST.social, id = Number(c.m[1]), p = pessoaDoStub(id);
  for (const k of ['amigos', 'recebidos', 'enviados']) so[k] = so[k].filter(x => x.id !== id);
  if (p) so.bloqueados.push({ id: p.id, nome: p.nome, login: p.login, foto: p.foto || null });
  ok(c.res);
}
function conversaStub(c) {
  const l = ST.social.conversas[c.m[1]] || [];
  for (const m of l) if (m.de !== ST.perfil.id) m.lida = true;
  const a = ST.social.amigos.find(x => x.id === Number(c.m[1]));
  if (a) a.naoLidas = 0;
  const o = ST.social.outras.find(x => x.id === Number(c.m[1]));
  if (o) o.naoLidas = 0;
  envia(c.res, 200, { mensagens: [...l].reverse(), mais: false, podeEscrever: !o || o.podeEscrever });
}
function mandaMensagemStub(c) {
  const id = Number(c.m[1]);
  if (!ST.social.amigos.some(x => x.id === id)) return envia(c.res, 400, { erro: 'só dá para conversar com amigos' });
  const texto = String(c.b.texto || '').trim();
  if (!texto) return envia(c.res, 400, { erro: 'escreva uma mensagem' });
  const m = { id: ++ST.seq, de: ST.perfil.id, texto, em: Date.now(), lida: false };
  ST.social.conversas[id] ??= [];
  ST.social.conversas[id].push(m);
  envia(c.res, 200, m);
}
const semMestre = p => ({ ...p, mestre: null, situacao: '' });
function publicaStub(c) {
  const id = Number(c.m[1]);
  const k = new URL(c.req.url, 'http://x').searchParams.get('k');
  if (id === 13) {
    const p = ST.social.convidada;
    const convidado = !k && p.situacao !== 'membro' && !!ST.social.conversas[7]?.some(m => m.convite?.id === 13);
    return envia(c.res, 200, { ...p, convidado });
  }
  const p = ST.social.publicas.find(x => x.id === id);
  if (p) return envia(c.res, 200, { ...p, aberta: true });
  const minha = CAMPS.find(x => x.id === id);
  if (!minha) return envia(c.res, 404, { erro: NAO_ACHEI });
  const vagas = minha.vagas || 0, jogadores = minha.jogadores || 0;
  envia(c.res, 200, { id, nome: minha.nome, sistema: minha.sistema || '', resumo: minha.resumoPublico || '', frequencia: minha.frequencia || '', capa: !!minha.capa,
    tema: minha.temaPublico || minha.tema || '', vagas, jogadores, lotada: vagas > 0 && jogadores >= vagas, mestre: null, situacao: 'membro', convidado: false, aberta: !!minha.publica });
}
function entraPorConviteStub(c) {
  const id = Number(c.m[1]);
  const p = id === 13 ? ST.social.convidada : null;
  if (!p) return envia(c.res, 404, { erro: NAO_ACHEI });
  for (const m of ST.social.conversas[7] || []) if (m.convite?.id === id) m.convite.membro = true;
  p.situacao = 'membro';
  if (!CAMPS.some(x => x.id === id)) {
    CAMPS.push({ id, nome: p.nome, sistema: p.sistema, papel: 'JOGADOR', arquivada: false, criada: true });
    ST.mesa[id] = { json: JSON.stringify({ resumos: [], ev: [], npcs: [], locais: [], at: 0 }), versao: 1 };
  }
  ST.ultEntrar = id;
  envia(c.res, 200, { id, nome: p.nome });
}
function pedeEntradaStub(c) {
  const id = Number(c.m[1]);
  const p = id === 13 ? ST.social.convidada : ST.social.publicas.find(x => x.id === id);
  if (!p) return envia(c.res, 404, { erro: NAO_ACHEI });
  if (p.lotada) return envia(c.res, 400, { erro: 'a campanha está sem vagas' });
  p.situacao = c.M === 'DELETE' ? '' : 'pedido';
  ST.ultPedido = { cid: p.id, mensagem: c.b?.mensagem || '', k: c.b?.k || '' };
  if (c.M === 'DELETE') return sem(c.res);
  envia(c.res, 200, { ok: true, situacao: 'pedido' });
}
function decidePedidoStub(c) {
  const cid = c.m[1], l = ST.social.pedidos[cid] || [], p = l.find(x => x.id === Number(c.m[2]));
  if (!mestreEm(cid)) return envia(c.res, 403, { codigo: 'proibido' });
  if (!p) return envia(c.res, 404, { erro: NAO_ACHEI });
  ST.social.pedidos[cid] = l.filter(x => x !== p);
  if (c.m[3] === 'aceitar') ST.membros.push({ usuarioId: p.usuario.id, nome: p.usuario.nome, login: p.usuario.login, papel: 'JOGADOR', dono: false });
  ok(c.res);
}
function divulgaStub(c) {
  const camp = CAMPS.find(x => x.id === Number(c.m[1]));
  if (camp?.papel !== 'MESTRE') return envia(c.res, 403, { codigo: 'proibido' });
  if (c.b.publica && !ST.perfil.email) return envia(c.res, 400, { erro: 'ponha um e-mail na sua conta antes de abrir a campanha', codigo: 'email-necessario' });
  if (c.b.publica && !String(c.b.resumo || '').trim()) return envia(c.res, 400, { erro: 'escreva um resumo antes de abrir a campanha' });
  Object.assign(camp, { publica: !!c.b.publica, vagas: Number(c.b.vagas) || 0, resumoPublico: c.b.resumo || '', frequencia: c.b.frequencia || '', escondeLotada: !!c.b.escondeLotada, temaPublico: c.b.tema || '' });
  ST.ultDivulgacao = c.b;
  ok(c.res);
}

/* ---------- grupos ---------- */

function grupoDoStub(c) {
  const g = ST.social.grupos.find(x => x.id === Number(c.m[1]));
  if (!g) envia(c.res, 404, { erro: NAO_ACHEI });
  return g;
}
function resumoDoGrupo(g) {
  return { ...g, membros: ST.social.grupoPessoas[g.id].length };
}
function detalheDoGrupo(c) {
  const g = grupoDoStub(c);
  if (!g) return;
  envia(c.res, 200, { ...resumoDoGrupo(g), pessoas: ST.social.grupoPessoas[g.id].map(pessoaDoStub).filter(Boolean) });
}
function candidatosDoStub() {
  const ids = new Set([...ST.social.amigos.map(a => a.id), ...ST.membros.map(m => m.usuarioId)]);
  ids.delete(ST.perfil.id);
  return [...ids].map(pessoaDoStub).filter(Boolean).map(p => ({ id: p.id, nome: p.nome, login: p.login, foto: p.foto || null }));
}
function criaGrupoStub(c) {
  const nome = String(c.b.nome || '').trim(), pessoas = (c.b.pessoas || []).map(Number);
  if (!nome) return envia(c.res, 400, { erro: 'dê um nome ao grupo' });
  if (!pessoas.length) return envia(c.res, 400, { erro: 'escolha quem entra no grupo' });
  const g = { id: 100 + (++ST.seq), nome, foto: null, dono: ST.perfil.id, membros: 0, naoLidas: 0, ultima: Date.now() };
  ST.social.grupos.unshift(g);
  ST.social.grupoPessoas[g.id] = [ST.perfil.id, ...pessoas];
  ST.social.grupoMsgs[g.id] = [];
  envia(c.res, 200, resumoDoGrupo(g));
}
function mensagemNoGrupoStub(c) {
  const g = grupoDoStub(c);
  if (!g) return;
  const texto = String(c.b.texto || '').trim();
  if (!texto) return envia(c.res, 400, { erro: 'escreva a mensagem' });
  const m = { id: 100 + (++ST.seq), de: ST.perfil.id, nome: ST.perfil.nome, texto, em: Date.now() };
  ST.social.grupoMsgs[g.id].push(m);
  g.ultima = m.em;
  envia(c.res, 200, m);
}
function saiDoGrupoStub(c) {
  const g = grupoDoStub(c);
  if (!g) return;
  ST.social.grupoPessoas[g.id] = ST.social.grupoPessoas[g.id].filter(x => x !== ST.perfil.id);
  ST.social.grupos = ST.social.grupos.filter(x => x !== g);
  ok(c.res);
}

/* ---------- tabelas de rotas ---------- */

const ROTAS = {
  GET: [
    ['/api/ping', c => envia(c.res, 200, { ok: true, csrf: 't0' })],
    ['/api/sessao', c => (lerCookies(c.req.headers.cookie).VISITANTE ? envia(c.res, 401, { erro: 'não autenticado' }) : envia(c.res, 200, { ...ST.perfil, selos: selosDoStub(ST.perfil.id), campanhas: CAMPS }))],
    ['/api/publico/sessao', c => envia(c.res, 200, { logado: !lerCookies(c.req.headers.cookie).VISITANTE })],
    ['/api/publico/descobrir', c => envia(c.res, 200, ST.social.publicas.map(semMestre))],
    [/^\/api\/publico\/descobrir\/(\d+)$/, c => { const p = ST.social.publicas.find(x => x.id === Number(c.m[1])); return p ? envia(c.res, 200, { ...semMestre(p), aberta: true }) : envia(c.res, 404, { erro: NAO_ACHEI }); }],
    [/^\/api\/publico\/descobrir\/(\d+)\/capa$/, c => envia(c.res, 200, IMGS['pc-2.png'], 'image/png')],
    ['/api/campanhas', c => envia(c.res, 200, CAMPS)],
    ['/api/eu/eventos', eventosDaConta],
    ['/api/eu/pendencias', c => { const p = ST.social.pendencias; envia(c.res, 200, p); }],
    ['/api/eu/conquistas', c => envia(c.res, 200, conquistasDoStub())],
    ['/api/amigos', c => { const so = ST.social; envia(c.res, 200, { amigos: so.amigos, outras: so.outras, recebidos: so.recebidos, enviados: so.enviados, bloqueados: so.bloqueados }); }],
    [/^\/api\/usuarios\/(\d+)\/perfil$/, perfilDoStub],
    ['/api/usuarios/busca', c => {
      const q = (new URL(c.req.url, 'http://x').searchParams.get('q') || '').trim().toLowerCase();
      if (q.length < 3) return envia(c.res, 200, { contas: [] });
      const so = ST.social;
      const todos = [...so.publicas.map(x => x.mestre), ...ST.membros.map(m => ({ id: m.usuarioId, nome: m.nome, login: m.login, foto: null }))];
      const vistos = new Set([ST.perfil.id]);
      const contas = todos.filter(p => p.login && !vistos.has(p.id) && vistos.add(p.id) && (p.login.includes(q) || p.login.startsWith(q.slice(0, 3))))
        .slice(0, 3).map(p => ({ id: p.id, nome: p.nome, login: p.login, foto: p.foto || null, exato: p.login === q }));
      envia(c.res, 200, { contas });
    }],
    ['/api/grupos', c => envia(c.res, 200, ST.social.grupos.map(resumoDoGrupo))],
    ['/api/grupos/candidatos', c => envia(c.res, 200, candidatosDoStub())],
    [/^\/api\/grupos\/(\d+)$/, detalheDoGrupo],
    [/^\/api\/grupos\/(\d+)\/mensagens$/, c => { const g = grupoDoStub(c); if (g) { g.naoLidas = 0; envia(c.res, 200, { mensagens: ST.social.grupoMsgs[g.id], mais: false }); } }],
    [/^\/api\/grupos\/(\d+)\/foto$/, c => envia(c.res, 200, IMGS['pc-2.png'], 'image/png')],
    ['/api/publico/discord', c => envia(c.res, 200, { ligado: !!ST.perfil.discordDisponivel })],
    ['/api/publico/google', c => envia(c.res, 200, { ligado: !!ST.perfil.googleDisponivel })],
    ['/api/google/ligar', c => { ST.perfil.google = { nome: 'Mestre no Google', email: 'mestre@gmail.example' }; c.res.writeHead(302, { Location: '/?google=ligado#/configuracoes/conta' }); c.res.end(); }],
    ['/api/discord/ligar', c => { ST.perfil.discord = { nome: 'Mestre no Discord' }; c.res.writeHead(302, { Location: '/?discord=ligado#/configuracoes/conta' }); c.res.end(); }],
    [/^\/api\/usuarios\/(\d+)\/foto$/, c => envia(c.res, 200, IMGS['pc-2.png'], 'image/png')],
    [/^\/api\/conversas\/(\d+)$/, conversaStub],
    ['/api/descobrir', c => envia(c.res, 200, ST.social.publicas)],
    [/^\/api\/descobrir\/(\d+)$/, publicaStub],
    [/^\/api\/descobrir\/(\d+)\/capa$/, c => envia(c.res, 200, IMGS['pc-2.png'], 'image/png')],
    [/^\/api\/campanhas\/(\d+)\/pedidos$/, c => (mestreEm(c.m[1]) ? envia(c.res, 200, ST.social.pedidos[c.m[1]] || []) : envia(c.res, 403, { codigo: 'proibido' }))],
    ['/api/push/chave', c => envia(c.res, 200, { chave: 'BPg7b0yNsdKOXVX2hJ3m6HcpYnxQ0vV8Ah4yN6wYcJxKZrT3fJmA8uOQyYb5dV0v2Qx9cJ7nL1kR4sT6uW8eYzA', inscrito: false })],
    ['/__ultpedido', c => envia(c.res, 200, ST.ultPedido || {})],
    ['/api/publico/qr-do-site', c => envia(c.res, 200, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="white"/><path d="M0 0h2v2H0z"/></svg>', 'image/svg+xml')],
    ['/__ultdivulgacao', c => envia(c.res, 200, ST.ultDivulgacao || {})],
    ['/api/modelos', c => envia(c.res, 200, [{ id: 'modeloteste1', nome: 'Modelo de teste', sistema: 'd20 genérico',
      descricao: 'Uma campanha pronta para experimentar.', temCapa: true, tamanho: 4096, criadoEm: Date.now() }])],
    ['/api/modelos/modeloteste1/capa', c => envia(c.res, 200, IMGS['pc-2.png'], 'image/png')],
    ['/__ultmodelo', c => envia(c.res, 200, ST.ultModelo || {})],
    ['/api/admin/metricas', c => envia(c.res, 200, metricasDeTeste())],
    [/^\/api\/c\/(\d+)\/rolagens$/, c => {
      const desde = Number(busca(c.req).get('desde') || 0);
      envia(c.res, 200, (ROLAGENS[c.m[1]] || []).filter(r => r.id > desde));
    }],
    ['/api/eu/agenda', c => envia(c.res, 200, ST.agenda.map(encontroDoStub).filter(e => !e.passou).sort((a, b) => a.quando.localeCompare(b.quando))
      .map(({ pessoas, ...e }) => ({ ...e, campanha: CAMPS.find(x => x.id === e.campanhaId)?.nome ?? '', mestre: e.campanhaId !== 3 })))],
    [/^\/api\/c\/(\d+)\/agenda$/, c => envia(c.res, 200, ST.agenda.filter(e => e.campanhaId === Number(c.m[1])).map(encontroDoStub).sort((a, b) => a.quando.localeCompare(b.quando)))],
    [/^\/api\/c\/(\d+)\/discord$/, c => envia(c.res, 200, canalDoStub())],
    ['/__agenda', c => { ST.agenda = agendaInicial(); envia(c.res, 200, { ok: true }); }],
    ['/__ultagenda', c => envia(c.res, 200, ST.ultAgenda || {})],
    ['/__ultresumo', c => envia(c.res, 200, ST.ultResumoDiscord || {})],
    [/^\/api\/c\/(\d+)\/eventos$/, avisosAoVivo],
    [/^\/api\/c\/(\d+)\/trilha$/, c => envia(c.res, 200, trilhaDe(c.m[1]))],
    ['/__ulttrilha', c => envia(c.res, 200, ST.ultTrilha || {})],
    [/^\/api\/c\/(\d+)\/fichas$/, c => envia(c.res, 200, (FICHAS[c.m[1]] || []).map(f => ({ ...f, tokenImg: tokensDaFicha(c.m[1], f.id).find(t => t.img)?.img || '' })))],
    ['/api/zerar', c => { zera(); ok(c.res); }],
    [/^\/api\/c\/(\d+)\/(guia|mesa)$/, c => envia(c.res, 200, ST[c.m[2]][c.m[1]] || ST[c.m[2]][2])],
    [/^\/api\/c\/(\d+)\/mesa\/versao$/, c => envia(c.res, 200, { versao: (ST.mesa[c.m[1]] || ST.mesa[2]).versao })],
    [/^\/api\/c\/(\d+)\/midia$/, c => envia(c.res, 200, catalogo(c.m[1]))],
    [/^\/api\/c\/\d+\/indice$/, c => envia(c.res, 200, { docs: [], pages: [] })],
    [/^\/api\/c\/\d+\/mural$/, c => envia(c.res, 200, ST.mural)],
    [/^\/api\/c\/\d+\/notas$/, c => envia(c.res, 200, { texto: ST.notas })],
    [/^\/api\/campanhas\/\d+\/membros$/, c => envia(c.res, 200, ST.membros)],
    [/^\/api\/campanhas\/\d+\/link$/, c => envia(c.res, 200, { token: ST.linkConvite })],
    [/^\/api\/convites\/([^/]+)$/, c => c.m[1] === ST.linkConvite || c.m[1] === 'antigo' ? envia(c.res, 200, { campanhaId: 13 }) : envia(c.res, 400, { erro: 'esse link de convite não vale mais' })],
    ['/__ultconvidar', c => envia(c.res, 200, ST.ultConvidar || {})],
    ['/__ultentrar', c => envia(c.res, 200, { id: ST.ultEntrar || null })],
    ['/api/admin/config', c => envia(c.res, 200, CONFIG_ADMIN)],
    ['/__ultconfig', c => envia(c.res, 200, ST.ultConfig || {})],
    ['/api/admin/sistema', c => envia(c.res, 200, sistemaDeTeste())],
    ['/api/admin/suporte', c => envia(c.res, 200, ST.suporte.map((x, i) => ({ id: i + 1, autor: 'Mestre de teste (mestre)', ...x, enviado: false, resolvido: !!x.resolvido, em: Date.now() })))],
    ['/api/admin/usuarios', c => envia(c.res, 200, contasDoStub())],
    [/^\/api\/admin\/denuncias\/(\d+)$/, c => { const d = ST.denuncias[Number(c.m[1]) - 1]; return d ? envia(c.res, 200, d) : envia(c.res, 404, { erro: NAO_ACHEI }); }],
    [/^\/api\/admin\/conversas\/grupos/, c => envia(c.res, 200, ST.social.grupos.map(g => ({ id: g.id, nome: g.nome })))],
    ['/api/admin/registro', c => envia(c.res, 200, ST.registro)],
    ['/api/publico/bloqueio', c => (ST.bloqueado ? envia(c.res, 200, ST.bloqueado) : sem(c.res))],
    ['/__bloqueios', c => envia(c.res, 200, ST.bloqueios)],
    ['/__denuncias', c => envia(c.res, 200, ST.denuncias)],
    ['/api/admin/campanhas', c => envia(c.res, 200, ST.admCamps)],
    [/^\/midia\/c\d+\/pdf\/.+\.pdf$/, c => envia(c.res, 200, PDF3, 'application/pdf')],
    [/^\/midia\/c\d+\/audio\/.+$/, c => envia(c.res, 200, SOM, 'audio/wav')],
    ['/__ultia', c => envia(c.res, 200, ST.ultIa || {})],
    ['/__ficha.pdf', c => envia(c.res, 200, PDF_FICHA, 'application/pdf')],
    ['/__ficha-imagem.pdf', c => envia(c.res, 200, PDF_IMAGEM, 'application/pdf')],
    ['/__ultimport', c => envia(c.res, 200, ST.ultImport || {})],
    ['/__suporte', c => envia(c.res, 200, ST.suporte)],
    [/^\/midia\/c\d+\/img\/(.+)$/, imagemDaMidia],
  ],
  TESTE: [
    [/^\/__pendencia\/(pedido|amizade|decidido)$/, c => {
      const so = ST.social, quem = { id: 7, nome: 'Iara', login: 'iara', foto: null };
      if (c.m[1] === 'pedido') { so.pendencias.pedidos.push({ id: ++ST.seq, campanhaId: 1, campanha: 'Campanha de teste', usuario: quem, mensagem: 'Posso entrar?' }); so.pedidos[1] ??= []; so.pedidos[1].push({ id: ST.seq, usuario: quem, mensagem: 'Posso entrar?', em: Date.now() }); }
      else if (c.m[1] === 'amizade') { so.pendencias.amizades.push(quem); so.recebidos.push(quem); }
      else so.pendencias.decididos.push({ id: ++ST.seq, campanhaId: 3, campanha: 'Onde eu jogo', aceito: true });
      avisaConta({ tipo: c.m[1] === 'amizade' ? 'amizade' : c.m[1] });
      ok(c.res);
    }],
    [/^\/__conquista\/([a-z]+)\/(\d+)$/, c => {
      conquistasDoStub();
      ST.conquistas.valores[c.m[1]] = Number(c.m[2]);
      ok(c.res);
    }],
    [/^\/__mensagem\/(\d+)$/, c => {
      const m = { id: ++ST.seq, de: Number(c.m[1]), texto: 'Mensagem de teste', em: Date.now(), lida: false };
      ST.social.conversas[c.m[1]] ??= [];
      ST.social.conversas[c.m[1]].push(m);
      const a = ST.social.amigos.find(x => x.id === Number(c.m[1]));
      if (a) a.naoLidas++;
      avisaConta({ tipo: 'mensagem', com: Number(c.m[1]), msg: m });
      ok(c.res);
    }],
    [/^\/__mapa-move-outro\/(\d+)$/, c => envia(c.res, 200, { x: moveDeOutro(c.m[1]) })],
    [/^\/__mapa-paredes\/(\d+)$/, paredesDeTeste],
    [/^\/__mapa-leva\/(\d+)$/, levaDeTeste],
    [/^\/__mapa-desl\/(\d+)\/(aviso|bloqueio)$/, deslDeTeste],
    [/^\/__sse\/(\d)$/, c => { SEM_SSE = c.m[1] === '0'; ok(c.res); }],
    [/^\/__trilha\/(\d+)\/(toca|pausa|para)$/, c => {
      const f = ST.faixas[0];
      trocaTrilha(c.m[1], c.m[2] === 'para' || !f ? { id: null } : { id: f.id, tocando: c.m[2] === 'toca', pos: 0, repete: true });
      ok(c.res);
    }],
  ],
  PUT: [
    ['/api/admin/config', c => { ST.ultConfig = c.b; ok(c.res); }],
    [/^\/api\/admin\/usuarios\/(\d+)$/, mudaContaStub],
    [/^\/api\/admin\/suporte\/(\d+)$/, c => {
      const x = ST.suporte[Number(c.m[1]) - 1];
      if (!x) return envia(c.res, 404, {});
      x.resolvido = !!c.b.resolvido;
      ok(c.res);
    }],
    [/^\/api\/c\/(\d+)\/fichas\/(\d+)\/dono$/, donoDaFicha],
    [/^\/api\/c\/(\d+)\/trilha$/, c => {
      if (!mestreEm(c.m[1])) return envia(c.res, 403, { codigo: 'proibido' });
      trocaTrilha(c.m[1], c.b || {});
      ok(c.res);
    }],
    [/^\/api\/c\/(\d+)\/fichas\/(\d+)$/, gravaFicha],
    [/^\/api\/c\/(\d+)\/(guia|mesa)$/, gravaDocumento],
    [/^\/api\/c\/\d+\/midia\/(\d+)$/, mudaMidia],
    [/^\/api\/c\/\d+\/notas$/, c => { ST.notas = c.b.texto || ''; ok(c.res); }],
    ['/api/perfil', mudaPerfil],
    ['/api/perfil/login', c => {
      if (c.b.senhaAtual !== ST.senha) return nega(c.res, 403, 'a senha atual nao confere', 'senha-atual');
      const l = String(c.b.login || '').trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,40}$/.test(l)) return envia(c.res, 400, { erro: 'login invalido' });
      if (l === 'jogadora') return envia(c.res, 400, { erro: 'esse login já existe' });
      ST.perfil.login = l;
      envia(c.res, 200, { login: l });
    }],
    ['/api/eu/conquistas', escolheConquistasStub],
    [/^\/api\/conversas\/(\d+)\/(\d+)$/, editaMensagemStub],
    [/^\/api\/grupos\/(\d+)$/, c => { const g = grupoDoStub(c); if (g) { g.nome = String(c.b.nome || '').trim() || g.nome; envia(c.res, 200, resumoDoGrupo(g)); } }],
    [/^\/api\/grupos\/(\d+)\/dono$/, c => { const g = grupoDoStub(c); if (g) { g.dono = Number(c.b.id); ok(c.res); } }],
    [/^\/api\/campanhas\/(\d+)\/divulgacao$/, divulgaStub],
    [/^\/api\/c\/(\d+)\/agenda\/(\d+)\/presenca$/, c => {
      const e = ST.agenda.find(x => x.id === Number(c.m[2]));
      if (c.b.resposta) e.resp[1] = c.b.resposta;
      else delete e.resp[1];
      envia(c.res, 200, { ok: true });
    }],
    [/^\/api\/c\/(\d+)\/agenda\/(\d+)$/, gravaEncontro],
    [/^\/api\/c\/(\d+)\/discord$/, c => {
      ST.canalDiscord = { ligado: true, avisos: c.b.avisos, falha: '' };
      envia(c.res, 200, ST.canalDiscord);
    }],
    [/^\/api\/campanhas\/(\d+)$/, mudaCampanha],
  ],
  POST: [
    ['/api/login', entraNoStub],
    [/^\/api\/c\/(\d+)\/agenda$/, gravaEncontro],
    [/^\/api\/c\/(\d+)\/discord\/teste$/, c => envia(c.res, 200, { ok: true, canal: canalDoStub() })],
    [/^\/api\/c\/(\d+)\/discord\/resumo$/, c => { ST.ultResumoDiscord = c.b; envia(c.res, 200, { ok: true }); }],
    ['/api/publico/duas-etapas', c => {
      if (!ST.segundaEtapa) return nega(c.res, 410, 'o tempo para digitar o código acabou; entre de novo', 'vencido');
      if (c.b.codigo !== '123456') return nega(c.res, 401, 'código errado ou vencido', 'codigo-errado');
      ST.segundaEtapa = false;
      return envia(c.res, 200, { ok: true, destino: '' });
    }],
    ['/api/grupos', criaGrupoStub],
    [/^\/api\/grupos\/(\d+)\/mensagens$/, mensagemNoGrupoStub],
    [/^\/api\/grupos\/(\d+)\/lida$/, c => ok(c.res)],
    [/^\/api\/grupos\/(\d+)\/sair$/, saiDoGrupoStub],
    [/^\/api\/grupos\/(\d+)\/pessoas$/, c => { const g = grupoDoStub(c); if (g) { ST.social.grupoPessoas[g.id].push(...(c.b.pessoas || []).map(Number)); envia(c.res, 200, resumoDoGrupo(g)); } }],
    [/^\/api\/grupos\/(\d+)\/foto$/, c => { const g = grupoDoStub(c); if (g) { g.foto = 'g' + (++ST.seq); envia(c.res, 200, { foto: g.foto }); } }],
    ['/api/admin/duas-etapas/iniciar', c => envia(c.res, 200, { segredo: 'JBSWY3DPEHPK3PXPJBSWY3DP', uri: 'otpauth://totp/Grim%C3%B3rio:mestre?secret=JBSWY3DPEHPK3PXPJBSWY3DP',
      qr: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="white"/><path d="M1 1h2v2h-2z"/></svg>' })],
    ['/api/admin/duas-etapas/confirmar', c => (c.b.codigo === '123456' ? (ST.perfil.duasEtapas = true, envia(c.res, 200, { ativa: true })) : nega(c.res, 400, 'código errado; confira o relógio do aparelho e tente de novo'))],
    ['/api/admin/duas-etapas/desligar', c => (c.b.codigo === '123456' && c.b.senha === ST.senha ? (ST.perfil.duasEtapas = false, envia(c.res, 200, { ativa: false })) : nega(c.res, 403, 'senha ou código errado', 'proibido'))],
    [/^\/api\/admin\/usuarios\/(\d+)\/bloqueio$/, c => { ST.bloqueios[c.m[1]] = { ate: c.b.ate ?? null, motivo: c.b.motivo }; ok(c.res); }],
    [/^\/api\/usuarios\/(\d+)\/denuncia$/, denunciaStub],
    ['/api/admin/segredo', c => comSenhaStub(c, () => { registraStub('ver-segredo', 'Segredo ' + c.b.qual); return { valor: 'segredo-de-' + c.b.qual }; })],
    ['/api/admin/conversas/ler', c => comSenhaStub(c, () => {
      const alvo = c.b.grupo ? 'Grupo ' + c.b.grupo : 'Conversa de ' + c.b.a + ' e ' + c.b.b;
      registraStub('ler-conversa', alvo, c.b.motivo);
      return { alvo, mais: false, mensagens: ST.social.conversas[2].map(m => ({ ...m, nome: 'Jogadora' })) };
    })],
    [/^\/__bloqueia-conta\/(\d+)$/, c => { ST.bloqueado = { erro: 'esta conta está bloqueada', codigo: 'conta-bloqueada', motivo: 'Ofensas na conversa.', ate: Number(c.m[1]) ? Date.now() + Number(c.m[1]) * 36e5 : null }; ok(c.res); }],
    ['/api/admin/suporte/teste', c => envia(c.res, 200, { para: 'suporte@exemplo.com' })],
    ['/api/campanhas', criaCampanha],
    ['/api/eu/conquistas/avisadas', conquistasAvisadasStub],
    ['/api/eu/pendencias/vistas', c => { ST.social.pendencias = { pedidos: [], decididos: [], amizades: [] }; ok(c.res); }],
    ['/api/amigos', pedeAmizadeStub],
    [/^\/api\/amigos\/(\d+)\/aceitar$/, aceitaAmizadeStub],
    [/^\/api\/amigos\/(\d+)\/bloquear$/, bloqueiaStub],
    [/^\/api\/conversas\/(\d+)\/lida$/, c => ok(c.res)],
    [/^\/api\/conversas\/(\d+)$/, mandaMensagemStub],
    [/^\/api\/descobrir\/(\d+)\/pedido$/, pedeEntradaStub],
    [/^\/api\/campanhas\/(\d+)\/pedidos\/(\d+)\/(aceitar|recusar)$/, decidePedidoStub],
    ['/api/perfil/foto', c => { ST.perfil.foto = 'f' + (++ST.seq); envia(c.res, 200, { foto: ST.perfil.foto }); }],
    ['/api/perfil/email/confirmar', c => ok(c.res)],
    ['/api/publico/email/confirmar', c => (c.b.token === 'certo' ? (ST.perfil.emailConfirmado = true, ok(c.res)) : envia(c.res, 400, { erro: 'esse link não vale mais' }))],
    [/^\/api\/c\/\d+\/midia\/(img|pdf|audio)$/, enviaMidia],
    [/^\/api\/c\/\d+\/midia\/\d+\/reindexar$/, c => envia(c.res, 200, { paginas: 120, comCapitulo: 80 })],
    [/^\/api\/c\/\d+\/midia\/reescanear$/, c => envia(c.res, 200, { pdfs: 0, audios: 0, imagens: 0 })],
    [/^\/api\/c\/\d+\/ia$/, c => {
      ST.ultIa = c.b;
      if (!ST.perfil.iaConfigurada) return envia(c.res, 503, { erro: 'a IA não está disponível agora' });
      envia(c.res, 200, { texto: 'Resposta de teste.\n\nSegundo parágrafo.' });
    }],
    [/^\/api\/campanhas\/\d+\/link$/, c => { ST.linkConvite = 'tok' + (++ST.seq); envia(c.res, 200, { token: ST.linkConvite }); }],
    [/^\/api\/campanhas\/(\d+)\/convidar$/, c => { ST.ultConvidar = { cid: Number(c.m[1]), ...c.b }; ok(c.res); }],
    [/^\/api\/descobrir\/(\d+)\/entrar$/, entraPorConviteStub],
    [/^\/api\/c\/(\d+)\/modelo\/([a-z0-9]+)$/, c => {
      ST.ultModelo = { cid: Number(c.m[1]), id: c.m[2] };
      envia(c.res, 200, { nome: 'Modelo de teste', indices: 0, imagens: 3, pdfs: 1, faixas: 2, guia: true, mesa: true, fichas: 0 });
    }],
    [/^\/api\/c\/(\d+)\/rolagens$/, rolagemNova],
    [/^\/api\/c\/(\d+)\/rolagens\/pedido$/, pedidoNovo],
    [/^\/__rolagem-de-outro\/(\d+)$/, c => novaRolagem(c.res, c.m[1], { ...ROLAGEM_BASE, id: ++ST.seq, autor: 'Jogadora', mestre: false, detalhe: '[13]', valor: 13,
      rotulo: '', pedido: false, em: Date.now() })],
    [/^\/__pedido-de-outro\/(\d+)$/, c => novaRolagem(c.res, c.m[1], { ...ROLAGEM_BASE, id: ++ST.seq, autor: 'Mestre de teste', mestre: true, detalhe: '', valor: 0,
      rotulo: 'Percepcao', pedido: true, em: Date.now() })],
    [/^\/api\/c\/(\d+)\/fichas$/, c => {
      const f = { id: ++ST.seq, nome: c.b.nome || 'Sem nome', dono: ST.perfil.nome, minha: true, json: c.b.json || '{}', em: Date.now() };
      listaDe(FICHAS, c.m[1]).push(f);
      envia(c.res, 200, f);
    }],
    [/^\/api\/c\/\d+\/fichas\/importar$/, importaFicha],
    ['/__termos', c => { ST.perfil.termosAceitosEm = null; ok(c.res); }],
    ['/api/eu/aceite', c => { ST.perfil.termosAceitosEm = Date.now(); ok(c.res); }],
    [/^\/__ia\/(\d)$/, c => { ST.perfil.iaConfigurada = c.m[1] === '1'; ok(c.res); }],
    ['/api/suporte', c => {
      ST.suporte.push(c.b);
      envia(c.res, 200, { id: ST.suporte.length, enviado: false, motivo: 'o envio de e-mail não está configurado' });
    }],
    [/^\/__cheio\/(\d)$/, c => { ST.cheio = c.m[1] === '1'; ok(c.res); }],
    ['/api/admin/armazenamento/migrar', c => { ST.migrado = true; envia(c.res, 200, { copiados: 2, bytes: 1e6, faltando: 0, modelos: 0 }); }],
    ['/api/admin/armazenamento/liberar', c => envia(c.res, 200, { liberado: 7.5e8 })],
    [/^\/api\/c\/\d+\/mural$/, c => {
      ST.mural.unshift({ id: ++ST.seq, usuarioId: 1, autor: ST.perfil.nome, em: new Date().toISOString(), texto: c.b.texto || '' });
      ok(c.res);
    }],
  ],
  DELETE: [
    [/^\/api\/admin\/usuarios\/(\d+)\/bloqueio$/, c => { delete ST.bloqueios[c.m[1]]; ok(c.res); }],
    ['/api/publico/duas-etapas', c => { ST.segundaEtapa = false; c.res.writeHead(204); c.res.end(); }],
    [/^\/api\/admin\/campanhas\/(\d+)$/, apagaCampanhaAdmin],
    [/^\/api\/c\/(\d+)\/agenda\/(\d+)$/, c => { ST.agenda = ST.agenda.filter(e => e.id !== Number(c.m[2])); envia(c.res, 200, { ok: true }); }],
    [/^\/api\/c\/(\d+)\/discord$/, c => { ST.canalDiscord = null; envia(c.res, 200, canalDoStub()); }],
    [/^\/api\/c\/(\d+)\/fichas\/(\d+)$/, c => { FICHAS[c.m[1]] = (FICHAS[c.m[1]] || []).filter(x => x.id !== Number(c.m[2])); sem(c.res); }],
    [/^\/api\/c\/\d+\/midia\/(\d+)$/, apagaMidia],
    [/^\/api\/c\/\d+\/mural\/(\d+)$/, c => { ST.mural = ST.mural.filter(x => x.id !== Number(c.m[1])); sem(c.res); }],
    ['/api/perfil/foto', c => { ST.perfil.foto = null; ok(c.res); }],
    ['/api/discord', c => { ST.perfil.discord = null; ok(c.res); }],
    ['/api/google', c => { ST.perfil.google = null; ok(c.res); }],
    [/^\/api\/grupos\/(\d+)\/foto$/, c => { const g = grupoDoStub(c); if (g) { g.foto = null; ok(c.res); } }],
    [/^\/api\/grupos\/(\d+)\/pessoas\/(\d+)$/, c => { const g = grupoDoStub(c); if (g) { ST.social.grupoPessoas[g.id] = ST.social.grupoPessoas[g.id].filter(x => x !== Number(c.m[2])); ok(c.res); } }],
    [/^\/api\/amigos\/(\d+)\/bloqueio$/, c => { ST.social.bloqueados = ST.social.bloqueados.filter(x => x.id !== Number(c.m[1])); sem(c.res); }],
    [/^\/api\/amigos\/(\d+)$/, tiraAmizadeStub],
    [/^\/api\/descobrir\/(\d+)\/pedido$/, pedeEntradaStub],
  ],
};
function casa(lista, c) {
  for (const [padrao, faz] of lista) {
    const m = typeof padrao === 'string' ? (padrao === c.p && [padrao]) : padrao.exec(c.p);
    if (m) { faz({ ...c, m }); return true; }
  }
  return false;
}
const PUBLICAS = { '/': 'home', '/sobre': 'about', '/novidades': 'news', '/privacidade': 'legal', '/termos': 'legal', '/login': 'login', '/guias/': 'guides' };
const GUIAS_VIRTUAIS = {
  '/texts/pt/guides/rascunho-de-teste.md': '---\ntitulo: "Rascunho de teste"\ndescricao: "Um guia que ainda não saiu."\natualizado: "2026-12-02"\nrascunho: true\n---\n\n## Ainda não\n\nTexto.\n',
};
function agendaInicial() {
  const daqui = (h) => new Date(Date.now() + h * 36e5).toISOString();
  return [
    { id: 901, campanhaId: 1, titulo: 'Sessão 2', quando: daqui(100), minutos: 240, nota: 'Na casa da Rúbia. Tragam dados.', sessaoId: 's2', resp: { 2: 'vou', 5: 'talvez' } },
    { id: 902, campanhaId: 3, titulo: 'Sessão 5', quando: daqui(30), minutos: 180, nota: '', sessaoId: '', resp: { 5: 'vou' } },
  ];
}
const GENTE_DA_AGENDA = [
  { id: 1, nome: 'Mestre', login: 'mestre', foto: null, mestre: true },
  { id: 2, nome: 'Jogadora', login: 'jogadora', foto: null, mestre: false },
  { id: 5, nome: 'Rúbia', login: 'rubia', foto: 'f5', mestre: false },
  { id: 6, nome: 'Tomé', login: 'tome', foto: null, mestre: false },
];
function encontroDoStub({ resp, ...e }) {
  return { ...e, passou: Date.parse(e.quando) + e.minutos * 6e4 < Date.now(), minha: resp[1] || '',
    pessoas: GENTE_DA_AGENDA.map((p) => ({ ...p, mestre: e.campanhaId === 3 ? p.id === 5 : p.id === 1, resposta: resp[p.id] || '' })) };
}
function gravaEncontro(c) {
  const cid = Number(c.m[1]);
  const { titulo, quando, minutos, nota, sessaoId } = c.b;
  ST.ultAgenda = c.b;
  let e = ST.agenda.find((x) => x.id === Number(c.m[2]));
  if (!e) {
    e = { id: 910 + ST.agenda.length, campanhaId: cid, resp: {} };
    ST.agenda.push(e);
  }
  Object.assign(e, { titulo, quando, minutos, nota, sessaoId });
  avisa(cid, { tipo: 'agenda' });
  envia(c.res, 200, { id: e.id });
}
const canalDoStub = () => ST.canalDiscord ?? { ligado: false, avisos: ['agenda', 'lembrete', 'resumo'], falha: '' };
function paginaDaCampanha(url) {
  const id = Number(/campanhas\/(\d+)\/pagina/.exec(url)?.[1]);
  const c = ST.social.publicas.find((x) => x.id === id);
  if (!c) return { existe: false };
  return {
    ...c, existe: true, descricao: c.resumo.slice(0, 150), paragrafos: c.resumo.split('\n').filter(Boolean),
    sessoes: [{ n: '1', titulo: 'A chegada', paragrafos: ['O grupo entrou na vila debaixo de chuva.', 'Ninguém abriu a porta.'] }],
  };
}
const idiomaDoEndereco = (p) => /^\/(pt|en|es)(?=\/|$)/.exec(p)?.[1] ?? '';
const idiomaDoPedido = (c) => idiomaDoEndereco(c.p) || (String(c.req.headers['accept-language'] ?? '').split(',').map((x) => x.trim().slice(0, 2)).find((x) => ['pt', 'en', 'es'].includes(x)) ?? 'pt');
const paginaNoIdioma = (nome, i) => 'pages/' + i + '/' + nome;
function paginaDoSite(p) {
  if (p === '/sitemap.xml') return 'meta/sitemap.xml';
  const i = idiomaDoEndereco(p);
  if (!i) return null;
  const resto = p.slice(3);
  let nome = PUBLICAS[resto];
  if (/^\/guias\/[a-z0-9-]+$/.test(resto)) nome = 'guide';
  if (/^\/campanha\/\d+$/.test(resto)) nome = 'campaign';
  return nome ? paginaNoIdioma(nome + '.html', i) : null;
}
function desvio(c) {
  const { p } = c;
  const busca = c.req.url.slice(p.length);
  if (p === '/login') return [302, '/' + idiomaDoPedido(c) + '/login' + busca];
  if (p === '/inicio') return [301, '/pt/' + busca];
  if (p === '/guias') return [301, '/pt/guias/' + busca];
  if (/^\/(sobre|novidades|privacidade|termos|cafe|guias\/.*|campanha\/\d+)$/.test(p)) return [301, '/pt' + c.req.url];
  if (/^\/(pt|en|es)(\/guias)?$/.test(p)) return [301, p + '/' + busca];
  if (/^\/(pt|en|es)\/inicio$/.test(p)) return [301, p.slice(0, 4) + busca];
  return null;
}
function mandaPagina(c, pagina, idioma) {
  const ctx = { raiz: RAIZ, caminho: c.p, cookies: lerCookies(c.req.headers.cookie), env: { URL_PUBLICA: 'http://127.0.0.1:' + PORTA }, args: [], vars: {}, virtuais: GUIAS_VIRTUAIS, pedidos: paginaDaCampanha };
  try {
    const tipo = pagina.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'text/html; charset=utf-8';
    envia(c.res, 200, montaModelo(pagina, ctx), tipo);
  } catch (e) {
    if (!(e instanceof ErroHttp)) throw e;
    envia(c.res, e.status, readFileSync(join(RAIZ, paginaNoIdioma('404.html', idioma))), 'text/html; charset=utf-8');
  }
}
function arquivoDoSite(c) {
  const { p, res } = c;
  if (p.startsWith('/api/')) return envia(res, 200, {});
  const vai = desvio(c);
  if (vai) { res.writeHead(vai[0], { Location: vai[1] }); return res.end(); }
  const idioma = idiomaDoPedido(c);
  const pagina = paginaDoSite(p);
  if (pagina) return mandaPagina(c, pagina, idioma);
  if (/^\/(pt|en|es)\/cafe$/.test(p)) return envia(res, 418, readFileSync(join(RAIZ, paginaNoIdioma('418.html', idioma))), 'text/html; charset=utf-8');
  if (/^\/(components|texts)\//.test(p)) return envia(res, 404, 'nao achei', 'text/plain');
  let rel = decodeURIComponent(p).replace(/^\/+/, '');
  let base = RAIZ;
  if (p === '/' || p === '' || p === '/campanhas') { base = APP; rel = 'index.html'; }
  else if (p.startsWith('/app/')) { base = APP; rel = rel.slice(4); }
  else if (p === '/favicon.ico') rel = 'images/favicon.ico';
  const f = join(base, rel);
  if (f.startsWith(base) && existsSync(f) && statSync(f).isFile()) return envia(res, 200, readFileSync(f), TIPOS[extname(f)] || 'application/octet-stream');
  envia(res, 404, 'nao achei', 'text/plain');
}
function barraCsrf(p, res) {
  if (!ST.csrf || !p.startsWith('/api/')) return false;
  if (ST.csrf.falha) {
    ST.csrf.falha = false;
    envia(res, 403, { erro: 'a sessao de seguranca expirou, tente de novo', codigo: 'csrf' });
    return true;
  }
  ST.csrf.repetiu++;
  return false;
}
function padraoDoMetodo(c) {
  if (c.M === 'PUT' || c.M === 'POST') return envia(c.res, 200, {});
  if (c.M === 'DELETE') return sem(c.res);
  envia(c.res, 405, 'metodo', 'text/plain');
}
async function atende(req, res) {
  const p = req.url.split('?')[0], M = req.method, c = { req, res, p, M, b: {} };
  if (M === 'GET') {
    if (casa(ROTAS.GET, c) || rotaMapa(M, p, c.b, req, res) || rotaFichaTokens(M, p, c.b, res)) return;
    arquivoDoSite(c);
    return;
  }
  c.bruto = await lerCorpo(req); c.b = json(c.bruto);
  if (p === '/__csrf') { ST.csrf = { falha: true, repetiu: 0 }; ok(res); return; }
  if (p === '/__csrf-estado') { envia(res, 200, ST.csrf || {}); return; }
  if (barraCsrf(p, res) || rotaMapa(M, p, c.b, req, res) || rotaFichaTokens(M, p, c.b, res)) return;
  if (casa(ROTAS.TESTE, c) || casa(ROTAS[M] || [], c)) return;
  padraoDoMetodo(c);
}

http.createServer({ keepAliveTimeout: 60000 }, (req, res) => {
  atende(req, res).catch(e => envia(res, 500, { erro: String(e?.message || e) }));
}).listen(PORTA, '127.0.0.1', () => {
  if (!existsSync(RAIZ)) { console.error('nao achei o site em ' + RAIZ); process.exit(1); }
  if (!existsSync(join(APP, 'index.html'))) { console.error('nao achei o app compilado em ' + APP + ' (rode npm run build em web/app)'); process.exit(1); }
  console.log(`stub em http://127.0.0.1:${PORTA}  (static de ${RAIZ})`);
});
