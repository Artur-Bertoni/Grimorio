import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { B, ok, titulo, espera, pausa, foto, novoContexto, zera } from '../harness.mjs';

const PASTA_GUIAS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'web', 'site', 'texts', 'pt', 'guides');
const GUIAS = readdirSync(PASTA_GUIAS)
  .filter((a) => /^[a-z0-9-]+\.md$/.test(a) && !/^rascunho:\s*["']?true/m.test(readFileSync(join(PASTA_GUIAS, a), 'utf8')))
  .map((a) => a.slice(0, -3))
  .sort((a, b) => a.localeCompare(b));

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
  await pg.goto(B + '/pt/');
  await espera(400, pg);
  const html = await pg.evaluate(() => ({ revela: document.documentElement.classList.contains('revela'), fx: document.documentElement.dataset.fx }));
  ok(html.revela && html.fx === 'on', 'a pagina inicial liga a revelacao', html);
  ok(await pg.locator('.heroi h1').evaluate((h) => getComputedStyle(h).animationName) === 'monta', 'o topo da pagina se monta ao abrir');
  ok(await pg.locator('header.top .abas-site a[aria-current]').innerText() === 'Início' && await pg.locator('header.top .entrar').isVisible(), 'o topo mostra a aba Inicio e o Entrar');
  ok(await pg.locator('#btnAmigos').count() === 0, 'sem conta, o site nao mostra o botao de amigos');
  ok(await pg.locator('.brand .sigil polygon').first().evaluate((p) => { const s = document.createElement('i'); s.style.color = 'var(--blood)'; document.body.append(s); const cor = getComputedStyle(s).color; s.remove(); return getComputedStyle(p).fill === cor; }), 'a logo do topo veste as cores do tema');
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
  const { g, mesmo } = await clicaNoSite(pg, pg.locator('header.top .abas-site a[href="/pt/sobre"]'), '**/pt/sobre');
  ok(mesmo, 'Inicio > Sobre troca a pagina sem recarregar');
  ok(g.includes('topo') && g.includes('root'), 'e troca so o conteudo, com o topo parado', g);
  ok(g.includes('d20'), 'a logo fica no lugar', g);
  const sobre = await pg.evaluate(() => ({ titulo: document.title, h1: document.querySelector('main h1')?.textContent, foco: document.activeElement?.tagName, revela: document.documentElement.classList.contains('revela'), velhos: document.querySelectorAll('script[src="/js/site-home.js"]').length, canvas: document.querySelectorAll('.ambsite').length }));
  ok(await pg.locator('header.top .abas-site a[aria-current]').innerText() === 'Sobre', 'a aba Sobre fica marcada');
  ok(sobre.titulo.startsWith('Sobre o Grimório') && sobre.h1 === 'Sobre o Grimório' && sobre.foco === 'H1', 'o titulo da aba muda e o foco vai ao titulo da pagina', sobre);
  ok(!sobre.revela && sobre.velhos === 0 && sobre.canvas <= 1, 'o que era so do inicio sai junto, e o ambiente continua um so', sobre);
  await pg.locator('#listaApoiadores').waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
  await pg.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
  await pausa(300, pg);
  await Promise.all([pg.waitForURL('**/pt/novidades'), pg.locator('header.top .abas-site a[href="/pt/novidades"]').click()]);
  await espera(400, pg);
  ok(await pg.evaluate(() => scrollY === 0 && globalThis.__mesmo === true && document.querySelectorAll('details.novidade[open]').length === 1 && !document.querySelector('.nvfiltro').hidden), 'Novidades abre no topo, com a nota aberta e o filtro pronto');
  await Promise.all([pg.waitForURL('**/pt/sobre'), pg.goBack()]);
  await espera(400, pg);
  const volta = await pg.evaluate(() => ({ y: scrollY, h1: document.querySelector('main h1')?.textContent, mesmo: globalThis.__mesmo === true }));
  ok(volta.mesmo && volta.h1 === 'Sobre o Grimório' && Math.abs(volta.y - 900) < 40, 'o Voltar do navegador traz o Sobre de volta, onde estava', volta);
  await Promise.all([pg.waitForURL('**/pt/privacidade'), pg.locator('footer a[href="/pt/privacidade"]').click()]);
  await grupos(pg);
  const topo = await pg.evaluate(() => ({
    nome: getComputedStyle(document.querySelector('header.top')).viewTransitionName,
    adere: [...document.styleSheets].some((f) => [...f.cssRules].some((x) => x.cssText.startsWith('@view-transition'))),
  }));
  ok(topo.nome === 'topo' && topo.adere, 'a privacidade tem o mesmo topo e entra na troca', topo);
  await pg.locator('#texto p').first().waitFor({ timeout: 4000 }).catch(() => {});
  ok(/Lei Geral de Proteção de Dados/.test(await pg.locator('#texto').innerText()) && await pg.locator('#outro').innerText() === 'Termos de uso', 'o texto sai do arquivo do repositorio e o link leva aos termos');
  ok((await pg.title()).startsWith('Política de privacidade do Grimório') && (await pg.locator('link[rel=canonical]').getAttribute('href')).endsWith('/pt/privacidade'), 'a privacidade tem titulo e canonical proprios', await pg.title());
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
  const { g, mesmo } = await clicaNoSite(pg, pg.locator('header.top .entrar'), '**/pt/login');
  ok(mesmo && g.includes('d20'), 'sem recarregar, a logo do topo vira o selo do login', { g, mesmo });
  const folhas = await pg.evaluate(() => ({ site: !!document.querySelector('link[href="/css/site.css"]'), estilo: document.head.querySelectorAll('style').length, foco: document.activeElement?.id }));
  ok(!folhas.site && folhas.estilo >= 1 && folhas.foco === 'login', 'o login traz o proprio estilo e o foco no campo', folhas);
  await espera(500, pg);
  await cadastro(pg);
  await pg.locator('#login').fill('duas');
  await pg.locator('#senha').fill('certa!1');
  await pg.locator('#b').click();
  await pg.locator('#fCod').waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
  ok(await pg.evaluate(() => document.activeElement?.id) === 'codigo' && await pg.locator('#f').isHidden(), 'conta com duas etapas passa a uma tela so do codigo');
  await pg.locator('#codigo').fill('000000');
  await pg.locator('#codB').click();
  await pg.locator('#codigoErro:not(:empty)').waitFor({ timeout: 4000 }).catch(() => {});
  ok(/Código errado/.test(await pg.locator('#codigoErro').innerText()), 'codigo errado avisa no campo do codigo');
  await pg.locator('#codVolta').click();
  ok(await pg.locator('#f').isVisible() && await pg.locator('#fCod').isHidden(), 'voltar para entrar sai da tela do codigo');
  await pg.locator('#login').fill('mestre');
  await pg.locator('#senha').fill('errada');
  await pg.locator('#senha').evaluate((c) => c.addEventListener('animationstart', (e) => { globalThis.__tremeu = e.animationName; }, { once: true }));
  await pg.locator('#b').click();
  await pg.locator('#senhaErro:not(:empty)').waitFor({ timeout: 4000 }).catch(() => {});
  const msgs = await pg.evaluate(() => [...document.querySelectorAll('.erro, #aviso')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => e.textContent.trim()));
  ok(msgs.length === 1 && msgs[0] === 'Login ou senha inválidos.', 'senha errada mostra uma mensagem so, embaixo do campo', msgs);
  await pg.waitForFunction(() => globalThis.__tremeu, null, { timeout: 4000 }).catch(() => {});
  const campo = await pg.locator('#senha').evaluate((c) => ({ invalido: c.getAttribute('aria-invalid'), anim: globalThis.__tremeu, vazio: !c.value, foco: document.activeElement === c }));
  ok(campo.invalido === 'true' && campo.anim === 'treme' && campo.vazio && campo.foco, 'o campo da senha treme, fica vazio e com o foco', campo);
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
  await Promise.all([pg.waitForURL('**/pt/sobre'), pg.locator('.abas-site a[href="/pt/sobre"]').click()]);
  const g = await grupos(pg);
  ok(g.includes('topo') && g.includes('d20'), 'do app para o Sobre, o topo e a logo ficam', g);
  ok(await pg.locator('header.top #btnAjustes').isVisible(), 'com conta, o site mostra a engrenagem');
  await Promise.all([pg.waitForURL((u) => u.pathname === '/' && u.hash === '#/campanhas'), pg.locator('header.top .abas-site a', { hasText: 'Campanhas' }).click()]);
  const g2 = await grupos(pg);
  ok(g2.includes('topo'), 'e de volta para as campanhas, tambem', g2);
}

async function amigosNoSite(pg) {
  titulo('site: amigos nas paginas publicas');
  await zera();
  await pg.goto(B + '/pt/sobre');
  await espera(400, pg);
  const btn = pg.locator('header.top #btnAmigos');
  ok(await btn.isVisible(), 'com conta, o site mostra o botao de amigos');
  const badge = btn.locator('.ibadge');
  await badge.waitFor({ timeout: 4000 }).catch(() => {});
  await pg.waitForFunction(() => document.querySelector('header.top #btnAmigos .ibadge')?.textContent === '3', null, { timeout: 4000 }).catch(() => {});
  ok(await badge.innerText() === '3', 'o botao mostra o numero de novidades', await badge.innerText().catch(() => ''));
  ok(/3 novidades/.test(await btn.getAttribute('aria-label')), 'e o nome do botao diz quantas');
  await btn.click();
  const lado = pg.locator('.sheet.lateral');
  ok(await lado.waitFor({ timeout: 8000 }).then(() => true, () => false), 'clicar abre a barra de amigos ali mesmo');
  ok(new URL(pg.url()).pathname === '/pt/sobre', 'sem sair da pagina');
  const temEu = await lado.locator('#sclEu').waitFor({ timeout: 6000 }).then(() => true, () => false);
  const temAmiga = await lado.locator('[data-amigo="2"]').waitFor({ timeout: 4000 }).then(() => true, () => false);
  ok(temEu && temAmiga, 'a barra traz o proprio perfil e os amigos', { temEu, temAmiga });
  ok(await pg.locator('main').evaluate((m) => m.closest('[inert]') !== null), 'a pagina atras fica inerte');
  const caixa = await lado.evaluate((s) => { const r = s.getBoundingClientRect(); return { dir: Math.round(s.closest('.ov').getBoundingClientRect().right - r.right), rolagem: Math.round(innerWidth - s.closest('.ov').getBoundingClientRect().right), alto: Math.round(r.height), vh: innerHeight, fundo: getComputedStyle(s).backgroundColor, pos: getComputedStyle(s.closest('.ov')).position }; });
  ok(caixa.pos === 'fixed' && caixa.dir <= 1 && caixa.rolagem <= 17 && caixa.alto >= caixa.vh - 2 && caixa.fundo !== 'rgba(0, 0, 0, 0)', 'a barra entra pela direita, com o desenho do app', caixa);
  await foto('64-amigos-no-site', pg);
  await lado.locator('[data-amigo="2"]').click();
  ok(await lado.locator('.sclmsg').first().waitFor({ timeout: 4000 }).then(() => true, () => false), 'a conversa abre ali');
  await lado.locator('#sclTexto').fill('Respondendo pelo site');
  await pg.keyboard.press('Enter');
  ok(await lado.locator('.sclmsg.minha').first().waitFor({ timeout: 4000 }).then(() => true, () => false), 'e a mensagem sai');
  await lado.locator('#sclVolta').click();
  await pg.keyboard.press('Escape');
  await lado.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {});
  ok(!(await lado.isVisible().catch(() => false)), 'Esc fecha a barra');
  ok(await pg.evaluate(() => document.activeElement?.id) === 'btnAmigos', 'o foco volta ao botao');
  ok(await pg.locator('main').evaluate((m) => m.closest('[inert]') === null), 'e a pagina volta a responder');
  await pg.waitForFunction(() => { const b = document.querySelector('header.top #btnAmigos .ibadge'); return !b || b.hidden || b.textContent === '2'; }, null, { timeout: 5000 }).catch(() => {});
  ok(await badge.innerText() === '2', 'a conversa lida sai da conta', await badge.innerText().catch(() => ''));
  await pg.evaluate(() => { globalThis.__mesmo = true; });
  await Promise.all([pg.waitForURL('**/pt/novidades'), pg.locator('header.top .abas-site a[href="/pt/novidades"]').click()]);
  await grupos(pg);
  ok(await pg.evaluate(() => globalThis.__mesmo === true && document.querySelectorAll('#sclSite').length === 1), 'trocando de pagina, a barra continua pronta, uma so');
  await pg.locator('header.top #btnAmigos').click();
  ok(await lado.waitFor({ timeout: 4000 }).then(() => true, () => false), 'e abre de novo na pagina nova');
  await lado.locator('#sclEu').click();
  const perfil = pg.locator('.perfiljan');
  ok(await perfil.waitFor({ timeout: 4000 }).then(() => true, () => false), 'o proprio perfil abre por cima');
  const foi = await Promise.all([pg.waitForURL((u) => u.pathname === '/' && u.hash === '#/configuracoes/conta', { timeout: 8000 }), pg.locator('#pfEditar').click()]).then(() => true, () => false);
  ok(foi, 'o lapis do perfil leva as Configuracoes do app', pg.url());
}

