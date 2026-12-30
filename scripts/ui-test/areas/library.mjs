import { B, ok, titulo, espera, pausa, foto, pg, ctx, vaiPara, zera, guia, mesa, novoContexto } from '../harness.mjs';

const LIVRO = { docs: [{ id: 'lb', abrev: 'LB', nome: 'Livro Basico', paginas: 40 }], pages: [
  { d: 'lb', p: 1, s: 'Abertura', t: 'Bem-vindo ao livro.\n\nA Agilidade decide quem age primeiro.' },
  { d: 'lb', p: 2, s: 'Segunda página', t: 'Continua aqui.' },
  { d: 'lb', p: 10, s: 'Personagem', t: ['Criando seu personagem', 'Os atributos são: Força, Agilidade, Intelecto, Presença e Vigor.'].join('\n') },
  { d: 'lb', p: 11, s: 'Atributos', t: ['Atributos', 'Força', 'Agilidade', 'Intelecto', 'Presença', 'Vigor', 'Seus Pontos de Vida (PV) iniciais são 20 + Vigor.'].join('\n') },
  { d: 'lb', p: 20, s: 'Perícias', t: ['Perícias', 'Acrobacia (Agi)', 'Atletismo (For)', 'Ciências (Int)', 'Diplomacia (Pre)', 'Furtividade (Agi)', 'Luta (For)', 'Pontaria (Agi)', '', 'Role 1d20 e some o bônus.'].join('\n') },
  { d: 'lb', p: 21, s: 'Perícias', t: 'Acrobacia (Agi): você se equilibra. Luta (For) e Pontaria (Agi) servem no combate. Role 1d20.' },
  { d: 'lb', p: 30, s: 'Combate', t: 'A Defesa é 10 + Agilidade. Seus PV caem com dano. Role 1d20+2.' },
  { d: 'lb', p: 31, s: 'Combate', t: 'Quando seus PV chegam a 0 você cai. A Defesa sobe com escudo. 1d20.' },
  { d: 'lb', p: 32, s: 'Combate', t: 'Recuperar PV. Defesa. 1d20.' }] };

const fichas = async (cid = 1) => (await ctx.request.get(B + '/api/c/' + cid + '/fichas')).json();
const fecha = async () => { await pg.keyboard.press('Escape'); await espera(400); };
const semJanela = () => pg.waitForFunction(() => !document.querySelector('.ov'), null, { timeout: 5000 }).then(() => true, () => false);
const sub = async (rotulo) => { await pg.locator('#view [data-bib]', { hasText: rotulo }).click(); await espera(600); };
const salvar = async () => { await pg.locator('.ov [data-ok]').last().click(); await espera(500); };
const acao = async (mais, rotulo) => { await mais.click(); await pg.locator('.menu [role=menuitem]', { hasText: rotulo }).click(); await espera(400); };
const dica = async () => pg.locator('#view .parte:not([aria-hidden]) #bbDica').evaluate((e) => e.textContent);

async function mundoSozinho() {
  titulo('biblioteca: a trilha do mundo toca sozinha');
  const c = await novoContexto({ mundo: true });
  const p = c.pg;
  await p.goto(B + '/#/c/1', { waitUntil: 'networkidle' });
  await espera(800, p);
  ok(!(await p.locator('#nowbar').count()), 'antes do primeiro clique nada toca');
  await p.locator('h1').first().click();
  await p.locator('#nowbar').waitFor({ timeout: 5000 }).catch(() => {});
  ok(/Trilha do mundo/.test(await p.locator('#nbName').innerText().catch(() => '')), 'depois do primeiro clique a trilha do mundo toca');
  await p.goto(B + '/#/campanhas');
  await espera(600, p);
  ok(!(await p.locator('#nowbar').count()), 'fora da campanha ela para');
  await c.ctx.close();
}

