import { B, ok, titulo, espera, foto, pg, ctx, guia, vaiPara, zera } from '../harness.mjs';

const temaDa = () => pg.evaluate(() => document.documentElement.dataset.tema);
const guardado = (k) => pg.evaluate((x) => localStorage.getItem(x), k);

async function aparencia() {
  await pg.click('#btnAjustes');
  await espera(600);
  await pg.locator('[data-aj="aparencia"]').click();
  await espera(600);
}

async function listaDeCampanhas() {
  await vaiPara('#/campanhas');
}

async function entra() {
  await listaDeCampanhas();
  await pg.locator('[data-entrar="3"]').click();
  await espera(1800);
}

export default async function areaConfiguracoes() {
  titulo('tema: o seu fora das campanhas, o da mesa dentro');
  await listaDeCampanhas();
  await pg.evaluate(() => { localStorage.removeItem('grim_tema'); localStorage.removeItem('grim_segue'); localStorage.removeItem('grim_tema_c3'); });
  await aparencia();
  ok((await pg.locator('.temacard').count()) === 15, 'os quinze temas aparecem');
  ok((await pg.locator('#temaLimpa').count()) === 0 && (await pg.locator('#temaCamp').count()) === 0, 'fora de uma campanha nao aparecem os botoes do tema da mesa');
  await pg.locator('[data-tema="pergaminho"]').click();
  await espera(900);
  ok(await temaDa() === 'pergaminho' && await guardado('grim_tema') === 'pergaminho', 'fora de uma campanha o clique define o seu tema');
  ok((await pg.locator('.temacard[data-tema="pergaminho"] .tseu').count()) === 1, 'o seu tema leva a etiqueta na lista');
  await listaDeCampanhas();
  ok(await temaDa() === 'pergaminho', 'a lista de campanhas fica no seu tema');
  await entra();
  ok(await temaDa() === 'luar', 'ao abrir a campanha com tema sugerido, a tela veste o tema dela');
  await listaDeCampanhas();
  ok(await temaDa() === 'pergaminho', 'ao sair da campanha volta o seu tema');
  await entra();
  await aparencia();
  ok(!(await pg.locator('.previatema').count()) && (await pg.locator('#temaLimpa').count()) === 0, 'dentro da campanha sem previa nao ha barra nem voltar');
  await pg.locator('[data-tema="noir"]').click();
  await espera(800);
  ok(await temaDa() === 'noir' && await guardado('grim_tema_c3') === null, 'dentro da campanha o clique so mostra a previa, sem gravar');
  ok(/Noir/.test(await pg.locator('.previatema').innerText().catch(() => '')) && await pg.locator('#temaCamp').isVisible() && await pg.locator('#temaCancela').isVisible(),
    'a previa abre a barra embaixo com definir e cancelar');
  await foto('27-previa-do-tema');
  await pg.locator('nav.tabs a, nav.tabs button').first().click();
  await espera(900);
  ok(await temaDa() === 'noir' && await pg.locator('.previatema').isVisible(), 'a previa continua ao trocar de aba');
  await pg.locator('#temaCancela').click();
  await espera(800);
  ok(await temaDa() === 'luar' && !(await pg.locator('.previatema').count()) && await guardado('grim_tema_c3') === null, 'cancelar volta ao tema de antes');
  await aparencia();
  await pg.locator('[data-tema="noir"]').click();
  await espera(800);
  await pg.locator('#temaCamp').click();
  await espera(600);
  ok(!(await pg.locator('.previatema').count()), 'depois de definir a barra some');
  ok(await guardado('grim_tema_c3') === 'noir' && (await pg.locator('.temacard[data-tema="noir"] .tesc').count()) === 1, 'definir grava a escolha e marca o cartao');
  await listaDeCampanhas();
  ok(await temaDa() === 'pergaminho', 'fora da campanha continua o seu tema');
  await entra();
  ok(await temaDa() === 'noir', 'a escolha vale ao voltar, na frente da sugestao do mestre');
  const bloco = pg.locator('#view :is(.ccard,.cad,.pc,.sec-wrap,.caixa,.blk,.evcard,.qcard,.post,.resitem)').first();
  const caixa = await bloco.boundingBox();
  if (caixa) {
    await pg.mouse.move(caixa.x + 30, caixa.y + 20);
    await pg.mouse.move(caixa.x + 40, caixa.y + 24);
    await espera(200);
  }
  const lanterna = await bloco.evaluate((b) => b.style.getPropertyValue('--mx')).catch(() => '');
  const mx = Number.parseFloat(lanterna);
  ok(mx > 20 && mx < 60, 'no noir a luz do bloco segue o mouse', lanterna);
  await aparencia();
  await pg.locator('#temaLimpa').click();
  await espera(800);
  ok(await temaDa() === 'luar' && await guardado('grim_tema_c3') === null, 'voltar ao tema da mesa apaga a escolha');
  await pg.locator('[data-tema="veu"]').click();
  await espera(600);
  await listaDeCampanhas();
  await entra();
  ok(await temaDa() === 'luar', 'previa nao gravada some ao sair da campanha');
  await aparencia();
  await pg.locator('[data-segue="0"]').click();
  await espera(800);
  ok(await temaDa() === 'pergaminho' && await guardado('grim_segue') === '0', 'usar sempre o meu tema tira o tema da mesa');
  await pg.locator('[data-segue="1"]').click();
  await espera(800);
  ok(await temaDa() === 'luar', 'seguir o tema de cada mesa volta a vestir a campanha');
  await pg.locator('.fchip[data-esquema="claro"]').click();
  await espera(800);
  const claro = await pg.evaluate(() => [document.documentElement.dataset.esquema, getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()]);
  ok(claro[0] === 'light' && claro[1] !== '#070a12' && await guardado('grim_esquema') === 'claro' && await temaDa() === 'luar', 'claro veste a paleta clara do tema da mesa');
  await pg.locator('.fchip[data-esquema="tema"]').click();
  await espera(800);
  ok(await pg.evaluate(() => document.documentElement.dataset.esquema) === 'dark' && !(await guardado('grim_esquema')), 'do tema volta ao esquema de cada tema');
  await foto('04-aparencia');
  await pg.evaluate(() => localStorage.removeItem('grim_tema'));

  titulo('imersao: quatro niveis');
  await pg.locator('[data-aj="movimento"]').click();
  await espera(600);
  ok(/configuracoes\/movimento/.test(await pg.evaluate(() => location.hash)), 'a secao tem endereco proprio');
  const nivel = async (n, fx, chave) => {
    await pg.locator('[data-nivel="' + n + '"]').click();
    await espera(400);
    const r = await pg.evaluate(() => ({ fx: document.documentElement.dataset.fx, int: document.documentElement.dataset.int, k: localStorage.getItem('grim_fx') }));
    ok(r.fx === fx && r.int === n && r.k === chave, n + ': html[data-fx=' + fx + '][data-int=' + n + '] e grim_fx=' + chave, r);
  };
  await nivel('desligado', 'off', '0');
  ok(await pg.evaluate(() => getComputedStyle(document.querySelector('.esqueleto, .temacard, .btn')).transitionDuration.split(',').every((d) => Number.parseFloat(d) < 0.001)), 'desligado zera as transicoes');
  await nivel('minimo', 'suave', 'suave');
  await nivel('epico', 'on', 'epico');
  await nivel('equilibrado', 'on', '1');
  await pg.locator('[data-imx="dados"]').click();
  await espera(200);
  ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('grim_imersao') || '{}').dados === false), 'o interruptor de dados em 3D grava a preferencia');
  await pg.locator('[data-imx="dados"]').click();
  await pg.evaluate(() => localStorage.removeItem('grim_fx'));
  await secoesDaCampanha();
  await secoesDaPessoa();
}

