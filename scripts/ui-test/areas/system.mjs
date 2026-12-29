import { B, ok, titulo, espera, foto, pg, ctx, vaiPara, zera } from '../harness.mjs';

const secao = async (id) => {
  await pg.locator('#view [data-aj="' + id + '"]').click();
  await espera(800);
};
const ultimoAviso = () => pg.locator('.toast').last().innerText().catch(() => '');
const ultConfig = async () => (await ctx.request.get(B + '/__ultconfig')).json();
const confirma = async () => {
  await pg.locator('.ov [data-sim]').last().click();
  await espera(600);
};

async function menuDoSistema() {
  titulo('administracao: menu e enderecos');
  await pg.waitForTimeout(2500);
  await zera();
  await vaiPara('#/c/1/campanha');
  await espera(800);
  const larga = pg.viewportSize();
  await pg.setViewportSize({ width: 390, height: 844 });
  await espera(300);
  await pg.locator('#btnMais').click();
  await pg.locator('[role=menu] [role=menuitem]', { hasText: 'Administração' }).first().click({ timeout: 4000 }).catch(() => {});
  await espera(900);
  ok(/#\/c\/1\/configuracoes\/visao-geral$/.test(await pg.evaluate(() => location.hash)) && (await pg.locator('#sisGeral, #sisArm').count()) >= 1, 'no celular, Mais acoes leva quem administra a Administracao, sem sair da campanha', await pg.evaluate(() => location.hash));
  await pg.setViewportSize(larga);
  await espera(300);
  await vaiPara('#/configuracoes');
  await espera(800);
  ok(await pg.locator('#ajg-sistema').getAttribute('aria-expanded') === 'false' && await pg.locator('#view [data-aj="uso"]').isHidden() && await pg.locator('#view [data-aj="aparencia"]').isVisible(),
    'fora da campanha a administracao vem recolhida, abaixo das configuracoes da pessoa');
  ok((await pg.locator('#ajOutro, #ajAdmin').count()) === 0, 'sem links de ida e volta entre as configuracoes');
  await pg.locator('#ajg-sistema').click();
  await pg.locator('#view [data-aj="contas"]').click();
  await pg.locator('#sisUs').waitFor({ timeout: 5000 }).catch(() => {});
  ok(/#\/administracao\/contas$/.test(await pg.evaluate(() => location.hash)) && /^configura/i.test(await pg.locator('#view h1').innerText()), 'a secao da administracao abre na mesma tela de Configuracoes');
  await pg.evaluate(() => sessionStorage.removeItem('grim_aj_grupos'));
  await vaiPara('#/c/1/configuracoes/uso');
  await pg.reload();
  await espera(1500);
  ok(/^configura/i.test(await pg.locator('#view h1').innerText()) && (await pg.locator('#view [data-aj="uso"][aria-current]').count()) === 1, 'o endereco antigo do Sistema abre a secao da Administracao');
  const grupos = await pg.locator('#view .ajmenu .ajgt').evaluateAll((l) => l.map((b) => b.dataset.ajg + ':' + b.getAttribute('aria-expanded')));
  ok(grupos.join(',') === 'voce:false,campanha:true,sistema:true', 'os tres grupos, com o da campanha e o da secao abertos', grupos);
  ok(await pg.locator('#view [data-aj="visao-geral"]').isVisible(), 'as secoes da administracao aparecem no menu');
  ok((await pg.locator('#view [data-aj="textos"], #view [data-aj="apoiadores"]').count()) === 0, 'textos legais e apoiadores nao se editam pela tela');
}

async function visaoGeral() {
  titulo('sistema: visao geral');
  await secao('visao-geral');
  await pg.locator('#sisArm').waitFor({ timeout: 5000 }).catch(() => {});
  await foto('70-sistema-visao-geral');
  const arm = await pg.locator('#sisArm').innerText();
  ok(/economizaram 305,2 MB/i.test(arm) && /Campanha de teste/.test(arm), 'mostra o armazenamento e o uso por campanha', arm);
  const geral = await pg.locator('#sisGeral').innerText();
  ok(/715,3 MB de cópias antigas/i.test(arm) && /bucket midia-teste/.test(geral) && /2 arquivos ainda a caminho do bucket/i.test(await pg.locator('.sis-avisos').innerText()),
    'mostra onde estao os arquivos, o que falta copiar e o que o volume pode liberar');
  ok(/H2/.test(geral) && /1 dia/.test(geral) && /dafd293/.test(geral) && /grimorio\.exemplo\.com/.test(geral) && /grimorio\.railway\.internal/.test(geral),
    'mostra os servicos: banco, tempo no ar, versao, endereco publico e rede privada', geral);
  ok((await pg.locator('.sis-kpi').count()) === 5 && /1 sem mestre/i.test(await pg.locator('.sis-kpis').innerText()) && /conectadas agora/i.test(geral),
    'os numeros do topo, com as campanhas sem mestre e quem esta conectado');
  ok((await pg.locator('.sis-svc').count()) === 5, 'um cartao por servico');
  ok(/sem chave da ia/i.test(await pg.locator('.sis-avisos').innerText()) && (await pg.locator('[data-sisir="integracoes"]').count()) >= 1,
    'o que pede atencao aponta para a secao que resolve');
  ok(await pg.locator('#sisLibera').isEnabled() && await pg.locator('#sisMigra').isEnabled(), 'com copias antigas e arquivos a caminho, os dois botoes ficam ativos');
  const svcs = await pg.locator('.sis-svcs').innerText();
  ok((svcs.match(/em uso/g) || []).length === 3 && (await pg.locator('.sis-svc .sis-medidor').count()) === 3,
    'memoria, bucket e volume medem o que esta em uso, cada um com a barra', svcs);

  await pg.locator('#sisLimite').click();
  await espera(500);
  await pg.locator('.ov input[type="number"]').fill('20');
  await pg.locator('.ov [data-ok]').click();
  await espera(600);
  ok((await ultConfig()).cofreLimiteGb === '20', 'o limite do bucket se define pelo cartao dele');

  await pg.locator('#sisLibera').click();
  await espera(400);
  ok((await pg.locator('.ov [data-sim]').count()) === 1, 'liberar o volume pede confirmacao antes');
  await pg.locator('.ov [data-nao]').click();
  await espera(400);
  await pg.locator('#sisMigra').click();
  await espera(800);
  ok(/2 arquivos copiados para o bucket/i.test(await ultimoAviso()), 'copiar para o bucket responde na tela');
  ok(await pg.locator('#sisMigra').isDisabled(), 'com tudo no bucket, o botao de copiar fica desligado');
  await pg.locator('#sisLibera').click();
  await espera(400);
  await confirma();
  ok(/715,3 MB liberados no volume/i.test(await ultimoAviso()), 'liberar o volume, confirmado, responde na tela');
  await pg.locator('.sis-avisos [data-sisir="integracoes"]').first().click();
  await espera(800);
  ok((await pg.locator('#view [data-aj="integracoes"][aria-current]').count()) === 1 && (await pg.locator('#iaK').count()) === 1, 'o botao do aviso leva a Integracoes');
}

async function chamados() {
  titulo('sistema: mensagens de suporte');
  await ctx.request.post(B + '/api/suporte', { data: { assunto: 'Mapa', mensagem: 'O mapa nao abre quando clico.', contato: 'jogador@exemplo.com', contexto: 'tela: mapa' } });
  await secao('chamados');
  await foto('71-sistema-chamados');
  ok((await pg.locator('#sisSup .supit').count()) === 1 && /Abertas \(1\)/.test(await pg.locator('[data-sisver="abertas"]').innerText()), 'abre nas mensagens em aberto');
  await ctx.request.post(B + '/__csrf');
  await pg.locator('[data-supres]').first().click();
  await espera(900);
  const csrf = await (await ctx.request.post(B + '/__csrf-estado')).json();
  ok(csrf.falha === false && csrf.repetiu >= 1 && /resolvida/i.test(await ultimoAviso()), 'recusa por token e repetida sozinha e a mensagem fica resolvida', csrf);
  ok((await pg.locator('#sisSup .supit').count()) === 0 && /nenhuma mensagem em aberto/i.test(await pg.locator('#sisSup').innerText()), 'resolvida, ela sai das abertas');
  await pg.locator('[data-sisver="todas"]').click();
  await espera(400);
  ok((await pg.locator('#sisSup .supit.feito').count()) === 1 && /reabrir/i.test(await pg.locator('[data-supres]').first().innerText()), 'em todas, a resolvida aparece marcada e pode ser reaberta');
}

async function campanhasEContas() {
  titulo('sistema: campanhas e contas');
  await secao('campanhas');
  await foto('72-sistema-campanhas');
  const tab = await pg.locator('#sisCa').innerText();
  ok((await pg.locator('#sisCa tbody tr').count()) === 3 && /Mestre de teste/.test(tab) && /sem mestre/i.test(tab), 'a lista mostra quem mestra e a que ficou sem mestre');
  ok((await pg.locator('#sisCa [data-carm]').count()) === 1, 'so a campanha sem mestre pode ser apagada');
  await pg.locator('#sisCaQ').fill('abandon');
  await espera(300);
  ok((await pg.locator('#sisCa tbody tr').count()) === 1, 'a busca filtra as campanhas');
  await pg.locator('#sisCa [data-carm]').click();
  await espera(400);
  await confirma();
  ok((await pg.locator('#sisCa tbody tr').count()) === 0 && /apagada/i.test(await ultimoAviso()), 'apagar a campanha sem mestre, confirmado, tira ela da lista');

  await pg.route('**/api/admin/usuarios', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"erro":"fora"}' }));
  await secao('contas');
  const tenta = pg.locator('#view .errocarga').getByRole('button', { name: 'Tentar de novo' });
  await tenta.waitFor({ timeout: 5000 }).catch(() => undefined);
  ok(await tenta.isVisible().catch(() => false), 'a lista que nao carregou oferece tentar de novo');
  await pg.unroute('**/api/admin/usuarios');
  await tenta.click({ timeout: 3000 }).catch(() => undefined);
  await pg.locator('#sisUs tbody tr').first().waitFor({ timeout: 5000 }).catch(() => undefined);
  await foto('73-sistema-contas');
  ok((await pg.locator('#sisUs tbody tr').count()) === 3 && /desativada/i.test(await pg.locator('#sisUs').innerText()), 'a lista de contas mostra o acesso de cada uma');
  ok((await pg.locator('#sisUs [data-sisadm="1"]').count()) === 0 && (await pg.locator('#sisUs [data-sisadm="2"]').count()) === 1, 'ninguem tira o proprio acesso de administracao');
  await pg.locator('#sisUsQ').fill('jogadora');
  await espera(300);
  ok((await pg.locator('#sisUs tbody tr').count()) === 1 && /1 de 3/.test(await pg.locator('#sisUsN').innerText()), 'a busca filtra as contas');
  await pg.locator('#sisUsQ').fill('');
  await espera(300);
  const apoio = pg.locator('#sisUs [data-sisapoio="1"]');
  ok((await pg.locator('#sisUs [data-sisapoio]').count()) === 3 && !(await apoio.isChecked()), 'cada conta tem o interruptor de apoiador, desligado de saida');
  await apoio.check();
  await espera(600);
  ok(await apoio.isChecked(), 'ligar marca a conta como apoiadora');
  ok(await pg.locator('.toast', { hasText: 'Mecenas' }).first().waitFor({ timeout: 30000 }).then(() => true, () => false), 'a conquista de apoiador chega num aviso, sem recarregar');
  const minhas = await (await ctx.request.get(B + '/api/eu/conquistas')).json();
  ok(minhas.conquistas.some((c) => c.id === 'apoio' && c.nivel === 1 && c.unica), 'a conta apoiadora tem a conquista de um nivel so');
  await apoio.uncheck();
  await espera(600);
  ok(!(await (await ctx.request.get(B + '/api/eu/conquistas')).json()).conquistas.some((c) => c.id === 'apoio'), 'desligar tira a conquista');
  ok(/2026/.test(await pg.locator('#sisUs tbody tr td[data-rot="Criada"]').first().innerText()), 'cada conta mostra quando foi criada');
  const cabCriada = pg.locator('#sisUs [data-ordcol="criada"]');
  const thCriada = pg.locator('#sisUs th:has([data-ordcol="criada"])');
  const primeira = async () => (await pg.locator('#sisUs tbody tr td:first-child b').allInnerTexts())[0];
  await cabCriada.click();
  await espera(200);
  ok((await primeira()) === 'Conta antiga' && (await thCriada.getAttribute('aria-sort')) === 'ascending', 'clicar no nome da coluna ordena em ordem crescente');
  await cabCriada.click();
  await espera(200);
  ok((await primeira()) === 'Jogadora de teste' && (await thCriada.getAttribute('aria-sort')) === 'descending', 'o segundo clique ordena em ordem decrescente');
  await cabCriada.click();
  await espera(200);
  ok((await primeira()) === 'Mestre de teste' && (await thCriada.getAttribute('aria-sort')) === null, 'o terceiro clique volta a ordem padrao');
}

async function modelos() {
  titulo('sistema: modelos de campanha');
  await secao('modelos');
  await pg.locator('#sisMod .sis-modcapa img').first().waitFor({ timeout: 5000 }).catch(() => {});
  await foto('74-sistema-modelos');
  ok(/Modelo de teste/.test(await pg.locator('#sisMod').innerText()), 'lista os modelos de campanha');
  ok((await pg.locator('#sisMod [data-modcapa]').count()) === 1 && (await pg.locator('#sisMod .sis-modcapa img').count()) === 1 && (await pg.locator('#sisMod [data-modsemcapa]').count()) === 1,
    'cada modelo mostra a capa e os botoes de trocar e tirar');
  const moldura = await pg.locator('#sisMod .sis-modcapa').first().boundingBox();
  const img = await pg.locator('#sisMod .sis-modcapa img').first().boundingBox();
  ok(moldura && img && Math.abs(moldura.width - img.width) < 2 && Math.abs(moldura.height - img.height) < 2, 'a imagem da capa preenche a moldura', JSON.stringify([moldura, img]));
  ok((await pg.locator('#sisModCa option').count()) >= 1, 'oferece salvar como modelo uma campanha que a pessoa mestra');

  ok((await pg.locator('#view [data-aj="artigos"]').count()) === 0, 'a Administracao nao tem mais a secao dos guias do site');
  await vaiPara('#/administracao/artigos');
  await espera(800);
  ok((await pg.locator('#view [data-aj="visao-geral"][aria-current="true"]').count()) === 1,
    'o endereco antigo dos guias do site abre a Visao geral', await pg.evaluate(() => location.hash));
}

async function uso() {
  titulo('sistema: uso');
  await secao('uso');
  await foto('76-sistema-uso');
  const nomes = await pg.locator('.usolista .usoir, .usolista .usonome').allInnerTexts();
  ok(['Apoie', 'Termos', 'Mapa', 'acao:antiga'].every((n) => nomes.includes(n)), 'lista todas as telas, inclusive as zeradas e as fora do catalogo', nomes.join(' | '));
  ok((await pg.locator('.usolista a.usoir[href="/sobre#apoie"]').count()) === 1 && (await pg.locator('.usolista li.zero').count()) > 0,
    'paginas do site viram link e as zeradas aparecem apagadas');
  ok((await pg.locator('#usoT2 ~ .usolista li').count()) === 10 && /Página 1 de 3/.test(await pg.locator('.pags').innerText()), 'por dia mostra dez dias por pagina');
  await pg.locator('#pg-uso-dias-p').click();
  await espera(400);
  ok(/Página 2 de 3/.test(await pg.locator('.pags').innerText()) && await pg.evaluate(() => document.activeElement?.id === 'pg-uso-dias-p'),
    'a paginacao avanca e o foco fica no botao');
  await pg.locator('.usolista [data-usoir="tela:mesa"]').click();
  await espera(900);
  ok(/#\/c\/1\/mesa/.test(await pg.evaluate(() => location.hash)), 'o nome da tela no uso leva a ela');
  await vaiPara('#/administracao/integracoes');
}

async function integracoesETextos() {
  titulo('sistema: integracoes e textos legais');
  await pg.locator('#smS').waitFor({ timeout: 5000 }).catch(() => {});
  await foto('77-sistema-integracoes');
  ok((await pg.locator('#smS').inputValue()) === '••••••••••••' && (await pg.locator('#iaK').inputValue()) === '••••••••••••'
    && (await pg.locator('#smS').getAttribute('type')) === 'password', 'segredo ja salvo aparece em bolinhas, sem o valor de verdade');
  await pg.locator('#smOk').click();
  await espera(600);
  let uc = await ultConfig();
  ok(!('smtpSenha' in uc) && uc.smtpHost === 'smtp.exemplo.com', 'salvar sem mexer na senha nao manda a mascara', uc);
  await pg.locator('#smS').fill('senha-nova');
  await pg.locator('#smOk').click();
  await espera(600);
  uc = await ultConfig();
  ok(uc.smtpSenha === 'senha-nova' && (await pg.locator('#smS').inputValue()) === 'senha-nova', 'senha nova e enviada e continua no campo depois de salvar');
  await pg.locator('#iaKs').click();
  await espera(600);
  ok(!('iaApiKey' in await ultConfig()), 'salvar a IA sem mexer na chave mantem a chave guardada');
  await pg.locator('#smV').selectOption('resend');
  await espera(200);
  ok(await pg.locator('#smSmtp').isHidden() && await pg.locator('#smKey').isVisible() && /resend\.com/i.test(await pg.locator('#smDica').innerText()), 'trocar o provedor mostra so os campos dele');
  await pg.locator('#smV').selectOption('smtp');
  await pg.locator('#smT').click();
  await espera(600);
  ok(/suporte@exemplo\.com/.test(await pg.locator('#smSt').innerText()), 'o e-mail de teste diz para onde foi');
  ok((await pg.locator('#ggVolta').innerText()).endsWith('/api/publico/google/volta') && (await pg.locator('#dcVolta').innerText()).endsWith('/api/publico/discord/volta'), 'Integracoes mostra o endereco de volta do Google e do Discord');
  await pg.locator('#ggId').fill('cliente.apps.googleusercontent.com');
  await pg.locator('#ggSegredo').fill('segredo-g');
  await pg.locator('#ggSalva').click();
  await espera(600);
  uc = await ultConfig();
  ok(uc.googleId === 'cliente.apps.googleusercontent.com' && uc.googleSegredo === 'segredo-g' && /ligado/i.test(await pg.locator('#ggEstado').innerText()), 'salvar o Google manda o Client ID e o segredo', uc);
  const ligaDc = pg.locator('[data-intliga="sisDiscordT"]');
  ok((await pg.locator('[data-intliga]').count()) === 4 && (await ligaDc.isChecked()), 'cada integracao tem o proprio interruptor, ligado de saida');
  await ligaDc.uncheck();
  await espera(600);
  uc = await ultConfig();
  ok(uc.discordLigado === '0' && /ningu[eé]m entra pelo Discord/i.test(await pg.locator('#dcEstado').innerText()), 'desligar o Discord grava na hora e diz que ninguem entra por ele', uc);
  await ligaDc.check();
  await espera(600);
  ok((await ultConfig()).discordLigado === '1', 'ligar de novo grava na hora');

}

async function telas() {
  titulo('sistema: celular e tela larga');
  await pg.setViewportSize({ width: 390, height: 860 });
  await vaiPara('#/administracao');
  await espera(800);
  ok((await pg.locator('#view .ajgrade.so-lista [data-aj="contas"]').count()) === 1, 'no celular a administracao comeca pela lista');
  await vaiPara('#/administracao/visao-geral');
  await espera(800);
  ok((await pg.locator('#ajVolta').count()) === 1 && /configura/i.test(await pg.locator('#ajVolta').innerText()), 'no celular a secao abre com voltar');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'a visao geral cabe sem rolagem lateral em 390px');
  await foto('79-sistema-390');
  await vaiPara('#/administracao/contas');
  await espera(600);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'as contas cabem sem rolagem lateral em 390px');
  await foto('79-sistema-contas-390');
  await vaiPara('#/administracao/uso');
  await espera(800);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('.sis-kpi')].every((k) => k.scrollWidth <= k.clientWidth + 1)),
    'o uso cabe em 390px, inclusive o nome da tela mais aberta');
  await foto('79-sistema-uso-390');
  await pg.setViewportSize({ width: 1920, height: 1080 });
  await vaiPara('#/administracao/visao-geral');
  await espera(800);
  await foto('79-sistema-1920');
  await pg.setViewportSize({ width: Number(process.env.LARGURA) || 1366, height: Number(process.env.ALTURA) || 900 });
}

