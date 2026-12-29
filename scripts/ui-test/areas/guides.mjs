import { B, ok, titulo, espera, foto, novoContexto, zera, vaiPara, GUIAS_MESTRE, GUIAS_JOGADOR } from '../harness.mjs';

let pg;

const tourAberto = () => pg.locator('.tour').count().then((n) => n > 0);
const numero = () => pg.locator('.tourn').innerText();

async function assenta() {
  await pg.waitForFunction(() => document.querySelector('.tour')?.dataset.falta !== '…', null, { timeout: 4000 }).catch(() => {});
}

async function andaTour() {
  const faltas = [];
  let n = 0;
  let ult = '';
  for (; n < 60; n++) {
    await espera(300, pg); // NOSONAR
    if (!(await tourAberto())) break; // NOSONAR
    await assenta(); // NOSONAR
    ult = await numero(); // NOSONAR
    const f = await pg.locator('.tour').getAttribute('data-falta'); // NOSONAR
    if (f) faltas.push(ult + ': ' + f);
    await pg.locator('.tour [data-t="vai"]').dispatchEvent('click'); // NOSONAR
  }
  await espera(800, pg);
  return { faltas, n, ult };
}

const relata = (r) => r.n + ' passos' + (r.faltas.length ? ': ' + r.faltas.join(' | ') : ', todos acham o elemento');

async function abreDaLista(cid, id) {
  await vaiPara('#/c/' + cid + '/configuracoes/tours', pg);
  await espera(600, pg);
  await pg.locator('.guiait [data-guia="' + id + '"]').click();
  await espera(400, pg);
}

