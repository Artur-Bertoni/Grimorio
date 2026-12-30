import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AQUI, B, espera, fim, novoContexto, ok } from './harness.mjs';

/* ---------- CONFIGURACAO ---------- */

const AXE = readFileSync(join(AQUI, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const MODO = process.env.MODO || 'temas';
const TEMAS = (process.env.TEMAS || 'sangue,abismo,floresta,cinza,neon,alien,pergaminho,taverna,dragao,ouro,veu,luar,maldicao,noir,dossie,vapor,pirata,hacker,esqueleto,natal,halloween,anonovo,pascoa').split(',');
const LARGURAS = (process.env.LARGURAS || '320,360,390,430,768,820,1024,1280,1366,1440,1920').split(',').map(Number);
const SAIDA = process.env.SAIDA || 'design-audit-' + MODO + '.json';
const FOTOS = process.env.FOTOS_AUDIT || '';
const SO = process.env.ROTAS ? process.env.ROTAS.split(',') : null;
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

const CONFIG = ['', 'aparencia', 'movimento', 'notificacoes', 'privacidade', 'conta', 'suporte', 'sobre'];
const ADMIN = ['', 'visao-geral', 'contas', 'campanhas', 'modelos', 'chamados', 'integracoes', 'uso', 'bestiario'];
const ROTAS = [
  ['site-inicio', '/pt/'], ['site-sobre', '/pt/sobre'], ['site-novidades', '/pt/novidades'], ['site-privacidade', '/pt/privacidade'],
  ['site-termos', '/pt/termos'], ['site-login', '/pt/login'], ['site-404', '/pages/pt/404.html'],
  ['site-guias', '/pt/guias/'], ['site-guia', '/pt/guias/como-preparar-uma-sessao-de-rpg'],
  ['campanhas', '/#/campanhas'], ['campanhas-descobrir', '/#/campanhas/descobrir'],
  ['site-campanha', '/pt/campanha/11'], ['site-418', '/pages/pt/418.html'],
  ...CONFIG.map((s) => ['config' + (s ? '-' + s : ''), '/#/configuracoes' + (s ? '/' + s : '')]),
  ...ADMIN.map((s) => ['admin' + (s ? '-' + s : ''), '/#/administracao' + (s ? '/' + s : '')]),
  ...['', 'geral', 'divulgacao', 'jogadores', 'partes', 'avancado', 'guias', 'aparencia', 'visao-geral'].map((s) => ['c1-config' + (s ? '-' + s : ''), '/#/c/1/configuracoes' + (s ? '/' + s : '')]),
  ['c1-campanha', '/#/c/1/campanha'], ['c1-sessoes', '/#/c/1/sessoes'], ['c1-sessao', '/#/c/1/sessao/s1'], ['c1-sessao-jogar', '/#/c/1/sessao/s1/jogar'],
  ...['personagens', 'locais', 'pistas'].map((s) => ['c1-elenco-' + s, '/#/c/1/elenco/' + s]),
  ...['livros', 'trilha', 'imagens'].map((s) => ['c1-biblioteca-' + s, '/#/c/1/biblioteca/' + s]),
  ['c1-mesa', '/#/c/1/mesa'], ['c1-mapa', '/#/c/1/mapa'], ['c2-vazia', '/#/c/2/campanha'],
  ...['diario', 'diario/mural', 'diario/jogadores', 'descobertas', 'descobertas/quem', 'personagem', 'personagem/notas', 'consulta'].map((s) => ['c3-' + s.replace('/', '-'), '/#/c/3/' + s]),
  ['c3-mapa', '/#/c/3/mapa'],
].filter(([n]) => !SO || SO.includes(n));

/* ---------- MEDIDAS ---------- */

async function rodaAxe(p) {
  return p.evaluate(async () => {
    const r = await globalThis.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
      resultTypes: ['violations'],
    });
    return r.violations.map((v) => ({
      id: v.id, impacto: v.impact, nos: v.nodes.length, wcag: v.tags.some((t) => t.startsWith('wcag')),
      alvos: v.nodes.slice(0, 4).map((n) => n.target.join(' ')),
      resumo: v.nodes[0]?.failureSummary?.split('\n').slice(0, 3).join(' ') || '',
    }));
  });
}

