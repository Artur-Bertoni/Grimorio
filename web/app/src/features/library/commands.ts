import { doSite } from '@/shared/i18n/site'
import { chave, t } from '@/shared/i18n/i18n'
import { formulaDaBusca, registraComandos, type Comando, type ContextoComando } from '@/shared/lib/commands'
import { lojaNav, navega } from '@/shared/navigation/navigation'
import {
  abasDaCampanha,
  atualizaRota,
  ehTelaDoJogador,
  rotuloDaVisao,
  secoesDaTela,
  secoesDaVisao,
  type Rota,
} from '@/shared/navigation/routes'
import { lojaGuia, type SessaoGuia } from '@/shared/state/guide'
import { vocabAgora } from '@/shared/state/state'
import { EL, type TipoElenco } from '@/features/cast/cast-state'
import { abrirDados, alternaPainelRolagens, pedirTeste } from '@/features/dice/dice-window'
import { alternaPausa, parar, playerAgora, tocarMundo } from '@/features/soundtrack/player'
import { abrePainelSocial } from '@/features/social/social-panel'
import { rodandoInstalado } from '@/features/install/install'

type Vocab = ReturnType<typeof vocabAgora>

const sinonimos = (palavras: string): string[] => t(palavras).split(' ')

const quieto = (p: Promise<unknown>): void => {
  p.catch(() => undefined)
}

/* ---------- DADOS ---------- */

const DADOS_COMUNS = [20, 6, 4, 8, 10, 12, 100]

function dados(q: string): Comando[] {
  const l: Comando[] = DADOS_COMUNS.map((lados) => ({
    id: 'dado:d' + lados,
    rotulo: t('Rolar d{{lados}}', { lados }),
    grupo: 'acao',
    termos: sinonimos(chave('dado dados rolar rolagem')),
    peso: lados === 20 ? 3 : 0,
    sugerido: lados === 20,
    faz: () => abrirDados({ lados, auto: true }),
  }))
  const f = formulaDaBusca(q)
  if (f && !/^d\d+$/.test(f)) {
    l.unshift({
      id: 'dado:f:' + f,
      rotulo: t('Rolar {{f}}', { f }),
      grupo: 'acao',
      termos: [f, ...sinonimos(chave('dado rolar'))],
      peso: 5,
      faz: () => abrirDados({ formula: f, auto: true }),
    })
  }
  l.push(
    {
      id: 'dado:janela',
      rotulo: t('Abrir os dados'),
      grupo: 'acao',
      termos: sinonimos(chave('rolar formula dado')),
      faz: () => abrirDados(),
    },
    {
      id: 'dado:painel',
      rotulo: t('Deixar as rolagens na tela'),
      grupo: 'acao',
      termos: sinonimos(chave('rolagens historico dados')),
      faz: () => alternaPainelRolagens(),
    },
  )
  return l
}

/* ---------- UM CAFE ---------- */

function cafe(q: string): Comando[] {
  if (!/caf[eé]|coffee/i.test(q)) return []
  return [
    {
      id: 'cafe',
      rotulo: t('Passar um café'),
      grupo: 'acao',
      termos: [q, ...sinonimos(chave('cafe'))],
      faz: () => location.assign(doSite('/cafe')),
    },
  ]
}

/* ---------- TRILHA ---------- */

function trilha(): Comando[] {
  const p = playerAgora()
  const termos = sinonimos(chave('musica som trilha faixa tocar pausar'))
  let principal: Comando
  if (p.nome && p.tocando)
    principal = { id: 'trilha:pausa', rotulo: t('Pausar a trilha'), grupo: 'acao', termos, faz: alternaPausa }
  else if (p.nome)
    principal = { id: 'trilha:retoma', rotulo: t('Retomar a trilha'), grupo: 'acao', termos, faz: alternaPausa }
  else
    principal = {
      id: 'trilha:mundo',
      rotulo: t('Tocar a trilha do mundo'),
      grupo: 'acao',
      termos,
      faz: () => quieto(tocarMundo()),
    }
  const l: Comando[] = [
    principal,
    {
      id: 'trilha:janela',
      rotulo: t('Abrir a trilha sonora'),
      grupo: 'acao',
      termos: sinonimos(chave('musica som faixas')),
      faz: () => quieto(import('@/features/soundtrack/soundtrack').then((m) => m.abrirTrilha())),
    },
  ]
  if (p.nome) l.push({ id: 'trilha:parar', rotulo: t('Parar a trilha'), grupo: 'acao', termos, faz: parar })
  return l
}