async function evidenciaDaImagem() {
  titulo('biblioteca: criar evidencia a partir da imagem');
  const nPistas = (await guia(1)).elenco.pistas.length;
  const arqImg = await pg.locator('#bbList [data-ver]').first().getAttribute('data-ver');
  await acao(pg.locator('#bbList [data-mais]').first(), /Criar/);
  await espera(500);
  ok((await pg.locator('.ov [data-f="nome"]').inputValue()) !== '', 'criar evidencia abre o formulario com o nome da imagem');
  await salvar();
  await espera(1400);
  const pistas = (await guia(1)).elenco.pistas;
  ok(pistas.length === nPistas + 1 && pistas.at(-1).img === arqImg, 'a evidencia entra no elenco com a imagem', pistas.at(-1));
  await pg.locator('.toast.act [data-acao]', { hasText: 'Ver no Elenco' }).click();
  await espera(800);
  ok(/#\/c\/1\/elenco\/pistas/.test(pg.url()), 'o aviso leva as evidencias do elenco', pg.url());
  await vaiPara('#/c/1/biblioteca/imagens');
}

async function trilhaDoMestre() {
  titulo('biblioteca: trilha');
  await sub('Trilha');
  ok(/Ambiente/i.test(await pg.locator('#bbList').innerText()) && /ouve junto/.test(await dica()), 'a trilha aparece por categoria');
  await pg.locator('[data-toca="Chuva"]').click();
  await pg.locator('#nowbar').waitFor({ timeout: 5000 });
  ok(/Chuva/.test(await pg.locator('#nbName').innerText()), 'tocar mostra a faixa no topo');
  await pausa(400);
  const daMesa = await (await ctx.request.get(B + '/__ulttrilha')).json();
  ok(daMesa.id > 0 && daMesa.tocando === true, 'tocar avisa a mesa qual faixa esta tocando', daMesa);
  ok(/live/.test(await pg.locator('#btnTrilha').getAttribute('class')) && !(await pg.locator('#btnTrilha').isVisible()) && (await pg.locator('#nbName').isVisible()),
    'o botao da trilha acende e cede o lugar ao nome da faixa');
  ok(await pg.evaluate(() => {
    const n = document.querySelector('#brandNome');
    return n.scrollWidth <= n.clientWidth && document.querySelector('.acts').getBoundingClientRect().right <= innerWidth;
  }), 'com a faixa tocando, o nome do topo cabe inteiro');
  await pg.locator('#nbLoop').click();
  await espera(300);
  ok((await pg.locator('#nbLoop').getAttribute('aria-pressed')) === 'false', 'repetir desliga pelo topo');
  await pg.locator('#nbName').click();
  await pg.locator('.trk.on').first().waitFor({ timeout: 10000 }).catch(() => {});
  ok((await pg.locator('.trk.on').innerText({ timeout: 2000 }).catch(() => '')).includes('Chuva'), 'a faixa tocando fica marcada na janela');
  ok(await pg.locator('#plSeek').evaluate((e) => getComputedStyle(e).appearance === 'none'), 'a barra da musica tem desenho proprio');
  ok(await pg.locator('#plVol').evaluate((e) => e.style.getPropertyValue('--pct') !== ''), 'o volume enche o trilho');
  ok(/desligado/i.test(await pg.locator('#plLoop').innerText()), 'a janela sabe que repetir esta desligado');
  ok(await pg.locator('#plMesa').isChecked(), 'tocar para a mesa vem ligado');
  await foto('42-trilha');
  await pg.locator('#plLoop').click();
  await pg.locator('.ov [data-trk="Chuva"]').click();
  await pausa(400);
  await pg.locator('#plMesa').click();
  await pausa(400);
  ok((await (await ctx.request.get(B + '/__ulttrilha')).json()).id == null && /Só você ouve/.test(await pg.locator('.ov').innerText()),
    'desligar tocar para a mesa para a faixa para os jogadores');
  await pg.locator('#plMesa').click();
  await pausa(400);
  ok((await (await ctx.request.get(B + '/__ulttrilha')).json()).id > 0, 'religar manda a faixa de novo');
  await pg.locator('#plStop').click();
  await espera(400);
  ok(/Nada tocando/.test(await pg.locator('#plNow').innerText()) && !(await pg.locator('#nowbar').count()), 'parar some com a faixa do topo');
  await pausa(300);
  ok((await (await ctx.request.get(B + '/__ulttrilha')).json()).id == null, 'parar para a faixa para a mesa tambem');
  ok(/Trilha do mundo/.test(await pg.locator('[data-trk="mundo"]').innerText()), 'a trilha do mundo aparece na janela');
  await pg.locator('[data-trk="mundo"]').click();
  await pg.locator('#nowbar').waitFor({ timeout: 5000 });
  ok(/Trilha do mundo/.test(await pg.locator('#nbName').innerText()) && !(await pg.locator('#nbLoop').count()), 'a trilha do mundo toca no topo, sem o repetir');
  ok((await pg.locator('#plSemFim').count()) === 1, 'a trilha do mundo nao tem posicao, nao acaba');
  const temaAntes = await pg.evaluate(() => document.documentElement.dataset.tema);
  await pg.evaluate(() => { document.documentElement.dataset.tema = 'neon'; });
  await pausa(200);
  ok(/Neon/.test(await pg.locator('#nbName').innerText()), 'a trilha do mundo segue o tema');
  await pg.evaluate((t) => { document.documentElement.dataset.tema = t; }, temaAntes);
  await pg.locator('#plPlay').click();
  await espera(300);
  ok((await pg.locator('#nbPlay').getAttribute('aria-label')) === 'Retomar' && (await pg.evaluate(() => localStorage.getItem('grim_trilha_base'))) === '0',
    'pausar a trilha do mundo fica guardado');
  await pg.locator('#plPlay').click();
  await espera(300);
  ok((await pg.locator('#nbPlay').getAttribute('aria-label')) === 'Pausar', 'e retomar volta a tocar');
  await pg.locator('#plStop').click();
  await espera(400);
  ok(!(await pg.locator('#nowbar').count()), 'parar tira a trilha do mundo do topo');
  await fecha();
  await pg.locator('[data-cated="Ambiente"]').click();
  await espera(400);
  await pg.locator('.ov [data-f="nome"]').fill('Clima');
  await salvar();
  await espera(900);
  ok(/Clima/i.test(await pg.locator('#bbList').innerText()), 'renomear a categoria muda as faixas dela');
}

async function trilhaDoJogador() {
  titulo('trilha: o jogador ouve o que o mestre toca');
  const c = await novoContexto();
  const p = c.pg;
  await c.ctx.request.post(B + '/__trilha/3/para');
  await p.goto(B + '/#/c/3/mesa/resumos', { waitUntil: 'networkidle' });
  await espera(1000, p);
  await p.locator('h1').first().click();
  ok(!(await p.locator('#nowbar').count()), 'sem faixa da mesa, nada toca');
  await c.ctx.request.post(B + '/__trilha/3/toca');
  await p.locator('#nowbar').waitFor({ timeout: 5000 }).catch(() => {});
  ok(/Chuva/.test(await p.locator('#nbName').innerText().catch(() => '')) && (await p.locator('#nowbar').isVisible()), 'a faixa do mestre aparece no topo do jogador');
  ok((await p.locator('#nbLoop').count()) === 0, 'o jogador nao mexe no repetir da faixa do mestre');
  await c.ctx.request.post(B + '/__trilha/3/para');
  await p.locator('#nowbar').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  ok(!(await p.locator('#nowbar').count()), 'quando o mestre para, a faixa sai do jogador');
  await c.ctx.close();
}

export default async function areaBiblioteca() {
  await zera();
  await pg.route('**/api/c/1/indice', (r) => r.fulfill({ json: LIVRO }));

  titulo('biblioteca: livros');
  await vaiPara('#/c/1/biblioteca');
  await pg.reload();
  await espera(1500);
  await pg.locator('#bbList [data-pub]').first().waitFor({ timeout: 10000 }).catch(() => {});
  ok(/Livro de regras/.test(await pg.locator('#bbList').innerText()), 'lista o livro');
  ok((await pg.locator('[data-pub]').getAttribute('aria-pressed')) === 'false', 'o livro comeca privado');
  ok((await pg.locator('#bbList [data-del], #bbList [data-ren], #bbList [data-reidx]').count()) === 0 && (await pg.locator('#bbList .lvcard [data-abrir]').count()) >= 1,
    'cada livro e um cartao com a capa, o nome, o olho e o menu');
  await pg.locator('[data-lv="lista"]').click();
  await espera(300);
  ok((await pg.locator('#bbList .arow button').count()) === 3, 'em lista, cada livro tem o nome, o olho e o menu');
  await pg.reload();
  await espera(1500);
  ok((await pg.locator('[data-lv="lista"]').getAttribute('aria-pressed')) === 'true', 'a escolha entre capas e lista fica guardada');
  await pg.locator('[data-lv="capas"]').click();
  await espera(300);
  await pg.locator('[data-pub]').click();
  await pg.locator('[data-pub][aria-pressed="true"]').waitFor({ timeout: 5000 }).catch(() => {});
  ok(/veem\. Clique para esconder/i.test(await pg.locator('[data-pub]').getAttribute('title')) && (await pg.locator('[data-pub]').getAttribute('aria-pressed')) === 'true',
    'da para tornar o livro publico pela tela');
  ok(/entram na busca/i.test(await dica()) && (await pg.locator('#view .bibparte > .aviso').count()) === 0, 'o ⓘ explica para que servem os livros, sem caixa fixa');
  await foto('40-biblioteca-livros');
  await acao(pg.locator('#bbList [data-mais]').first(), 'Reler capítulos');
  await espera(600);
  ok(/80 de 120/.test(await pg.locator('.tarefasheet .tarefafim').innerText()), 'reler capitulos diz quantas paginas ganharam capitulo');
  await pg.locator('.tarefasheet [data-ok]').click();
  await pg.locator('.tarefasheet').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => undefined);
  ok(!(await pg.locator('.tarefasheet').count()), 'o Ok fecha o fim da tarefa');
  await acao(pg.locator('#bbList [data-mais]').first(), 'Renomear');
  await pg.locator('.ov [data-f="nome"]').fill('Regras da casa');
  await salvar();
  await espera(600);
  ok(/Regras da casa/.test(await pg.locator('#bbList').innerText()), 'renomear o livro muda o nome na lista');
  await pg.locator('#view details.avancado summary').click();
  await pg.locator('#bbScan').click();
  await espera(600);
  ok(/Nenhum arquivo novo/.test(await pg.locator('.tarefasheet .tarefafim').innerText()), 'procurar arquivos novos responde no fim da tarefa');
  await pg.locator('.tarefasheet [data-ok]').click();
  await espera(300);

  titulo('leitor de pdf');
  await pg.locator('[data-abrir]').first().click();
  await pg.locator('#pCanvas canvas').first().waitFor({ timeout: 10000 }).catch(() => {});
  await espera(1500);
  ok((await pg.locator('#pCanvas canvas').count()) === 1, 'o leitor desenha a pagina');
  ok((await pg.locator('#pTot').innerText()) === '3', 'o leitor sabe quantas paginas tem');
  await pg.evaluate(() => {
    const palco = document.querySelector('#pCanvas');
    const v = (globalThis.__virada = { juntas: 0, dir: '' });
    new MutationObserver(() => {
      const n = palco.querySelectorAll('canvas').length;
      if (n > v.juntas) Object.assign(v, { juntas: n, dir: palco.dataset.dir });
    }).observe(palco, { childList: true, subtree: true, attributes: true });
  });
  await pg.locator('#pNext').click();
  await pg.waitForFunction(() => globalThis.__virada.juntas > 1 && document.querySelectorAll('#pCanvas canvas').length === 1, null, { timeout: 8000 }).catch(() => {});
  const virada = await pg.evaluate(() => globalThis.__virada);
  ok(virada.juntas === 2 && virada.dir === 'f', 'virar a pagina mantem a velha durante a animacao e sabe a direcao', virada);
  ok((await pg.locator('#pCanvas canvas').count()) === 1 && (await pg.locator('#pNum').inputValue()) === '2', 'depois da virada sobra so a pagina nova');
  await pg.keyboard.press('ArrowLeft');
  await pausa(900);
  ok((await pg.locator('#pNum').inputValue()) === '1', 'a seta volta a pagina');
  await foto('41-leitor-pdf');
  await pg.locator('#pTxt').click();
  await espera(800);
  ok(/Bem-vindo/.test(await pg.locator('.pgsheet .pgtxt').innerText()), 'o texto da pagina abre do leitor');
  ok(/Abertura/.test(await pg.locator('.pgsheet .stit').innerText()), 'a janela do texto tem o titulo da secao');
  await pg.locator('#pgNext').click();
  await espera(400);
  ok(/Continua aqui/.test(await pg.locator('.pgsheet .pgtxt').innerText()) && /Segunda/.test(await pg.locator('.pgsheet .stit').innerText()),
    'a proxima pagina troca o texto e o titulo no lugar');
  await pg.locator('#pgPdf').click();
  await espera(1200);
  ok((await pg.locator('#pNum').inputValue()) === '2' && (await pg.locator('.ov [data-back]').count()) === 1, 'o PDF abre na pagina do texto, com voltar');
  await pg.locator('.ov [data-back]').click();
  await espera(800);
  ok(/Continua aqui/.test(await pg.locator('.pgsheet .pgtxt').innerText()), 'voltar reabre o texto da pagina');
  await fecha();
  ok(await semJanela(), 'Esc fecha');

  await trilhaDoMestre();

  titulo('biblioteca: imagens');
  await sub('Imagens');
  ok((await pg.locator('#bbList .eigrid img').count()) > 0, 'as imagens aparecem em grade');
  await pg.locator('#bbList [data-ver]').first().click();
  await espera(600);
  ok((await pg.locator('.proj img').count()) === 1, 'a imagem abre em tela cheia');
  ok(/Esc/.test(await pg.locator('.projdica').innerText().catch(() => '')), 'por uns segundos a tela diz como fechar');
  await fecha();
  await foto('43-biblioteca-imagens');
  await evidenciaDaImagem();

  titulo('busca');
  await pg.locator('#view h1').click();
  await pg.keyboard.press('/');
  await espera(600);
  ok(await pg.locator('#bq').isVisible(), '/ abre a busca');
  ok(await pg.evaluate(() => document.activeElement?.id) === 'bq', 'o foco vai para o campo');
  await pg.locator('#bq').fill('marta');
  await espera(700);
  ok(/Dona Marta/.test(await pg.locator('#br').innerText()), 'a busca acha o NPC do elenco');
  await pg.locator('#bq').fill('agilidade');
  await espera(700);
  ok(Number(await pg.locator('#bn').innerText()) > 0 && (await pg.locator('#br .rit').count()) > 1, 'a busca acha paginas dos livros');
  ok((await pg.locator('#br mark').count()) > 0, 'o termo fica marcado nos resultados');
  ok((await pg.locator('#bf [data-fd]').count()) === 2, 'os livros viram filtro');
  await pg.keyboard.press('ArrowDown');
  await espera(200);
  ok((await pg.locator('#br .rit.sel').count()) === 1, 'as setas andam pelos resultados');
  await foto('44-busca');
  await pg.locator('#br .rit', { hasText: 'Abertura' }).first().click();
  await pg.locator('#pCanvas canvas').first().waitFor({ timeout: 10000 }).catch(() => {});
  await espera(1200);
  ok((await pg.locator('#pCanvas canvas').count()) === 1 && (await pg.locator('.ov [data-back]').count()) === 1, 'o resultado de livro abre o PDF, com voltar');
  await pg.locator('.ov [data-back]').click();
  await espera(800);
  ok((await pg.locator('#bq').inputValue()) === 'agilidade', 'voltar reabre a busca com o termo');
  ok(!(await pg.locator('#askAI').isVisible()), 'sem a IA ligada, a busca nao oferece a pergunta');
  await fecha();
  await ctx.request.post(B + '/__ia/1');
  await pg.reload();
  await espera(1500);
  await pg.keyboard.press('Control+k');
  await espera(600);
  ok(await pg.locator('#bq').isVisible(), 'Ctrl+K abre a busca');
  await pg.locator('#bq').fill('agilidade');
  await espera(600);
  ok(/Perguntar ao Claude/.test(await pg.locator('#askAI').innerText()), 'o botao da IA usa o nome padrao');
  await pg.locator('#askAI').click();
  await espera(800);
  ok(/Resposta de teste/.test(await pg.locator('#aiTxt').innerText()), 'com a chave, a resposta aparece');
  const pedidoIa = await (await ctx.request.get(B + '/__ultia')).json();
  ok(pedidoIa.pergunta === 'agilidade' && pedidoIa.trechos?.length > 0, 'a pergunta leva os trechos dos livros', pedidoIa);
  await fecha();

  titulo('busca: acoes e telas');
  await pg.keyboard.press('Control+k');
  await pg.locator('#bq').waitFor();
  ok(/ação/i.test(await pg.locator('#bq').getAttribute('placeholder')), 'o campo diz que da para buscar acoes');
  await pg.locator('#bq').fill('');
  await espera(500);
  ok((await pg.locator('#br [data-grp="acoes"] [data-cmd="dado:d20"]').count()) === 1, 'sem texto, a busca sugere rolar o d20');
  ok((await pg.locator('#br .rit.sel').count()) === 0, 'sem texto, nada fica marcado');
  await pg.keyboard.press('Enter');
  await espera(400);
  ok((await pg.locator('#bq').count()) === 1 && (await pg.locator('.ov .dadosheet').count()) === 0, 'sem texto, o Enter nao faz nada');
  await pg.locator('#bq').fill('sessao');
  await espera(700);
  ok((await pg.locator('#br .rit.sel').getAttribute('data-cmd')) === null, 'com conteudo achado, o primeiro conteudo vem marcado');
  await pg.locator('#bq').fill('d20');
  await espera(700);
  ok((await pg.locator('#br .rit').first().getAttribute('data-cmd')) === 'dado:d20', 'd20 vira a primeira acao');
  const marcaCmd = async (cmd) => {
    for (let i = 0; i < 25; i++) {
      if ((await pg.locator('#br .rit.sel').getAttribute('data-cmd', { timeout: 1000 }).catch(() => null)) === cmd) return true;
      await pg.keyboard.press('ArrowUp');
    }
    return false;
  };
  ok(await marcaCmd('dado:d20'), 'as setas chegam a acao');
  const rolou = pg.waitForResponse((x) => x.url().endsWith('/api/c/1/rolagens') && x.request().method() === 'POST', { timeout: 5000 }).catch(() => null);
  await pg.keyboard.press('Enter');
  const rolagem = await rolou;
  ok(!!rolagem && (await pg.locator('.ov .dadosheet').count()) === 1, 'Enter rola o d20 pela janela dos dados');
  await fecha();
  await pg.keyboard.press('Control+k');
  await pg.locator('#bq').waitFor();
  await pg.locator('#bq').fill('mostrar aos');
  await espera(700);
  ok((await pg.locator('#br [data-cmd="mesa:liberar"]').count()) === 1, 'a busca acha mostrar aos jogadores');
  await pg.locator('#bq').fill('vocabulario');
  await espera(700);
  ok((await pg.locator('#br .rit').first().getAttribute('data-cmd')) === 'ajuste:vocab', 'vocabulario leva as configuracoes');
  ok(await marcaCmd('ajuste:vocab'), 'as setas chegam a tela');
  await pg.keyboard.press('Enter');
  await espera(800);
  ok(/#\/c\/1\/configuracoes\/avancado/.test(await pg.evaluate(() => location.hash)) && (await pg.locator('#bq').count()) === 0,
    'Enter abre a tela e fecha a busca');
  await pg.locator('#view h1').click();
  await pg.keyboard.press('Control+k');
  await pg.locator('#bq').waitFor();
  await pg.locator('#bq').fill('elenco');
  await espera(700);
  await pg.locator('#br [data-cmd="tela:elenco"]').click();
  await espera(800);
  ok(/#\/c\/1\/elenco/.test(await pg.evaluate(() => location.hash)), 'clicar numa tela navega ate ela');
  await pg.locator('#view h1').click();
  await pg.keyboard.press('Control+k');
  await pg.locator('#bq').waitFor();
  await pg.locator('#bq').fill('');
  await pausa(400);
  await fecha();

  titulo('configuracoes: busca e nome da IA');
  await vaiPara('#/c/1/configuracoes/avancado');
  await pg.locator('#bsCat').click();
  await espera(400);
  await pg.locator('.ov .addbtn').click();
  await espera(200);
  await pg.locator('.ov [data-f="l.0.nome"]').fill('Combate');
  await pg.locator('.ov [data-f="l.0.termos"]').fill('ataque\ndano');
  await salvar();
  await pg.locator('#bsSin').click();
  await espera(400);
  await pg.locator('.ov .addbtn').click();
  await espera(200);
  await pg.locator('.ov [data-f="l.0.termo"]').fill('PV');
  await pg.locator('.ov [data-f="l.0.iguais"]').fill('pontos de vida');
  await salvar();
  await pg.locator('#bsCan').click();
  await espera(400);
  await pg.locator('.ov .addbtn').click();
  await espera(200);
  await pg.locator('.ov [data-f="l.0.termo"]').fill('agarrar');
  await pg.locator('.ov [data-f="l.0.paginas"]').fill('lb 78 | Manobras');
  await salvar();
  await espera(1500);
  const g = await guia(1);
  ok(g.campanha.categoriasBusca.length === 1 && g.campanha.sinonimos.pv?.[0] === 'pontos de vida'
    && JSON.stringify(g.campanha.canonicas.agarrar) === '[["LB",78,"Manobras"]]', 'assunto, sinonimo e pagina certa gravados no guia', g.campanha);
  ok((await mesa(1)).categoriasBusca?.length === 1, 'os assuntos vao para a mesa do jogador');
  ok(/Assuntos \(1\)/i.test(await pg.locator('#view').innerText()), 'a secao mostra quantos assuntos ha');
  await pg.locator('#iaN').fill('Oráculo');
  await pg.locator('#iaA').selectOption('a');
  ok(/Perguntar a Oráculo/.test(await pg.locator('#iaPrev').innerText()), 'a previa do nome da IA acompanha');
  await pg.locator('#iaOk').click();
  await espera(1500);
  ok((await mesa(1)).iaNome === 'Oráculo' && (await mesa(1)).iaArt === 'a', 'o nome da IA vai para a mesa');
  await ctx.request.post(B + '/__ia/0');

  titulo('ficha pelos livros');
  await vaiPara('#/c/1/elenco');
  await pg.locator('#elNovo').click();
  await espera(900);
  await pg.locator('.ov [data-f="nome"]').fill('Bruma');
  await pg.locator('.ov [data-f="base"]').selectOption('livros');
  await pg.keyboard.press('Control+Enter');
  await pg.locator('.ov .flcampo').first().waitFor({ timeout: 5000 });
  const lidos = await pg.locator('.ov .flcampo').allInnerTexts();
  ok(lidos.some((x) => /Agilidade/.test(x)) && lidos.some((x) => /Acrobacia/.test(x)) && lidos.some((x) => x.includes('Pontos de vida (PV)')) && lidos.some((x) => /Defesa/.test(x)),
    'montar pelos livros acha atributos, pericias, recursos e combate: ' + lidos.length + ' campos');
  ok(await pg.locator('#flFormula').inputValue() === '1d20+{v}', 'e sugere a rolagem pelo dado que os livros mais usam');
  await foto('45-ficha-livros');
  await pg.locator('.ov .flcampo', { hasText: 'Furtividade' }).locator('input').uncheck();
  await pg.locator('#flModelo').click();
  await espera(1500);
  const mod = (await mesa(1)).fichaModelo ?? [];
  ok(mod.some((c) => c.rot === 'Agilidade' && c.sec === 'Atributos' && c.tipo === 'num') && !mod.some((c) => c.rot === 'Furtividade')
    && mod.some((c) => /Pontos de vida/i.test(c.rot) && c.tipo === 'barra'), 'usar como modelo grava so os campos marcados, com secao e tipo');
  await pg.locator('#flFicha').click();
  await espera(1200);
  await fecha();
  await fecha();
  const bruma = JSON.parse(((await fichas()).find((f) => f.nome === 'Bruma') || { json: '{"campos":[]}' }).json).campos;
  ok(bruma.some((c) => c.rot === 'Acrobacia' && c.sec === 'Perícias'), 'criar uma ficha com isso cria a ficha com os campos achados');
  ok(await semJanela(), 'Esc fecha a janela');
  await pg.unroute('**/api/c/1/indice');
  await mundoSozinho();
  await trilhaDoJogador();
}
