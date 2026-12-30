import { B, ok, titulo, espera, foto, novoContexto } from '../harness.mjs';

/* ---------- SEM CONTA ---------- */

async function mundos() {
  titulo('visitante: um tema de cada estilo na primeira visita');
  const { ctx, pg } = await novoContexto({ visitante: true, mundos: true, dia: '2027-06-15' });
  await pg.goto(B + '/pt/');
  await espera(600, pg);
  ok(await pg.locator('.prologosheet').count() === 0, 'a janela dos temas espera a pessoa mexer na pagina');
  await pg.mouse.move(300, 300);
  await pg.mouse.move(320, 330);
  await pg.locator('.prologosheet').waitFor({ timeout: 8000 }).catch(() => {});
  ok(await pg.locator('.prologosheet .temacard').count() === 6, 'a janela mostra seis temas, um de cada estilo', await pg.locator('.prologosheet .temacard').count());
  ok(await pg.locator('.prologosheet a[href="/campanhas#/configuracoes/aparencia"]').count() === 1, 'e diz onde trocar depois, com o link');
  await foto('70-visitante-mundos', pg);
  await pg.locator('.prologosheet .temacard[data-tema=neon]').click();
  await pg.waitForFunction(() => document.documentElement.dataset.tema === 'neon', null, { timeout: 5000 }).catch(() => {});
  await pg.locator('[data-prologo=entra]').click();
  await pg.locator('.prologosheet').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  ok(await pg.evaluate(() => localStorage.getItem('grim_tema') === 'neon' && document.documentElement.dataset.tema === 'neon'), 'o escolhido veste a pagina e fica guardado');
  ok(await pg.locator('.ambsite:not(.frente)').count() === 1, 'o ambiente troca sem deixar o antigo', await pg.locator('.ambsite').count());
  await pg.reload();
  await pg.mouse.move(200, 200);
  await pg.waitForTimeout(2000);
  ok(await pg.locator('.prologosheet').count() === 0, 'na visita seguinte ela nao volta');
  await ctx.close();
}

async function campanhas() {
  titulo('visitante: Campanhas e Descobrir sem conta');
  const { ctx, pg } = await novoContexto({ visitante: true });
  await pg.goto(B + '/pt/');
  await espera(400, pg);
  await Promise.all([pg.waitForURL('**/campanhas**'), pg.locator('header.top .abas-site a').nth(1).click()]);
  await pg.locator('[data-entrar]').first().waitFor({ timeout: 6000 }).catch(() => {});
  ok(/suas campanhas/i.test(await pg.locator('main h1').last().innerText()) && await pg.locator('[data-entrar]').isVisible(), 'Campanhas abre sem login, com o botao de entrar');
  ok(await pg.locator('#btnAmigos').count() === 0 && await pg.locator('header.top .entrar').isVisible(), 'o topo mostra o Entrar no lugar dos amigos');
  await pg.locator('#scDescobrir').click();
  await pg.locator('[data-publica]').first().waitFor({ timeout: 6000 }).catch(() => {});
  ok(await pg.locator('[data-publica]').count() > 0 && await pg.locator('.dcmini').count() === 0, 'o Descobrir lista as campanhas abertas, sem dizer quem mestra');
  await pg.locator('[data-publica]:not(.dcfora)').first().click();
  await pg.locator('#dcPedir').click();
  const ir = await pg.locator('.pedeconta [data-entrar]').getAttribute('href');
  ok(/^\/pt\/login\?ir=/.test(ir) && /descobrir/.test(decodeURIComponent(ir)), 'pedir para entrar oferece o login e lembra a campanha', ir);
  await foto('71-visitante-pedir', pg);
  await pg.goto(B + ir);
  ok(await pg.evaluate(() => /^#\/campanhas\/descobrir\/\d+$/.test(sessionStorage.getItem('grim_ir') || '')), 'o login guarda para onde voltar');
  await ctx.clearCookies();
  await pg.goto(B + '/#/campanhas');
  await pg.locator('.dcsheet').waitFor({ timeout: 8000 }).catch(() => {});
  ok(await pg.locator('.dcsheet').isVisible(), 'depois de entrar, a campanha pedida abre sozinha');
  await ctx.close();
}

async function configuracoes() {
  titulo('visitante: Aparencia sem conta e o tema surpresa');
  const { ctx, pg } = await novoContexto({ visitante: true });
  await pg.goto(B + '/campanhas#/configuracoes/aparencia');
  await pg.locator('#temaSurpresa').waitFor({ timeout: 8000 }).catch(() => {});
  const itens = await pg.locator('.ajmenu [data-aj]').evaluateAll((l) => l.map((b) => b.dataset.aj).join(','));
  ok(itens === 'aparencia,movimento,privacidade,sobre', 'so as secoes do aparelho aparecem', itens);
  await pg.locator('#temaSurpresa').check({ force: true });
  await pg.locator('[data-sorteio=todos]').click();
  await pg.locator('[data-sorteio=neon]').click();
  const s = await pg.evaluate(() => JSON.parse(localStorage.getItem('grim_sorteio')));
  ok(s.de.length === 2 && s.de.includes('neon') && s.prox && s.de.includes(s.prox.tema), 'o sorteio fica entre os escolhidos e ja prepara o proximo', s.de);
  const outra = await ctx.newPage();
  await outra.goto(B + '/pt/sobre');
  ok(await outra.evaluate(() => document.documentElement.dataset.tema) === s.prox.tema, 'a entrada seguinte ja abre no tema sorteado', s.prox.tema);
  await outra.reload();
  ok(await outra.evaluate(() => document.documentElement.dataset.tema) === s.prox.tema, 'recarregar nao sorteia de novo');
  await ctx.close();
}

async function endereco() {
  titulo('endereco do site: sem nada, abre o Inicio');
  const { ctx, pg } = await novoContexto();
  await pg.goto(B + '/').catch(() => {});
  await pg.waitForURL('**/pt/', { timeout: 6000 }).catch(() => {});
  ok(new URL(pg.url()).pathname === '/pt/', 'o endereco cru leva ao Inicio', pg.url());
  await pg.goto(B + '/campanhas');
  await pg.waitForURL((u) => u.pathname === '/', { timeout: 6000 }).catch(() => {});
  ok(new URL(pg.url()).pathname === '/' && new URL(pg.url()).hash === '#/campanhas', 'com conta, /campanhas abre o app na lista', pg.url());
  await ctx.close();
}

async function entradaNoInicio() {
  titulo('conta nova: tema e novidades ja no Inicio');
  const a = await novoContexto({ guias: true, prologo: true, mundos: true, dia: '2027-06-15' });
  await a.ctx.addCookies([{ name: 'GRIMORIO_LEMBRAR', value: 'teste', url: B }]);
  await a.pg.goto(B + '/pt/');
  await a.pg.locator('.prologosheet').waitFor({ timeout: 8000 }).catch(() => {});
  ok(await a.pg.locator('.prologosheet .temacard').count() >= 19, 'a conta nova escolhe o mundo ja no Inicio', await a.pg.locator('.prologosheet .temacard').count());
  await a.ctx.close();
  const b = await novoContexto({ novidades: true });
  await b.ctx.addCookies([{ name: 'GRIMORIO_LEMBRAR', value: 'teste', url: B }]);
  await b.ctx.route('**/api/sessao', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, json: { ...(await res.json()), toursVistos: ['guia-inicio-prologo', 'guia-inicio-m'] } });
  });
  await b.pg.goto(B + '/pt/');
  await b.pg.locator('.novaviso').waitFor({ timeout: 9000 }).catch(() => {});
  ok(await b.pg.locator('.novaviso').isVisible(), 'e a novidade avisa ja no Inicio');
  await foto('72-inicio-novidade', b.pg);
  await b.ctx.close();
}

