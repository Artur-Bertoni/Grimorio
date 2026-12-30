import { B, ok, titulo, espera, foto, pg, ctx, guia, mesa, vaiPara, novoContexto, zera } from '../harness.mjs';

const pega = async (u) => (await ctx.request.get(B + u)).json();
const fecha = async () => { await pg.keyboard.press('Escape'); await espera(400); };

/* ---------- AGENDA ---------- */

async function agenda() {
  titulo('agenda: marcar a data e responder');
  await vaiPara('#/c/1/campanha');
  await pg.reload();
  await pg.locator('#agMarca').waitFor({ timeout: 8000 });
  ok((await pg.locator('.agenda').count()) === 0, 'sem data, a Campanha so convida a marcar');
  await pg.locator('#agMarca').click();
  await espera(500);
  await pg.locator('.ov .campodata').first().click();
  await espera(500);
  ok((await pg.locator('.calend').count()) > 0, 'o dia se escolhe num calendario do site');
  await pg.keyboard.press('ArrowDown');
  await pg.keyboard.press('Enter');
  await espera(500);
  await pg.locator('#calOk').click({ timeout: 4000 });
  await espera(300);
  await pg.locator('.ov [data-f=nota]').fill('Tragam dados.');
  await foto('80-agenda-marcar');
  await pg.keyboard.press('Control+Enter');
  await pg.locator('.agenda [data-encontro]').first().waitFor({ timeout: 8000 }).catch(() => {});
  const ult = await pega('/__ultagenda');
  ok(ult.nota === 'Tragam dados.' && Date.parse(ult.quando) > Date.now(), 'a data marcada vai ao servidor', ult);
  const cartao = pg.locator('.agenda [data-encontro]').first();
  ok(/Tragam dados/.test(await cartao.innerText()) && (await cartao.locator('.agp').count()) === 4, 'o cartao mostra o recado e quem e da mesa');
  await cartao.locator('[data-resp=vou]').click();
  await pg.locator('.agenda [data-resp=vou][aria-pressed=true]').waitFor({ timeout: 5000 }).catch(() => {});
  ok(/1 vai/.test(await cartao.innerText()), 'responder conta na hora');
  await cartao.locator('[data-calendario]').click();
  ok((await pg.locator('.menu [role=menuitem]').count()) >= 2, 'da para levar ao calendario do aparelho ou da conta');
  await fecha();
  await cartao.locator('[data-remarca]').click();
  await espera(500);
  ok(await pg.locator('.ov [data-f=nota]').inputValue() === 'Tragam dados.', 'remarcar abre com o que ja estava');
  await fecha();
  await foto('81-agenda');
}

