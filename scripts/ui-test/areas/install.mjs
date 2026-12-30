import { B, ok, titulo, espera, foto, pg, vaiPara, novoContexto } from '../harness.mjs';

const espere = (l, ms = 10000) => l.first().waitFor({ timeout: ms }).then(() => true, () => false);

const finge = (p) => p.evaluate(() => {
  globalThis.__instalou = 0;
  const e = new Event('beforeinstallprompt', { cancelable: true });
  e.prompt = async () => { globalThis.__instalou++; };
  e.userChoice = Promise.resolve({ outcome: 'accepted' });
  dispatchEvent(e);
});

export default async function areaInstalar() {
  titulo('instalar: passo a passo em Configuracoes');
  await vaiPara('#/configuracoes/sobre');
  ok(await espere(pg.locator('#sbInstalar')), 'Sobre o Grimorio tem o Como instalar');
  await pg.locator('#sbInstalar').click();
  const jan = pg.locator('[role="dialog"]').filter({ hasText: 'Instalar o Grimório' }).last();
  ok(await espere(jan), 'a janela de instalar abre');
  ok(await jan.locator('.inspassos li').count() >= 1 && await jan.locator('#instAgora').count() === 0, 'sem o pedido do navegador, a janela ensina o passo a passo');
  ok(await espere(jan.locator('.insqr')), 'no computador, ela mostra o codigo para abrir no celular');
  await foto('instalar-janela');
  await finge(pg);
  ok(await espere(jan.locator('#instAgora')), 'quando o navegador oferece, aparece Instalar agora');
  await jan.locator('#instAgora').click();
  ok(await espere(pg.locator('.toast', { hasText: 'instalado' })), 'instalar avisa que deu certo');
  ok(await pg.evaluate(() => globalThis.__instalou) === 1, 'o pedido do navegador foi chamado uma vez');
  await pg.keyboard.press('Escape');
  await espera(400);

  titulo('instalar: o aviso de uma vez');
  const { ctx: c2, pg: p2 } = await novoContexto({ instalar: true });
  await p2.request.put(B + '/api/perfil', { data: { tourVisto: 'guia-m-campanha' } });
  await p2.goto(B + '/#/campanhas');
  const aviso = p2.locator('.instaviso');
  ok(await espere(aviso, 8000), 'na primeira entrada depois da atualizacao, aparece o aviso de instalar');
  ok(await aviso.locator('#instComo').isVisible(), 'o aviso leva ao passo a passo');
  await aviso.locator('#instComo').click();
  ok(await espere(p2.locator('[role="dialog"]').filter({ hasText: 'Instalar o Grimório' })), 'Como instalar abre a janela');
  await p2.keyboard.press('Escape');
  await p2.reload();
  await p2.waitForTimeout(4000);
  ok(await p2.locator('.instaviso').count() === 0, 'o aviso nao volta depois de visto');
  await c2.close();

  titulo('novidades: losango nas abas e o destaque');
  const { ctx: c3, pg: p3 } = await novoContexto({ marcas: true });
  await p3.goto(B + '/pt/novidades');
  ok(await espere(p3.locator('nav.abas-site a[href="/campanhas"] .marcanova'), 8000), 'a aba do site citada na ultima nota ganha um losango');
  await p3.goto(B + '/#/campanhas');
  ok(await espere(p3.locator('#btnAjustes .marcanova'), 8000), 'a engrenagem ganha o losango quando a nota cita as Configuracoes');
  await p3.goto(B + '/#/c/1/campanha');
  const losAba = p3.locator('.tabs [data-aba="mesa"] .marcanova');
  ok(await espere(losAba, 8000), 'dentro da campanha, a aba citada tem o losango');
  await p3.locator('.tabs [data-aba="mesa"]').first().click();
  const losParte = p3.locator('.subnav .marcanova, .mesanav .marcanova').first();
  ok(await espere(losParte, 8000), 'e a parte citada tambem');
  ok(await losAba.count() === 0, 'visitada, a aba perde o losango');
  await p3.locator('button:has(.marcanova), a:has(.marcanova)').filter({ hasText: 'Jogadores' }).first().click();
  ok(await espere(p3.locator('#jgAdiciona.novidade-pisca'), 15000), 'abrir a parte destaca o item novo dentro dela');
  await p3.goto(B + '/#/ir/configuracoes/jogadores#mbCompartilha');
  await p3.waitForFunction(() => /#\/c\/\d+\/configuracoes\/jogadores/.test(location.hash), null, { timeout: 8000 }).catch(() => {});
  ok(/#\/c\/\d+\/configuracoes\/jogadores/.test(p3.url()), 'o link da nota abre a tela na ultima campanha', p3.url());
  ok(await espere(p3.locator('#mbCompartilha.novidade-pisca'), 8000), 'e o elemento citado pisca');
  await p3.goto(B + '/#/configuracoes#ajBusca');
  await p3.waitForFunction(() => location.hash === '#/configuracoes', null, { timeout: 8000 }).catch(() => {});
  ok(await espere(p3.locator('#ajBusca.novidade-pisca'), 8000), 'o link para um item das Configuracoes abre a tela e destaca o item');
  await p3.goto(B + '/pt/novidades');
  const item = p3.locator('.novidade[open] .texto li.nvir').first();
  ok(await espere(item), 'os itens com link da nota ficam clicaveis');
  await c3.close();

  titulo('instalar: no site');
  await pg.goto(B + '/pt/sobre');
  ok(await espere(pg.locator('#instalar .grade li')), '/pt/sobre tem o passo a passo de instalar');
  ok(await pg.locator('footer a[href="/pt/sobre#instalar"]').count() === 1, 'o rodape leva ao passo a passo');
  ok(await pg.locator('[data-instalar]').isHidden(), 'sem o pedido do navegador, o botao de instalar fica escondido');
  await finge(pg);
  ok(await espere(pg.locator('[data-instalar] button')), 'com o pedido, o site mostra Instalar agora');
  await pg.locator('[data-instalar] button').click();
  await espera(300);
  ok(await pg.evaluate(() => globalThis.__instalou) === 1 && await pg.locator('[data-instalar]').isHidden(), 'o botao chama o pedido e some');
}
