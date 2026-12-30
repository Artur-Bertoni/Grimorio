import { chromium } from 'playwright-core';
import { existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const B = process.env.BASE || 'http://127.0.0.1:8099';
const FOTOS = process.env.FOTOS || '';
const TEMAS = (process.env.TEMAS || 'sangue').split(',');
const INT = (process.env.INT || 'equilibrado').split(',');
const EVENTOS = (process.env.EVENTOS || 'dado:critico,dado:falha,combate:inicio,nivel,queda,mensagem,dano').split(',').filter(Boolean);
const LARGURA = +process.env.LARGURA || 1366;
const TELAS = (process.env.TELAS || '').split(',').filter(Boolean);
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

function acharNavegador() {
  if (process.env.NAVEGADOR) return process.env.NAVEGADOR;
  const pf = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  for (const d of pf) for (const f of [join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(d, 'Google', 'Chrome', 'Application', 'chrome.exe')]) if (existsSync(f)) return f;
  for (const d of pf) {
    const base = join(d, 'Microsoft', 'EdgeCore');
    if (!existsSync(base)) continue;
    for (const v of readdirSync(base).sort().reverse()) if (existsSync(join(base, v, 'msedge.exe'))) return join(base, v, 'msedge.exe');
  }
  return null;
}

const GUIAS = ['inicio-m', 'inicio-j', 'inicio-prologo', 'm-campanha', 'm-sessoes', 'm-elenco', 'm-biblioteca', 'm-mesa', 'm-mapa', 'm-topo'];
const nav = await chromium.launch({ executablePath: acharNavegador() });
const erros = [];
let n = 0;

for (const tema of TEMAS) {
  for (const int of INT) {
    const ctx = await nav.newContext({ locale: 'pt-BR', viewport: { width: LARGURA, height: 900 } });
    await ctx.addInitScript(([t, i, g]) => {
      for (const id of g) localStorage.setItem('grim_tour_guia-' + id + '_1', '1');
      localStorage.setItem('grim_tema', t);
      for (const c of [1, 2, 3]) localStorage.setItem('grim_tema_c' + c, t);
      localStorage.setItem('grim_fx', { epico: 'epico', equilibrado: '1', minimo: 'suave', desligado: '0' }[i]);
      localStorage.setItem('grim_teste', '1');
      localStorage.setItem('grim_som', '0');
    }, [tema, int, GUIAS]);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => erros.push(tema + '/' + int + ' pageerror: ' + e.message));
    pg.on('console', (m) => { if (m.type() === 'error' && !/EventSource|eventos/.test(m.text())) erros.push(tema + '/' + int + ' console: ' + m.text()); });
    const foto = async (nome) => { if (FOTOS) await pg.screenshot({ path: join(FOTOS, `${tema}-${int}-${nome}.png`) }); n++; };
    for (const t of TELAS) {
      await pg.goto(B + '/' + t);
      await pg.waitForTimeout(1800);
      await foto('tela' + t.replaceAll(/[^a-z0-9]+/gi, '_'));
    }
    await pg.goto(B + '/#/administracao/bestiario');
    await pg.waitForTimeout(2000);
    await foto('bestiario');
    for (const ev of EVENTOS) {
      const b = pg.locator('[data-bst-ev="' + ev + '"]');
      if (!(await b.count())) { erros.push('sem botao ' + ev); continue; }
      await b.click();
      await pg.waitForTimeout(+process.env.ESPERA_EV || 450);
      await foto('ev-' + ev.replace(':', '_'));
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(500);
    }
    if (process.env.JANELAS !== '0') {
      for (const j of ['janela', 'documento', 'aviso', 'carrega']) {
        await pg.locator('[data-bst="' + j + '"]').click();
        await pg.waitForTimeout(220);
        await foto('j-' + j + '-meio');
        await pg.waitForTimeout(600);
        await foto('j-' + j);
        if (j === 'janela' || j === 'documento') { await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); }
      }
    }
    await ctx.close();
  }
}
console.log(JSON.stringify({ fotos: n, erros }, null, 1));
await nav.close();
process.exit(erros.length ? 1 : 0);