const sessao = async () => (await ctx.request.get(B + '/api/sessao')).json();

async function secoesDaCampanha() {
  await zera();
  titulo('configuracoes da campanha (mestre)');
  await vaiPara('#/c/1/configuracoes');
  ok((await pg.locator('#view .ajmenu .ajgrupo').count()) === 3, 'menu com esta campanha, voce e o sistema');
  ok((await pg.locator('#view [data-aj=campanha][aria-current]').count()) === 1, 'abre na secao da campanha');
  await pg.locator('#caSis').fill('Sistema novo');
  await pg.locator('#caSis').blur();
  await espera(800);
  ok((await sessao()).campanhas.find((c) => c.id === 1).sistema === 'Sistema novo', 'o sistema salva sozinho');
  await pg.locator('#caNome').fill('');
  await pg.locator('#caNome').blur();
  await espera(300);
  ok((await pg.locator('#view .ajbody .dica.erro').count()) === 1, 'nome vazio avisa e nao salva');
  await pg.locator('#caNome').fill('Campanha de teste');
  await pg.locator('#caNome').blur();
  await espera(500);
  await pg.locator('#caTema').selectOption('luar');
  await espera(1200);
  ok(await temaDa() === 'luar', 'o tema sugerido veste a campanha');
  await pg.locator('#caTema').selectOption('');
  await espera(800);
  await pg.locator('#caCapaEsc').click();
  await espera(700);
  await pg.locator('.ov [data-pick]').first().click();
  await espera(900);
  ok((await pg.locator('#view .capapick img').count()) === 1, 'a capa escolhida aparece');
  await pg.locator('#caCapaTira').click();
  await espera(900);
  ok((await pg.locator('#view .capapick img').count()) === 0, 'tirar a capa');
  await pg.locator('#caDel').click();
  await espera(500);
  ok((await pg.locator('.ov').count()) === 1, 'apagar a campanha pede confirmacao');
  await pg.keyboard.press('Escape');
  await espera(400);

  titulo('mesa e convites');
  await pg.locator('#view [data-aj=mesa]').click();
  await espera(900);
  ok((await pg.locator('#mbList .npcrow').count()) === 2, 'as duas pessoas da mesa');
  await pg.locator('#view [data-rol="0"]').click();
  await espera(500);
  ok(await pg.locator('#view [data-rol="0"]').getAttribute('aria-pressed') === 'true', 'rolagens fechadas');
  await pg.locator('#cvRot').fill('Ana');
  await pg.locator('#cvGo').click();
  await espera(700);
  ok((await pg.locator('#cvList .npcrow').count()) === 1, 'o link de convite aparece');
  await pg.locator('#cvList [data-cvdel]').click();
  await espera(700);
  ok((await pg.locator('#cvList').count()) === 0, 'apagar o link');

  titulo('vocabulario');
  await pg.locator('#view [data-aj=vocab]').click();
  await espera(900);
  await pg.locator('[data-voc=sessoes]').fill('Capítulos');
  await pg.locator('#vcGo').click();
  await espera(1200);
  ok((await pg.locator('nav.tabs').first().innerText()).includes('Capítulos'), 'o vocabulario muda as abas');
  ok((await guia(1)).campanha.vocab.sessoes === 'Capítulos', 'e fica no guia');
  await pg.locator('[data-voc=sessoes]').fill('');
  await pg.locator('#vcGo').click();
  await espera(600);
  await foto('08-configuracoes-campanha');
}