/* ---------- MESTRE ---------- */

function sessaoDaVez(lista: readonly SessaoGuia[]): SessaoGuia | null {
  return lista.find((s) => s.status !== 'encerrada') ?? null
}

function sessaoAberta(): string | null {
  const r = lojaNav.get().rota
  return r.tela === 'campanha' && r.view === 'sessao' && r.sub ? r.sub : null
}

function doMestre(cid: number, { V, Vm, vmin }: Vocab): Comando[] {
  const g = lojaGuia.get()
  const guia = g.cid === cid ? g.guia : null
  const l: Comando[] = []
  if (guia) {
    l.push({
      id: 'sessao:nova',
      rotulo: t('Nova {{sessao}}', { sessao: vmin('sessao') }),
      grupo: 'acao',
      termos: [V('sessao'), ...sinonimos(chave('criar sessao'))],
      peso: 2,
      faz: () => quieto(import('@/features/sessions/session-list').then((m) => m.editarSessao(null))),
    })
    const vez = sessaoDaVez(guia.sessoes)
    if (vez)
      l.push({
        id: 'sessao:vez',
        rotulo: t('Abrir a {{sessao}} da vez', { sessao: vmin('sessao') }),
        grupo: 'acao',
        dica: Vm('sessao') + ' ' + (vez.numero ?? '') + (vez.titulo ? ' · ' + vez.titulo : ''),
        termos: [V('sessao'), ...sinonimos(chave('proxima atual sessao'))],
        peso: 2,
        sugerido: true,
        faz: () => navega({ tela: 'campanha', cid, view: 'sessao', sub: vez.id, extra: '' }),
      })
  }
  l.push(
    {
      id: 'mesa:liberar',
      rotulo: t('Mostrar aos {{jogadores}}', { jogadores: vmin('jogadores') }),
      grupo: 'acao',
      termos: [V('evidencias'), ...sinonimos(chave('liberar revelar mesa evidencia'))],
      peso: 1,
      sugerido: true,
      faz: () => {
        const sessaoId = sessaoAberta()
        const titulo = t('Mostrar aos {{jogadores}}', { jogadores: vmin('jogadores') })
        quieto(import('@/features/table/release').then((m) => m.abrirLiberar({ sessaoId, titulo })))
      },
    },
    {
      id: 'mesa:convidar',
      rotulo: t('Adicionar {{jogadores}}', { jogadores: vmin('jogadores') }),
      grupo: 'acao',
      termos: sinonimos(chave('convite convidar link jogadores amigos')),
      faz: () => quieto(import('@/features/table/add-players').then((m) => m.abreAdicionarJogadores(cid))),
    },
    {
      id: 'dado:pedir',
      rotulo: t('Pedir teste à {{mesa}}', { mesa: vmin('mesa') }),
      grupo: 'acao',
      termos: sinonimos(chave('rolagem dado teste')),
      faz: () => pedirTeste(),
    },
    {
      id: 'mapa:novo',
      rotulo: t('Novo {{mapa}}', { mapa: vmin('mapa') }),
      grupo: 'acao',
      termos: [V('mapa'), ...sinonimos(chave('criar mapa masmorra molde'))],
      faz: () => {
        navega({ tela: 'campanha', cid, view: 'mapa', sub: '', extra: '' })
        quieto(import('@/features/map/map-templates-gallery').then((m) => m.abrirMoldes()))
      },
    },
  )
  return l
}

/* ---------- TELAS ---------- */

const TERMOS_DE_TELA = () => sinonimos(chave('ir abrir ver aba tela'))

function rotaDaCampanha(cid: number, view: Extract<Rota, { tela: 'campanha' }>['view'], sub = ''): Rota {
  return { tela: 'campanha', cid, view, sub, extra: '' }
}

function tela(id: string, rotulo: string, rota: Rota, peso = 0): Comando {
  return { id, rotulo, grupo: 'tela', termos: TERMOS_DE_TELA(), peso, faz: () => navega(rota) }
}