async function inicialDoMestre() {
  titulo('guias: o inicial do mestre');
  await pg.goto(B + '/#/c/1/campanha', { waitUntil: 'networkidle' });
  await pg.locator('.tour').waitFor({ timeout: 5000 }).catch(() => {});
  await assenta();
  ok(await tourAberto(), 'primeiro acesso do mestre abre o guia inicial');
  ok(/tour inicial.* 1 de \d+$/i.test((await numero()).trim()), 'o guia inicial comeca no passo 1, com o nome do guia');
  ok(await pg.locator('.tour .tourlogo svg').isVisible(), 'as boas-vindas mostram a logo');
  await pg.waitForTimeout(500);
  await foto('80-guia-boas-vindas', pg);
  await pg.locator('.tour [data-t="vai"]').click();
  await assenta();
  await pg.locator('.tour [data-t="vai"]').click();
  await espera(600, pg);
  await assenta();
  ok(/ 3 de/i.test(await numero()) && await pg.locator('.tourfoco').evaluate((f) => f.offsetWidth > 20), 'o guia destaca o elemento de cada passo');
  await foto('81-guia-passo', pg);
  await pg.keyboard.press('ArrowLeft');
  await assenta();
  ok(/ 2 de/i.test(await numero()), 'a seta para a esquerda volta um passo');
  await pg.keyboard.press('/');
  await espera(400, pg);
  ok((await pg.locator('#bq').count()) === 0, 'atalho da pagina nao passa por baixo do guia');
  await pg.keyboard.press('Tab');
  await pg.keyboard.press('Tab');
  await pg.keyboard.press('Tab');
  await pg.keyboard.press('Tab');
  await pg.keyboard.press('Tab');
  ok(await pg.evaluate(() => !!document.activeElement?.closest('.tourcard')), 'o Tab fica preso no cartao do guia');
  await pg.locator('.tour [data-t="pula"]').click();
  await espera(800, pg);
  ok(!(await tourAberto()) && await pg.evaluate(() => localStorage.getItem('grim_tour_guia-inicio-m_1')) === '1', 'pular fecha o guia e marca como visto');
  ok(/#\/c\/1\/campanha/.test(await pg.evaluate(() => location.hash)), 'fechar volta para a tela de onde o guia saiu');
  const perfil = await (await pg.request.get(B + '/api/sessao')).json();
  ok((perfil.toursVistos || []).includes('guia-inicio-m'), 'o guia visto fica guardado na conta', perfil.toursVistos);
}

async function listaEDetalhados() {
  titulo('guias: Configuracoes › Tours e os guias de cada aba');
  await vaiPara('#/c/1/configuracoes/tours', pg);
  await espera(800, pg);
  await foto('82-configuracoes-guias', pg);
  ok((await pg.locator('.guiait [data-guia="m-elenco"]').count()) === 1 && (await pg.locator('.guiait [data-guia="j-personagem"]').count()) === 1 && (await pg.locator('.guiait [data-guia="m-mapa"]').count()) === 1,
    'Configuracoes › Tours lista os guias das abas do mestre e do jogador');
  ok(/visto/i.test(await pg.locator('.guiait', { has: pg.locator('[data-guia="inicio-m"]') }).innerText()), 'o guia inicial aparece como visto');
  await pg.locator('.guiait [data-guia="inicio-m"]').click();
  const tm = await andaTour();
  ok(tm.faltas.length === 0 && tm.n >= 10 && tm.n <= 12, 'o guia inicial do mestre e curto: ' + relata(tm));
  ok(!(await tourAberto()) && await pg.locator('.guialista').first().isVisible(), 'concluir volta para Configuracoes › Tours, de onde saiu');

  await pg.locator('.tabs [data-aba="elenco"]').click();
  await pg.locator('#elNovo').first().waitFor({ timeout: 4000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  ok(!(await tourAberto()), 'a primeira visita ao Elenco nao abre o guia sozinha');
  await pg.locator('#view .guiab').click();
  await pg.locator('.tour').waitFor({ timeout: 4000 }).catch(() => {});
  await assenta();
  ok(await tourAberto() && /elenco/i.test(await numero()), 'o botao ? ao lado do titulo abre o guia do Elenco');
  const mus = pg.locator('.tour [data-t="musica"]');
  if (await mus.isVisible()) {
    ok(await mus.getAttribute('aria-pressed') === 'true', 'a musica de fundo nasce ligada');
    await mus.click();
    ok(await mus.getAttribute('aria-pressed') === 'false' && await pg.evaluate(() => localStorage.getItem('grim_guia_musica')) === '0', 'o botao da musica cala e guarda a escolha');
    await mus.click();
  }
  const te = await andaTour();
  ok(te.faltas.length === 0 && te.n >= 6, 'o guia do Elenco: ' + relata(te));
  ok(await pg.locator('#elNovo').isVisible(), 'o guia termina na aba onde a pessoa estava');
  await vaiPara('#/c/1/configuracoes/tours', pg);
  await espera(500, pg);
  await pg.locator('.tabs [data-aba="elenco"]').click();
  await pg.locator('#elNovo').first().waitFor({ timeout: 4000 }).catch(() => {});
  await pg.waitForTimeout(1000);
  ok(!(await tourAberto()), 'guia visto nao abre de novo sozinho');
  await pg.locator('#view .guiab').click();
  await pg.locator('.tour').waitFor({ timeout: 3000 }).catch(() => {});
  ok(await tourAberto() && /elenco/i.test(await numero()), 'o botao ? ao lado do titulo reabre o guia da aba');
  await pg.locator('.tour [data-t="vai"]').click();
  await assenta();
  await pg.goBack();
  await espera(800, pg);
  ok(!(await tourAberto()) && /elenco/.test(await pg.evaluate(() => location.hash)), 'o Voltar do navegador fecha o guia e fica na tela');
}

async function todosDoMestre() {
  titulo('guias: todos os do mestre');
  await pg.request.post(B + '/api/c/1/mapas', { data: { nome: 'Mapa do guia' } });
  for (const id of GUIAS_MESTRE) {
    await abreDaLista(1, id); // NOSONAR
    const r = await andaTour(); // NOSONAR
    ok(r.faltas.length === 0 && r.n >= 3, 'guia ' + id + ': ' + relata(r));
  }
  for (const id of GUIAS_JOGADOR) {
    await abreDaLista(1, id); // NOSONAR
    const r = await andaTour(); // NOSONAR
    ok(r.faltas.length === 0 && r.n >= 1, 'guia ' + id + ' aberto pelo mestre: ' + relata(r));
  }
}

async function doJogador() {
  titulo('guias: o jogador');
  await vaiPara('#/c/3/diario', pg);
  await pg.locator('.tour').waitFor({ timeout: 5000 }).catch(() => {});
  await assenta();
  ok(await tourAberto() && /tour inicial/i.test(await numero()), 'primeiro acesso do jogador abre o guia inicial do jogador');
  const tj = await andaTour();
  ok(tj.faltas.length === 0 && tj.n >= 5 && tj.n <= 14, 'o guia inicial do jogador passa por cada aba: ' + relata(tj));
  await vaiPara('#/c/3/diario', pg);
  const passos = pg.locator('[aria-labelledby="passosJ"]');
  await passos.waitFor({ timeout: 5000 }).catch(() => {});
  ok(await passos.isVisible(), 'o Diario mostra os primeiros passos do jogador');
  await passos.locator('.passo', { hasText: /Anote/i }).getByRole('button').click();
  await espera(800, pg);
  ok(/#\/c\/3\/personagem\/notas/.test(pg.url()), 'o passo das anotacoes leva ao caderno', pg.url());
  await vaiPara('#/c/3/diario', pg);
  await passos.waitFor({ timeout: 5000 }).catch(() => {});
  ok(await passos.locator('.passo.ok', { hasText: /Anote/i }).count() === 1, 'o passo feito ganha o visto');
  await passos.getByRole('button', { name: 'Dispensar' }).click();
  await espera(400, pg);
  ok(await passos.count() === 0, 'Dispensar tira os passos do jogador');
  for (const id of GUIAS_JOGADOR) {
    await abreDaLista(3, id); // NOSONAR
    const r = await andaTour(); // NOSONAR
    ok(r.faltas.length === 0 && r.n >= 1, 'guia ' + id + ' do jogador: ' + relata(r));
  }
}

async function celular() {
  titulo('guias: no celular');
  await pg.setViewportSize({ width: 390, height: 860 });
  await abreDaLista(1, 'm-elenco');
  await assenta();
  await pg.locator('.tour [data-t="vai"]').click();
  await espera(600, pg);
  await assenta();
  const caixa = await pg.locator('.tourcard').boundingBox();
  ok(caixa && caixa.x >= 0 && caixa.x + caixa.width <= 391 && caixa.y >= 0 && caixa.y + caixa.height <= 861, 'o cartao do guia cabe na tela do celular', JSON.stringify(caixa));
  await foto('83-guia-390', pg);
  await pg.keyboard.press('Escape');
  await espera(600, pg);
  ok(!(await tourAberto()), 'Esc fecha o guia');
  await pg.setViewportSize({ width: 1920, height: 1080 });
  await abreDaLista(1, 'm-sessoes');
  for (let k = 0; k < 6; k++) {
    await pg.locator('.tour [data-t="vai"]').click(); // NOSONAR
    await espera(300, pg); // NOSONAR
    await assenta(); // NOSONAR
  }
  await foto('84-guia-1920-quadro', pg);
  await pg.keyboard.press('Escape');
  await espera(600, pg);
}

async function prologo() {
  titulo('guias: o prologo escolhe o mundo');
  const c = await novoContexto({ guias: true, prologo: true });
  const p = c.pg;
  await p.goto(B + '/#/campanhas', { waitUntil: 'networkidle' });
  await p.locator('.prologo').waitFor({ timeout: 6000 }).catch(() => {});
  ok(await p.locator('.prologo').isVisible(), 'o primeiro acesso abre o prologo na lista de campanhas');
  ok((await p.locator('.prologo .temacard').count()) === 16, 'o prologo mostra os dezesseis mundos');
  await p.locator('.prologo .temacard[data-tema="luar"]').click();
  await p.waitForFunction(() => document.documentElement.dataset.tema === 'luar', null, { timeout: 4000 }).catch(() => {});
  ok(await p.evaluate(() => document.documentElement.dataset.tema) === 'luar', 'escolher um mundo veste o tema na hora');
  await foto('79-prologo', p);
  await p.locator('[data-prologo="entra"]').click();
  await espera(800, p);
  const r = await p.evaluate(() => ({ tema: localStorage.getItem('grim_tema'), visto: Object.keys(localStorage).some((k) => k.startsWith('grim_tour_guia-inicio-prologo_')) }));
  ok(r.tema === 'luar' && r.visto && !(await p.locator('.prologo').count()), 'entrar grava o mundo, fecha e marca o prologo como visto', r);
  await c.ctx.close();
}

export default async function areaGuias() {
  await prologo();
  await zera();
  const c = await novoContexto({ guias: true });
  pg = c.pg;
  await inicialDoMestre();
  await listaEDetalhados();
  await todosDoMestre();
  await doJogador();
  await celular();
  await c.ctx.close();
}
