import { B, ok, titulo, espera, foto, pg, ctx, guia, vaiPara, zera } from '../harness.mjs';

const fichas = async () => (await ctx.request.get(B + '/api/c/1/fichas')).json();
const fecha = async () => { await pg.keyboard.press('Escape'); await espera(400); };

const visivel = '#view .parte:not([aria-hidden]) ';

export default async function areaElenco() {
  await zera();

  titulo('sessoes: lista, criar e abrir');
  await vaiPara('#/c/1/sessoes');
  await pg.locator('#view .ep').first().waitFor({ timeout: 8000 }).catch(() => {});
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

  titulo('elenco: tres partes, com endereco');
  await vaiPara('#/c/1/elenco');
  ok((await pg.locator('#view .mesanav button').count()) === 3, 'personagens, locais e evidencias');
  ok((await pg.locator('#view [data-elgrupo=personagens] .pc').count()) > 0 && (await pg.locator('#view [data-elgrupo=npcs] .pc').count()) > 0,
    'jogaveis e npcs na mesma parte, cada um no seu grupo');
  ok((await pg.locator('#view .mesanav [aria-current=page] .subtraco').count()) === 1, 'o traco marca a parte atual');
  for (const antigo of ['fichas', 'npcs']) {
    await vaiPara('#/c/1/elenco/' + antigo);
    ok((await pg.locator(visivel + '#elBusca').count()) === 1, 'o endereco antigo de ' + antigo + ' leva aos personagens');
  }
  await pg.locator('#view [data-el=locais]').click();
  await espera(700);
  ok((await pg.evaluate(() => location.hash)).endsWith('/elenco/locais'), 'a parte tem endereco');
  ok(await pg.evaluate(() => document.activeElement?.dataset?.el) === 'locais', 'o foco fica na sub-aba');
  await pg.goBack();
  await espera(700);
  ok((await pg.locator(visivel + '#elBusca').count()) === 1, 'Voltar volta a parte anterior');

  titulo('elenco: abrir, liberar e editar');
  const cartao = pg.locator(visivel + '[data-elgrupo=npcs] .pc').first();
  const nome = await cartao.locator('.cadabre').innerText();
  await cartao.locator('.por').click({ force: true });
  await espera(600);
  ok(await pg.locator('.ov [role=dialog] .stit').innerText() === nome, 'clicar no cartao abre a pessoa');
  ok((await pg.locator('.ov [data-ps=historia]').getAttribute('aria-pressed')) === 'true', 'abre na historia');
  await pg.locator('.ov [data-ps=ficha]').click();
  await espera(300);
  ok((await pg.locator('.ov [data-fxbase]').count()) === 3, 'sem ficha, oferece criar uma: pelo modelo, de um PDF ou pelos livros');
  await pg.locator('.ov [data-ps=historia]').click();
  await espera(300);
  const antes = await pg.locator('#itLib').getAttribute('aria-pressed');
  await pg.locator('#itLib').click();
  await espera(400);
  ok(await pg.locator('#itLib').getAttribute('aria-pressed') !== antes, 'liberar alterna na janela');
  await pg.keyboard.press('Escape');
  await espera(400);
  const olho = cartao.locator('[data-ellib]');
  ok(await olho.getAttribute('aria-pressed') !== antes, 'o olho do cartao acompanha');
  await olho.click();
  await espera(400);
  ok((await pg.locator('.ov').count()) === 0 && await olho.getAttribute('aria-pressed') === antes, 'o olho alterna sem abrir a pessoa');
  await cartao.locator('[data-eled]').click();
  await espera(500);
  ok((await pg.locator('.ov [role=dialog] .stit').innerText()).startsWith('Editar'), 'o lapis abre o formulario');
  await pg.keyboard.press('Escape');
  await espera(400);

  titulo('elenco: criar uma pessoa ja com a ficha');
  await pg.locator('#elNovo').click();
  await espera(900);
  await pg.locator('.ov [data-f=nome]').fill('Npc do teste');
  await pg.keyboard.press('Control+Enter');
  await pg.locator('.ov .fichasheet').waitFor({ timeout: 8000 }).catch(() => {});
  await espera(900);
  const npc = (await guia(1)).elenco.npcs.find((x) => x.nome === 'Npc do teste');
  const lista = await fichas();
  ok(npc && lista.some((f) => String(f.id) === npc.fichaId && f.nome === 'Npc do teste'), 'a pessoa e a ficha nascem ligadas', npc);
  await fecha();
  ok((await pg.locator(visivel + '[data-elgrupo=npcs] .cadabre', { hasText: 'Npc do teste' }).count()) === 1, 'aparece entre os npcs');
  await pg.locator('#elNovo').click();
  await espera(900);
  await pg.locator('.ov [data-f=nome]').fill('Heroi do teste');
  await pg.locator('.ov [data-f=de]').selectOption('2');
  await pg.keyboard.press('Control+Enter');
  await pg.locator('.ov .fichasheet').waitFor({ timeout: 8000 }).catch(() => {});
  await espera(900);
  const heroi = (await fichas()).find((f) => f.nome === 'Heroi do teste');
  ok(heroi?.donoId === 2 && (await guia(1)).elenco.personagens.some((x) => x.fichaId === String(heroi.id)), 'de um jogador, vira jogavel e a ficha ja e dele', heroi);
  await fecha();
  await pg.locator('#elBusca').fill('HEROI');
  await espera(300);
  ok((await pg.locator(visivel + '.pc').count()) === 1, 'a busca ignora maiusculas e olha os dois grupos');
  await pg.locator('#elBusca').fill('zzz');
  await espera(300);
  ok(/com esse nome/.test(await pg.locator('#view').innerText()), 'sem resultado, a tela diz');
  await pg.locator('#elBusca').fill('Npc do teste');
  await espera(300);
  await pg.locator('[data-elmais]').first().click();
  await pg.locator('.menu [role=menuitem]', { hasText: 'Passar para jogável' }).click();
  await espera(900);
  ok((await guia(1)).elenco.personagens.some((x) => x.nome === 'Npc do teste'), 'o npc passa para jogavel, com a mesma ficha');
  await pg.locator('#elBusca').fill('');
  await pg.locator(visivel + '.cadabre').first().focus();
  await pg.keyboard.press('Enter');
  await espera(500);
  ok((await pg.locator('.ov [role=dialog]').count()) === 1, 'Enter no nome abre a pessoa');
  await fecha();
  await foto('06-elenco');

  titulo('elenco: local ligado ao mapa e evidencia em tela cheia');
  await ctx.request.post(B + '/api/c/1/mapas', { data: { nome: 'Mapa do local' } });
  await vaiPara('#/c/1/elenco/locais');
  await pg.locator(visivel + '.cad [data-eled]').first().click();
  await espera(900);
  const mapas = pg.locator('.ov [data-f=mapaId]');
  const opcao = await mapas.locator('option', { hasText: 'Mapa do local' }).getAttribute('value').catch(() => '');
  await mapas.selectOption(opcao);
  await pg.keyboard.press('Control+Enter');
  await espera(900);
  ok((await guia(1)).elenco.locais.some((x) => String(x.mapaId) === opcao), 'o local guarda o mapa dele', opcao);
  await pg.locator(visivel + '.cad .cadabre').first().click();
  await espera(600);
  await pg.locator('.ov button', { hasText: /mapa/i }).first().click();
  await espera(900);
  ok((await pg.evaluate(() => location.hash)).endsWith('/mapa/' + opcao), 'do local vai ao mapa');
}