async function semMovimento() {
  titulo('site: movimento suave e desligado');
  const d = await contexto({ fx: '0' });
  await d.pg.goto(B + '/pt/');
  await espera(400, d.pg);
  const r = await d.pg.evaluate((sel) => ({
    fx: document.documentElement.dataset.fx,
    revela: document.documentElement.classList.contains('revela'),
    escondidos: [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && getComputedStyle(e).opacity !== '1').length,
  }), REVELA);
  ok(r.fx === 'off' && !r.revela && r.escondidos === 0, 'com o movimento desligado, tudo aparece sem rolar', r);
  await d.ctx.close();
  const s = await contexto({ fx: 'suave' });
  await s.pg.goto(B + '/pt/');
  await espera(400, s.pg);
  const v = await s.pg.evaluate(() => ({
    fx: document.documentElement.dataset.fx,
    sobe: getComputedStyle(document.documentElement).getPropertyValue('--sobe').trim(),
    d20: getComputedStyle(document.querySelector('.brand .sigil')).viewTransitionName,
  }));
  ok(v.fx === 'suave' && v.sobe === '0' && v.d20 === 'none', 'no suave, so esmaece: nada sobe e a logo nao voa', v);
  await s.ctx.close();
}

async function paginaDeNovidades(pg) {
  titulo('site: novidades');
  await pg.goto(B + '/pt/novidades');
  await espera(400, pg);
  const lista = () => pg.locator('details.novidade').evaluateAll((ds) => ds.map((d) => ({
    aberto: d.open, nome: d.name, titulo: d.querySelector('.nvtitulo')?.textContent, data: d.querySelector('time')?.textContent, itens: d.querySelectorAll('li').length,
    topicos: [...d.querySelectorAll('.nvtopico')].map((t) => t.textContent), escondido: d.hidden,
    secoes: [...d.querySelectorAll('.texto h3')].map((h) => h.textContent.trim()), foco: [...d.querySelectorAll('.texto h3.nvfoco')].map((h) => h.textContent.trim()),
  })));
  const itens = await lista();
  ok(await pg.locator('header.top .abas-site a[aria-current]').innerText() === 'Novidades', 'a aba Novidades fica marcada');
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
  const md = await pg.request.get(B + '/texts/pt/updates/001-17122026.md');
  ok(md.status() === 404, 'o arquivo da atualizacao nao sai pelo endereco', md.status());
  await pg.goto(B + '/pages/pt/500.html');
  await espera(400, pg);
  const erro = await pg.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, tenta: document.querySelector('a.btn')?.getAttribute('href'), volta: document.querySelector('a.volta')?.getAttribute('href') }));
  ok(/Falha/.test(erro.h1) && erro.tenta === '' && erro.volta === '/pt/', 'a pagina de erro do servidor oferece tentar de novo e voltar', erro);
  await foto('67c-erro-500', pg);
}

