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

const quieto = (p: Promise<unknown>): void => {
  p.catch(() => undefined)
}

/* ---------- DADOS ---------- */

const DADOS_COMUNS = [20, 6, 4, 8, 10, 12, 100]

function dados(q: string): Comando[] {
  const l: Comando[] = DADOS_COMUNS.map((lados) => ({
    id: 'dado:d' + lados,
    rotulo: 'Rolar d' + lados,
    grupo: 'acao',
    termos: ['dado', 'dados', 'rolar', 'rolagem'],
    peso: lados === 20 ? 3 : 0,
    sugerido: lados === 20,
    faz: () => abrirDados({ lados, auto: true }),
  }))
  const f = formulaDaBusca(q)
  if (f && !/^d\d+$/.test(f)) {
    l.unshift({
      id: 'dado:f:' + f,
      rotulo: 'Rolar ' + f,
      grupo: 'acao',
      termos: ['dado', 'rolar', f],
      peso: 5,
      faz: () => abrirDados({ formula: f, auto: true }),
    })
  }
  l.push(
    {
      id: 'dado:janela',
      rotulo: 'Abrir os dados',
      grupo: 'acao',
      termos: ['rolar', 'formula', 'dado'],
      faz: () => abrirDados(),
    },
    {
      id: 'dado:painel',
      rotulo: 'Deixar as rolagens na tela',
      grupo: 'acao',
      termos: ['rolagens', 'historico', 'dados'],
      faz: () => alternaPainelRolagens(),
    },
  )
  return l
}

/* ---------- TRILHA ---------- */

function trilha(): Comando[] {
  const p = playerAgora()
  const termos = ['musica', 'som', 'trilha', 'faixa', 'tocar', 'pausar']
  let principal: Comando
  if (p.nome && p.tocando)
    principal = { id: 'trilha:pausa', rotulo: 'Pausar a trilha', grupo: 'acao', termos, faz: alternaPausa }
  else if (p.nome)
    principal = { id: 'trilha:retoma', rotulo: 'Retomar a trilha', grupo: 'acao', termos, faz: alternaPausa }
  else
    principal = {
      id: 'trilha:mundo',
      rotulo: 'Tocar a trilha do mundo',
      grupo: 'acao',
      termos,
      faz: () => quieto(tocarMundo()),
    }
  const l: Comando[] = [
    principal,
    {
      id: 'trilha:janela',
      rotulo: 'Abrir a trilha sonora',
      grupo: 'acao',
      termos: ['musica', 'som', 'faixas'],
      faz: () => quieto(import('@/features/soundtrack/soundtrack').then((m) => m.abrirTrilha())),
    },
  ]
  if (p.nome) l.push({ id: 'trilha:parar', rotulo: 'Parar a trilha', grupo: 'acao', termos, faz: parar })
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
      rotulo: 'Nova ' + vmin('sessao'),
      grupo: 'acao',
      termos: ['criar', 'sessao', V('sessao')],
      peso: 2,
      faz: () => quieto(import('@/features/sessions/session-list').then((m) => m.editarSessao(null))),
    })
    const vez = sessaoDaVez(guia.sessoes)
    if (vez)
      l.push({
        id: 'sessao:vez',
        rotulo: 'Abrir a ' + vmin('sessao') + ' da vez',
        grupo: 'acao',
        dica: Vm('sessao') + ' ' + (vez.numero ?? '') + (vez.titulo ? ' · ' + vez.titulo : ''),
        termos: ['proxima', 'atual', 'sessao', V('sessao')],
        peso: 2,
        sugerido: true,
        faz: () => navega({ tela: 'campanha', cid, view: 'sessao', sub: vez.id, extra: '' }),
      })
  }
  l.push(
    {
      id: 'mesa:liberar',
      rotulo: 'Mostrar aos ' + vmin('jogadores'),
      grupo: 'acao',
      termos: ['liberar', 'revelar', 'mesa', 'evidencia', V('evidencias')],
      peso: 1,
      sugerido: true,
      faz: () => {
        const sessaoId = sessaoAberta()
        const titulo = 'Mostrar aos ' + vmin('jogadores')
        quieto(import('@/features/table/release').then((m) => m.abrirLiberar({ sessaoId, titulo })))
      },
    },
    {
      id: 'mesa:convidar',
      rotulo: 'Adicionar ' + vmin('jogadores'),
      grupo: 'acao',
      termos: ['convite', 'convidar', 'link', 'jogadores', 'amigos'],
      faz: () => quieto(import('@/features/table/add-players').then((m) => m.abreAdicionarJogadores(cid))),
    },
    {
      id: 'dado:pedir',
      rotulo: 'Pedir teste à ' + vmin('mesa'),
      grupo: 'acao',
      termos: ['rolagem', 'dado', 'teste'],
      faz: () => pedirTeste(),
    },
    {
      id: 'mapa:novo',
      rotulo: 'Novo ' + vmin('mapa'),
      grupo: 'acao',
      termos: ['criar', 'mapa', V('mapa'), 'masmorra', 'molde'],
      faz: () => {
        navega({ tela: 'campanha', cid, view: 'mapa', sub: '', extra: '' })
        quieto(import('@/features/map/map-templates-gallery').then((m) => m.abrirMoldes()))
      },
    },
  )
  return l
}

