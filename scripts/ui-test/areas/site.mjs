import { B, ok, titulo, espera, pausa, foto, novoContexto, zera } from '../harness.mjs';

const REVELA = ':is(section>h2,section>.sub,.grade>li,.passos>li,.guias>li,.perguntas>details,.mais,.fim>*)';

function ouveTroca() {
  const registra = (vt) => {
    const atual = vt ? { nomes: [] } : { nomes: [], sem: true };
    globalThis.__vt = atual;
    vt?.ready.then(() => {
      atual.nomes = [...new Set(document.getAnimations().map((a) => a.effect?.pseudoElement).filter(Boolean))];
    }).catch((error_) => { atual.erro = String(error_); });
    vt?.finished.finally(() => { atual.fim = true; }).catch(() => {});
  };
  addEventListener('pagereveal', (e) => registra(e.viewTransition));
  const original = Document.prototype.startViewTransition;
  if (original) {
    Document.prototype.startViewTransition = function (...a) {
      const vt = original.apply(this, a);
      registra(vt);
      return vt;
    };
  }
}

async function clicaNoSite(pg, alvo, url) {
  await pg.evaluate(() => { globalThis.__vt = null; globalThis.__mesmo = true; });
  await Promise.all([pg.waitForURL(url), alvo.click()]);
  const g = await grupos(pg);
  return { g, mesmo: await pg.evaluate(() => globalThis.__mesmo === true) };
}

async function contexto(o = {}) {
  const c = await novoContexto(o);
  await c.ctx.addInitScript(ouveTroca);
  if (o.fx) await c.ctx.addInitScript((v) => localStorage.setItem('grim_fx', v), o.fx);
  return c;
}

async function grupos(pg) {
  await pg.waitForFunction(() => globalThis.__vt && (globalThis.__vt.sem || globalThis.__vt.erro || globalThis.__vt.fim), null, { timeout: 5000 }).catch(() => {});
  const vt = await pg.evaluate(() => globalThis.__vt);
  return [...new Set((vt?.nomes || []).map((n) => n.slice(n.indexOf('(') + 1, -1)))].sort((a, b) => a.localeCompare(b));
}

async function inicio(pg) {
  titulo('site: a pagina inicial se monta e revela ao rolar');
  await pg.goto(B + '/inicio');
  await espera(400, pg);
  const html = await pg.evaluate(() => ({ revela: document.documentElement.classList.contains('revela'), fx: document.documentElement.dataset.fx }));
  ok(html.revela && html.fx === 'on', 'a pagina inicial liga a revelacao', html);
  ok(await pg.locator('.heroi h1').evaluate((h) => getComputedStyle(h).animationName) === 'monta', 'o topo da pagina se monta ao abrir');
  ok(await pg.locator('.faixa-topo .abas a[aria-current]').innerText() === 'Início' && await pg.locator('.faixa-topo .entrar').isVisible(), 'o topo mostra a aba Inicio e o Entrar');
  ok(await pg.locator('.marca .sigil polygon').first().evaluate((p) => { const s = document.createElement('i'); s.style.color = 'var(--blood)'; document.body.append(s); const cor = getComputedStyle(s).color; s.remove(); return getComputedStyle(p).fill === cor; }), 'a logo do topo veste as cores do tema');
  const ultima = pg.locator('.perguntas>details').last();
  ok(await ultima.evaluate((d) => !d.classList.contains('visto') && getComputedStyle(d).opacity === '0'), 'o que esta mais abaixo espera a rolagem');
  await pausa(900, pg);
  await foto('60-inicio-1366', pg);
  for (let i = 0; i < 14; i++) {
    await pg.mouse.wheel(0, 500); // NOSONAR
    await pausa(120, pg); // NOSONAR
  }
  await pausa(900, pg);
  const faltam = await pg.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && !e.classList.contains('visto')).length, REVELA);
  ok(faltam === 0, 'rolando ate o fim, tudo aparece', faltam);
  ok(await ultima.evaluate((d) => getComputedStyle(d).opacity === '1'), 'e termina visivel');
  await pg.evaluate(() => scrollTo({ top: document.querySelector('#t-faz').offsetTop - 80, behavior: 'instant' }));
  await pausa(300, pg);
  await foto('61-inicio-1366-grade', pg);
}

