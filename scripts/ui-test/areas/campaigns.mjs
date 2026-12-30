import { B, ok, titulo, espera, foto, pg, zera, vaiPara } from '../harness.mjs';

export default async function areaCampanhas() {
  titulo('lista de campanhas');
  await zera();
  await vaiPara('#/campanhas');
  ok((await pg.locator('[data-entrar]').count()) === 3, 'lista as tres campanhas');
  ok((await pg.locator('[data-entrar="2"] .ccini').count()) === 1, 'campanha sem capa mostra a inicial');
  ok(await pg.locator('[data-entrar="1"] .ccses').innerText() === 'Próxima: Sessão 1 · A chegada'
    && await pg.locator('[data-entrar="3"] .ccses').innerText() === 'Última: Capítulo 4 · O porão'
    && (await pg.locator('[data-entrar="2"] .ccses').count()) === 0, 'o cartao mostra a sessao da vez, com a palavra da campanha, e nada sem sessao');
  const txt = await pg.locator('#view').innerText();
  ok(/você mestra/i.test(txt) && /você joga/i.test(txt), 'mostra os dois papeis');
  ok(await pg.locator('#rodape').isVisible() && !/direitos reservados/i.test(await pg.locator('#rodape').innerText()), 'fora da campanha o rodape aparece, sem o aviso de direitos');
  ok(await pg.locator('#btnAjustes').isVisible(), 'fora da campanha a engrenagem aparece');
  ok(await pg.locator('nav.abas-site a', { hasText: 'Campanhas' }).getAttribute('aria-current') === 'page', 'a aba Campanhas do site fica marcada');
  await foto('01-campanhas');

  titulo('criar campanha e entrar com convite');
  await pg.click('#ncAbreCriar');
  await espera(500);
  ok(await pg.locator('#ncAbreCriar').getAttribute('aria-expanded') === 'true', 'o botao diz que a caixa abriu');
  await pg.getByRole('button', { name: 'Criar campanha' }).click();
  await espera(300);
  const nome = pg.getByLabel('Nome da campanha');
  ok(await nome.getAttribute('aria-invalid') === 'true' && /Dê um nome/.test(await pg.locator('#view').innerText()), 'sem nome, o campo mostra o erro');
  ok(await nome.evaluate((n) => document.activeElement === n), 'e o foco vai para ele');
  await pg.click('#ncAbreEntrar');
  await espera(500);
  await pg.getByRole('button', { name: 'Abrir o convite', exact: true }).click();
  await espera(300);
  ok(/Cole a chave ou o link/.test(await pg.locator('#view').innerText()), 'convite vazio pede a chave');
  await pg.getByLabel('Chave ou link do convite').fill('http://x/?convite=antigo');
  await pg.getByRole('button', { name: 'Abrir o convite', exact: true }).click();
  const cvj = pg.locator('.dcjan');
  ok(await cvj.locator('#dcPedir').first().waitFor({ timeout: 5000 }).then(() => true, () => false), 'o link abre a campanha no Descobrir, para pedir entrada');
  ok(/A Casa no Rio/.test(await cvj.innerText()) && /#\/campanhas\/descobrir/.test(pg.url()), 'mesmo sem ela estar aberta a todos', pg.url());
  await cvj.locator('#dcPedir').click();
  await espera(600);
  const ped = await (await pg.request.get(B + '/__ultpedido')).json();
  ok(ped.cid === 13 && ped.k === 'antigo', 'o pedido leva o link', ped);
  await pg.keyboard.press('Escape');
  await espera(400);
  await pg.goto(B + '/?convite=tok1');
  ok(await pg.locator('.dcjan').first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'abrir o app pelo link abre a janela da campanha');
  await pg.keyboard.press('Escape');
  await vaiPara('#/campanhas');
  await pg.click('#ncAbreEntrar');
  await espera(400);

  titulo('como comecar: de um modelo');
  if (await pg.locator('#ncAbreCriar').getAttribute('aria-expanded') !== 'true') { await pg.click('#ncAbreCriar'); await espera(500); }
  await pg.locator('.origem').nth(2).waitFor({ timeout: 5000 });
  const origens = await pg.locator('.origem:has([name=ncOrigem])').allInnerTexts();
  ok(origens.length === 4 && /exemplo/i.test(origens.join(' ')), 'em branco, a aventura de exemplo, o modelo cadastrado e pacote', origens);
  await pg.locator('.origem', { hasText: 'Modelo de teste' }).click();
  ok(await pg.getByLabel('Sistema de regras').inputValue() === 'd20 genérico', 'escolher o modelo preenche o sistema');
  await pg.locator('.origem', { hasText: 'De um pacote' }).click();
  ok(await pg.getByLabel('Sistema de regras').inputValue() === '' && await pg.locator('#ncPac').isVisible(), 'pacote mostra o botao do .zip e devolve o sistema');
  await nome.fill('Do pacote');
  await pg.locator('#ncGo').click();
  await espera(300);
  ok(await pg.locator('.toast', { hasText: 'Escolha o pacote' }).count() === 1, 'pacote sem arquivo nao cria');
  await pg.locator('.origem', { hasText: 'Modelo de teste' }).click();
  await nome.fill('Do modelo');
  await pg.locator('#ncGo').click();
  await pg.locator('.tarefasheet [data-ok]').waitFor({ timeout: 8000 }).catch(() => {});
  ok(await pg.locator('.tarefasheet .stit').innerText().catch(() => '') === 'Pronto'
    && /Importado: 1 livro, 2 faixas e 3 imagens/.test(await pg.locator('.tarefasheet').innerText().catch(() => '')), 'a janela de tarefa termina com o resumo do modelo');
  const ult = await (await pg.request.get(B + '/__ultmodelo')).json();
  ok(ult.id === 'modeloteste1' && ult.cid > 100, 'o modelo foi aplicado na campanha nova', ult);
  await pg.click('.tarefasheet [data-ok]');
  await espera(1500);
  ok((await pg.evaluate(() => location.hash)).endsWith('#/c/' + ult.cid + '/campanha'), 'Ok entra na campanha criada, como mestre');
  await zera();
  await vaiPara('#/campanhas');

  titulo('entrar numa campanha');
  await pg.locator('[data-entrar="3"]').click();
  await espera(1500);
  ok(/#\/c\/3\/diario$/.test(await pg.evaluate(() => location.hash)), 'quem joga entra no Diario');
  ok(await pg.evaluate(() => document.body.classList.contains('jogador') && document.body.classList.contains('comabas')), 'o corpo marca a tela de jogador');
  await pg.goBack();
  await espera(1200);
  ok(/#\/campanhas/.test(await pg.evaluate(() => location.hash)) && (await pg.locator('[data-entrar]').count()) === 3, 'Voltar leva de novo a lista');
  await pg.locator('[data-entrar="1"]').click();
  await espera(1500);
  ok((await pg.evaluate(() => location.hash)).endsWith('#/c/1/campanha'), 'quem mestra entra na aba Campanha');
  ok(await pg.evaluate(() => document.activeElement?.matches('h1.page')), 'a troca de tela leva o foco ao titulo');

  titulo('a logo leva a pagina inicial do site');
  await Promise.all([pg.waitForURL('**/pt/', { timeout: 5000 }).catch(() => {}), pg.click('#brandHome')]);
  ok(new URL(pg.url()).pathname === '/pt/', 'a logo do app leva ao Inicio', pg.url());
  await pg.goto(B + '/#/campanhas');
  await espera(1200);
}
