import { B, ok, titulo, espera, foto, pg, ctx, vaiPara, zera, novoContexto } from '../harness.mjs';

const espere = (l, ms = 10000) => l.first().waitFor({ timeout: ms }).then(() => true, () => false);
const le = async (p) => (await ctx.request.get(B + p)).json();
const fecha = async () => { await pg.keyboard.press('Escape'); await espera(400); };
const doMenu = async (nome) => { await pg.locator('.menu [role=menuitem]', { hasText: nome }).first().click({ timeout: 4000 }); await espera(500); };
const lado = pg.locator('.sheet.lateral');

async function conversa() {
  titulo('moderacao: editar e denunciar na conversa');
  await vaiPara('#/campanhas');
  await pg.locator('#btnAmigos').click();
  await lado.locator('[data-amigo="2"]').click();
  await espere(lado.locator('.sclmsg'));
  await lado.locator('#sclTexto').fill('Chego as oto');
  await pg.keyboard.press('Enter');
  await espere(lado.locator('.sclmsg.minha', { hasText: 'oto' }));
  await lado.locator('.sclmsg.minha [data-msg]').last().click();
  await doMenu('Editar');
  ok(await lado.locator('#sclTexto').inputValue() === 'Chego as oto', 'editar traz o texto de volta ao campo');
  await lado.locator('#sclTexto').fill('Chego as oito');
  await pg.keyboard.press('Enter');
  ok(await espere(lado.locator('.sclmsg.minha', { hasText: 'Chego as oito' })) && await espere(lado.locator('.sclmsg.minha .sclhora', { hasText: 'editada' })), 'a mensagem muda e fica marcada como editada');
  await foto('moderacao-conversa');

  await lado.locator('.sclmsg:not(.minha) [data-msg]').first().click();
  await doMenu('Denunciar');
  ok(await pg.locator('.formsheet [data-f=quantas]').inputValue() === '10', 'a denuncia de uma mensagem ja anexa o trecho');
  await pg.locator('.formsheet [data-ok]').click();
  await espera(300);
  ok((await le('/__denuncias')).length === 0, 'sem motivo, nao envia');
  await pg.locator('.formsheet [data-f=tipo]').selectOption('ofensa');
  await foto('moderacao-denuncia');
  await pg.locator('.formsheet [data-ok]').click();
  await espera(700);
  ok((await le('/__denuncias'))[0]?.tipo === 'ofensa', 'com motivo, a denuncia vai');
  ok(await espere(pg.locator('.toast', { hasText: 'Denúncia enviada' })), 'e o aviso oferece bloquear a pessoa');
  await fecha();
  await fecha();
}

async function usuarios() {
  titulo('moderacao: Usuarios, bloqueio e mensagem');
  await vaiPara('#/administracao/contas');
  await espere(pg.locator('#sisUs tbody tr'));
  ok(/usu[áa]rios/i.test(await pg.locator('#view h2').first().innerText()) || /usu[áa]rios/i.test(await pg.locator('#view [data-aj="contas"]').innerText()), 'a secao se chama Usuarios');
  await pg.locator('#sisUs [data-sisperfil="2"]').click();
  ok(await espere(pg.locator('.perfiljan')), 'a foto abre o perfil');
  await fecha();
  await pg.locator('#sisUs [data-sisconta="2"]').click();
  const itens = await pg.locator('.menu [role=menuitem]').allInnerTexts();
  ok(['Mandar mensagem', 'Adicionar amigo', 'Trocar senha', 'Tornar admin', 'Bloquear', 'Excluir'].every((x) => itens.some((i) => i.includes(x))), 'o menu da linha traz as acoes da conta', itens);
  await doMenu('Bloquear');
  await pg.locator('.formsheet [data-ok]').click();
  await espera(300);
  ok(Object.keys(await le('/__bloqueios')).length === 0, 'bloquear pede o motivo');
  await pg.locator('.formsheet [data-f=motivo]').fill('Ofensas na conversa');
  await foto('moderacao-bloquear');
  await pg.locator('.formsheet [data-ok]').click();
  await espera(800);
  ok((await le('/__bloqueios'))['2']?.motivo === 'Ofensas na conversa', 'com motivo, bloqueia sem data');
  ok(/bloqueada/i.test(await pg.locator('#sisUs').innerText()), 'a lista mostra a conta bloqueada');
  await pg.locator('#sisUs [data-sisconta="2"]').click();
  await doMenu('Desbloquear');
  await espera(500);
  ok(Object.keys(await le('/__bloqueios')).length === 0, 'e desbloqueia');
  await pg.locator('#sisUs [data-sisconta="1"]').click();
  const meus = await pg.locator('.menu [role=menuitem]').allInnerTexts();
  ok(!meus.some((x) => /Bloquear|Excluir|admin/i.test(x)), 'na propria linha nao ha como se bloquear nem tirar o proprio acesso', meus);
  await fecha();
}

