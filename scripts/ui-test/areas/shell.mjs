import { ok, titulo, espera, pausa, foto, pg, ctx, aba, vaiPara } from '../harness.mjs';

export default async function areaCasca() {
  titulo('endereco por tela');
  await pg.setViewportSize({ width: 1366, height: 900 });
  await vaiPara('#/c/1/campanha');
  await aba('Elenco');
  ok(/#\/c\/1\/elenco/.test(await pg.evaluate(() => location.hash)), 'a tela aparece no endereco');
  ok((await pg.locator('#view .tela').count()) === 1, 'a tela que saiu nao fica no DOM');
  await pg.goBack();
  await espera(900);
  ok(/#\/c\/1\/campanha/.test(await pg.evaluate(() => location.hash)) && (await pg.locator('.seccols').count()) === 1, 'Voltar do navegador volta uma tela');
  await aba('Biblioteca');
  await pg.reload();
  await espera(1800);
  ok(/biblioteca/i.test(await pg.locator('nav.tabs .tab[aria-current="page"]').innerText()), 'F5 reabre a mesma tela');
  await pg.goto(pg.url().split('#')[0] + '#/c/999/campanha');
  await espera(1500);
  ok(/#\/campanhas/.test(await pg.evaluate(() => location.hash)), 'campanha que nao e da pessoa volta para a lista');

  titulo('rolagem: Voltar e Avancar restauram');
  await vaiPara('#/c/1/campanha');
  await pg.evaluate(() => scrollTo(0, 400));
  await espera(300);
  const y = await pg.evaluate(() => scrollY);
  await pg.locator('nav.tabs .tab', { hasText: 'Elenco' }).first().evaluate((b) => b.click());
  await espera(900);
  ok(await pg.evaluate(() => scrollY) < 5, 'tela nova abre no topo');
  await pg.goBack();
  await espera(1200);
  const yVolta = await pg.evaluate(() => scrollY);
  ok(y > 100 && Math.abs(yVolta - y) < 30, 'Voltar devolve a rolagem (' + y + ' -> ' + yVolta + ')');

  titulo('ir a outra aba e voltar antes de a troca terminar');
  await vaiPara('#/c/1/elenco/locais');
  await pg.locator('#view h1').first().waitFor({ timeout: 5000 }).catch(() => {});
  await pg.evaluate(async () => {
    const vai = (a) => document.querySelector('.tabs [data-aba="' + a + '"]').click();
    vai('biblioteca');
    await new Promise((r) => setTimeout(r, 60));
    vai('elenco');
  });
  await pausa(1500);
  const voltou = await pg.evaluate(() => [...document.querySelectorAll('#view .tela')].map((t) => ({ inert: t.inert, escondida: t.getAttribute('aria-hidden'), estilo: t.getAttribute('style'), opacidade: getComputedStyle(t).opacity })));
  ok(voltou.length === 1 && !voltou[0].inert && !voltou[0].escondida && !voltou[0].estilo && voltou[0].opacidade === '1', 'a tela reaproveitada volta a aparecer e a aceitar clique', voltou);

  titulo('a pagina: altura do topo, detalhes e conexao');
  await vaiPara('#/c/1/biblioteca');
  const hh = await pg.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--hh').trim(), document.querySelector('header.top')?.offsetHeight + 'px']);
  ok(hh[0] === hh[1], 'o topo mede a propria altura', hh.join(' / '));
  const resumo = pg.locator('#view details.avancado > summary').first();
  await resumo.click();
  await espera(300);
  ok(await resumo.evaluate((s) => s.parentElement.classList.contains('abriu')), 'detalhe aberto ganha a animacao de abrir');
  await ctx.setOffline(true);
  await espera(300);
  ok(await pg.evaluate(() => document.body.classList.contains('offline')) && (await pg.locator('.toast', { hasText: 'Sem internet' }).count()) === 1,
    'sem internet, o topo avisa e aparece o aviso');
  await ctx.setOffline(false);
  await espera(300);
  ok(!(await pg.evaluate(() => document.body.classList.contains('offline'))) && (await pg.locator('.toast', { hasText: 'Conexão de volta' }).count()) === 1,
    'a conexao volta e o aviso diz');

  titulo('larguras de tablet e notebook: navegacao inteira e sem rolagem lateral');
  for (const w of [600, 768, 1024, 1180, 1440]) {
    await pg.setViewportSize({ width: w, height: 900 }); // NOSONAR
    await espera(400); // NOSONAR
    const m = await pg.evaluate(() => { // NOSONAR
      const abas = [...document.querySelectorAll('nav.tabs .tab')].filter((t) => getComputedStyle(t).display !== 'none');
      const vis = abas.filter((t) => { const r = t.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1; }).length;
      return { vis, total: abas.length, sobra: document.documentElement.scrollWidth - innerWidth };
    });
    ok(m.vis === m.total && m.total > 0 && m.sobra <= 1, w + 'px: ' + m.vis + '/' + m.total + ' abas visiveis, sobra ' + m.sobra + 'px');
  }

  titulo('celular');
  await pg.setViewportSize({ width: 390, height: 800 });
  await espera(400);
  await aba('Campanha');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, 'a aba Campanha nao estoura a largura');
  ok(await pg.locator('nav.tabs').evaluate((n) => getComputedStyle(n).position === 'fixed' && n.getBoundingClientRect().bottom >= innerHeight - 1), 'as abas ficam na barra de baixo');
  ok((await pg.locator('nav.tabs .tab:visible').count()) === 5 && (await pg.locator('nav.tabs .tabmais').isVisible()), 'cabem quatro abas e a aba Mais');
  await pg.locator('[data-nl-abre="cp"]').click();
  await espera(350);
  await foto('05-celular-edicao');
  await pg.keyboard.press('Escape');
  await espera(300);
  ok((await pg.locator('[data-nlb]').count()) === 0, 'no celular, Esc fecha a edicao no lugar');
  await pg.locator('#btnMais').click();
  await espera(300);
  ok(await pg.evaluate(() => document.activeElement?.getAttribute('role') === 'menuitem'), 'o menu Mais abre com o foco no primeiro item');
  await pg.keyboard.press('Escape');
  await espera(300);
  ok(await pg.evaluate(() => document.activeElement?.id === 'btnMais'), 'Esc fecha o menu e devolve o foco ao botao');
  const sobreBarra = await pg.evaluate(() => {
    const b = document.querySelector('nav.tabs').getBoundingClientRect();
    return [...document.querySelectorAll('body *')].filter((e) => {
      const s = getComputedStyle(e);
      if (s.position !== 'fixed' || e.closest('nav.tabs') || e.matches('.atmo,.atmo *,.toasts,.toasts *,.amb,.palco,.palco *')) return false;
      const r = e.getBoundingClientRect();
      return r.width && r.height && s.visibility !== 'hidden' && r.bottom > b.top + 1 && r.top < b.bottom && +s.zIndex > 55;
    }).map((e) => e.className || e.tagName);
  });
  ok(sobreBarra.length === 0, 'nenhuma camada fixa cobre a barra de abas' + (sobreBarra.length ? ': ' + sobreBarra.join(', ') : ''));

  titulo('celular: Configuracoes como lista de secoes');
  await pg.click('#btnMais');
  await espera(300);
  await pg.locator('.menu [role=menuitem]', { hasText: 'Configurações' }).click();
  await espera(800);
  ok((await pg.locator('.ajgrade.so-lista').count()) === 1, 'abre como lista de secoes');
  await pg.locator('[data-aj="geral"]').click();
  await espera(800);
  ok(await pg.locator('#ajVolta').isVisible() && (await pg.locator('#caNome').count()) === 1, 'a secao abre na tela inteira, com voltar');
  await pg.locator('#ajVolta').click();
  await espera(800);
  ok((await pg.locator('.ajgrade.so-lista').count()) === 1, 'voltar leva a lista');

  titulo('celular: as abas do jogador');
  await vaiPara('#/c/3/diario');
  const abasJ = await pg.locator('nav.tabs .tab:visible').evaluateAll((l) => l.map((t) => t.dataset.aba || 'mais'));
  ok(JSON.stringify(abasJ) === JSON.stringify(['diario', 'personagem', 'mapa', 'mais']), 'no celular o jogador tem Diario, Meu personagem, Mapa e Mais', abasJ);
  ok((await pg.locator('nav.tabs [data-aba="diario"]').getAttribute('aria-current')) === 'page', 'a aba do Diario acende na entrada');

  titulo('topo e rodape dentro e fora da campanha');
  await pg.setViewportSize({ width: 1366, height: 900 });
  await vaiPara('#/c/1/campanha');
  ok((await pg.locator('#rodape').count()) === 0, 'dentro da campanha nao ha rodape');
  ok((await pg.locator('#btnRol').count()) === 0 && (await pg.locator('#btnDados').count()) === 1, 'dados e rolagens num botao so');
  ok((await pg.locator('#btnTrilha .lbl').count()) === 0 && (await pg.locator('#btnTrilha').getAttribute('aria-label')) === 'Trilha sonora', 'a trilha fica so com o icone');
  await vaiPara('#/c/1/sessao/s1');
  ok((await pg.locator('nav.tabs').isVisible()) && !(await pg.locator('#topVolta, #topMapa').count()), 'na sessao o topo continua com as abas, sem voltar nem mapa a parte');
  await pg.locator('.tabs [data-aba="mapa"]').click();
  await espera(800);
  ok((await pg.evaluate(() => location.hash)).includes('/c/1/mapa'), 'da sessao, o mapa fica a um clique pela aba');
  await vaiPara('#/campanhas');
  ok(await pg.locator('#rodape').isVisible(), 'na lista de campanhas o rodape aparece');

  titulo('320px');
  await vaiPara('#/c/1/campanha');
  await pg.setViewportSize({ width: 320, height: 700 });
  await espera(500);
  const m320 = await pg.evaluate(() => ({
    sobra: document.documentElement.scrollWidth - innerWidth,
    fora: [...document.querySelectorAll('nav.tabs .tab')].filter((t) => t.offsetWidth && t.getBoundingClientRect().right > innerWidth + 1).length,
  }));
  ok(m320.sobra <= 1 && m320.fora === 0, '320px: sem rolagem lateral e as abas inteiras', m320);

  titulo('tela larga');
  await pg.setViewportSize({ width: 1600, height: 900 });
  await vaiPara('#/c/1/configuracoes/aparencia');
  const lado = await pg.evaluate(() => {
    const m = document.querySelector('.ajmenu').getBoundingClientRect();
    const b = document.querySelector('.ajbody').getBoundingClientRect();
    return { volta: !!document.querySelector('#ajVolta'), aoLado: b.left >= m.right - 1 && Math.abs(b.top - m.top) < 60 };
  });
  ok(!lado.volta && lado.aoLado, 'o menu de Configuracoes fica ao lado da secao, sem o voltar do celular', lado);
  ok(await pg.evaluate(() => !document.querySelector('#saveSt') || getComputedStyle(document.querySelector('#saveSt')).opacity === '0' || document.querySelector('#saveSt').classList.contains('vazio')), 'sem nada gravando, o estado da gravacao fica quieto');
  await pg.setViewportSize({ width: 1366, height: 900 });
  await espera(300);
}
