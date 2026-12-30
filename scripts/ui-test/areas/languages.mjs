import { B, ok, titulo, espera, foto, novoContexto } from '../harness.mjs';

const abre = async (pg) => {
  await pg.locator('#btnIdioma').click();
  await pg.locator('.menu[role=menu]').waitFor({ timeout: 5000 }).catch(() => {});
};
const lingua = (pg) => pg.evaluate(() => document.documentElement.lang);
const troca = async (pg, nome, lang) => {
  await abre(pg);
  await pg.locator('.menu [role^=menuitem]', { hasText: nome }).click();
  await pg.waitForFunction((l) => document.documentElement.lang.startsWith(l), lang, { timeout: 8000 }).catch(() => {});
  await espera(500, pg);
};
const PORTUGUES = /\b(não|você|campanhas|sessões|configurações|biblioteca|jogadores|mostrar aos)\b/i;

/* ---------- O APP ---------- */

async function noApp() {
  titulo('idiomas: o seletor do topo troca o app na hora');
  const { ctx, pg } = await novoContexto();
  await pg.goto(B + '/campanhas#/campanhas');
  await pg.locator('#btnIdioma').waitFor({ timeout: 8000 }).catch(() => {});
  const ordem = await pg.locator('header.top .acts button').evaluateAll((l) => l.map((b) => b.id));
  ok(ordem.indexOf('btnIdioma') === ordem.indexOf('btnAmigos') + 1, 'a bandeira fica entre os amigos e a engrenagem', ordem);
  await abre(pg);
  ok(await pg.locator('.menu [role^=menuitem] img').count() === 3, 'o menu tem os tres idiomas, com a bandeira');
  await foto('90-idioma-menu', pg);
  await pg.keyboard.press('Escape');
  await espera(300, pg);
  ok(await pg.evaluate(() => document.activeElement?.id) === 'btnIdioma', 'Esc fecha o menu e devolve o foco');

  await pg.evaluate(() => { globalThis.__marca = 1; });
  await troca(pg, 'English', 'en');
  ok(await lingua(pg) === 'en-US' && await pg.evaluate(() => globalThis.__marca) === 1, 'escolher ingles troca sem recarregar', await lingua(pg));
  ok(/your campaigns/i.test(await pg.locator('main h1').last().innerText()), 'a tela fica em ingles', await pg.locator('main h1').last().innerText());
  const conta = await ctx.request.get(B + '/api/sessao').then((r) => r.json());
  ok(await pg.evaluate(() => localStorage.getItem('grim_idioma')) === 'en' && JSON.stringify(conta).includes('"idioma":"en"'), 'a escolha fica no aparelho e na conta');

  await pg.goto(B + '/#/c/1/campanha');
  await pg.locator('nav.tabs .tab').first().waitFor({ timeout: 8000 });
  await espera(600, pg);
  const abas = await pg.locator('nav.tabs .tab').allInnerTexts();
  ok(!PORTUGUES.test(abas.join(' ')) && /^\p{Lu}/u.test(abas[4]?.trim() ?? ''), 'dentro da campanha as abas seguem o idioma', abas);
  await foto('91-idioma-campanha-en', pg);
  return { ctx, pg };
}

/* ---------- FORMATOS ---------- */

async function formatos({ ctx, pg }) {
  titulo('idiomas: data, hora e numero no jeito de cada um');
  await pg.locator('#agMarca').click();
  await pg.locator('.ov .campodata').first().click();
  await pg.locator('.calend').waitFor({ timeout: 6000 }).catch(() => {});
  ok(await pg.locator('#calAP').count() === 1 && await pg.locator('#calH option').count() === 12, 'em ingles a hora vai de 1 a 12, com AM e PM');
  await pg.keyboard.press('Escape');
  await pg.keyboard.press('Escape');
  await espera(400, pg);
  await pg.goto(B + '/#/c/3/diario');
  await pg.locator('main').getByText('O começo').first().waitFor({ timeout: 8000 }).catch(() => {});
  await pg.locator('#antOk').click({ timeout: 3000 }).catch(() => {});
  await espera(400, pg);
  ok(/01\/25\/2026/.test(await pg.locator('main').innerText()), 'a data do resumo vira mes/dia/ano');
  const f = await pg.evaluate(() => [new Intl.NumberFormat(document.documentElement.lang).format(1234.5), document.title]);
  ok(f[0] === '1,234.5' && !PORTUGUES.test(f[1]), 'o titulo da pagina e os numeros acompanham', f);

  await troca(pg, 'Español', 'es');
  ok(await lingua(pg) === 'es-419' && /25\/01\/2026/.test(await pg.locator('main').innerText()), 'em espanhol a mesma data volta a dia/mes/ano', await lingua(pg));
  await pg.goto(B + '/#/c/1/campanha');
  await pg.locator('#agMarca').click({ timeout: 8000 });
  await pg.locator('.ov .campodata').first().click();
  await pg.locator('.calend').waitFor({ timeout: 6000 }).catch(() => {});
  const semana = await pg.locator('.calgrade th').first().innerText();
  ok(await pg.locator('#calAP').count() === 0 && await pg.locator('#calH option').count() === 24 && /^l/i.test(semana.trim()), 'em espanhol a hora vai ate 23 e a semana comeca na segunda', semana);
  await pg.reload();
  await pg.locator('nav.tabs .tab').first().waitFor({ timeout: 8000 });
  ok(await lingua(pg) === 'es-419', 'recarregar mantem o idioma');
  await troca(pg, 'Português', 'pt');
  ok(await lingua(pg) === 'pt-BR' && /Sessões/.test(await pg.locator('nav.tabs').innerText()), 'e da para voltar ao portugues', await lingua(pg));
  await ctx.close();
}

