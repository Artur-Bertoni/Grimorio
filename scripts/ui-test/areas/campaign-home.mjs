import { B, ok, titulo, espera, pausa, foto, pg, ctx, guia, arrastar, vaiPara } from '../harness.mjs';

const SECOES = '.seccols > .sec-wrap[data-item]';
const titulos = () => pg.locator(SECOES + ' h2.sec').allInnerTexts();
const nSecoes = () => pg.locator(SECOES).count();
const focado = () => pg.evaluate(() => {
  const a = document.activeElement;
  return { nl: a?.dataset?.nl ?? '', abre: a?.dataset?.nlAbre ?? '', alca: !!a?.classList?.contains('alca'), h1: !!a?.closest('h1.page') };
});

async function novaSecao(tipo) {
  await pg.locator('#secAdd').click();
  await espera(300);
  await pg.locator('.menu [role=menuitem]', { hasText: tipo }).click();
  await espera(400);
}

export default async function areaCampanhaInicio() {
  titulo('aba Campanha monta');
  await vaiPara('#/c/1/campanha');
  ok((await nSecoes()) === 8, 'as oito secoes do guia aparecem', await nSecoes());
  ok(await pg.locator('.proxima h2').innerText() === 'Começo' || (await pg.locator('.proxima').count()) === 1, 'mostra a proxima sessao');
  ok(await pg.locator('.seccols.arranjada').count() === 1, 'em tela larga a grade se arranja em colunas');
  await foto('02-campanha');

  titulo('editar a campanha no lugar (sem janela)');
  const hAntes = await pg.locator('h1.page').boundingBox();
  await pg.locator('[data-nl-abre="cp"]').click();
  await espera(350);
  ok((await pg.locator('.ov').count()) === 0, 'o lapis nao abre janela');
  const f1 = await focado();
  ok(f1.nl === 'titulo' && f1.h1, 'o foco vai para o nome, dentro do proprio titulo', f1);
  const hEd = await pg.locator('h1.page').boundingBox();
  ok(Math.abs(hEd.y - hAntes.y) < 4 && Math.abs(hEd.x - hAntes.x) < 4, 'o titulo nao sai do lugar ao abrir (' + Math.round(hAntes.y) + ' -> ' + Math.round(hEd.y) + ')');
  ok(await pg.locator('[data-nlb="cp"] .nl').first().evaluate((n) => {
    const c = getComputedStyle(n);
    return c.borderTopWidth === '0px' && c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.fontSize === getComputedStyle(n.parentElement).fontSize;
  }), 'o campo veste a letra do texto, sem borda, so com um fundo leve');
  await pg.locator('[data-nlb="cp"] [data-nl="apresentacao"]').fill('Linha um.\nLinha dois.');
  await pg.locator('[data-nlb="cp"] [data-nl-pronto]').click();
  await espera(400);
  ok((await pg.locator('[data-nlb]').count()) === 0, 'Pronto fecha a edicao');
  ok((await focado()).abre === 'cp', 'fechar devolve o foco ao lapis');
  ok(/Linha um\.[^\S\n]*\n\s*Linha dois\./.test(await pg.locator('#view').innerText()), 'quebra de linha preservada');
  ok(await pg.waitForFunction(() => /salvo/i.test(document.querySelector('#saveSt')?.innerText ?? ''), null, { timeout: 3000 }).then(() => true, () => false), 'o topo mostra salvo');

  titulo('nome da campanha vai para a lista e para a mesa');
  await pg.locator('[data-nl-abre="cp"]').click();
  await espera(300);
  await pg.keyboard.press('End');
  await pg.keyboard.type(' II');
  await pg.keyboard.press('Escape');
  await espera(1500);
  const camps = await (await ctx.request.get(B + '/api/campanhas')).json();
  ok(camps.find((c) => c.id === 1)?.nome === 'Campanha de teste II', 'o nome novo foi gravado na campanha');
  const ms = JSON.parse((await (await ctx.request.get(B + '/api/c/1/mesa')).json()).json);
  ok(ms.titulo === 'Campanha de teste II', 'e publicado na mesa');
  await pg.locator('[data-nl-abre="cp"]').click();
  await espera(300);
  await pg.locator('[data-nlb="cp"] [data-nl="titulo"]').fill('');
  await pg.keyboard.press('Escape');
  await espera(500);
  ok(await pg.locator('h1.page').innerText() === 'Campanha de teste II', 'nome apagado volta ao anterior ao fechar');

  titulo('secao nova entra aberta no lugar e nao joga a tela para o topo');
  await pg.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await espera(200);
  const yAntes = await pg.evaluate(() => scrollY);
  await novaSecao('Lista de itens');
  ok((await pg.locator('.ov').count()) === 0 && (await pg.locator('[data-nlb^="sec:"]').count()) === 1, 'a secao nova entra na pagina ja aberta, sem janela');
  ok((await focado()).nl === 'titulo', 'com o foco no titulo dela');
  await pg.locator('[data-nlb^="sec:"] [data-nl="titulo"]').fill('Regras da casa');
  await pg.locator('[data-nlb^="sec:"] [data-nl="itens.0"]').fill('Sem celular');
  await pg.keyboard.press('Enter');
  await espera(250);
  ok((await focado()).nl === 'itens.1', 'Enter abre o item seguinte com o cursor nele');
  await pg.keyboard.type('Dado no chão rola de novo');
  await pg.keyboard.press('Home');
  await pg.keyboard.press('Backspace');
  await espera(200);
  ok(await pg.locator('[data-nlb^="sec:"] [data-nl="itens.0"]').inputValue() === 'Sem celularDado no chão rola de novo' && (await focado()).nl === 'itens.0', 'Backspace no comeco junta com o item de cima');
  await pg.keyboard.press('Enter');
  await espera(250);
  await pg.locator('[data-nlb^="sec:"] [data-nl-pronto]').click();
  await espera(500);
  const yDepois = await pg.evaluate(() => scrollY);
  ok(yAntes > 100 && yDepois >= yAntes - 5, 'rolagem mantida (' + yAntes + ' -> ' + yDepois + ')');
  ok(/Dado no chão rola de novo/.test(await pg.locator('#view').innerText()), 'secao criada');
  await espera(1200);
  const g1 = await guia(1);
  ok(g1.campanha.secoes.some((x) => x.titulo === 'Regras da casa' && x.itens.length === 2), 'gravada com os dois itens');

  titulo('secao nova que fica vazia sai no Esc');
  const nVazia = await nSecoes();
  await novaSecao('Texto corrido');
  await pg.keyboard.press('Escape');
  await espera(400);
  ok((await nSecoes()) === nVazia && (await pg.locator('[data-nlb]').count()) === 0, 'Esc fecha e a secao vazia nao fica');

  titulo('remover oferece desfazer');
  const nSec = await nSecoes();
  await pg.locator(SECOES).last().locator('[data-nl-abre]').click();
  await espera(300);
  await pg.locator('[data-nlb^="sec:"] .tbtn.encerra').click();
  await espera(400);
  ok((await nSecoes()) === nSec - 1, 'secao removida');
  await pg.locator('.toast [data-acao]').click();
  await espera(400);
  ok((await nSecoes()) === nSec, 'desfazer trouxe de volta');

  titulo('secoes trocam de lugar arrastando (sem setinhas)');
  ok(await pg.locator('#view .edb').evaluateAll((l) => l.length > 0 && l.every((b) => b.querySelector('svg') && !b.textContent.trim() && b.title)),
    'editar e so o lapis, com o nome no title');
  ok(await pg.locator(SECOES).evaluateAll((l) => l.every((s) => s.querySelector('button.alca svg rect'))), 'toda secao mostra as tres barrinhas');
  await pg.evaluate(() => scrollTo(0, 0));
  await espera(200);
  const antes = await titulos();
  await arrastar(pg.locator(SECOES).nth(1).locator('.sechd'), pg.locator(SECOES).first(), 'antes');
  const depois = await titulos();
  ok(depois[0] === antes[1] && depois[1] === antes[0] && depois.length === antes.length, 'a segunda secao foi para o comeco: ' + depois.slice(0, 2).join(' | '));
  await espera(1200);
  ok((await guia(1)).campanha.secoes[0].titulo.toUpperCase() === depois[0].toUpperCase(), 'a ordem nova foi gravada');
  await pg.locator(SECOES).first().locator('.alca').focus();
  await pg.keyboard.press('ArrowDown');
  await espera(400);
  ok((await titulos())[1] === depois[0], 'seta do teclado na alca desce a secao um passo');
  ok((await focado()).alca, 'o foco fica na alca depois de mover');
  ok(/Posição 2 de/.test(await pg.locator('#anuncio').innerText()), 'a nova posicao e anunciada');
  await pg.locator(SECOES).nth(1).locator('.alca').click();
  await espera(300);
  ok((await pg.locator('.menu [role=menuitem]').allInnerTexts()).includes('Para o início'), 'clicar na alca abre o menu Mover para');
  await pg.keyboard.press('Escape');
  await espera(300);
  ok((await focado()).alca, 'Esc fecha o menu e devolve o foco a alca');

  titulo('indice dos livros editavel');
  await novaSecao('Índice de livro');
  ok(await pg.locator('[data-nlb="idx"]').count() === 1 && (await focado()).nl === 'titulo', 'o indice novo abre no lugar');
  await pg.locator('[data-nlb="idx"] [data-nl="livros.0.doc"]').fill('lb');
  await pg.locator('[data-nlb="idx"] [data-nl="livros.0.nome"]').fill('Livro Base');
  await pg.locator('[data-nlb="idx"] [data-nl="livros.0.linhas.0.t"]').click();
  await pg.keyboard.type('Capítulo 1');
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('Combate');
  await pg.keyboard.press('Tab');
  await espera(200);
  ok((await pg.$$eval('[data-nlb="idx"] li', (l) => l.map((x) => x.className))).join(',') === 'g,s' && (await focado()).nl === 'livros.0.linhas.1.t', 'Enter abre a linha e Tab desce um nivel');
  await pg.locator('[data-nlb="idx"] [data-nl="livros.0.linhas.1.p"]').fill('42');
  await pg.keyboard.press('Escape');
  await espera(1400);
  ok((await pg.locator('.idx .pg').allInnerTexts()).includes('P42'), 'a pagina vira o botao');
  const gi = await guia(1);
  ok(gi.campanha.indiceAS[0]?.doc === 'LB' && gi.campanha.indiceAS[0].grupos[0].itens[0].p === 42, 'o indice foi gravado com a sigla em caixa alta');
  await pg.locator('[data-nl-abre="idx"]').click();
  await espera(300);
  await pg.locator('[data-nlb="idx"] [data-nl="livros.0.linhas.1.t"]').fill('');
  await pg.locator('[data-nlb="idx"] [data-nl="livros.0.linhas.1.t"]').press('Backspace');
  await espera(200);
  ok((await pg.locator('[data-nlb="idx"] li').count()) === 1 && (await focado()).nl === 'livros.0.linhas.0.t', 'Backspace numa linha vazia a tira');
  await pg.keyboard.press('Escape');
  await espera(800);

  titulo('campanha em branco');
  await vaiPara('#/c/2/campanha');
  ok(/Primeiros passos/i.test(await pg.locator('#view').innerText()), 'mostra os primeiros passos');
  ok((await pg.locator('.passo').count()) === 6 && (await pg.locator('.passo.ok').count()) <= 1, 'seis passos; so o da biblioteca pode vir feito');
  const ordem = (await pg.locator('.passo b').allInnerTexts()).join(' | ');
  ok(/Suba livros.*evidências.*fichas.*sessão.*Convide/is.test(ordem), 'os passos seguem a ordem do jogo', ordem);
  await pg.locator('.passo', { hasText: /fichas/i }).getByRole('button').click();
  await espera(800);
  ok(/#\/c\/2\/elenco\/fichas/.test(pg.url()) && (await pg.locator('#fxNova').count()) === 1, 'o passo das fichas abre as fichas no elenco');
  await vaiPara('#/c/2/campanha');
  await foto('03-em-branco');
  await pg.getByRole('button', { name: 'Escrever' }).click();
  await espera(300);
  ok((await pg.locator('[data-nlb="cp"]').count()) === 1, '"Escrever" abre o cabecalho no lugar');
  await pg.keyboard.press('Escape');
  await espera(300);
  await pg.getByRole('button', { name: 'Dispensar' }).click();
  await espera(400);
  ok((await pg.locator('.passo').count()) === 0, 'Dispensar tira os passos');
  await pg.reload();
  await espera(1800);
  ok((await pg.locator('.passo').count()) === 0, 'e continuam dispensados depois do F5');

  titulo('guia em formato antigo fica protegido');
  const velho = await (await ctx.request.get(B + '/api/c/2/guia')).json();
  await ctx.request.put(B + '/api/c/2/guia', { data: { json: JSON.stringify({ versao: 2, campanha: { titulo: 'Velha', corpos: [] }, sessoes: [] }), versao: velho.versao } });
  const vAntes = (await (await ctx.request.get(B + '/api/c/2/guia')).json()).versao;
  await pg.reload();
  await espera(2200);
  ok(/formato antigo/i.test(await pg.locator('#view').innerText()), 'abre com aviso, sem converter');
  await pausa(1200);
  const gDep = await (await ctx.request.get(B + '/api/c/2/guia')).json();
  ok(gDep.versao === vAntes && JSON.parse(gDep.json).versao === 2, 'e o que esta no servidor nao e regravado');
  await ctx.request.put(B + '/api/c/2/guia', { data: { json: velho.json, versao: gDep.versao } });

  await copiaNoAparelho();
}

async function copiaNoAparelho() {
  titulo('o que nao salvou fica no aparelho');
  const copia = () => pg.evaluate(() => localStorage.getItem('grim_gm_1'));
  const apresenta = async (texto) => {
    await pg.locator('[data-nl-abre="cp"]').click();
    await pg.locator('[data-nlb="cp"] [data-nl="apresentacao"]').fill(texto);
    await pg.locator('[data-nlb="cp"] [data-nl-pronto]').click();
    await espera(1500);
  };
  const recusa = (r) => (r.request().method() === 'PUT' ? r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }) : r.continue());
  await pg.evaluate(() => localStorage.setItem('grim_gm_3', JSON.stringify({ versao: 3, campanha: { titulo: 'velha' }, sessoes: [] })));
  await vaiPara('#/c/1/campanha');
  await pg.reload();
  await espera(1500);
  ok((await pg.evaluate(() => localStorage.getItem('grim_gm_3'))) === null, 'a copia do jeito antigo sai do aparelho');
  await apresenta('Gravou direito.');
  ok((await guia(1)).campanha.apresentacao === 'Gravou direito.' && (await copia()) === null, 'gravou: nao sobra copia');
  await pg.route('**/api/c/1/guia', recusa);
  await apresenta('Ficou so aqui.');
  ok((await pg.locator('.toast', { hasText: 'guardadas neste aparelho' }).count()) === 1 && /Ficou so aqui/.test(await copia()), 'nao gravou: avisa e guarda a copia');
  await pg.unroute('**/api/c/1/guia');
  await pg.reload();
  const pergunta = pg.locator('.ov', { hasText: 'Mudanças não salvas' });
  await pergunta.waitFor({ timeout: 5000 });
  ok(await pg.evaluate(() => document.activeElement?.hasAttribute('data-recupera')), 'ao voltar, pergunta se recupera, com o foco em Recuperar');
  await pergunta.locator('[data-recupera]').click();
  await espera(1500);
  ok((await guia(1)).campanha.apresentacao === 'Ficou so aqui.' && (await copia()) === null, 'Recuperar grava e limpa a copia');
  await pg.route('**/api/c/1/guia', recusa);
  await apresenta('Vai ser descartada.');
  await pg.unroute('**/api/c/1/guia');
  await pg.reload();
  await pergunta.waitFor({ timeout: 5000 });
  await pergunta.locator('[data-descarta]').click();
  await espera(800);
  ok((await copia()) === null && (await guia(1)).campanha.apresentacao === 'Ficou so aqui.', 'Descartar apaga a copia e fica o que estava salvo');
  await pg.locator('[data-nl-abre="cp"]').click();
  await pg.locator('[data-nlb="cp"] [data-nl="apresentacao"]').fill('Saiu na hora.');
  await pg.locator('[data-nlb="cp"] [data-nl-pronto]').click();
  await pg.evaluate(() => { location.hash = '#/campanhas'; });
  await espera(1500);
  ok((await guia(1)).campanha.apresentacao === 'Saiu na hora.', 'sair da campanha logo depois de mudar ainda grava');
}