async function festivos() {
  titulo('temas festivos: abrem na epoca, fecham depois e ficam com quem ja usa');
  const cartao = (p, k) => p.locator('.temacard[data-tema=' + k + ']');
  const { ctx, pg } = await novoContexto({ visitante: true, dia: '2027-06-15' });
  await pg.goto(B + '/campanhas#/configuracoes/aparencia');
  await cartao(pg, 'natal').waitFor({ timeout: 9000 }).catch(() => {});
  ok(await pg.locator('[data-temagrupo=festivos] .temacard').count() === 4, 'os quatro festivos ficam num grupo so deles');
  ok(await pg.locator('[data-temagrupo=festivos] .temacard.preso .tcad').count() === 4, 'fora da epoca, os quatro levam o cadeado');
  ok(/18 de dezembro/.test(await cartao(pg, 'natal').innerText()), 'e o cartao diz quando volta', await cartao(pg, 'natal').innerText());
  await cartao(pg, 'natal').click({ force: true });
  await espera(700, pg);
  ok(await pg.evaluate(() => document.documentElement.dataset.tema !== 'natal'), 'clicar no trancado nao troca o tema');
  ok(await pg.locator('.toast', { hasText: '18 de dezembro' }).count() > 0, 'e um aviso repete a data');
  await foto('73-festivos-trancados', pg);
  await ctx.close();

  const n = await novoContexto({ visitante: true, dia: '2027-12-20' });
  await n.pg.goto(B + '/campanhas#/configuracoes/aparencia');
  await cartao(n.pg, 'natal').waitFor({ timeout: 9000 }).catch(() => {});
  ok(await n.pg.locator('[data-temagrupo=festivos] .preso').count() === 3, 'na semana do Natal so ele abre');
  await cartao(n.pg, 'natal').click();
  await n.pg.waitForFunction(() => document.documentElement.dataset.tema === 'natal', null, { timeout: 5000 }).catch(() => {});
  ok(await n.pg.evaluate(() => localStorage.getItem('grim_tema') === 'natal'), 'e se escolhe como os outros');
  await n.ctx.close();

  const d = await novoContexto({ visitante: true, dia: '2028-02-10' });
  await d.ctx.addInitScript(() => localStorage.setItem('grim_tema', 'natal'));
  await d.pg.goto(B + '/campanhas#/configuracoes/aparencia');
  await cartao(d.pg, 'natal').waitFor({ timeout: 9000 }).catch(() => {});
  ok(await d.pg.evaluate(() => document.documentElement.dataset.tema === 'natal'), 'passada a epoca, quem usa continua com ele');
  ok(!(await cartao(d.pg, 'natal').evaluate((e) => e.classList.contains('preso'))), 'e o cartao dele nao se tranca');
  await d.ctx.close();

  const a = await novoContexto({ dia: '2027-06-15' });
  await a.pg.goto(B + '/#/configuracoes/aparencia');
  await cartao(a.pg, 'natal').waitFor({ timeout: 9000 }).catch(() => {});
  ok(await a.pg.locator('.temacard').count() === 23 && await a.pg.locator('.temacard.preso').count() === 0, 'quem administra tem todos abertos sempre');
  await a.ctx.close();
}

export default async function visitor() {
  await mundos();
  await campanhas();
  await configuracoes();
  await endereco();
  await entradaNoInicio();
  await festivos();
}