async function trocaDePagina(pg) {
  titulo('site: o topo fica parado entre as paginas');
  await pg.evaluate(() => scrollTo(0, 0));
  const { g, mesmo } = await clicaNoSite(pg, pg.locator('.faixa-topo .abas a[href="/sobre"]'), '**/sobre');
  ok(mesmo, 'Inicio > Sobre troca a pagina sem recarregar');
  ok(g.includes('topo') && g.includes('root'), 'e troca so o conteudo, com o topo parado', g);
  ok(g.includes('d20'), 'a logo fica no lugar', g);
  const sobre = await pg.evaluate(() => ({ titulo: document.title, h1: document.querySelector('main h1')?.textContent, foco: document.activeElement?.tagName, revela: document.documentElement.classList.contains('revela'), velhos: document.querySelectorAll('script[src="/js/site-home.js"]').length, canvas: document.querySelectorAll('.ambsite').length }));
  ok(await pg.locator('.faixa-topo .abas a[aria-current]').innerText() === 'Sobre', 'a aba Sobre fica marcada');
  ok(sobre.titulo.startsWith('Sobre o Grimório') && sobre.h1 === 'Sobre o Grimório' && sobre.foco === 'H1', 'o titulo da aba muda e o foco vai ao titulo da pagina', sobre);
  ok(!sobre.revela && sobre.velhos === 0 && sobre.canvas <= 1, 'o que era so do inicio sai junto, e o ambiente continua um so', sobre);
  await pg.locator('#listaApoiadores').waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
  await pg.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
  await pausa(300, pg);
  await Promise.all([pg.waitForURL('**/novidades'), pg.locator('.faixa-topo .abas a[href="/novidades"]').click()]);
  await espera(400, pg);
  ok(await pg.evaluate(() => scrollY === 0 && globalThis.__mesmo === true && document.querySelectorAll('details.novidade[open]').length === 1 && !document.querySelector('.nvfiltro').hidden), 'Novidades abre no topo, com a nota aberta e o filtro pronto');
  await Promise.all([pg.waitForURL('**/sobre'), pg.goBack()]);
  await espera(400, pg);
  const volta = await pg.evaluate(() => ({ y: scrollY, h1: document.querySelector('main h1')?.textContent, mesmo: globalThis.__mesmo === true }));
  ok(volta.mesmo && volta.h1 === 'Sobre o Grimório' && Math.abs(volta.y - 900) < 40, 'o Voltar do navegador traz o Sobre de volta, onde estava', volta);
  await Promise.all([pg.waitForURL('**/privacidade'), pg.locator('footer a[href="/privacidade"]').click()]);
  await grupos(pg);
  const topo = await pg.evaluate(() => ({
    nome: getComputedStyle(document.querySelector('.faixa-topo')).viewTransitionName,
    adere: [...document.styleSheets].some((f) => [...f.cssRules].some((x) => x.cssText.startsWith('@view-transition'))),
  }));
  ok(topo.nome === 'topo' && topo.adere, 'a privacidade tem o mesmo topo e entra na troca', topo);
  await pg.locator('#texto p').first().waitFor({ timeout: 4000 }).catch(() => {});
  ok(/Lei Geral de Proteção de Dados/.test(await pg.locator('#texto').innerText()) && await pg.locator('#outro').innerText() === 'Termos de uso', 'o texto sai do arquivo do repositorio e o link leva aos termos');
  ok((await pg.title()).startsWith('Política de privacidade do Grimório') && (await pg.locator('link[rel=canonical]').getAttribute('href')).endsWith('/privacidade'), 'a privacidade tem titulo e canonical proprios', await pg.title());
  await foto('62-privacidade-1366', pg);
}