/* ---------- O SITE ---------- */

async function noSite() {
  titulo('idiomas: cada pagina publica tem um endereco por idioma');
  const { ctx, pg } = await novoContexto({ visitante: true });
  await pg.goto(B + '/pt/sobre');
  await espera(400, pg);
  ok(await pg.locator('#ofertaIdioma').count() === 0, 'na lingua da pessoa nao ha oferta');
  await pg.evaluate(() => { globalThis.__marca = 1; });
  await pg.locator('#btnIdioma').click();
  ok(await pg.locator('#idiomas a').count() === 3 && await pg.evaluate(() => document.activeElement?.dataset.idioma) === 'pt', 'o menu abre no idioma de agora');
  await foto('92-idioma-site', pg);
  await pg.locator('#idiomas a[data-idioma=en]').click();
  await pg.waitForURL('**/en/sobre', { timeout: 6000 }).catch(() => {});
  await espera(500, pg);
  ok(pg.url().endsWith('/en/sobre') && await lingua(pg) === 'en-US' && await pg.evaluate(() => globalThis.__marca) === 1, 'escolher ingles leva ao endereco em ingles sem recarregar', pg.url());
  ok(await pg.locator('header.top .abas-site a').evaluateAll((l) => l.filter((a) => a.getAttribute('href').startsWith('/en/')).length) >= 4, 'e as abas continuam em ingles');
  for (const p of ['/', '/sobre', '/guias/', '/novidades', '/privacidade', '/termos', '/login']) {
    for (const [i, l] of [['pt', 'pt'], ['en', 'en'], ['es', 'es']]) {
      const r = await ctx.request.get(B + '/' + i + p); // NOSONAR
      const h = await r.text(); // NOSONAR
      ok(r.status() === 200 && new RegExp('<html[^>]*lang="' + l).test(h), 'a pagina existe em ' + i, p);
      if (p !== '/login') ok(['pt', 'en', 'es', 'x-default'].every((x) => h.includes('hreflang="' + x + '"')), 'e aponta as outras linguas ao buscador (' + i + ')', p);
    }
  }
  await pg.goto(B + '/sobre?de=favorito#apoie');
  ok(pg.url() === B + '/pt/sobre?de=favorito#apoie', 'o endereco antigo, sem idioma, leva ao de /pt/', pg.url());
  const nada = await ctx.request.get(B + '/en/guias/nao-existe');
  ok(nada.status() === 404 && /lang="en/.test(await nada.text()), 'a pagina que nao existe responde em ingles');
  await ctx.close();
}

async function oferta() {
  titulo('idiomas: o aviso discreto na pagina de outra lingua');
  const { ctx, pg } = await novoContexto({ visitante: true, locale: 'es-MX' });
  await pg.goto(B + '/pt/sobre');
  await pg.locator('#ofertaIdioma').waitFor({ timeout: 6000 }).catch(() => {});
  ok(await pg.locator('#ofertaIdioma a[href="/es/sobre"]').count() === 1, 'quem le em espanhol recebe a oferta, com o endereco da mesma pagina');
  await foto('93-idioma-oferta', pg);
  await pg.locator('#ofertaIdioma button').click();
  await pg.reload();
  await espera(500, pg);
  ok(await pg.locator('#ofertaIdioma').count() === 0, 'dispensada, ela nao volta');
  await pg.goto(B + '/login');
  ok(new URL(pg.url()).pathname === '/es/login', 'o login sem idioma segue o do aparelho', pg.url());
  await pg.goto(B + '/campanhas#/campanhas');
  await pg.locator('main h1').last().waitFor({ timeout: 8000 }).catch(() => {});
  ok(await lingua(pg) === 'es-419', 'o app abre no idioma do aparelho na primeira visita', await lingua(pg));
  await ctx.close();
}

export default async function idiomas() {
  await formatos(await noApp());
  await noSite();
  await oferta();
}