function telasDaCampanha(cid: number, mestre: boolean, { Vm, vmin }: Vocab): Comando[] {
  const abas = abasDaCampanha(mestre ? 'MESTRE' : 'JOGADOR', Vm, vmin)
  const l: Comando[] = abas.map((a) => tela('tela:' + a.id, a.rotulo, rotaDaCampanha(cid, a.view, a.sub), 1))
  if (!mestre) {
    for (const a of abas) {
      if (!ehTelaDoJogador(a.view)) continue
      const secoes = secoesDaTela(a.view, Vm)
      if (secoes.length < 2) continue
      secoes.forEach(([k, r], i) =>
        l.push(tela('tela:' + a.id + ':' + k, a.rotulo + ' › ' + r, rotaDaCampanha(cid, a.view, i ? k : ''))),
      )
    }
    return l
  }
  const visao = rotuloDaVisao(vmin)
  for (const [k, r] of secoesDaVisao(Vm))
    l.push(tela('tela:mesa:' + k, visao + ' › ' + r, rotaDaCampanha(cid, 'mesa', k)))
  const partes = (['personagens', 'locais', 'pistas'] as TipoElenco[]).map((k): [string, string] => [k, Vm(EL[k].vocs)])
  for (const [k, r] of partes)
    l.push(tela('tela:elenco:' + k, t('Elenco › {{r}}', { r }), rotaDaCampanha(cid, 'elenco', k)))
  return l
}

type Ajuste = [id: string, rotulo: string, termos?: string[], sub?: string]

function ajustes(ctx: ContextoComando, { Vm, vmin }: Vocab): Ajuste[] {
  const l: Ajuste[] = []
  if (ctx.mestre && ctx.cid !== null)
    l.push(
      [
        'geral',
        t('Geral da {{campanha}}', { campanha: vmin('campanha') }),
        sinonimos(chave('campanha nome titulo sistema capa')),
      ],
      ['divulgacao', t('Divulgação'), sinonimos(chave('descobrir publica aberta vagas'))],
      [
        'jogadores',
        t('{{jogadores}} e convites', { jogadores: Vm('jogadores') }),
        sinonimos(chave('convite jogadores membros pedidos mesa')),
      ],
      ['avancado', t('Avançado'), sinonimos(chave('pacote exportar importar apagar campanha'))],
      ['vocab', t('Vocabulário'), sinonimos(chave('termos nomes palavras')), 'avancado'],
      ['busca', t('Opções da busca'), sinonimos(chave('assuntos sinonimos')), 'avancado'],
    )
  l.push(
    ['aparencia', t('Aparência'), sinonimos(chave('tema cores claro escuro'))],
    ['movimento', t('Imersão'), sinonimos(chave('movimento animacao efeitos epico'))],
    ['notificacoes', t('Notificações'), sinonimos(chave('push email avisos'))],
    ['privacidade', t('Segurança e privacidade'), sinonimos(chave('senha duas etapas metricas ofensas palavroes'))],
  )
  if (ctx.cid !== null) l.push(['tours', t('Tours'), sinonimos(chave('ajuda tutorial guia'))])
  l.push(
    ['conta', t('Conta'), sinonimos(chave('senha email perfil foto login'))],
    ['suporte', t('Suporte'), sinonimos(chave('ajuda mensagem problema'))],
    ['sobre', t('Sobre o Grimório'), sinonimos(chave('instalar apoiar versao'))],
  )
  return l
}

function administracao(cid: number | null, Vm: Vocab['Vm']): Comando[] {
  const l: Ajuste[] = [
    ['visao-geral', t('Visão geral'), sinonimos(chave('sistema'))],
    ['contas', t('Usuários'), sinonimos(chave('contas bloquear'))],
    ['campanhas', Vm('campanhas')],
    ['modelos', t('Modelos de campanha'), sinonimos(chave('pacotes'))],
    ['chamados', t('Mensagens de suporte'), sinonimos(chave('chamados'))],
    ['integracoes', t('Integrações'), sinonimos(chave('ia smtp discord google'))],
    ['uso', t('Uso'), sinonimos(chave('metricas'))],
    ['bestiario', t('Bestiário de efeitos'), sinonimos(chave('efeitos'))],
  ]
  return l.map(([id, rotulo, termos = []]) => ({
    id: 'admin:' + id,
    rotulo: t('Administração › {{rotulo}}', { rotulo }),
    grupo: 'tela',
    termos: [...termos, ...sinonimos(chave('administracao sistema'))],
    faz: () => navega(atualizaRota(rotaDoAjuste(cid, id))),
  }))
}