/* ---------- TELAS ---------- */

const TERMOS_DE_TELA = ['ir', 'abrir', 'ver', 'aba', 'tela']

function rotaDaCampanha(cid: number, view: Extract<Rota, { tela: 'campanha' }>['view'], sub = ''): Rota {
  return { tela: 'campanha', cid, view, sub, extra: '' }
}

function tela(id: string, rotulo: string, rota: Rota, peso = 0): Comando {
  return { id, rotulo, grupo: 'tela', termos: TERMOS_DE_TELA, peso, faz: () => navega(rota) }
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
  const partes: [string, string][] = [
    ...(['personagens', 'npcs', 'locais', 'pistas'] as TipoElenco[]).map((k): [string, string] => [k, Vm(EL[k].vocs)]),
    ['fichas', Vm('fichas')],
  ]
  for (const [k, r] of partes) l.push(tela('tela:elenco:' + k, 'Elenco › ' + r, rotaDaCampanha(cid, 'elenco', k)))
  return l
}

type Ajuste = [id: string, rotulo: string, termos?: string[], sub?: string]

function ajustes(ctx: ContextoComando, { Vm, vmin }: Vocab): Ajuste[] {
  const l: Ajuste[] = []
  if (ctx.mestre && ctx.cid !== null)
    l.push(
      ['geral', 'Geral da ' + vmin('campanha'), ['campanha', 'nome', 'titulo', 'sistema', 'capa']],
      ['divulgacao', 'Divulgação', ['descobrir', 'publica', 'aberta', 'vagas']],
      ['jogadores', Vm('jogadores') + ' e convites', ['convite', 'jogadores', 'membros', 'pedidos', 'mesa']],
      ['avancado', 'Avançado', ['pacote', 'exportar', 'importar', 'apagar', 'campanha']],
      ['vocab', 'Vocabulário', ['termos', 'nomes', 'palavras'], 'avancado'],
      ['busca', 'Opções da busca', ['assuntos', 'sinonimos'], 'avancado'],
    )
  l.push(
    ['aparencia', 'Aparência', ['tema', 'cores', 'claro', 'escuro']],
    ['movimento', 'Imersão', ['movimento', 'animacao', 'efeitos', 'epico']],
    ['notificacoes', 'Notificações', ['push', 'email', 'avisos']],
    ['privacidade', 'Privacidade e acessibilidade', ['metricas', 'atalhos', 'som']],
  )
  if (ctx.cid !== null) l.push(['tours', 'Tours', ['ajuda', 'tutorial', 'guia']])
  l.push(
    ['conta', 'Conta', ['senha', 'email', 'perfil', 'foto', 'login']],
    ['suporte', 'Suporte', ['ajuda', 'mensagem', 'problema']],
    ['sobre', 'Sobre o Grimório', ['instalar', 'apoiar', 'versao']],
  )
  return l
}

