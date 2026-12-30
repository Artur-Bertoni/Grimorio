import { ok, titulo, espera, foto, pg, ctx, B, vaiPara, zera, pausa } from '../harness.mjs';

const estado = async (cid, mid) => (await ctx.request.get(B + '/api/c/' + cid + '/mapas/' + mid)).json();
const lista = async (cid) => (await ctx.request.get(B + '/api/c/' + cid + '/mapas')).json();
const salvar = async () => { await pg.locator('.ov [data-ok]').last().click(); await espera(700); };
const limpo = async (hash) => { await espera(2500); await zera(); await vaiPara(hash); await pg.reload(); await espera(1500); };
const mp = (fn, arg) => pg.evaluate(fn, arg);
const tela = (x, y) => mp(([a, b]) => globalThis.__mapa.tela(a, b), [x, y]);
const ferramenta = () => mp(() => globalThis.__mapa.MP.ferramenta);
const tecla = async (k) => { await pg.keyboard.press(k); await espera(120); };

async function arrastaMundo(a, b) {
  const p = await tela(a[0], a[1]);
  const q = await tela(b[0], b[1]);
  await pg.mouse.move(p.x, p.y);
  await pg.mouse.down();
  await pg.mouse.move(q.x, q.y, { steps: 8 });
  await pg.mouse.up();
  await espera(800);
}

async function cliqueMundo(a) {
  const p = await tela(a[0], a[1]);
  await pg.mouse.click(p.x, p.y);
  await espera(250);
}

async function arrastaToken(id, casas) {
  const t = await mp((i) => {
    const m = globalThis.__mapa;
    const e = m.MP.els.find((x) => x.id === i);
    return { x: e.dados.x, y: e.dados.y, T: m.MP.mapa.grid.tam, z: m.camera().z };
  }, id);
  await arrastaMundo([t.x, t.y], [t.x + casas * t.T, t.y]);
  return t;
}

async function itemDoMenu(rotulo) {
  await pg.locator('.menu [role=menuitem]', { hasText: rotulo }).first().click();
  await espera(400);
}

async function maisDoMapa(rotulo) {
  await pg.locator('#mpMais').click();
  await espera(250);
  await itemDoMenu(rotulo);
}

async function abreAjustes() {
  await pg.locator('#mpAjustes').click();
  await pg.locator('.ov .mpajustes').first().waitFor({ timeout: 4000 }).catch(() => undefined);
  await espera(300);
}

async function fechaAjustes() {
  await tecla('Escape');
  await pg.locator('.ov .mpajustes').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => undefined);
}

const modoDoPainel = () => pg.locator('#mpPainel [data-mp-modo]').getAttribute('data-mp-modo').catch(() => ''); // NOSONAR

async function abreSecao(id) {
  const s = pg.locator('#mpPainel details[data-mp-sec="' + id + '"]');
  if (!(await s.evaluate((d) => d.open))) { await s.locator('summary').click(); await espera(200); }
}

/* ---------- MESTRE ---------- */