async function estouro(p) {
  return p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    const fora = [];
    if (sw > W + 1) {
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.right > W + 1 && !el.closest('[aria-hidden="true"]')) {
          const c = typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
          fora.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + c + ' →' + Math.round(r.right - W) + 'px');
        }
      }
    }
    return { W, sw, fora: fora.slice(0, 6) };
  });
}

async function contexto(largura, tema) {
  const { ctx, pg } = await novoContexto({ largura, altura: largura < 600 ? 844 : 900, toque: largura < 900 });
  await ctx.addInitScript({ content: AXE });
  if (process.env.LOGADO) await ctx.addCookies([{ name: 'GRIMORIO_LEMBRAR', value: 'teste', url: B }]);
  await ctx.addInitScript(([t, esquema]) => {
    localStorage.setItem('grim_tema', t);
    localStorage.setItem('grim_esquema', esquema);
    localStorage.setItem('grim_segue', '0');
    localStorage.setItem('grim_fx', '0');
  }, [tema, process.env.ESQUEMA || '']);
  return { ctx, pg };
}

async function abre(p, url) {
  await p.goto(B + url);
  await espera(2500, p);
}

/* ---------- MODOS ---------- */

const res = [];
if (MODO === 'temas') {
  for (const tema of TEMAS) {
    const { ctx, pg } = await contexto(1366, tema);
    for (const [nome, url] of ROTAS) {
      await abre(pg, url);
      const v = await rodaAxe(pg).catch((e) => [{ id: 'axe-falhou', impacto: 'erro', nos: 0, alvos: [], resumo: String(e) }]);
      res.push({ tema, largura: 1366, rota: nome, violacoes: v });
      if (FOTOS) await pg.screenshot({ path: join(FOTOS, tema + '-' + nome + '.png') });
    }
    console.log('tema ' + tema + ' ok');
    await ctx.close();
  }
} else {
  for (const largura of LARGURAS) {
    const { ctx, pg } = await contexto(largura, TEMAS[0]);
    for (const [nome, url] of ROTAS) {
      await abre(pg, url);
      const e = await estouro(pg);
      const v = largura === 390 ? await rodaAxe(pg).catch(() => []) : null;
      res.push({ tema: TEMAS[0], largura, rota: nome, estouro: e, violacoes: v });
      if (FOTOS) await pg.screenshot({ path: join(FOTOS, largura + '-' + nome + '.png') });
    }
    console.log('largura ' + largura + ' ok');
    await ctx.close();
  }
}
writeFileSync(SAIDA, JSON.stringify(res, null, 1));

/* ---------- RESUMO ---------- */

const regras = new Map();
for (const r of res) for (const v of r.violacoes || []) {
  const k = v.id + ' [' + v.impacto + ']';
  const x = regras.get(k) || { rotas: new Set(), temas: new Set(), nos: 0 };
  x.rotas.add(r.rota); x.temas.add(r.tema); x.nos += v.nos;
  regras.set(k, x);
}
console.log('\nviolacoes do axe por regra:');
for (const [k, x] of [...regras].sort((a, z) => z[1].nos - a[1].nos)) {
  console.log('  ' + k + ': ' + x.nos + ' nós, ' + x.rotas.size + ' telas, ' + x.temas.size + ' temas');
}
if (MODO !== 'temas') {
  const est = res.filter((r) => r.estouro?.fora.length);
  console.log('\nestouro horizontal: ' + est.length + ' de ' + res.length);
  for (const r of est) console.log('  ' + r.largura + ' ' + r.rota + ': ' + r.estouro.fora.slice(0, 3).join(', '));
  ok(!est.length, 'nenhuma tela com estouro horizontal (' + LARGURAS.join(', ') + ')');
}
console.log('');
ok(!regras.size, 'axe sem violacoes em ' + res.length + ' telas', [...regras.keys()]);
await fim();