function administracao(cid: number | null, Vm: Vocab['Vm']): Comando[] {
  const l: Ajuste[] = [
    ['visao-geral', 'Visão geral', ['sistema']],
    ['contas', 'Contas', ['usuarios']],
    ['campanhas', Vm('campanhas')],
    ['modelos', 'Modelos de campanha', ['pacotes']],
    ['chamados', 'Mensagens de suporte', ['chamados']],
    ['integracoes', 'Integrações', ['ia', 'smtp', 'discord', 'google']],
    ['uso', 'Uso', ['metricas']],
    ['bestiario', 'Bestiário de efeitos', ['efeitos']],
  ]
  return l.map(([id, rotulo, termos = []]) => ({
    id: 'admin:' + id,
    rotulo: 'Administração › ' + rotulo,
    grupo: 'tela',
    termos: ['administracao', 'sistema', ...termos],
    faz: () => navega(atualizaRota(rotaDoAjuste(cid, id))),
  }))
}

function rotaDoAjuste(cid: number | null, sub: string): Rota {
  return cid === null ? { tela: 'configuracoes', sub } : rotaDaCampanha(cid, 'ajustes', sub)
}

function telasDeAjustes(ctx: ContextoComando, vocab: Vocab): Comando[] {
  const l: Comando[] = ajustes(ctx, vocab).map(([id, rotulo, termos = [], sub = id]) => ({
    id: 'ajuste:' + id,
    rotulo: 'Configurações › ' + rotulo,
    grupo: 'tela',
    termos: ['configuracoes', 'ajustes', 'opcoes', ...termos],
    faz: () => navega(atualizaRota(rotaDoAjuste(ctx.cid, sub))),
  }))
  l.push({
    id: 'conta:conquistas',
    rotulo: 'Ver conquistas',
    grupo: 'acao',
    termos: ['conquistas', 'insignias', 'perfil', 'niveis'],
    faz: () => quieto(import('@/features/social/achievements').then((m) => m.abreConquistas(null))),
  })
  l.unshift({
    id: 'ajuste:tema',
    rotulo: 'Trocar o tema',
    grupo: 'acao',
    termos: ['tema', 'aparencia', 'cores', 'visual'],
    sugerido: true,
    faz: () => navega(atualizaRota(rotaDoAjuste(ctx.cid, 'aparencia'))),
  })
  return l
}

function link(id: string, rotulo: string, href: string, termos: string[] = []): Comando {
  return { id, rotulo, grupo: 'tela', termos: [...TERMOS_DE_TELA, ...termos], faz: () => location.assign(href) }
}

function telasGerais(ctx: ContextoComando, Vm: Vocab['Vm']): Comando[] {
  const l: Comando[] = [
    {
      id: 'tela:campanhas',
      rotulo: 'Minhas ' + Vm('campanhas').toLowerCase(),
      grupo: 'tela',
      termos: [...TERMOS_DE_TELA, 'lista', 'campanhas'],
      peso: ctx.cid === null ? 1 : 0,
      faz: () => navega({ tela: 'campanhas' }),
    },
    {
      id: 'tela:descobrir',
      rotulo: 'Descobrir ' + Vm('campanhas').toLowerCase(),
      grupo: 'tela',
      termos: [...TERMOS_DE_TELA, 'abertas', 'procurar', 'mesas'],
      sugerido: ctx.cid === null,
      faz: () => navega({ tela: 'campanhas', sub: 'descobrir' }),
    },
    link('site:inicio', 'Página inicial', '/inicio', ['inicio', 'site']),
    link('site:novidades', 'Novidades', '/novidades', ['atualizacoes', 'mudancas']),
    link('site:guias', 'Guias do Grimório', '/guias/', ['ajuda', 'artigos']),
  ]
  return l
}

function social(): Comando[] {
  const l: Comando[] = [
    {
      id: 'social:amigos',
      rotulo: 'Abrir amigos',
      grupo: 'acao',
      termos: ['amigos', 'conversa', 'mensagens', 'grupos', 'chat'],
      sugerido: true,
      faz: () => abrePainelSocial(null),
    },
  ]
  if (!rodandoInstalado())
    l.push({
      id: 'app:instalar',
      rotulo: 'Instalar o app',
      grupo: 'acao',
      termos: ['aplicativo', 'celular', 'atalho'],
      faz: () => quieto(import('@/features/install/install-window').then((m) => m.abreInstalar())),
    })
  return l
}

/* ---------- FONTE ---------- */

export function comandosDoGrimorio(ctx: ContextoComando, q: string): Comando[] {
  const vocab = vocabAgora()
  const l: Comando[] = []
  if (ctx.cid !== null) {
    l.push(...dados(q), ...trilha())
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