async function secoesDaPessoa() {
  titulo('privacidade, conta e suporte');
  await vaiPara('#/c/1/configuracoes/privacidade');
  await pg.locator('#pvAtalhos').click();
  await espera(300);
  ok(await guardado('grim_atalhos') === '0', 'desligar os atalhos de uma tecla');
  await pg.locator('#pvAtalhos').click();
  await pg.locator('#view [data-aj=conta]').click();
  await espera(700);
  await pg.locator('#cnEmail').fill('nao-e-email');
  await pg.locator('#cnEmailOk').click();
  await espera(400);
  ok(await pg.evaluate(() => document.activeElement?.id) === 'cnEmail', 'e-mail errado volta ao campo');
  await pg.locator('#cnEmail').fill('eu@exemplo.com');
  await pg.locator('#cnEmailOk').click();
  await espera(400);
  ok(await pg.evaluate(() => document.activeElement?.id) === 'cnEmailSenha', 'trocar o e-mail pede a senha atual');
  await pg.locator('#cnEmailSenha').fill('errada');
  await pg.locator('#cnEmailOk').click();
  await espera(700);
  ok(await pg.evaluate(() => document.activeElement?.id) === 'cnEmailSenha' && (await sessao()).email !== 'eu@exemplo.com', 'senha errada nao troca o e-mail');
  await pg.locator('#cnEmailSenha').fill('segredo123');
  await pg.locator('#cnEmailOk').click();
  await espera(700);
  ok((await sessao()).email === 'eu@exemplo.com', 'o e-mail e salvo');
  ok(await pg.locator('#cnEmailSenha').count() === 0, 'com o e-mail salvo, o campo da senha some');
  await pg.locator('#deLiga').click();
  await pg.locator('#view img.qr2e').waitFor({ timeout: 4000 }).catch(() => {});
  ok(await pg.locator('#view img.qr2e').isVisible() && /JBSW/.test(await pg.locator('#view .chave2e').innerText()), 'ligar as duas etapas mostra o QR e a chave');
  await pg.locator('#deCodigo').fill('000000');
  await pg.locator('#deConfirma').click();
  await espera(500);
  ok(await pg.locator('#view .dica.erro').count() === 1, 'codigo errado nao liga');
  await pg.locator('#deCodigo').fill('123456');
  await pg.locator('#deConfirma').click();
  await pg.locator('#deDesliga').waitFor({ timeout: 4000 }).catch(() => {});
  ok(await pg.locator('#deDesliga').isVisible() && (await sessao()).duasEtapas === true, 'com o codigo certo, as duas etapas ligam');
  await pg.locator('#deSenha').fill('segredo123');
  await pg.locator('#deCodigo2').fill('123456');
  await pg.locator('#deDesliga').click();
  await pg.locator('#deLiga').waitFor({ timeout: 4000 }).catch(() => {});
  ok(await pg.locator('#deLiga').isVisible(), 'e desligam com a senha e o codigo');
  await pg.locator('#cnAtual').fill('qualquer');
  await pg.locator('#cnNova').fill('abc');
  await pg.locator('#cnSenhaOk').click();
  await espera(300);
  ok((await pg.locator('#view .dica.erro').innerText()).includes('8 caracteres'), 'senha fraca avisa o que falta');
  ok((await pg.locator('#mSaiCamp').count()) === 0, 'o mestre nao tem sair desta campanha');
  await pg.locator('#view [data-aj=suporte]').click();
  await espera(700);
  await pg.locator('#view .ajbody textarea').fill('Isto e um teste do suporte.');
  await pg.locator('#view .ajbody [data-ok]').click();
  await espera(900);
  ok(await pg.locator('#view .ajbody textarea').inputValue() === '', 'o suporte envia e limpa');
  ok((await pg.locator('#view .ajbody [data-no]').count()) === 0, 'sem cancelar na pagina');

  titulo('configuracoes do jogador e no celular');
  await vaiPara('#/c/3/configuracoes/conta');
  await pg.locator('#view [data-aj=campanha]').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => undefined);
  ok((await pg.locator('#view [data-aj=campanha]').count()) === 0, 'o jogador nao ve as secoes da campanha');
  ok((await pg.locator('#mSaiCamp').count()) === 1, 'o jogador pode sair da campanha');
  await pg.setViewportSize({ width: 390, height: 860 });
  await vaiPara('#/configuracoes');
  ok((await pg.locator('#view .ajgrade.so-lista').count()) === 1, 'no celular comeca pela lista de secoes');
  await pg.locator('#view [data-aj=sobre]').click();
  await espera(800);
  ok((await pg.locator('#ajVolta').count()) === 1 && await pg.locator('#view .ajbody h2').innerText() === 'Sobre o Grimório', 'a secao abre com voltar');
  await pg.setViewportSize({ width: Number(process.env.LARGURA) || 1366, height: Number(process.env.ALTURA) || 900 });
}