async function cadastro(pg) {
  await pg.locator('#alt').click();
  ok(await pg.locator('#regras').isHidden(), 'criando a conta, as regras da senha so aparecem ao digitar');
  await pg.locator('#login').fill('nova.conta');
  await pg.locator('#nome').fill('Nova');
  await pg.locator('#senha').pressSequentially('abc');
  const cumpridas = () => pg.locator('#regras li.ok').evaluateAll((l) => l.map((x) => x.dataset.r).join(','));
  ok(await pg.locator('#regras').isVisible() && await cumpridas() === 'login', 'digitando, so o que ja foi cumprido fica verde', await cumpridas());
  await pg.locator('#b').click();
  ok(await pg.locator('#aviso').isVisible() && /8 caracteres/.test(await pg.locator('#aviso').innerText()), 'senha fraca mostra o que falta');
  await pg.locator('#senha').pressSequentially('defgh');
  ok(await cumpridas() === 'tam,login', 'cumprindo tudo, a lista fica toda verde', await cumpridas());
  await pg.locator('#login').fill('ABCdefgh');
  ok(await cumpridas() === 'tam', 'o login igual a senha apaga o item na hora', await cumpridas());
  await pg.locator('#login').fill('nova.conta');
  await pg.locator('#avisoX').click();
  ok(await pg.locator('#aviso').isHidden(), 'o aviso fecha no X');
  await pg.locator('#alt').click();
  await pg.locator('#senha').fill('');
}

async function login(pg) {
  titulo('site: entrar');
  const { g, mesmo } = await clicaNoSite(pg, pg.locator('.faixa-topo .entrar'), '**/login');
  ok(mesmo && g.includes('d20'), 'sem recarregar, a logo do topo vira o selo do login', { g, mesmo });
  const folhas = await pg.evaluate(() => ({ site: !!document.querySelector('link[href="/css/site.css"]'), estilo: document.head.querySelectorAll('style').length, foco: document.activeElement?.id }));
  ok(!folhas.site && folhas.estilo >= 1 && folhas.foco === 'login', 'o login traz o proprio estilo e o foco no campo', folhas);
  await espera(500, pg);
  await cadastro(pg);
  await pg.locator('#login').fill('duas');
  await pg.locator('#senha').fill('certa!1');
  await pg.locator('#b').click();
  await pg.locator('#campoCodigo').waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
  ok(await pg.evaluate(() => document.activeElement?.id) === 'codigo' && await pg.locator('#senha').inputValue() === 'certa!1', 'conta com duas etapas pede o codigo e guarda a senha');
  await pg.locator('#codigo').fill('000000');
  await pg.locator('#b').click();
  await pg.locator('#codigoErro:not(:empty)').waitFor({ timeout: 4000 }).catch(() => {});
  ok(/Código errado/.test(await pg.locator('#codigoErro').innerText()), 'codigo errado avisa no campo do codigo');
  await pg.locator('#login').fill('mestre');
  ok(await pg.locator('#campoCodigo').isHidden(), 'trocando o login, o campo do codigo some');
  await pg.locator('#senha').fill('errada');
  await pg.locator('#b').click();
  await pg.locator('#senhaErro:not(:empty)').waitFor({ timeout: 4000 }).catch(() => {});
  const msgs = await pg.evaluate(() => [...document.querySelectorAll('.erro, #aviso')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => e.textContent.trim()));
  ok(msgs.length === 1 && msgs[0] === 'Login ou senha inválidos.', 'senha errada mostra uma mensagem so, embaixo do campo', msgs);
  const campo = await pg.locator('#senha').evaluate((c) => ({ invalido: c.getAttribute('aria-invalid'), treme: c.classList.contains('treme'), anim: getComputedStyle(c).animationName, vazio: !c.value, foco: document.activeElement === c }));
  ok(campo.invalido === 'true' && campo.treme && campo.anim === 'treme' && campo.vazio && campo.foco, 'o campo da senha treme, fica vazio e com o foco', campo);
  await pausa(600, pg);
  await foto('63-login-senha-errada', pg);
  ok(!(await pg.locator('#senha').evaluate((c) => c.classList.contains('treme'))), 'o tremor acaba sozinho');
  await pg.locator('#senha').fill('certa!1');
  await Promise.all([pg.waitForURL((u) => u.pathname === '/'), pg.locator('#b').click()]);
  const g2 = await grupos(pg);
  ok(g2.includes('d20') && g2.includes('topo'), 'entrando, o d20 voa do login para a marca do app', g2);
  await pg.locator('[data-entrar]').first().waitFor({ timeout: 5000 }).catch(() => {});
  ok(await pg.evaluate(() => !document.documentElement.classList.contains('vt-doc')), 'a troca termina e solta o topo');
}