async function criarEMexer() {
  titulo('mapa do mestre: criar, token, grade e mostrar');
  await limpo('#/c/1/mapa');
  ok(pg.url().endsWith('#/c/1/mapa') && await pg.locator('#mpNovo').isVisible(), 'a aba Mapa tem endereco e, sem mapa, oferece criar o primeiro');
  await pg.locator('#mpNovo').click();
  await espera(600);
  ok(await pg.locator('.ov .mmgal').isVisible() && (await pg.locator('.ov [data-mm]').count()) === 18, 'criar o primeiro mapa abre a galeria: grade, imagem, mapa pronto e os 15 moldes');
  await pg.locator('.ov [data-mm="branco"]').click();
  await espera(400);
  ok(await pg.locator('.ov [data-back]').isVisible(), 'o formulario da grade em branco tem Voltar para a galeria');
  await pg.locator('.ov [data-f="nome"]').fill('Masmorra');
  await salvar();
  await espera(900);
  const mid = await mp(() => globalThis.__mapa.MP.id);
  ok(!!mid && await pg.locator('#mpCanvas').isVisible() && /Masmorra/.test(await pg.locator('h1').first().innerText()), 'criar o mapa abre o canvas com o nome no titulo');
  ok(new RegExp('#/c/1/mapa/' + mid + '$').test(pg.url()), 'o endereco leva o id do mapa aberto: ' + pg.url());
  ok((await pg.locator('.mpbar .chip').count()) === 0 && /mostrar\s+aos/i.test(await pg.locator('#mpAtiva').innerText()), 'mapa novo nao aparece para os jogadores: so o botao de mostrar');
  ok(await mp(() => globalThis.__mapa.modo()) === 'sse', 'o mapa liga o tempo real');

  await pg.locator('#mpToken').click();
  await espera(250);
  await itemDoMenu(/avulso/i);
  await pg.locator('.ov [data-f="nome"]').fill('Goblin');
  await salvar();
  ok((await pg.locator('[data-mp-sel]').count()) === 1, 'token avulso entra no mapa e na lista do painel');
  const tid = await mp(() => globalThis.__mapa.MP.els[0].id);
  const antes = await arrastaToken(tid, 2);
  let em = await estado(1, mid);
  let tk = em.elementos.find((e) => e.id === tid);
  ok(Math.abs(tk.dados.x - (antes.x + 140)) < 0.5 && (tk.dados.x - 35) % 70 === 0, 'arrastar o token grava a posicao nova, encaixada na casa: ' + antes.x + ' -> ' + tk.dados.x);

  const secs = await pg.locator('#mpPainel details[data-mp-sec]').evaluateAll((l) => l.map((d) => d.dataset.mpSec).filter((x) => x !== 'sel').join());
  ok(await modoDoPainel() === 'geral' && secs === 'tokens,mapas', 'sem ferramenta especifica, o painel mostra so os tokens e os mapas (e a selecao, se houver): ' + secs);
  await abreAjustes();
  ok(await pg.locator('.ov #mpFogModo').isVisible() && await pg.locator('.ov #mpClima').isVisible() && (await pg.locator('.ov [data-mp-cvis]').count()) > 0, 'a engrenagem do mapa abre os ajustes: nevoa, clima e camadas');
  await pg.locator('.ov #mpEd').click();
  await espera(400);
  await pg.locator('.ov [data-f="tipo"]').selectOption('hex');
  await pg.locator('.ov [data-f="tam"]').fill('80');
  await salvar();
  em = await estado(1, mid);
  ok(em.mapa.grid.tipo === 'hex' && em.mapa.grid.tam === 80, 'a grade troca para hexagonal e muda de tamanho pelo formulario');
  await pg.locator('.ov #mpEd').click();
  await espera(400);
  await pg.locator('.ov [data-f="tipo"]').selectOption('quadrado');
  await pg.locator('.ov [data-f="tam"]').fill('70');
  await salvar();
  await fechaAjustes();

  await pg.locator('#mpAtiva').click();
  await espera(700);
  ok((await lista(1)).find((m) => m.id === mid)?.ativo && /veem/i.test(await pg.locator('.mpbar .chip').first().innerText()), 'mostrar aos jogadores torna o mapa ativo');

  await pg.locator('[data-mp-ed="' + tid + '"]').click();
  await espera(500);
  await pg.locator('.ov [data-f="visivel"]').uncheck();
  await salvar();
  em = await estado(1, mid);
  ok(em.elementos.find((e) => e.id === tid).visivel === false && (await pg.locator('.mpitem .chip', { hasText: /oculto/i }).count()) === 1, 'esconder o token pelo formulario marca oculto');
  await pg.locator('[data-mp-ed="' + tid + '"]').click();
  await espera(500);
  await pg.locator('.ov [data-del]').click();
  await espera(700);
  ok((await pg.locator('[data-mp-sel]').count()) === 0, 'remover tira o token sem perguntar');
  await pg.locator('.toast.act [data-acao]').first().click();
  await espera(900);
  ok((await pg.locator('[data-mp-sel]').count()) === 1, 'e o desfazer devolve o token');
  await foto('60-mapa-mestre');
  return mid;
}