function rotaDoAjuste(cid: number | null, sub: string): Rota {
  return cid === null ? { tela: 'configuracoes', sub } : rotaDaCampanha(cid, 'ajustes', sub)
}

function telasDeAjustes(ctx: ContextoComando, vocab: Vocab): Comando[] {
  const l: Comando[] = ajustes(ctx, vocab).map(([id, rotulo, termos = [], sub = id]) => ({
    id: 'ajuste:' + id,
    rotulo: t('Configurações › {{rotulo}}', { rotulo }),
    grupo: 'tela',
    termos: [...termos, ...sinonimos(chave('configuracoes ajustes opcoes'))],
    faz: () => navega(atualizaRota(rotaDoAjuste(ctx.cid, sub))),
  }))
  l.push({
    id: 'conta:conquistas',
    rotulo: t('Ver conquistas'),
    grupo: 'acao',
    termos: sinonimos(chave('conquistas insignias perfil niveis')),
    faz: () => quieto(import('@/features/social/achievements').then((m) => m.abreConquistas(null))),
  })
  l.unshift({
    id: 'ajuste:tema',
    rotulo: t('Trocar o tema'),
    grupo: 'acao',
    termos: sinonimos(chave('tema aparencia cores visual')),
    sugerido: true,
    faz: () => navega(atualizaRota(rotaDoAjuste(ctx.cid, 'aparencia'))),
  })
  return l
}

function link(id: string, rotulo: string, href: string, termos: string[] = []): Comando {
  return { id, rotulo, grupo: 'tela', termos: [...TERMOS_DE_TELA(), ...termos], faz: () => location.assign(href) }
}

function telasGerais(ctx: ContextoComando, Vm: Vocab['Vm']): Comando[] {
  const l: Comando[] = [
    {
      id: 'tela:campanhas',
      rotulo: t('Minhas {{x}}', { x: Vm('campanhas').toLowerCase() }),
      grupo: 'tela',
      termos: [...TERMOS_DE_TELA(), ...sinonimos(chave('lista campanhas'))],
      peso: ctx.cid === null ? 1 : 0,
      faz: () => navega({ tela: 'campanhas' }),
    },
    {
      id: 'tela:descobrir',
      rotulo: t('Descobrir {{x}}', { x: Vm('campanhas').toLowerCase() }),
      grupo: 'tela',
      termos: [...TERMOS_DE_TELA(), ...sinonimos(chave('abertas procurar mesas'))],
      sugerido: ctx.cid === null,
      faz: () => navega({ tela: 'campanhas', sub: 'descobrir' }),
    },
    link('site:inicio', t('Página inicial'), doSite('/'), sinonimos(chave('inicio site'))),
    link('site:novidades', t('Novidades'), doSite('/novidades'), sinonimos(chave('atualizacoes mudancas'))),
    link('site:guias', t('Guias do Grimório'), doSite('/guias/'), sinonimos(chave('ajuda artigos'))),
  ]
  return l
}

function social(): Comando[] {
  const l: Comando[] = [
    {
      id: 'social:amigos',
      rotulo: t('Abrir amigos'),
      grupo: 'acao',
      termos: sinonimos(chave('amigos conversa mensagens grupos chat')),
      sugerido: true,
      faz: () => abrePainelSocial(null),
    },
  ]
  if (!rodandoInstalado())
    l.push({
      id: 'app:instalar',
      rotulo: t('Instalar o app'),
      grupo: 'acao',
      termos: sinonimos(chave('aplicativo celular atalho')),
      faz: () => quieto(import('@/features/install/install-window').then((m) => m.abreInstalar())),
    })
  return l
}

/* ---------- FONTE ---------- */

export function comandosDoGrimorio(ctx: ContextoComando, q: string): Comando[] {
  const vocab = vocabAgora()
  const l: Comando[] = []
  if (ctx.cid !== null) {
    l.push(...dados(q), ...trilha(), ...cafe(q))
    if (ctx.mestre) l.push(...doMestre(ctx.cid, vocab))
    l.push(...telasDaCampanha(ctx.cid, ctx.mestre, vocab))
  }
  l.push(...social(), ...telasDeAjustes(ctx, vocab), ...telasGerais(ctx, vocab.Vm))
  if (ctx.admin) l.push(...administracao(ctx.cid, vocab.Vm))
  return l
}

let ligado = false

export function ligaComandosDoGrimorio(): void {
  if (ligado) return
  ligado = true
  registraComandos(comandosDoGrimorio)
}
