import { chromium } from 'playwright-core';
import { existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const B = process.env.BASE || 'http://127.0.0.1:8099';
const FOTOS = process.env.FOTOS || 'form-screenshots';
mkdirSync(FOTOS, { recursive: true });
const L = +process.env.LARGURA || 1366, A = +process.env.ALTURA || 900;
const GUIAS = ['inicio-prologo', 'inicio-m', 'inicio-j', 'm-campanha', 'm-sessoes', 'm-elenco', 'm-biblioteca', 'm-mesa', 'm-mapa', 'm-topo',
  'j-diario', 'j-descobertas', 'j-personagem', 'j-mapa', 'j-consulta', 'j-topo'];

function edgeCore(pastas) {
  const versoes = pastas.map(d => join(d, 'Microsoft', 'EdgeCore')).filter(existsSync)
    .flatMap(base => readdirSync(base).sort().reverse().map(v => join(base, v, 'msedge.exe')));
  return versoes.find(existsSync) || null;
}
function acharNavegador() {
  if (process.env.NAVEGADOR) return process.env.NAVEGADOR;
  const pf = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const fixos = pf.flatMap(d => [join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(d, 'Google', 'Chrome', 'Application', 'chrome.exe')])
    .concat(['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']);
  return fixos.find(existsSync) || edgeCore(pf);
}
const exe = acharNavegador();
if (!exe) { console.error('Nao achei Edge nem Chrome. Aponte um com NAVEGADOR=caminho.'); process.exit(2); }

const nav = await chromium.launch({ executablePath: exe });
const ctx = await nav.newContext({ locale: process.env.LOCALE || 'pt-BR', viewport: { width: L, height: A } });
await ctx.addInitScript((ids) => { for (const id of ids) localStorage.setItem('grim_tour_guia-' + id + '_1', '1'); localStorage.setItem('grim_tour_aviso-instalar_1', '1'); }, GUIAS);
const pg = await ctx.newPage();
const erros = [];
pg.on('pageerror', e => erros.push(e.message));
const espera = ms => pg.waitForTimeout(ms);
const visivel = '#view .tela:not([aria-hidden]) ';

async function fechaTudo(resta = 6) {
  if (!resta || !(await pg.locator('#layer .ov, .tour').count())) return;
  await pg.keyboard.press('Escape');
  await espera(250);
  await fechaTudo(resta - 1);
}
async function foto(nome) {
  await espera(500);
  const alto = await pg.evaluate(() => { const ov = [...document.querySelectorAll('#layer .ov')].pop(); const s = ov?.querySelector('.sbodyscroll'); return s ? s.scrollHeight - s.clientHeight : 0; });
  if (alto > 0) await pg.setViewportSize({ width: L, height: Math.min(4000, A + alto + 40) });
  await espera(250);
  await pg.screenshot({ path: join(FOTOS, nome + '.png') });
  await pg.setViewportSize({ width: L, height: A });
  console.log('  ' + nome);
}
async function vai(hash) {
  await pg.goto(B + '/' + hash);
  await espera(1300);
  await fechaTudo();
}
async function janela(nome, seletor) {
  await fechaTudo();
  const alvo = pg.locator(seletor).first();
  await alvo.waitFor({ timeout: 4000 }).catch(() => undefined);
  if (!(await alvo.isVisible())) { console.log('  !! ' + nome + ': nao achei ' + seletor); return; }
  await alvo.click();
  await espera(700);
  await foto(nome);
  await fechaTudo();
}

await ctx.request.get(B + '/api/zerar');
for (const [n, sub] of [['03', 'personagens'], ['05', 'locais'], ['06', 'pistas']]) {
  await vai('#/c/1/elenco/' + sub); // NOSONAR
  await janela(n + '-elenco-' + sub, visivel + '[data-eled]'); // NOSONAR
}
await vai('#/c/1/sessao/s1');
await janela('07-sessao', '#sesEd');
await janela('09-territorio', '[data-act="terr-ed"]');
await vai('#/c/1/elenco');
await janela('13-modelo-ficha', '#fxModelo');

await vai('#/c/1/mapa');
await janela('22-mapa-novo', '#mpNovo');
const r = await ctx.request.post(B + '/api/c/1/mapas', { data: { nome: 'Fotos', elementos: [
  { tipo: 'TOKEN', dados: { nome: 'Heroína', x: 315, y: 315 } },
  { tipo: 'PAREDE', dados: { kind: 'parede', pts: [[140, 140], [560, 140]] } },
  { tipo: 'DESENHO', dados: { forma: 'retangulo', pts: [[700, 420], [980, 630]] } }] } });
const mapa = await r.json().catch(() => ({}));
await vai('#/c/1/mapa/' + (mapa.id ?? ''));
await pg.reload();
await espera(1500);
await janela('21-mapa-ajustes', '#mpAjustes');
await fechaTudo();
await pg.locator('#mpAjustes').click();
await espera(700);
await pg.locator('.ov #mpEd').click();
await espera(700);
await foto('21-mapa-editar');
await fechaTudo();
await janela('23-mapa-token-novo', '#mpToken');

const secoes = [];
for (const [lista, base] of [['#/c/1/configuracoes', '#/c/1/configuracoes/']]) {
  await vai(lista); // NOSONAR
  await pg.locator('#view [data-aj]').first().waitFor({ timeout: 8000 }).catch(() => undefined); // NOSONAR
  const ids = await pg.locator('#view [data-aj]').evaluateAll((l) => [...new Set(l.map((b) => b.dataset.aj))]); // NOSONAR
  secoes.push(...ids.map((id) => [id, base])); // NOSONAR
}
for (const [s, base] of secoes) {
  await vai(base + s); // NOSONAR
  const alto = await pg.evaluate(() => document.documentElement.scrollHeight); // NOSONAR
  await pg.setViewportSize({ width: L, height: Math.min(5000, Math.max(A, alto)) }); // NOSONAR
  await espera(300); // NOSONAR
  await pg.screenshot({ path: join(FOTOS, '30-config-' + s + '.png') }); // NOSONAR
  await pg.setViewportSize({ width: L, height: A }); // NOSONAR
  console.log('  30-config-' + s);
}

await vai('#/c/1/elenco');
await janela('40-ficha-nova', '#elNovo');

if (erros.length) console.log('\nerros de pagina:\n' + erros.join('\n'));
await nav.close();