async function guiasDoSite(pg) {
  titulo('site: guias');
  await pg.goto(B + '/pt/sobre');
  await espera(400, pg);
  const { mesmo } = await clicaNoSite(pg, pg.locator('header.top .abas-site a[href="/pt/guias/"]'), '**/pt/guias/');
  ok(mesmo, 'a aba Guias troca no lugar, sem recarregar');
  await espera(400, pg);
  const lista = await pg.locator('main ul.guias > li a').evaluateAll((as) => as.map((a) => ({ nome: a.getAttribute('href').replace('/pt/guias/', ''), h3: a.querySelector('h3')?.textContent, p: a.querySelector('p')?.textContent })));
  ok(lista.length === GUIAS.length && lista.every((g, i) => g.nome === GUIAS[i] && g.h3 && g.p), '/pt/guias/ lista os guias da pasta, em ordem alfabetica', lista.map((g) => g.nome));
  ok(!lista.some((g) => g.nome === 'rascunho-de-teste'), 'o rascunho fica fora da lista');
  ok(await pg.locator('header.top .abas-site a[aria-current]').innerText() === 'Guias', 'a aba Guias fica marcada');
  await foto('69-guias', pg);
  const alvo = GUIAS[1] ?? GUIAS[0];
  const troca = await clicaNoSite(pg, pg.locator('main ul.guias a[href="/pt/guias/' + alvo + '"]'), '**/pt/guias/' + alvo);
  ok(troca.mesmo, 'abrir um guia troca no lugar');
  await espera(400, pg);
  const g = await pg.evaluate(() => {
    let ld = null;
    try { ld = JSON.parse(document.querySelector('script[type="application/ld+json"]')?.textContent ?? ''); } catch { /* ignorado */ }
    return {
      h1: document.querySelector('h1')?.textContent, titulo: document.title, canonical: document.querySelector('link[rel=canonical]')?.href,
      ld, data: document.querySelector('.data time')?.textContent, secoes: document.querySelectorAll('.texto h2').length,
      outros: [...document.querySelectorAll('.relacionados ul.guias a')].map((a) => a.getAttribute('href')),
    };
  });
  ok(g.h1 && g.titulo.startsWith(g.h1) && g.canonical === B + '/pt/guias/' + alvo, 'o guia abre com o titulo e o canonical do endereco', g);
  ok(g.ld?.['@graph']?.[0]?.headline === g.h1 && g.ld['@graph'][1]?.itemListElement?.length === 3, 'o JSON-LD do guia e valido', g.ld);
  ok(/^\d\d\/\d\d\/\d{4}$/.test(g.data ?? '') && g.secoes > 0, 'mostra a data e as secoes do texto', g);
  ok(g.outros.length === Math.min(3, GUIAS.length - 1) && !g.outros.includes('/pt/guias/' + alvo), 'Outros guias traz ate tres, sem o aberto', g.outros);
  await foto('70-guia', pg);
  for (const nome of ['nao-existe', 'rascunho-de-teste']) {
    const r = await pg.request.get(B + '/pt/guias/' + nome, { headers: { Accept: 'text/html' } }); // NOSONAR
    ok(r.status() === 404, '/pt/guias/' + nome + ' da 404', r.status());
  }
  const md = await pg.request.get(B + '/texts/pt/guides/' + alvo + '.md');
  ok(md.status() === 404, 'o arquivo do guia nao sai pelo endereco', md.status());
  const mapa = await (await pg.request.get(B + '/sitemap.xml')).text();
  ok(GUIAS.every((n) => mapa.includes('/pt/guias/' + n + '</loc>')) && !mapa.includes('rascunho-de-teste'), 'o sitemap leva os guias, sem o rascunho');
  await pg.goto(B + '/pt/');
  await espera(400, pg);
  const naHome = await pg.locator('#parteGuias ul.guias > li a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  ok(naHome.length === Math.min(3, GUIAS.length) && naHome.every((h, i) => h === '/pt/guias/' + GUIAS[i]), 'a pagina inicial mostra os tres primeiros guias', naHome);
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
  await Promise.all([pg.waitForURL('**/pt/novidades'), aviso.locator('a[href="/pt/novidades"]').click()]);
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
  for (const p of ['/pt/', '/pt/sobre', '/pt/novidades', '/pt/privacidade', '/pt/login', '/pt/guias/', '/pt/guias/' + GUIAS[0]]) {
    await c.pg.goto(B + p); // NOSONAR
    await espera(500, c.pg); // NOSONAR
    const lado = await c.pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); // NOSONAR
    ok(lado <= 0, p + ' cabe em 390px', lado);
  }
  await c.pg.goto(B + '/pt/');
  await pausa(1000, c.pg);
  await foto('64-inicio-390', c.pg);
  await c.pg.mouse.wheel(0, 900);
  await pausa(900, c.pg);
  await foto('65-inicio-390-grade', c.pg);
  await c.ctx.close();
  const l = await contexto({ largura: 1920, altura: 1080 });
  await l.pg.goto(B + '/pt/');
  await pausa(1000, l.pg);
  await foto('66-inicio-1920', l.pg);
  await l.ctx.close();

  const m = await contexto();
  await m.ctx.addInitScript(() => { globalThis.__cls = 0; new PerformanceObserver((e) => { for (const x of e.getEntries()) if (!x.hadRecentInput) globalThis.__cls += x.value; }).observe({ type: 'layout-shift', buffered: true }); });
  const cls = {};
  for (const p of ['/pt/', '/pt/sobre', '/pt/novidades', '/pt/privacidade', '/pt/login']) {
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
  for (const [nome, url] of [['app', '/#/campanhas'], ['inicio', '/pt/'], ['sobre', '/pt/sobre'], ['privacidade', '/pt/privacidade']]) {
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
  await c.pg.goto(B + '/pt/', { waitUntil: 'commit' });
  await c.pg.waitForFunction(() => document.body, null, { timeout: 5000 });
  const cedo = await le();
  ok(cedo.liga && cedo.corpo === vistos.sobre.corpo, 'trocando de pagina, o cursor ja vem no primeiro quadro, sem esperar o tema carregar', cedo);
  await c.pg.unroute('**/app/ambiente.js');
  await c.pg.goto(B + '/pt/sobre');
  await c.pg.waitForFunction(() => 'cursor' in document.documentElement.dataset, null, { timeout: 5000 }).catch(() => {});
  await c.pg.evaluate(() => { globalThis.__mesmo = true; });
  for (const [aba, onde] of [['/pt/novidades', 'header.top .abas-site'], ['/pt/privacidade', 'footer'], ['/pt/sobre', 'header.top .abas-site']]) {
    await Promise.all([c.pg.waitForURL('**' + aba), c.pg.locator(onde + ' a[href="' + aba + '"]').click()]); // NOSONAR
    await c.pg.waitForFunction(() => !document.documentElement.matches(':active-view-transition'), null, { timeout: 5000 }).catch(() => {}); // NOSONAR
    const v = await c.pg.evaluate(() => ({ mesmo: globalThis.__mesmo === true, corpo: getComputedStyle(document.body).cursor })); // NOSONAR
    ok(v.mesmo && v.corpo === vistos.sobre.corpo, 'trocando para ' + aba + ', a pagina nao recarrega e o cursor fica', v);
  }
  await c.ctx.addInitScript(() => localStorage.setItem('grim_imersao', JSON.stringify({ cursor: false })));
  await c.pg.goto(B + '/pt/sobre');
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
  await amigosNoSite(c.pg);
  await paginaDeNovidades(c.pg);
  await guiasDoSite(c.pg);
  await c.ctx.close();
  await avisoDeNovidades();
  await semMovimento();
  await larguras();
  await cursores();
}