async function bestiario() {
  titulo('sistema: bestiario');
  await vaiPara('#/administracao/bestiario');
  await espera(800);
  ok((await pg.locator('[data-bst-ev]').count()) > 10, 'o bestiario lista os eventos');
  await pg.locator('[data-bst="tarefa"]').click();
  await pg.waitForFunction(() => Number(document.querySelector('.tarefatrilho')?.style.getPropertyValue('--pc')) >= 30, null, { timeout: 5000 }).catch(() => {});
  ok(Number(await pg.locator('.tarefatrilho').evaluate((e) => e.style.getPropertyValue('--pc')).catch(() => 0)) >= 30, 'a barra da tarefa passa o andamento ao tema');
  await foto('88-tarefa-ponta');
  await pg.locator('.tarefasheet [data-ok]').waitFor({ timeout: 8000 }).catch(() => {});
  await pg.locator('.tarefasheet [data-ok]').click().catch(() => {});
  await pg.locator('.tarefasheet').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => undefined);
  ok(!(await pg.locator('.tarefasheet').count()), 'a tarefa de mostra termina e fecha');
  await pg.locator('[data-bst="acordando"]').click();
  ok(await pg.locator('.despertar').first().waitFor({ timeout: 5000 }).then(() => true, () => false), 'o bestiario mostra o Grimório acordando');
  await pg.locator('.despertar').first().waitFor({ state: 'detached', timeout: 9000 }).catch(() => undefined);
  ok(await pg.locator('.toast', { hasText: 'Prontinho' }).first().waitFor({ timeout: 3000 }).then(() => true, () => false), 'depois de acordar vem o Prontinho');
  await pg.locator('[data-bst="pedido"]').click();
  ok(await pg.locator('.pedido').first().waitFor({ timeout: 3000 }).then(() => true, () => false), 'o bestiario mostra o pedido de teste');
  await pg.locator('.pedido [data-p="x"]').click({ timeout: 2000 }).catch(() => {});
  await pg.locator('[data-bst="copia"]').click();
  ok(await pg.locator('[role$="dialog"]').first().waitFor({ timeout: 3000 }).then(() => true, () => false), 'o bestiario abre a janela de mudanças não salvas');
  await pg.keyboard.press('Escape');
  await pg.locator('[role$="dialog"]').first().waitFor({ state: 'detached', timeout: 3000 }).catch(() => undefined);
}

export default async function areaSistema() {
  await menuDoSistema();
  await visaoGeral();
  await chamados();
  await campanhasEContas();
  await modelos();
  await uso();
  await integracoesETextos();
  await telas();
  await bestiario();
}