async function reguaEDesfazer(mid) {
  titulo('mapa: regua, desfazer, setas e historico (mestre)');
  const t2 = await mp(() => globalThis.__mapa.MP.els.find((e) => e.tipo === 'TOKEN').id);
  await pg.locator('#mpCanvas').click({ position: { x: 5, y: 5 } });
  await tecla('r');
  ok(await pg.locator('#mpRegua').getAttribute('aria-pressed') === 'true' && await ferramenta() === 'regua', 'a tecla R liga a regua');
  const pr = await arrastaToken(t2, 3);
  ok(await mp(() => !!globalThis.__mapa.MP.regua), 'arrastar com a regua deixa a medida na tela');
  let em = await estado(1, mid);
  ok(em.elementos.find((e) => e.id === t2).dados.x === pr.x, 'com a regua ligada, arrastar nao move o token');
  await tecla('Escape');
  ok(await mp(() => globalThis.__mapa.MP.regua) === null, 'Esc apaga a medida');
  await tecla('v');
  ok(await pg.locator('#mpRegua').getAttribute('aria-pressed') === 'false', 'V volta para mover');
  await arrastaToken(t2, 5);
  em = await estado(1, mid);
  ok(em.elementos.find((e) => e.id === t2).dados.x === pr.x + 350, 'o mestre arrasta o token cinco casas');
  await pg.keyboard.press('Control+z');
  await espera(900);
  em = await estado(1, mid);
  ok(em.elementos.find((e) => e.id === t2).dados.x === pr.x, 'Ctrl+Z desfaz a ultima acao no servidor');
  await pg.locator('[data-mp-sel="' + t2 + '"]').click();
  await espera(300);
  await pg.keyboard.press('ArrowRight');
  await espera(900);
  em = await estado(1, mid);
  ok(em.elementos.find((e) => e.id === t2).dados.x === pr.x + 70, 'seta do teclado move o token selecionado uma casa');
  await maisDoMapa(/Hist[oó]rico/);
  await espera(700);
  const hist = await pg.locator('.ov .mphist').innerText().catch(() => '');
  ok(/moveu/i.test(hist) && (await pg.locator('.ov .mphlin.desfeito').count()) >= 1, 'o historico lista o que foi feito e marca o desfeito: ' + hist.replaceAll(/\s+/g, ' ').slice(0, 120));
  await tecla('Escape');
  await maisDoMapa(/Novo turno/i);
  ok(/turno/i.test(await pg.locator('.toast').last().innerText().catch(() => '')), 'Novo turno avisa na tela');
  const livre = await pg.evaluate(async () => {
    const aviso = document.querySelector('.toasts .toast');
    await Promise.all((aviso?.getAnimations() ?? []).map((a) => a.finished.catch(() => null)));
    const b = document.querySelector('#mpMais').getBoundingClientRect();
    const alvo = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    const t = aviso?.getBoundingClientRect();
    const fundo = document.querySelector('.mpbar').getBoundingClientRect().bottom;
    return {
      livre: !!alvo?.closest('#mpMais'),
      abaixo: !t || t.top >= fundo - 1,
      aviso: Math.round(t?.top ?? -1),
      barra: Math.round(fundo),
    };
  });
  ok(livre.livre && livre.abaixo, 'o aviso fica abaixo da barra do mapa e nao cobre o Mais: ' + JSON.stringify(livre));
  await tecla('Escape');
  await mp(() => { globalThis.__mapa.MP.sel = null; globalThis.__mapa.MP.multi = []; });
}