async function appESite(pg) {
  titulo('site: do app para o site e de volta');
  await Promise.all([pg.waitForURL('**/sobre'), pg.locator('.abas-site a[href="/sobre"]').click()]);
  const g = await grupos(pg);
  ok(g.includes('topo') && g.includes('d20'), 'do app para o Sobre, o topo e a logo ficam', g);
  ok(await pg.locator('.faixa-topo .engrenagem').isVisible(), 'com conta, o site mostra a engrenagem');
  await Promise.all([pg.waitForURL((u) => u.pathname === '/' && u.hash === '#/campanhas'), pg.locator('.faixa-topo .abas a', { hasText: 'Campanhas' }).click()]);
  const g2 = await grupos(pg);
  ok(g2.includes('topo'), 'e de volta para as campanhas, tambem', g2);
}

async function semMovimento() {
  titulo('site: movimento suave e desligado');
  const d = await contexto({ fx: '0' });
  await d.pg.goto(B + '/inicio');
  await espera(400, d.pg);
  const r = await d.pg.evaluate((sel) => ({
    fx: document.documentElement.dataset.fx,
    revela: document.documentElement.classList.contains('revela'),
    escondidos: [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && getComputedStyle(e).opacity !== '1').length,
  }), REVELA);
  ok(r.fx === 'off' && !r.revela && r.escondidos === 0, 'com o movimento desligado, tudo aparece sem rolar', r);
  await d.ctx.close();
  const s = await contexto({ fx: 'suave' });
  await s.pg.goto(B + '/inicio');
  await espera(400, s.pg);
  const v = await s.pg.evaluate(() => ({
    fx: document.documentElement.dataset.fx,
    sobe: getComputedStyle(document.documentElement).getPropertyValue('--sobe').trim(),
    d20: getComputedStyle(document.querySelector('.marca .sigil')).viewTransitionName,
  }));
  ok(v.fx === 'suave' && v.sobe === '0' && v.d20 === 'none', 'no suave, so esmaece: nada sobe e a logo nao voa', v);
  await s.ctx.close();
}