async function avisoNaEntrada() {
  titulo('agenda: o aviso da sessao que vem ai');
  await ctx.request.get(B + '/__agenda');
  const { ctx: c2, pg: p2 } = await novoContexto();
  await p2.goto(B + '/#/campanhas');
  await p2.locator('.agaviso').waitFor({ timeout: 12000 }).catch(() => {});
  ok(/Sessão 5/.test(await p2.locator('.agaviso').innerText().catch(() => '')), 'o aviso mostra a mais proxima');
  await p2.locator('.agaviso .agabre').click({ timeout: 4000 }).catch(() => {});
  await espera(900, p2);
  ok(/#\/c\/3\/diario/.test(p2.url()), 'clicar leva ao Diario de quem joga', p2.url());
  ok((await p2.locator('.agenda [data-encontro]').count()) === 1 && (await p2.locator('[data-remarca]').count()) === 0, 'o jogador ve a data e responde, sem remarcar');
  await p2.reload();
  await p2.waitForTimeout(7500);
  ok((await p2.locator('.agaviso').count()) === 0, 'visto, o aviso nao volta na entrada seguinte');
  await c2.close();
}

/* ---------- ANTERIORMENTE ---------- */

async function anteriormente() {
  titulo('diario: anteriormente em');
  await vaiPara('#/c/3/diario');
  await pg.reload();
  await pg.locator('.anterior').waitFor({ timeout: 8000 }).catch(() => {});
  ok(/Aconteceu muita coisa/.test(await pg.locator('.anterior').innerText().catch(() => '')), 'o ultimo resumo recebe quem volta');
  await pg.locator('#antOk').click();
  await espera(500);
  await pg.reload();
  await espera(1500);
  ok((await pg.locator('.anterior').count()) === 0, 'Estou em dia guarda, e ele so volta com novidade');
}

/* ---------- DISCORD ---------- */

async function discord() {
  titulo('divulgacao: avisos num canal do Discord');
  await vaiPara('#/c/1/configuracoes/divulgacao');
  await pg.locator('#caDisc').waitFor({ timeout: 8000 });
  ok(await pg.locator('#caDiscOk').isDisabled(), 'sem endereco, o botao espera');
  await pg.locator('#caDisc').fill('https://discord.com/api/webhooks/1/abc');
  await pg.locator('#caDiscOk').click();
  await pg.locator('[data-canal=lembrete]').waitFor({ timeout: 6000 }).catch(() => {});
  ok((await pg.locator('[data-canal]').count()) === 3 && !/webhooks\/1\/abc/.test(await pg.locator('#view').innerText()), 'ligado, mostra o que avisar e esconde o endereco');
  await pg.locator('[data-canal=lembrete]').click();
  await espera(700);
  ok((await pega('/api/c/1/discord')).avisos.join() === 'agenda,resumo', 'cada aviso liga e desliga');
}

/* ---------- PARTES ---------- */

async function partes() {
  titulo('campanha: ligar e desligar partes');
  await vaiPara('#/c/1/configuracoes/partes');
  await pg.locator('[data-parte=biblioteca]').waitFor({ timeout: 8000 });
  await pg.locator('[data-parte=biblioteca]').click();
  await pg.locator('[data-parte=iniciativa]').click();
  await espera(1500);
  ok((await mesa(1)).partesDesligadas?.join() === 'biblioteca,iniciativa', 'o que foi desligado fica guardado na campanha');
  ok((await pg.locator('.tabs [data-aba=biblioteca]').count()) === 0, 'a aba some do topo');
  await vaiPara('#/c/1/campanha');
  await pg.locator('[data-liga=iniciativa]').click();
  await espera(1200);
  ok((await mesa(1)).partesDesligadas?.join() === 'biblioteca', 'na Campanha, Ligar traz a parte de volta');
  await vaiPara('#/c/1/biblioteca');
  await espera(1200);
  ok((await mesa(1)).partesDesligadas?.length === 0 && (await pg.locator('.tabs [data-aba=biblioteca]').count()) === 1, 'abrir uma parte desligada a liga sozinha');
}

/* ---------- AVENTURA DE EXEMPLO ---------- */

async function origem(valor) {
  const r = pg.locator(`input[name=ncOrigem][value=${valor}]`).first();
  await r.click({ force: true });
  await pg.waitForFunction((v) => document.querySelector(`input[name=ncOrigem][value=${v}]`)?.checked, valor, { timeout: 5000 });
}

async function criaCampanha(nome, escolhe) {
  await vaiPara('#/campanhas');
  await pg.locator('.agaviso button[title=Fechar]').click({ timeout: 1500 }).catch(() => undefined);
  if (await pg.locator('#ncAbreCriar').getAttribute('aria-expanded') !== 'true') await pg.click('#ncAbreCriar');
  await pg.locator('input[name=ncOrigem]').first().waitFor({ timeout: 5000 });
  await escolhe();
  if (nome) await pg.getByLabel('Nome da campanha').first().fill(nome);
  await pg.locator('#ncGo').click();
}

async function exemploEEssencial() {
  titulo('nova campanha: a aventura de exemplo');
  await criaCampanha('', () => origem('exemplo'));
  await pg.locator('.tarefasheet [data-ok]').waitFor({ timeout: 20000 }).catch(() => {});
  await pg.locator('.tarefasheet [data-ok]').click();
  await espera(1500);
  const cid = Number(/#\/c\/(\d+)/.exec(pg.url())?.[1]);
  const g = await guia(cid);
  ok(g.sessoes.length === 2 && g.elenco.pistas.every((x) => x.img) && g.elenco.locais[0].mapaId, 'vem com sessoes, evidencias desenhadas e o local ligado ao mapa');
  const fs = await pega('/api/c/' + cid + '/fichas');
  ok(fs.length === 4 && [...g.elenco.personagens, ...g.elenco.npcs].every((x) => fs.some((f) => String(f.id) === x.fichaId)), 'cada pessoa com a propria ficha');
  await foto('82-aventura');

  titulo('nova campanha: so o essencial');
  await criaCampanha('Mesa enxuta', async () => {
    await origem('branco');
    await pg.locator('input[name=ncModo][value=essencial]').check({ force: true });
  });
  await pg.locator('.partesoff').waitFor({ timeout: 8000 }).catch(() => {});
  ok((await pg.locator('.tabs .tab').count()) === 4, 'comeca com quatro abas', await pg.locator('.tabs .tab').allInnerTexts());
  ok((await pg.locator('.partesoff [data-liga]').count()) === 5, 'e oferece as outras partes, uma a uma');
  await pg.locator('#ptTudo').click();
  await espera(1200);
  ok((await pg.locator('.tabs .tab').count()) === 6 && (await pg.locator('.partesoff').count()) === 0, 'Ligar tudo traz o resto');
}

/* ---------- PAGINA PUBLICA ---------- */

async function paginaPublica() {
  titulo('pagina publica da campanha');
  const { ctx: c2, pg: p2 } = await novoContexto({ visitante: true });
  const id = (await (await c2.request.get(B + '/api/publico/descobrir')).json())[0]?.id;
  const r = await p2.goto(B + '/pt/campanha/' + id);
  ok(r.status() === 200 && /O grupo entrou na vila/.test(await p2.locator('main').textContent()), 'abre sem conta, com o resumo da sessao');
  ok((await p2.locator('main').innerText()).includes('Pedir para entrar') || (await p2.locator('.pgacao a, .pgacao .btn').count()) > 0, 'e leva a pedir para entrar');
  await foto('83-pagina-publica', p2);
  await c2.close();
  ok((await ctx.request.get(B + '/pt/campanha/987654')).status() === 404, 'campanha fechada ou que nao existe da 404');
}

export default async function areaAgenda() {
  await zera();
  await agenda();
  await avisoNaEntrada();
  await anteriormente();
  await discord();
  await partes();
  await exemploEEssencial();
  await paginaPublica();
}
