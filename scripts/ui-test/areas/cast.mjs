import { ok, titulo, espera, foto, pg, guia, vaiPara, zera } from '../harness.mjs';

const visivel = '#view .parte:not([aria-hidden]) ';

export default async function areaElenco() {
  await zera();

  titulo('sessoes: lista, criar e abrir');
  await vaiPara('#/c/1/sessoes');
  const nSes = await pg.locator('#view .ep').count();
  ok(nSes > 0, 'a lista mostra as sessoes do guia', nSes);
  await pg.locator('#sesNova').click();
  await espera(500);
  ok((await pg.locator('.ov [role=dialog]').count()) === 1, '+ sessao abre o formulario');
  await pg.locator('.ov [data-f=titulo]').fill('Sessao criada no teste');
  await pg.keyboard.press('Control+Enter');
  await espera(900);
  ok(/#\/c\/1\/sessao\//.test(await pg.evaluate(() => location.hash)), 'criar abre a sessao nova');
  ok((await guia(1)).sessoes.some((s) => s.titulo === 'Sessao criada no teste'), 'a sessao nova foi gravada no guia');
  await vaiPara('#/c/1/sessoes');
  const ep = pg.locator('#view .ep').first();
  const sid = await ep.getAttribute('data-ses');
  await ep.click();
  await espera(600);
  ok((await pg.evaluate(() => location.hash)).endsWith('/sessao/' + encodeURIComponent(sid)), 'clicar numa sessao abre ela');
  await foto('05-sessoes');

  titulo('elenco: sub-abas com endereco');
  await vaiPara('#/c/1/elenco');
  ok((await pg.locator('#view .mesanav button').count()) === 5, 'cinco partes do elenco, as fichas inclusive');
  ok((await pg.locator('#view .pc').count()) > 0, 'personagens em cartoes');
  ok((await pg.locator('#view .mesanav [aria-current=page] .subtraco').count()) === 1, 'o traco marca a parte atual');
  await pg.locator('#view [data-el=fichas]').click();
  await espera(700);
  ok((await pg.evaluate(() => location.hash)).endsWith('/elenco/fichas') && (await pg.locator(visivel + '#fxNova').count()) === 1
    && (await pg.locator('#elNovo').count()) === 0, 'as fichas abrem no elenco, com o criar delas');
  await pg.locator('#view [data-el=npcs]').click();
  await espera(700);
  ok((await pg.evaluate(() => location.hash)).endsWith('/elenco/npcs'), 'a parte tem endereco');
  ok(await pg.evaluate(() => document.activeElement?.dataset?.el) === 'npcs', 'o foco fica na sub-aba');
  ok((await pg.locator(visivel + '.cad').count()) > 0, 'npcs em cartoes');

  titulo('elenco: abrir, liberar e editar');
  const nome = await pg.locator(visivel + '.cad .cadabre').first().innerText();
  await pg.locator(visivel + '.cad .ci').first().click({ force: true });
  await espera(600);
  ok(await pg.locator('.ov [role=dialog] .stit').innerText() === nome, 'clicar no cartao abre o item');
  const antes = await pg.locator('#itLib').getAttribute('aria-pressed');
  await pg.locator('#itLib').click();
  await espera(400);
  ok(await pg.locator('#itLib').getAttribute('aria-pressed') !== antes, 'liberar alterna na janela');
  await pg.keyboard.press('Escape');
  await espera(400);
  const chip = pg.locator(visivel + '.cad').first().locator('[data-ellib]');
  ok(await chip.getAttribute('aria-pressed') !== antes, 'o chip do cartao acompanha');
  await chip.click();
  await espera(400);
  ok((await pg.locator('.ov').count()) === 0 && await chip.getAttribute('aria-pressed') === antes, 'o chip alterna sem abrir o item');
  await pg.locator(visivel + '.cad').first().locator('[data-eled]').click();
  await espera(500);
  ok((await pg.locator('.ov [role=dialog] .stit').innerText()).startsWith('Editar'), 'o lapis abre o formulario');
  await pg.keyboard.press('Escape');
  await espera(400);
  await pg.locator('#elNovo').click();
  await espera(500);
  await pg.locator('.ov [role=dialog] input').first().fill('Npc do teste');
  await pg.keyboard.press('Control+Enter');
  await espera(800);
  ok((await pg.locator(visivel + '.cadabre', { hasText: 'Npc do teste' }).count()) === 1, 'o npc novo aparece');
  ok((await guia(1)).elenco.npcs.some((x) => x.nome === 'Npc do teste'), 'e foi gravado no guia');
  await pg.locator(visivel + '.cadabre').first().focus();
  await pg.keyboard.press('Enter');
  await espera(500);
  ok((await pg.locator('.ov [role=dialog]').count()) === 1, 'Enter no nome abre o item');
  await pg.keyboard.press('Escape');
  await espera(300);
  await foto('06-elenco');
  await pg.goBack();
  await espera(700);
  ok((await pg.evaluate(() => location.hash)).endsWith('/elenco/fichas'), 'Voltar volta a parte anterior');
}