async function desenhos(mid) {
  titulo('mapa: desenhos, selecao, camadas e area (mestre)');
  await pg.locator('#mpCanvas').click({ position: { x: 5, y: 5 } });
  await tecla('l');
  ok(await ferramenta() === 'linha', 'a tecla L liga a linha');
  ok(await modoDoPainel() === 'desenho' && await pg.locator('#mpPainel details[data-mp-sec="des"]').count() === 1 && await pg.locator('#mpPainel details[data-mp-sec="tokens"]').count() === 0, 'com uma forma, o painel mostra o estilo do desenho e os desenhos, no lugar dos tokens');
  await arrastaMundo([707, 612], [1002, 618]);
  let em = await estado(1, mid);
  let des = em.elementos.filter((e) => e.tipo === 'DESENHO');
  ok(des.length === 1 && des[0].dados.forma === 'linha' && des[0].camada === 'decoracao' && des[0].dados.pts[0][0] % 70 === 0, 'a linha entra encaixada nos cantos da grade, na camada Decoracao');
  await tecla('o');
  await arrastaMundo([700, 840], [840, 840]);
  await tecla('b');
  await arrastaMundo([1120, 560], [1330, 700]);
  await tecla('p');
  await cliqueMundo([700, 280]);
  await cliqueMundo([910, 280]);
  await cliqueMundo([910, 420]);
  await tecla('Enter');
  await espera(700);
  await tecla('m');
  await cliqueMundo([1330, 980]);
  await espera(400);
  await pg.locator('.ov [data-f="rotulo"]').fill('Armadilha');
  await salvar();
  em = await estado(1, mid);
  des = em.elementos.filter((e) => e.tipo === 'DESENHO');
  ok(des.map((d) => d.dados.forma).sort().join() === 'circulo,linha,marca,poligono,retangulo', 'circulo, retangulo, poligono (Enter fecha) e marcacao entram no mapa: ' + des.map((d) => d.dados.forma).join());
  ok(des.find((d) => d.dados.forma === 'marca')?.dados.rotulo === 'Armadilha' && des.find((d) => d.dados.forma === 'poligono')?.dados.pts.length === 3, 'a marcacao leva o texto e o poligono, tres vertices');
  await tecla('d');
  ok(await ferramenta() === 'livre', 'a tecla D liga o desenho livre');
  await arrastaMundo([1500, 300], [1700, 420]);
  em = await estado(1, mid);
  const livre = em.elementos.find((e) => e.tipo === 'DESENHO' && e.dados.forma === 'livre');
  ok(!!livre && livre.dados.pts.length >= 3 && livre.dados.pts.length <= 100, 'o desenho livre deixa um traco de varios pontos: ' + (livre?.dados.pts.length || 0));

  await tecla('v');
  const idLinha = des.find((d) => d.dados.forma === 'linha').id;
  await cliqueMundo([850, 630]);
  ok(String(await mp(() => globalThis.__mapa.MP.sel)) === String(idLinha), 'clicar no traco do desenho o seleciona');
  await tecla('s');
  await arrastaMundo([560, 180], [1480, 1060]);
  const nSel = await mp(() => { const m = globalThis.__mapa.MP; return m.multi.length || (m.sel == null ? 0 : 1); });
  ok(nSel >= 5 && /Sele[cç][aã]o/i.test(await pg.locator('#mpPainel').innerText()), 'a caixa de selecao pega varios itens e o painel mostra a selecao: ' + nSel);
  await pg.locator('[data-mp-sacao="trancar"]').click();
  await espera(800);
  em = await estado(1, mid);
  ok(em.elementos.filter((e) => e.bloqueado).length >= 5, 'Trancar na selecao tranca todos');
  await pg.locator('[data-mp-sacao="trancar"]').click();
  await espera(800);
  ok((await estado(1, mid)).elementos.every((e) => !e.bloqueado), 'e o mesmo botao solta todos');
  await tecla('Escape');
  await tecla('v');

  await tecla('w');
  ok(await modoDoPainel() === 'paredes' && await pg.locator('#mpPainel details[data-mp-sec="paredes"]').count() === 1, 'com a parede, o painel mostra as paredes');
  await tecla('f');
  const temAreas = (await estado(1, mid)).elementos.some((e) => e.tipo === 'FOG');
  ok(await modoDoPainel() === 'nevoa' && await pg.locator('#mpPainel details[data-mp-sec="pincel"]').count() === 1 && await pg.locator('#mpPainel details[data-mp-sec="areas"]').count() === (temAreas ? 1 : 0), 'com o pincel de nevoa, o painel mostra o pincel e as areas de nevoa (quando ha)');
  await tecla('Escape');
  await tecla('v');

  await abreAjustes();
  await pg.locator('.ov [data-mp-cvis="decoracao"]').click();
  await espera(300);
  ok(await mp(() => globalThis.__mapa.MP.ocultas.decoracao === true), 'esconder a camada Decoracao vale so para quem escondeu');
  await pg.locator('.ov [data-mp-cvis="decoracao"]').click();
  await espera(300);
  await pg.locator('.ov [data-mp-ctr="decoracao"]').click();
  await espera(900);
  ok((await estado(1, mid)).mapa.regras.trancadas?.includes('decoracao'), 'trancar a camada fica gravado no mapa');
  await pg.locator('.ov [data-mp-ctr="decoracao"]').click();
  await espera(900);
  await fechaAjustes();

  const cadeado = pg.locator('#mpTranca');
  const antesDaTranca = (await estado(1, mid)).elementos;
  const selecionados = () => mp(() => { const m = globalThis.__mapa.MP; return m.multi.length ? m.multi : [m.sel].filter((x) => x != null); });
  await cadeado.click();
  await espera(900);
  ok(await cadeado.getAttribute('aria-pressed') === 'true' && (await estado(1, mid)).mapa.regras.trancaTudo === true, 'o cadeado da barra tranca os elementos, gravado no mapa');
  await foto('61-mapa-trancado');
  await cliqueMundo([850, 630]);
  ok(!(await selecionados()).includes(idLinha), 'trancado, clicar num desenho nao o seleciona');
  await pg.keyboard.press('Control+a');
  await espera(200);
  await pg.keyboard.press('Delete');
  await espera(900);
  const semToken = (l) => l.filter((e) => e.tipo === 'PAREDE' || e.tipo === 'DESENHO').length;
  ok(semToken((await estado(1, mid)).elementos) === semToken(antesDaTranca), 'nem Ctrl+A e Delete tiram paredes e desenhos');
  if ((await estado(1, mid)).elementos.length < antesDaTranca.length) {
    await pg.keyboard.press('Control+z');
    await espera(1000);
  }
  await tecla('Escape');
  await cadeado.click();
  await espera(900);
  ok(await cadeado.getAttribute('aria-pressed') === 'false' && !(await estado(1, mid)).mapa.regras.trancaTudo, 'e o mesmo cadeado solta tudo');

  await pg.locator('#mpCanvas').click({ position: { x: 5, y: 5 } });
  await tecla('a');
  ok(await ferramenta() === 'a-cone', 'a tecla A liga o molde de area (cone, de saida)');
  await arrastaMundo([700, 1100], [1050, 1100]);
  ok(await mp(() => !!globalThis.__mapa.MP.area), 'arrastar desenha o cone');
  await tecla('Enter');
  await espera(800);
  em = await estado(1, mid);
  ok(em.elementos.filter((e) => e.tipo === 'DESENHO').length === 7 && await mp(() => globalThis.__mapa.MP.area) === null, 'Enter fixa o cone no mapa como desenho');
  await tecla('v');
  await tecla('Escape');
  await foto('61-mapa-desenhos');
  const total = em.elementos.length;
  await pg.keyboard.press('Control+a');
  await espera(200);
  await pg.keyboard.press('Delete');
  await espera(900);
  ok((await estado(1, mid)).elementos.length === 0, 'Ctrl+A e Delete removem tudo');
  await pg.keyboard.press('Control+z');
  await espera(1000);
  ok((await estado(1, mid)).elementos.length === total, 'um Ctrl+Z traz de volta tudo o que saiu junto');
}