async function paginaDeNovidades(pg) {
  titulo('site: novidades');
  await pg.goto(B + '/novidades');
  await espera(400, pg);
  const lista = () => pg.locator('details.novidade').evaluateAll((ds) => ds.map((d) => ({
    aberto: d.open, nome: d.name, titulo: d.querySelector('.nvtitulo')?.textContent, data: d.querySelector('time')?.textContent, itens: d.querySelectorAll('li').length,
    topicos: [...d.querySelectorAll('.nvtopico')].map((t) => t.textContent), escondido: d.hidden,
    secoes: [...d.querySelectorAll('.texto h3')].map((h) => h.textContent.trim()), foco: [...d.querySelectorAll('.texto h3.nvfoco')].map((h) => h.textContent.trim()),
  })));
  const itens = await lista();
  ok(await pg.locator('.faixa-topo .abas a[aria-current]').innerText() === 'Novidades', 'a aba Novidades fica marcada');
  ok(itens.length >= 2 && itens[0].aberto && itens.filter((i) => i.aberto).length === 1, 'a mais recente vem aberta, e so ela', itens);
  const dia = (d) => (d ?? '').split('/').reverse().join('');
  ok(itens.every((i, n) => n === 0 || dia(itens[n - 1].data) >= dia(i.data)), 'as notas vem da mais nova para a mais antiga', itens.map((i) => i.data));
  ok(itens.every((i) => i.nome === 'novidades' && i.titulo && /^\d\d\/\d\d\/\d{4}$/.test(i.data) && i.itens > 0), 'cada uma tem titulo, data e a lista do que mudou', itens);
  ok(itens.every((i) => i.topicos.length === 3), 'cada uma traz tres topicos', itens.map((i) => i.topicos));
  const tipos = await pg.locator('details.novidade .texto li').evaluateAll((lis) => lis.map((li) => ({
    tipo: li.querySelector(':scope > .nvtipo, :scope > p:first-child > .nvtipo')?.textContent ?? '', cru: /\[(adicionado|alterado|removido)\]/.test(li.textContent),
  })));
  ok(tipos.length > 0 && tipos.every((t) => ['adicionado', 'alterado', 'removido'].includes(t.tipo) && !t.cru), 'cada item diz se foi adicionado, alterado ou removido', tipos);
  ok(itens.every((i) => i.topicos.every((t, n) => i.secoes[n] === t)), 'cada topico abre uma secao da nota, na mesma ordem', itens.map((i) => i.secoes));
  const filtro = pg.locator('#nvTopico');
  const opcoes = await filtro.locator('option').allTextContents();
  ok(await filtro.isVisible() && opcoes[0] === 'Todos os tópicos' && opcoes.length === new Set(itens.flatMap((i) => i.topicos)).size + 1, 'o filtro lista cada topico uma vez', opcoes);
  const daSegunda = itens[1].topicos.find((t) => !itens[0].topicos.includes(t));
  await filtro.selectOption(daSegunda);
  await espera(200, pg);
  const filtradas = await lista();
  ok(filtradas[0].escondido && !filtradas[1].escondido && filtradas[1].aberto, 'filtrar mostra so as do topico, com a primeira aberta', filtradas.map((i) => ({ e: i.escondido, a: i.aberto })));
  const sobram = itens.filter((i) => i.topicos.includes(daSegunda)).length;
  ok((await pg.locator('#nvConta').innerText()).startsWith(sobram + ' atualiza'), 'e diz quantas sobraram', { daSegunda, sobram });
  ok(filtradas[1].foco.length === 1 && filtradas[1].foco[0] === daSegunda, 'e destaca a secao do topico', filtradas[1].foco);
  await foto('67b-novidades-filtro', pg);
  await filtro.selectOption('');
  await espera(200, pg);
  ok((await lista()).every((i) => !i.escondido), 'Todos os topicos mostra tudo de novo');
  await pg.locator('details.novidade summary').first().click();
  await espera(200, pg);
  await foto('67-novidades', pg);
  await pg.locator('details.novidade summary').nth(1).click();
  await espera(200, pg);
  const abertos = (await lista()).map((i) => i.aberto);
  ok(abertos[1] && abertos.filter(Boolean).length === 1, 'abrir outra fecha a que estava aberta', abertos);
  const md = await pg.request.get(B + '/texts/updates/001-immersion.md');
  ok(md.status() === 404, 'o arquivo da atualizacao nao sai pelo endereco', md.status());
  await pg.goto(B + '/pages/500.html');
  await espera(400, pg);
  const erro = await pg.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, tenta: document.querySelector('a.btn')?.getAttribute('href'), volta: document.querySelector('a.volta')?.getAttribute('href') }));
  ok(/Falha/.test(erro.h1) && erro.tenta === '' && erro.volta === '/', 'a pagina de erro do servidor oferece tentar de novo e voltar', erro);
  await foto('67c-erro-500', pg);
}