async function casos() {
  titulo('moderacao: chamados, casos formais e segredos');
  await vaiPara('#/administracao/chamados');
  await espere(pg.locator('#sisSup'));
  await pg.locator('[data-sisver="denuncias"]').click();
  await pg.locator('[data-supden]').first().click({ timeout: 4000 });
  ok(await espere(pg.locator('[role=dialog]', { hasText: 'Denúncia' })), 'a denuncia abre com o que foi anexado');
  await foto('moderacao-caso');
  await fecha();
  await pg.locator('#modLer').click();
  await pg.locator('.formsheet [data-f=a]').fill('mestre');
  await pg.locator('.formsheet [data-f=b]').fill('jogadora');
  await pg.locator('.formsheet [data-f=motivo]').fill('Pedido formal numero 12, de teste');
  await pg.locator('.formsheet [data-f=senha]').fill('errada');
  await pg.locator('.formsheet [data-ok]').click();
  await espera(600);
  ok(await pg.locator('.formsheet').isVisible(), 'com a senha errada, a conversa nao abre');
  await pg.locator('.formsheet [data-f=senha]').fill('segredo123');
  await pg.locator('.formsheet [data-ok]').click();
  await espera(900);
  ok((await pg.locator('.formsheet').count()) === 0 && await espere(pg.locator('[role=dialog]', { hasText: 'Conversa de' })), 'com motivo e senha, abre');
  await fecha();
  ok(/\(1\)/.test(await pg.locator('#modReg summary').innerText()), 'e a leitura fica no registro');

  await ctx.request.put(B + '/api/admin/config', { data: { iaChave: 'chave-de-teste' } });
  await vaiPara('#/administracao/integracoes');
  await espere(pg.locator('#view .inpgrupo .olho'));
  const linha = pg.locator('#view .inpgrupo').first();
  ok(await linha.locator('input').getAttribute('type') === 'password', 'o segredo vem coberto');
  await linha.locator('.olho').click();
  await espera(500);
  await pg.locator('.formsheet input[type=password]').first().fill('segredo123');
  await pg.locator('.formsheet [data-ok]').click();
  await espera(800);
  ok(/^segredo-de-/.test(await linha.locator('input').inputValue()) && await linha.locator('input').getAttribute('type') === 'text', 'o olho pede a senha e mostra o que esta guardado', await linha.locator('input').inputValue());
}

async function telaDeBloqueio() {
  titulo('moderacao: a conta bloqueada ve o motivo no login');
  await ctx.request.post(B + '/__bloqueia-conta/30');
  const { ctx: c, pg: p } = await novoContexto();
  await p.goto(B + '/pt/login?bloqueio=1');
  ok(await espere(p.locator('#blqTit'), 8000) && /Ofensas na conversa/.test(await p.locator('body').innerText()), 'motivo a vista');
  ok(/falta|hora|dia/i.test(await p.locator('#blqTit').locator('xpath=..').innerText()), 'e o tempo que falta');
  await foto('moderacao-login', p);
  await c.close();
}

export default async function areaModeracao() {
  await zera();
  await conversa();
  await usuarios();
  await casos();
  await telaDeBloqueio();
  await zera();
}