async function acoesRapidas(mid) {
  titulo('mapa: acoes rapidas ao clicar (mestre)');
  const manda = (metodo, caminho, corpo) => pg.evaluate(async ([m, c, b]) => {
    const r = await fetch('/api/c/1/mapas/' + c, { method: m, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    return r.json();
  }, [metodo, caminho, corpo]);
  const alvo = await manda('POST', mid + '/elementos', { tipo: 'TOKEN', dados: { x: 1015, y: 805, tam: 1, nome: 'Orc', vida: 10, vidaMax: 10 } });
  const porta = await manda('POST', mid + '/elementos', { tipo: 'PAREDE', dados: { kind: 'porta', pts: [[700, 1000], [840, 1000]] } });
  await pg.reload();
  await pg.locator('#mpCanvas').waitFor();
  await espera(1500);
  const barra = pg.locator('#mpRapido');
  const acao = (id) => barra.locator('[data-mpr="' + id + '"]');
  const doServidor = async (id) => (await estado(1, mid)).elementos.find((e) => e.id === id);
  await cliqueMundo([1015, 805]);
  await acao('dano').waitFor();
  const [cx, cb] = await Promise.all([barra.boundingBox(), pg.locator('#mpCanvas').boundingBox()]);
  const pos = await mp(() => globalThis.__mapa.tela(1015, 805));
  ok(!!cx && !!pos && cx.x >= cb.x && cx.y >= cb.y && Math.abs(cx.y + cx.height - pos.y) < 160, 'clicar no token abre as acoes ao lado dele', { cx, pos });
  await acao('quanto').fill('3');
  await acao('dano').click();
  await acao('dano').click();
  await acao('cura').click();
  await pausa(700);
  await espera(600);
  ok((await doServidor(alvo.id)).dados.vida === 7, 'dano e cura seguidos gravam a conta certa');
  await acao('efeitos').click();
  await barra.locator('[data-mpefeito]').first().click();
  await espera(700);
  const nomeEf = await barra.locator('[data-mpefeito]').first().getAttribute('data-mpefeito');
  ok((await doServidor(alvo.id)).dados.marcas?.[0]?.t === nomeEf, 'um clique poe o efeito no token');
  await foto('61b-mapa-acoes');
  await barra.locator('[data-mpefeito]').first().click();
  await espera(700);
  ok(!(await doServidor(alvo.id)).dados.marcas?.length, 'e outro tira');
  await acao('lista').click();
  await pg.locator('.ov').waitFor();
  await espera(400);
  await pg.locator('.ov input[type="text"], .ov input:not([type])').first().fill('Amaldicoado');
  await salvar();
  await espera(900);
  ok(await barra.locator('[data-mpefeito="Amaldicoado"]').count() === 1, 'a lista de efeitos se edita pela tela');
  await acao('visivel').click();
  await espera(700);
  ok((await doServidor(alvo.id)).visivel === false, 'o olho esconde o token dos jogadores');

  await pg.locator('#mpTranca').click();
  await espera(900);
  await cliqueMundo([770, 1000]);
  await acao('porta').waitFor();
  await acao('porta').click();
  await espera(700);
  ok((await doServidor(porta.id)).dados.aberta === true, 'com o cadeado do mapa fechado, clicar na porta ainda a abre');
  await acao('trancar').click();
  await espera(700);
  ok((await doServidor(porta.id)).bloqueado === true && await acao('porta').isDisabled(), 'trancar a porta impede abrir e fechar');
  await foto('61c-mapa-porta');
  await acao('trancar').click();
  await espera(700);
  await pg.locator('#mpTranca').click();
  await espera(900);
  for (const id of [alvo.id, porta.id]) await manda('PUT', mid + '/elementos', { itens: [{ id, remover: true }] });
  await pg.reload();
  await pg.locator('#mpCanvas').waitFor();
  await espera(1200);
}

async function barraEEnquadre(mid) {
  titulo('mapa: atalhos, enquadre, clima, levar e cena (mestre)');
  await pg.locator('#mpCanvas').click({ position: { x: 5, y: 5 } });
  await pg.keyboard.press('?');
  await espera(400);
  ok(await pg.locator('.ov .mpatalhos').isVisible() && (await pg.locator('.ov .mpatalhos kbd').count()) > 10, 'a tecla ? abre a lista de teclas e gestos');
  await tecla('Escape');
  const modo = () => mp(() => globalThis.__mapa.camera().modo || 'preenche');
  const antes = await modo();
  await tecla('0');
  await espera(400);
  ok(await modo() !== antes, 'o 0 troca entre preencher a tela e ver o mapa inteiro');
  await tecla('0');
  await abreAjustes();
  await pg.locator('.ov #mpClima').selectOption('neve');
  await espera(900);
  ok((await estado(1, mid)).mapa.regras.clima === 'neve', 'o clima escolhido fica gravado no mapa');
  await pg.locator('.ov #mpClima').selectOption('nenhum');
  await espera(700);
  await fechaAjustes();
  for (const x of await pg.locator('.toasts .tx').all()) await x.click({ timeout: 1000 }).catch(() => undefined); // NOSONAR
  const leva = pg.waitForRequest((r) => r.url().endsWith('/mapas/' + mid + '/leva') && r.method() === 'POST', { timeout: 15000 }).catch(() => null);
  await maisDoMapa(/Levar todos/);
  ok(!!(await leva), 'Levar todos ate aqui manda a vista do mestre para o servidor');

  const g = JSON.parse((await (await ctx.request.get(B + '/api/c/1/guia')).json()).json);
  const si = g.sessoes.findIndex((x) => (x.cenas || []).length);
  const cena = g.sessoes[si].cenas[0];
  await ctx.request.put(B + '/api/c/1/mapas/' + mid, { data: { cenaId: cena.id } });
  await pg.reload();
  await espera(1500);
  ok(new RegExp('#/c/1/mapa/' + mid + '$').test(pg.url()) && await pg.locator('#mpCanvas').isVisible(), 'o F5 reabre o mesmo mapa');
  ok(await pg.locator('#mpCena').isVisible(), 'mapa ligado a uma cena mostra o atalho para ela');
  await pg.locator('#mpCena').click();
  await espera(600);
  ok(await pg.locator('.ov .cenasheet').isVisible() && pg.url().includes('/mapa/'), 'o atalho abre a janela da cena por cima do mapa');
  await pg.locator('.ov .cenasheet [data-act="scn-mapa"]').first().click();
  await espera(800);
  await pg.locator('.ov .cenasheet').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => undefined);
  ok((await pg.locator('.ov .cenasheet').count()) === 0 && new RegExp('#/c/1/mapa/' + mid + '$').test(pg.url()), 'o botao do mapa na cena fecha a janela e fica no mapa ligado');
  await vaiPara('#/c/1/sessao/' + g.sessoes[si].id + '/roteiro');
  await pg.locator('[data-act="scn-mapa"]').first().waitFor({ timeout: 4000 }).catch(() => undefined);
  await pg.locator('[data-act="scn-mapa"]').first().click();
  await espera(900);
  ok(new RegExp('#/c/1/mapa/' + mid + '$').test(pg.url()), 'na sessao, o botao da cena abre o mapa ligado a ela: ' + pg.url());
  await ctx.request.put(B + '/api/c/1/mapas/' + mid, { data: { cenaId: '' } });
}

async function moldes() {
  titulo('mapa: moldes prontos (mestre)');
  await abreSecao('mapas');
  await pg.locator('[data-mp-novo]').click();
  await espera(1500);
  ok(await pg.locator('.ov [data-mm-prev]').evaluateAll((cs) => cs.length === 15 && cs.every((c) => c.width > 50)), 'a galeria pinta a previa de cada um dos 15 moldes');
  await foto('62-mapa-moldes');
  await pg.locator('.ov [data-mm-filtro="scifi"]').click();
  await espera(200);
  ok(await pg.locator('.ov .mmgal li:not([hidden])').count() === 7 && await pg.locator('.ov [data-mm="nave"]').isVisible() && !(await pg.locator('.ov [data-mm="taverna"]').isVisible()), 'o filtro deixa so os moldes do estilo (e a grade, a imagem e o mapa pronto)');
  await pg.locator('.ov [data-mm-filtro="todos"]').click();
  await pg.locator('.ov [data-mm="masmorra"]').click();
  await espera(700);
  const prev1 = await pg.locator('#mmGrande').evaluate((c) => c.toDataURL().length);
  await pg.locator('#mmOutro').click();
  await espera(400);
  const prev2 = await pg.locator('#mmGrande').evaluate((c) => c.toDataURL().length);
  ok(prev1 > 1000 && prev1 !== prev2, 'Gerar outro sorteia outra planta na previa');
  ok(await pg.locator('.ov [data-back]').isVisible(), 'a previa do molde tem Voltar para a galeria');
  await pg.locator('#mmNome').fill('Cripta');
  await pg.locator('#mmCria').click();
  await pg.waitForFunction(() => globalThis.__mapa?.MP.mapa?.nome === 'Cripta', null, { timeout: 8000 }).catch(() => undefined);
  await espera(1500);
  const md = await mp(() => {
    const m = globalThis.__mapa.MP;
    return {
      nome: m.mapa?.nome, img: m.mapa?.imagem, fog: m.mapa?.regras.fog,
      paredes: m.els.filter((e) => e.tipo === 'PAREDE').length,
      portas: m.els.filter((e) => e.tipo === 'PAREDE' && e.dados.kind === 'porta').length,
      ocultos: m.els.filter((e) => e.tipo === 'TOKEN' && !e.visivel).length,
      pjs: m.els.filter((e) => e.tipo === 'TOKEN' && e.visivel).length,
    };
  });
  ok(md.nome === 'Cripta' && (md.img || '').startsWith('img/'), 'o molde cria o mapa com a imagem do chao enviada: ' + JSON.stringify(md));
  ok(md.paredes > 20 && md.portas > 2, 'o molde ja traz paredes e portas: ' + md.paredes + ' paredes, ' + md.portas + ' portas');
  ok(md.ocultos >= 3 && md.pjs === 4, 'o molde traz NPCs escondidos e os 4 lugares dos personagens');
  ok(md.fog === 'visao', 'o mapa do molde nasce com a nevoa pela visao');
  await foto('63-mapa-molde');
}

/* ---------- JOGADOR E TEMPO REAL ---------- */

async function jogador() {
  titulo('mapa do jogador: vista, levar e tempo real');
  await vaiPara('#/c/3/mapa');
  await pg.locator('#mpCanvas').waitFor({ timeout: 5000 }).catch(() => undefined);
  await espera(800);
  ok(await pg.locator('#mpCanvas').isVisible() && (await pg.locator('#mpAtiva, #mpAjustes, #mpEd, #mpNovo').count()) === 0, 'o jogador ve o mapa ativo, sem os controles do mestre');
  ok((await pg.locator('.mpitem .chip', { hasText: /^Seu$/ }).count()) === 1 && !(await pg.locator('#mpPainel').innerText()).includes('Emboscada'), 'o token dele aparece como seu e o escondido nao chega');
  await foto('64-mapa-jogador');
  await pg.waitForFunction(() => globalThis.__mapa && !globalThis.__mapa.camera().novo, null, { timeout: 8000 }).catch(() => undefined);
  await pg.waitForFunction(() => globalThis.__mapa?.modo() === 'sse', null, { timeout: 8000 }).catch(() => undefined);
  const z0 = await mp(() => globalThis.__mapa.camera().z);
  await ctx.request.post(B + '/__mapa-leva/3');
  const foi = await pg.waitForFunction(() => Math.abs(globalThis.__mapa.camera().z - 2) < 0.05, null, { timeout: 15000 }).then(() => true, () => false);
  ok(foi, 'quando o mestre leva todos, a camera do jogador vai ate o ponto: z ' + z0.toFixed(2) + ' -> ' + (await mp(() => globalThis.__mapa.camera().z)).toFixed(2));
  const x0 = await mp(() => globalThis.__mapa.MP.els.find((e) => e.id === 302)?.dados.x);
  await ctx.request.post(B + '/__mapa-move-outro/3');
  const andou = await pg.waitForFunction((x) => globalThis.__mapa.MP.els.find((e) => e.id === 302)?.dados.x === x + 70, x0, { timeout: 5000 }).then(() => true, () => false);
  ok(andou, 'o token que outra pessoa move anda na tela sem recarregar');
  await ctx.request.post(B + '/__sse/0');
  await pg.reload();
  await espera(2000);
  ok(await mp(() => globalThis.__mapa.modo()) === 'polling', 'sem o tempo real, o mapa volta a perguntar de tempos em tempos');
  await ctx.request.post(B + '/__sse/1');
  await pg.reload();
  await espera(1500);
}

async function umaTela(w, h, nome) {
  await pg.setViewportSize({ width: w, height: h });
  await espera(600);
  const lateral = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(await pg.locator('#mpCanvas').isVisible() && !lateral, 'o mapa cabe em ' + w + 'px, sem rolagem lateral');
  await foto(nome);
}

const medeMapa = () => pg.evaluate(() => {
  const w = document.querySelector('#mpWrap');
  const cv = document.querySelector('#mpCanvas');
  const r = w?.getBoundingClientRect();
  const fr = document.querySelector('.amb-frente');
  return {
    quadro: !!document.querySelector('#view.board'),
    falta: r ? Math.round(innerHeight - r.bottom) : -1,
    cvIgual: !!cv && Math.abs(cv.getBoundingClientRect().height - w.clientHeight) < 2,
    poeira: fr ? Number(getComputedStyle(fr).zIndex) : null,
  };
});

async function ocupaATela(mid) {
  titulo('mapa: ocupa a tela, barra no celular e poeira atras');
  await vaiPara('#/c/1/sessao/s1');
  await pg.locator('.topmapa:visible, nav.tabs .tab:has-text("Mapa"):visible').first().click({ timeout: 3000 }).catch(() => undefined);
  await pg.locator('#mpCanvas').waitFor({ timeout: 6000 }).catch(() => undefined);
  await espera(1200);
  let m = await medeMapa();
  ok(m.quadro && m.falta >= -2 && m.falta <= 24 && m.cvIgual, 'vindo da sessao, o mapa vai ate o fim da janela: sobram ' + m.falta + 'px');
  ok(m.poeira === null || m.poeira < 0, 'a poeira da frente do ambiente fica atras do mapa');
  await vaiPara('#/c/1/mapa/' + mid);
  await pg.setViewportSize({ width: 2560, height: 1080 });
  await espera(600);
  m = await medeMapa();
  ok(m.quadro && m.falta <= 24 && m.cvIgual, 'em 2560x1080 o mapa vai ate o fim da janela: sobram ' + m.falta + 'px');
  await pg.setViewportSize({ width: 390, height: 844 });
  await espera(600);
  const barra = await pg.evaluate(() => {
    const b = document.querySelector('.mpbar');
    const tops = [...b.querySelectorAll(':scope > *, .bbacoes > *')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect());
    return { alto: Math.round(b.getBoundingClientRect().height), linhas: new Set(tops.map((r) => Math.round(r.top + r.height / 2) >> 3)).size };
  });
  ok(barra.alto <= 48 && barra.linhas <= 2, 'em 390px a barra do mapa fica numa linha so: ' + barra.alto + 'px');
  ok(!(await pg.locator('#mpAjustes').count()), 'em 390px a engrenagem do mapa sai da barra');
  await pg.locator('#mpMais').click();
  await espera(300);
  ok(await pg.locator('.menu [role=menuitem]', { hasText: /ajustes do mapa/i }).count() === 1, 'e os ajustes do mapa ficam no menu Mais');
  await tecla('Escape');
  if ((await pg.locator('#mpPainelBtn').getAttribute('aria-pressed')) !== 'true') { await pg.locator('#mpPainelBtn').click(); await espera(400); }
  const porCima = await pg.evaluate(() => {
    const p = document.querySelector('#mpPainel').getBoundingClientRect();
    const t = document.querySelector('.mpwrap .cvtools:not(.mpdesenho)').getBoundingClientRect();
    const y = Math.max(p.top, t.top) + 4;
    if (y > Math.min(p.bottom, t.bottom)) return true;
    return !!document.elementFromPoint(t.left + t.width / 2, y)?.closest('#mpPainel');
  });
  ok(porCima, 'em 390px o painel fica por cima da coluna de ferramentas');
  await foto('65b-mapa-390-painel');
  await pg.setViewportSize({ width: 1366, height: 900 });
  await espera(400);
}

async function telas() {
  titulo('mapa: celular e tela larga');
  await umaTela(390, 844, '65-mapa-390');
  await umaTela(1920, 1080, '66-mapa-larga');
  await pg.setViewportSize({ width: 1366, height: 900 });
  await espera(400);
}

export default async function areaMapa() {
  await ctx.addInitScript(() => localStorage.setItem('grim_teste', '1'));
  const mid = await criarEMexer();
  await reguaEDesfazer(mid);
  await desenhos(mid);
  await acoesRapidas(mid);
  await barraEEnquadre(mid);
  await ocupaATela(mid);
  await vaiPara('#/c/1/mapa/' + mid);
  await moldes();
  await jogador();
  await telas();
}