async function avisoDeNovidades() {
  titulo('app: aviso de novidades');
  await zera();
  const c = await contexto({ novidades: true });
  const { pg } = c;
  await pg.goto(B + '/#/campanhas');
  await espera(500, pg);
  await pausa(2000, pg);
  ok(!(await pg.locator('.novaviso').isVisible()), 'conta nova nao recebe o aviso');
  await pg.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('grim_tour_novidades-')) localStorage.removeItem(k); });
  await zera();
  await pg.evaluate(() => fetch('/api/perfil', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tourVisto: 'guia-inicio-m' }) }));
  await pg.reload();
  const aviso = pg.locator('.novaviso');
  await aviso.waitFor({ timeout: 6000 }).catch(() => {});
  ok(await aviso.isVisible(), 'quem ja usava ve o aviso de novidades');
  const caixa = await aviso.boundingBox();
  const topo = await pg.locator('header').first().boundingBox();
  ok(caixa && caixa.x + caixa.width > 1366 - 48 && caixa.y >= topo.y + topo.height - 1 && caixa.y < 200, 'no canto de cima, a direita, abaixo do topo', { caixa, topo });
  await pausa(600, pg);
  await foto('68-aviso-novidades', pg);
  await Promise.all([pg.waitForURL('**/novidades'), aviso.locator('a[href="/novidades"]').click()]);
  ok(await pg.locator('details.novidade[open]').count() === 1, 'clicar leva as novidades');
  await pg.goto(B + '/#/campanhas');
  await espera(500, pg);
  await pausa(2000, pg);
  ok(!(await pg.locator('.novaviso').isVisible()), 'na volta, o aviso nao aparece de novo');
  await c.ctx.close();
  await zera();
}

async function larguras() {
  titulo('site: celular e tela larga');
  const c = await contexto({ largura: 390, altura: 844 });
  for (const p of ['/inicio', '/sobre', '/novidades', '/privacidade', '/login']) {
    await c.pg.goto(B + p); // NOSONAR
    await espera(500, c.pg); // NOSONAR
    const lado = await c.pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); // NOSONAR
    ok(lado <= 0, p + ' cabe em 390px', lado);
  }
  await c.pg.goto(B + '/inicio');
  await pausa(1000, c.pg);
  await foto('64-inicio-390', c.pg);
  await c.pg.mouse.wheel(0, 900);
  await pausa(900, c.pg);
  await foto('65-inicio-390-grade', c.pg);
  await c.ctx.close();
  const l = await contexto({ largura: 1920, altura: 1080 });
  await l.pg.goto(B + '/inicio');
  await pausa(1000, l.pg);
  await foto('66-inicio-1920', l.pg);
  await l.ctx.close();

  const m = await contexto();
  await m.ctx.addInitScript(() => { globalThis.__cls = 0; new PerformanceObserver((e) => { for (const x of e.getEntries()) if (!x.hadRecentInput) globalThis.__cls += x.value; }).observe({ type: 'layout-shift', buffered: true }); });
  const cls = {};
  for (const p of ['/inicio', '/sobre', '/novidades', '/privacidade', '/login']) {
    await m.pg.goto(B + p); // NOSONAR
    await pausa(2500, m.pg); // NOSONAR
    cls[p] = +(await m.pg.evaluate(() => globalThis.__cls)).toFixed(3); // NOSONAR
  }
  ok(Object.values(cls).every((v) => v < 0.1), 'as paginas do site abrem sem pular (CLS abaixo de 0,1)', cls);
  await m.ctx.close();
}

async function cursores() {
  titulo('site: o cursor do tema e igual nas paginas e no app');
  const c = await contexto({ fx: 'epico' });
  await c.ctx.addInitScript(() => localStorage.setItem('grim_tema', 'dossie'));
  const le = () => c.pg.evaluate(() => ({ liga: 'cursor' in document.documentElement.dataset, corpo: getComputedStyle(document.body).cursor, aba: getComputedStyle(document.querySelector('nav a, .abas a, button') ?? document.body).cursor }));
  const vistos = {};
  for (const [nome, url] of [['app', '/#/campanhas'], ['inicio', '/inicio'], ['sobre', '/sobre'], ['privacidade', '/privacidade']]) {
    await c.pg.goto(B + url); // NOSONAR
    await c.pg.waitForFunction(() => 'cursor' in document.documentElement.dataset, null, { timeout: 5000 }).catch(() => {}); // NOSONAR
    vistos[nome] = await le(); // NOSONAR
  }
  ok(Object.values(vistos).every((v) => v.liga && v.corpo.startsWith('url(')), 'o cursor do tema aparece nas campanhas, no inicio, no sobre e na privacidade', vistos);
  ok(new Set(Object.values(vistos).map((v) => v.corpo)).size === 1, 'e e o mesmo cursor em todas', vistos);
  const naTroca = await c.pg.evaluate(async () => {
    const r = document.documentElement;
    const antes = getComputedStyle(r).cursor;
    let durante = '';
    const vt = document.startViewTransition(() => new Promise((ok) => setTimeout(() => { durante = getComputedStyle(r).cursor; ok(); }, 200)));
    await vt.finished.catch(() => {});
    return { antes, durante, ponteiro: r.style.getPropertyValue('--cursor-ponteiro') };
  });
  ok(naTroca.antes.startsWith('url(') && naTroca.durante.startsWith('url(') && naTroca.durante !== naTroca.antes, 'o cursor mora na raiz da pagina e, durante a transicao, vira a mao do tema', naTroca);
  await c.pg.route('**/app/ambiente.js', (r) => r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: '' }));
  await c.pg.goto(B + '/inicio', { waitUntil: 'commit' });
  await c.pg.waitForFunction(() => document.body, null, { timeout: 5000 });
  const cedo = await le();
  ok(cedo.liga && cedo.corpo === vistos.sobre.corpo, 'trocando de pagina, o cursor ja vem no primeiro quadro, sem esperar o tema carregar', cedo);
  await c.pg.unroute('**/app/ambiente.js');
  await c.pg.goto(B + '/sobre');
  await c.pg.waitForFunction(() => 'cursor' in document.documentElement.dataset, null, { timeout: 5000 }).catch(() => {});
  await c.pg.evaluate(() => { globalThis.__mesmo = true; });
  for (const [aba, onde] of [['/novidades', '.faixa-topo .abas'], ['/privacidade', 'footer'], ['/sobre', '.faixa-topo .abas']]) {
    await Promise.all([c.pg.waitForURL('**' + aba), c.pg.locator(onde + ' a[href="' + aba + '"]').click()]); // NOSONAR
    await c.pg.waitForFunction(() => !document.documentElement.matches(':active-view-transition'), null, { timeout: 5000 }).catch(() => {}); // NOSONAR
    const v = await c.pg.evaluate(() => ({ mesmo: globalThis.__mesmo === true, corpo: getComputedStyle(document.body).cursor })); // NOSONAR
    ok(v.mesmo && v.corpo === vistos.sobre.corpo, 'trocando para ' + aba + ', a pagina nao recarrega e o cursor fica', v);
  }
  await c.ctx.addInitScript(() => localStorage.setItem('grim_imersao', JSON.stringify({ cursor: false })));
  await c.pg.goto(B + '/sobre');
  await espera(800, c.pg);
  ok(!(await le()).liga, 'desligar o cursor do tema vale tambem nas paginas do site');
  await c.ctx.close();
}

export default async function areaSite() {
  const c = await contexto();
  await inicio(c.pg);
  await trocaDePagina(c.pg);
  await login(c.pg);
  await appESite(c.pg);
  await paginaDeNovidades(c.pg);
  await c.ctx.close();
  await avisoDeNovidades();
  await semMovimento();
  await larguras();
  await cursores();
}
