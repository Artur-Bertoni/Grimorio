import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { useCallback, useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { lojaGuia } from '@/shared/state/guide'
import { distTexto, encaixa, formaAberta, num, type Elemento, type MarcaToken, type Xy } from './map-geometry'
import { CAMADAS, CORES, PAREDES, PONTAS, TAMANHOS } from './map-options'
import {
  camadaDe,
  camadaNome,
  encaixando,
  gm,
  grade,
  guardaElemento,
  lado,
  MP,
  unidade,
  variantesDe,
  visaoPadrao,
} from './map-state'
import {
  apagaMapa,
  criaDesenho,
  criaElemento,
  criaMapa,
  desfaz,
  mudaElemento,
  removeElemento,
  salvaMapa,
} from './map-actions'
import { IMG } from '@/shared/lib/media'
import { txt } from '@/features/sessions/session-state'
import {
  carregaFichas,
  conteudoDe,
  fichasDaCampanha,
  iconeDe,
  variantesDe as variantesDaFicha,
  type FichaResumo,
} from '@/features/sheets/sheets'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { escolheDaLista } from '@/shared/layers/chooser'
import { confirmar } from '@/shared/layers/confirm'
import { aviso, janela, menu } from '@/shared/layers/layers'
import { abrirFichaPorId } from '@/features/sheets/sheet'
import { formulario, type CampoForm } from '@/shared/forms/form'

type Membro = { usuarioId: number; nome?: string; login: string; papel: string }

function cid(): number {
  return lojaApp.get().cid ?? 0
}

function quieto(p: Promise<unknown>): void {
  p.catch(() => undefined)
}

function numero(v: unknown, padrao = 0): number {
  const n = Number((typeof v === 'number' || typeof v === 'string' ? String(v) : '').replace(',', '.'))
  return Number.isFinite(n) ? n : padrao
}

function numeroValido(v: unknown): string {
  const n = numero(v, Number.NaN)
  return Number.isFinite(n) && n > 0 ? '' : 'Use um número maior que zero, como 1,5.'
}

function avisaTrancado(rot: string): void {
  aviso(
    'Está ' + rot + ': desmarque “' + rot.charAt(0).toUpperCase() + rot.slice(1) + '” para salvar mudanças.',
    'aviso',
  )
}

function camposDeMarcas(): CampoForm {
  return {
    k: 'marcas',
    rot: 'Marcas (condições, efeitos, status)',
    tipo: 'grupo',
    um: 'marca',
    novo: () => ({ t: '', c: 'aviso' }),
    campos: [
      { k: 't', rot: 'Marca', ph: 'Envenenado, Concentrado…' },
      { k: 'c', rot: 'Cor', tipo: 'sel', ops: CORES },
    ],
  }
}

function marcasLimpas(l: unknown): MarcaToken[] {
  return (Array.isArray(l) ? (l as MarcaToken[]) : [])
    .filter((m) => String(m.t || '').trim())
    .map((m) => ({ t: String(m.t).trim(), c: m.c }))
}

/* ---------- MAPA ---------- */

function opcoesCena(): [string, string][] {
  const { Vm } = vocabAgora()
  const ops: [string, string][] = [['', 'Nenhuma']]
  const g = lojaGuia.get().guia
  g?.sessoes.forEach((s, i) => {
    for (const c of s.cenas)
      ops.push([c.id, Vm('sessao') + ' ' + (s.numero ?? i + 1) + ' · ' + (txt(c.titulo) || txt(c.n) || Vm('cena'))])
  })
  return ops
}

type CopiaMapa = {
  nome: string
  imagem: string
  tipo: string
  tam: number
  opac: number
  colunas: number
  linhas: number
  ox: number
  oy: number
  escala: string
  unidade: string
  diagonal: string
  quem: string
  limite: string
  cenaId: string
}

export function editaMapa(origem?: Element | null): void {
  const m = MP.mapa
  if (!m) return
  const { Vm, vmin } = vocabAgora()
  const g = m.grid ?? {}
  const r = m.regras ?? {}
  const T = num(g.tam, 70)
  const copia: CopiaMapa = {
    nome: m.nome,
    imagem: m.imagem ?? '',
    tipo: g.tipo || 'quadrado',
    tam: T,
    opac: Math.round(num(g.opac, 0.35) * 100),
    colunas: Math.max(1, Math.round(m.largura / T)),
    linhas: Math.max(1, Math.round(m.altura / T)),
    ox: num(g.ox, 0),
    oy: num(g.oy, 0),
    escala: String(g.escala ?? 1.5).replace('.', ','),
    unidade: g.unidade ?? 'm',
    diagonal: g.diagonal || '121',
    quem: r.quem || 'dono',
    limite: r.limite || 'aviso',
    cenaId: m.cenaId ?? '',
  }
  const tamanho: CampoForm[] = m.imagem
    ? []
    : [
        {
          k: 'colunas',
          rot: 'Casas na largura',
          tipo: 'num',
          obrig: true,
          dica: 'Sem imagem, o tamanho do ' + vmin('mapa') + ' é o da grade.',
        },
        { k: 'linhas', rot: 'Casas na altura', tipo: 'num', obrig: true },
      ]
  formulario<CopiaMapa>(
    'Editar · ' + vmin('mapa'),
    [
      { k: 'nome', rot: 'Nome', obrig: true },
      { k: 'cenaId', rot: Vm('cena') + ' ligada', tipo: 'sel', ops: opcoesCena() },
      { k: 'imagem', rot: 'Imagem do ' + vmin('mapa'), tipo: 'img' },
      ...tamanho,
      { tipo: 'secao', rot: 'Grade' },
      {
        k: 'tipo',
        rot: 'Formato',
        tipo: 'sel',
        larg: 'p',
        ops: [
          ['quadrado', 'Quadrada'],
          ['hex', 'Hexagonal'],
          ['nenhum', 'Sem grade'],
        ],
      },
      { k: 'tam', rot: 'Casa (px)', tipo: 'num', dica: 'Ajuste até a grade cobrir as casas desenhadas na imagem.' },
      { k: 'opac', rot: 'Opacidade (%)', tipo: 'num', dica: '0 esconde a grade.' },
      { tipo: 'secao', rot: 'Medida' },
      { k: 'escala', rot: 'Cada casa vale', valida: numeroValido, ph: '1,5', larg: 'p' },
      { k: 'unidade', rot: 'Unidade', ph: 'm, pés, km', larg: 'p' },
      {
        k: 'diagonal',
        rot: 'Diagonal',
        tipo: 'sel',
        ops: [
          ['121', 'Alternada: 1, 2, 1…'],
          ['1', 'Uma casa por casa'],
          ['eu', 'Em linha reta'],
        ],
        dica: 'Como a régua e o deslocamento contam a diagonal. No hexágono conta-se hexágono a hexágono.',
      },
      { tipo: 'secao', rot: 'Turno' },
      {
        k: 'quem',
        rot: 'Quem move os ' + vmin('tokens'),
        tipo: 'sel',
        ops: [
          ['dono', 'Cada ' + vmin('jogador') + ' move só o seu'],
          ['todos', 'Qualquer ' + vmin('jogador') + ' move qualquer um'],
        ],
        dica:
          'O ' + vmin('mestre') + ' move todos. Um ' + vmin('token') + ' também pode ser liberado no formulário dele.',
      },
      {
        k: 'limite',
        rot: 'Passou do deslocamento',
        tipo: 'sel',
        ops: [
          ['aviso', 'Só avisa'],
          ['bloqueio', 'Não deixa mover'],
        ],
        dica:
          'Vale para os ' + vmin('tokens') + ' com deslocamento por turno. O ' + vmin('mestre') + ' nunca é barrado.',
      },
      { k: 'ox', rot: 'Deslocar a grade na horizontal (px)', tipo: 'num', larg: 'm', av: true },
      {
        k: 'oy',
        rot: 'Deslocar a grade na vertical (px)',
        tipo: 'num',
        larg: 'm',
        av: true,
        dica: 'Para alinhar a grade com a imagem.',
      },
    ],
    copia,
    {
      origem,
      rotRemover: 'Apagar ' + vmin('mapa'),
      salvar: (c) => {
        const t = num(c.tam, 70) || 70
        const dim = c.imagem
          ? {}
          : {
              largura: Math.round(Math.max(1, num(c.colunas, 1)) * t),
              altura: Math.round(Math.max(1, num(c.linhas, 1)) * t),
            }
        quieto(
          salvaMapa({
            ...dim,
            nome: c.nome,
            imagem: c.imagem || '',
            cenaId: c.cenaId || '',
            regras: { ...m.regras, quem: c.quem, limite: c.limite },
            grid: {
              tipo: c.tipo,
              tam: t,
              ox: num(c.ox, 0),
              oy: num(c.oy, 0),
              opac: Math.min(100, Math.max(0, num(c.opac, 35))) / 100,
              escala: String(c.escala || '1.5').replace(',', '.'),
              unidade: c.unidade || '',
              diagonal: c.diagonal || '121',
            },
          }),
        )
      },
      remover: () => {
        void confirmar(
          'O ' +
            vmin('mapa') +
            ' ' +
            m.nome +
            ' e todos os ' +
            vmin('tokens') +
            ' dele somem. A imagem continua na Biblioteca.',
          {
            titulo: 'Apagar este ' + vmin('mapa') + '?',
            sim: 'Apagar',
          },
        ).then((sim) => {
          if (sim) quieto(apagaMapa(m.id))
        })
      },
    },
  )
}

export function novoMapaBranco(voltar?: () => void): void {
  const { vmin } = vocabAgora()
  formulario(
    'Novo ' + vmin('mapa') + ' em branco',
    [{ k: 'nome', rot: 'Nome', obrig: true, ph: 'Taverna, masmorra, cidade…', dica: 'Começa com 30 por 20 casas.' }],
    { nome: '' },
    {
      rotSalvar: 'Criar',
      voltar,
      salvar: (c) => {
        quieto(criaMapa({ nome: c.nome }))
      },
    },
  )
}

export function novoMapaImagem(voltar?: () => void): void {
  const { vmin } = vocabAgora()
  formulario(
    'Novo ' + vmin('mapa'),
    [
      { k: 'nome', rot: 'Nome', obrig: true, ph: 'Taverna, masmorra, cidade…' },
      {
        k: 'imagem',
        rot: 'Imagem do ' + vmin('mapa'),
        tipo: 'img',
        dica: 'Sem imagem, o ' + vmin('mapa') + ' nasce em branco, com 30 por 20 casas.',
      },
    ],
    { nome: '', imagem: '' },
    {
      rotSalvar: 'Criar',
      voltar,
      salvar: (c) => {
        quieto(criaMapa({ nome: c.nome, imagem: c.imagem || '' }))
      },
    },
  )
}

/* ---------- TOKEN NOVO ---------- */

function meioDaTela(centro: Xy | null): { x?: number; y?: number } {
  if (!centro) return {}
  const s = encaixa(centro.x, centro.y, 1, grade())
  return { x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10 }
}

function tokenAvulso(centro: Xy | null): void {
  const { vmin } = vocabAgora()
  formulario(
    'Novo ' + vmin('token'),
    [
      { k: 'nome', rot: 'Nome', obrig: true },
      { k: 'img', rot: 'Imagem', tipo: 'img' },
      { k: 'tam', rot: 'Tamanho', tipo: 'sel', ops: TAMANHOS },
      { k: 'visivel', rot: 'Visível para os ' + vmin('jogadores'), tipo: 'check' },
    ],
    { nome: '', img: '', tam: '1', visivel: true },
    {
      rotSalvar: 'Adicionar no ' + vmin('mapa'),
      salvar: (c) => {
        quieto(
          criaElemento({
            visivel: !!c.visivel,
            dados: { ...meioDaTela(centro), nome: c.nome, img: c.img || '', tam: Number(c.tam) || 1 },
          }),
        )
      },
    },
  )
}

function vidaDaFicha(f: FichaResumo): Record<string, unknown> {
  const bs = conteudoDe(f).campos.filter((c) => c.tipo === 'barra' && numero(c.max) > 0)
  const c = bs.find((x) => /vida|pv|hp/i.test(x.rot)) ?? bs[0]
  return c ? { vidaMax: numero(c.max), vida: numero(c.val), vidaCampo: c.rot } : {}
}

function visaoDaFicha(f: FichaResumo): Record<string, unknown> {
  const v = conteudoDe(f).visao
  return v == null || String(v) === '' ? {} : { visaoFicha: Math.max(0, numero(v)) }
}

async function tokenDeFicha(centro: Xy | null, origem: Element | null): Promise<void> {
  const { vmin } = vocabAgora()
  let fs: FichaResumo[]
  try {
    fs = await carregaFichas(cid())
  } catch (e) {
    aviso(mensagemDeErro(e) || 'Não consegui ler as ' + vmin('fichas'), 'erro')
    return
  }
  const id = await escolheDaLista(
    'Escolher a ' + vmin('ficha'),
    fs.map((f) => ({ id: f.id, nome: f.nome, sub: f.dono || '', img: iconeDe(f) })),
    'Nenhuma ' + vmin('ficha') + ' nesta ' + vmin('campanha') + ' ainda.',
    origem,
  )
  const f = fs.find((x) => String(x.id) === id)
  if (!f) return
  const c = conteudoDe(f)
  quieto(
    criaElemento({
      dados: {
        ...meioDaTela(centro),
        nome: f.nome,
        img: variantesDaFicha(c)[0]?.img || c.img || '',
        fichaId: f.id,
        vinculo: true,
        ...vidaDaFicha(f),
        ...visaoDaFicha(f),
      },
    }),
  )
}

async function tokenDeNpc(centro: Xy | null, origem: Element | null): Promise<void> {
  const { Vm, vmin } = vocabAgora()
  const npcs = lojaGuia.get().guia?.elenco.npcs ?? []
  const id = await escolheDaLista(
    'Escolher o ' + vmin('npc'),
    npcs.map((n) => ({
      id: n.id,
      nome: n.nome || Vm('npc'),
      img: typeof n.img === 'string' && n.img ? IMG(n.img, 'mini') : '',
    })),
    'Nenhum ' + vmin('npc') + ' no elenco ainda.',
    origem,
  )
  const n = npcs.find((x) => String(x.id) === id)
  if (!n) return
  try {
    await criaElemento({
      visivel: false,
      camada: 'npcs',
      dados: {
        ...meioDaTela(centro),
        nome: n.nome || Vm('npc'),
        img: typeof n.img === 'string' ? n.img : '',
        npcId: n.id,
        elencoId: String(n.id),
      },
    })
    aviso(Vm('token') + ' posto escondido. Mostre aos ' + vmin('jogadores') + ' no formulário dele.', 'ok')
  } catch {
    return
  }
}

export function novoToken(ancora: HTMLElement, centro: Xy | null): void {
  const { Vm, vmin } = vocabAgora()
  menu(
    ancora,
    'De onde vem o ' + vmin('token'),
    [
      { valor: 'avulso', rotulo: Vm('token') + ' avulso', dica: 'Nome e imagem à sua escolha' },
      { valor: 'ficha', rotulo: 'De uma ' + vmin('ficha'), dica: 'Fica com quem é dono da ' + vmin('ficha') },
      { valor: 'npc', rotulo: 'De um ' + vmin('npc') + ' do elenco', dica: 'Nasce escondido dos ' + vmin('jogadores') },
    ],
    (v) => {
      if (v === 'avulso') tokenAvulso(centro)
      else if (v === 'ficha') void tokenDeFicha(centro, ancora)
      else void tokenDeNpc(centro, ancora)
    },
  )
}

/* ---------- TOKEN ---------- */

async function opcoesDono(): Promise<[string, string][]> {
  const { vmin } = vocabAgora()
  const base: [string, string][] = [['0', 'Só o ' + vmin('mestre')]]
  try {
    const ms = await api<Membro[]>('/api/campanhas/' + cid() + '/membros')
    return base.concat(
      (ms ?? [])
        .filter((x) => x.papel !== 'MESTRE')
        .map((x): [string, string] => [String(x.usuarioId), x.nome || x.login]),
    )
  } catch {
    return base
  }
}

async function trocaFichaDoToken(e: Elemento, antes: string, depois: string): Promise<void> {
  if (antes === depois) return
  const { Vm, vmin } = vocabAgora()
  const base = '/api/c/' + cid() + '/fichas/'
  try {
    if (antes) await api(base + antes + '/tokens/' + e.id, { method: 'DELETE' })
    const r = depois
      ? await api<Elemento>(base + depois + '/tokens', { method: 'POST', body: { mapa: MP.id, elemento: e.id } })
      : null
    if (r?.id) guardaElemento(r)
    else {
      const { fichaId: _f, vinculo: _v, vars: _r, variante: _x, ...resto } = e.dados
      guardaElemento({ ...e, dados: resto })
    }
    aviso(
      depois ? Vm('token') + ' ligado à ' + vmin('ficha') + '.' : Vm('token') + ' desligado da ' + vmin('ficha') + '.',
      'ok',
    )
  } catch (err) {
    aviso(mensagemDeErro(err), 'erro')
  }
}

type CopiaToken = {
  nome: string
  ficha: string
  variante: string
  img: string
  tam: string
  rot: number
  desl: number
  visao: number | null
  dono: string
  visivel: boolean
  livre: boolean
  vinculo: boolean
  camada: string
  bloqueado: boolean
  vidaMax: number
  vida: number
  vidaPublica: boolean
  marcas: MarcaToken[]
}

function camposDoToken(e: Elemento, donos: [string, string][]): CampoForm[] {
  const { Vm, vmin } = vocabAgora()
  const d = e.dados
  const vars = variantesDe(e)
  const un = unidade() || 'unidades do ' + vmin('mapa')
  const aparencia: CampoForm =
    vars.length > 1
      ? {
          k: 'variante',
          rot: 'Variação',
          tipo: 'sel',
          ops: vars.map((v, i): [string, string] => [v.id, v.nome || 'Variação ' + (i + 1)]),
          dica:
            'A imagem vem da ' +
            vmin('ficha') +
            '. No ' +
            vmin('mapa') +
            ', a faixa em cima do ' +
            vmin('token') +
            ' selecionado troca com um clique.',
        }
      : { k: 'img', rot: 'Imagem', tipo: 'img' }
  const campos: CampoForm[] = [
    { k: 'nome', rot: 'Nome', obrig: true },
    {
      k: 'ficha',
      rot: Vm('ficha'),
      tipo: 'sel',
      ops: [['', 'Nenhuma'] as [string, string]].concat(
        fichasDaCampanha(cid()).map((f): [string, string] => [
          String(f.id),
          f.nome + (f.jogador ? ' · ' + (f.dono ?? '') : ''),
        ]),
      ),
      dica: 'O ' + vmin('token') + ' acompanha a ' + vmin('ficha') + ' e passa a ser de quem é dono dela.',
    },
    aparencia,
    { k: 'tam', rot: 'Tamanho', tipo: 'sel', ops: TAMANHOS, larg: 'p' },
    { tipo: 'secao', rot: 'Vida e marcas' },
    { k: 'vida', rot: 'Vida atual', tipo: 'num' },
    { k: 'vidaMax', rot: 'Vida máxima', tipo: 'num', dica: '0 tira a barra de vida.' },
    { k: 'vidaPublica', rot: 'Os ' + vmin('jogadores') + ' veem a vida', tipo: 'check' },
    camposDeMarcas(),
    { tipo: 'secao', rot: 'Movimento e visão' },
    {
      k: 'desl',
      rot: 'Deslocamento',
      tipo: 'num',
      ph: un,
      dica: 'Quanto anda por turno, em ' + un + '. 0 é sem limite.',
    },
    { k: 'visao', rot: 'Visão (casas)', tipo: 'num', dica: 'Vazio usa o padrão (' + visaoPadrao() + '). 0 é cego.' },
    {
      k: 'dono',
      rot: 'Quem controla',
      tipo: 'sel',
      ops: donos,
      dica:
        'Com a iniciativa em andamento, o ' +
        vmin('jogador') +
        ' só move o ' +
        vmin('token') +
        ' na vez da entrada que aponta para ele.',
    },
    { k: 'visivel', rot: 'Visível para os ' + vmin('jogadores'), tipo: 'check' },
    { k: 'livre', rot: 'Qualquer ' + vmin('jogador') + ' pode mover', tipo: 'check' },
    {
      k: 'rot',
      rot: 'Rotação (graus)',
      tipo: 'num',
      av: true,
      dica: 'Para onde o ' + vmin('token') + ' está virado; 0 é para cima.',
    },
    {
      k: 'camada',
      rot: 'Camada',
      tipo: 'sel',
      av: true,
      ops: CAMADAS.map((c): [string, string] => [c, camadaNome(c)]),
    },
    {
      k: 'bloqueado',
      rot: 'Trancado',
      tipo: 'check',
      av: true,
      dica: 'Trancado, ninguém move nem edita este ' + vmin('token') + ', nem você, até destrancar.',
    },
  ]
  if (d.fichaId != null)
    campos.push({ k: 'vinculo', rot: 'Segue a ' + vmin('ficha') + ' de origem', tipo: 'check', av: true })
  return campos
}

async function editaToken(e: Elemento, origem?: Element | null): Promise<void> {
  if (!gm()) return
  const [donos] = await Promise.all([opcoesDono(), carregaFichas(cid()).catch(() => [])])
  const { vmin } = vocabAgora()
  const d = e.dados
  const vars = variantesDe(e)
  if (!donos.some((o) => o[0] === String(e.dono ?? 0))) donos.push([String(e.dono), 'Outra pessoa'])
  const tam = TAMANHOS.some((o) => Number(o[0]) === Number(d.tam)) ? String(Number(d.tam)) : '1'
  const fichaAntes = d.fichaId == null ? '' : String(d.fichaId)
  const copia: CopiaToken = {
    nome: d.nome ?? '',
    ficha: fichaAntes,
    variante: d.variante || vars[0]?.id || '',
    img: d.img ?? '',
    tam,
    rot: num(d.rot, 0),
    desl: num(d.desl, 0),
    visao: d.visao ?? null,
    dono: String(e.dono ?? 0),
    visivel: e.visivel !== false,
    livre: !!d.livre,
    vinculo: d.vinculo !== false,
    camada: camadaDe(e),
    bloqueado: !!e.bloqueado,
    vidaMax: num(d.vidaMax, 0),
    vida: num(d.vida, 0),
    vidaPublica: !!d.vidaPublica,
    marcas: (d.marcas ?? []).map((m) => ({ t: m.t, c: m.c })),
  }
  const fichaId = d.fichaId
  formulario<CopiaToken>('Editar · ' + vmin('token'), camposDoToken(e, donos), copia, {
    origem,
    rotRemover: 'Remover do ' + vmin('mapa'),
    acao:
      fichaId == null
        ? undefined
        : {
            rot: 'Abrir a ' + vmin('ficha'),
            faz: () => {
              void abrirFichaPorId(cid(), fichaId)
            },
          },
    salvar: (c) => {
      if (e.bloqueado && c.bloqueado) {
        avisaTrancado('trancado')
        return
      }
      const aparencia = vars.length > 1 ? { variante: c.variante } : { img: c.img || '' }
      const visao = c.visao == null || String(c.visao) === '' ? null : Math.max(0, numero(c.visao))
      mudaElemento(e, {
        dono: Number(c.dono) || 0,
        visivel: !!c.visivel,
        camada: c.camada,
        bloqueado: !!c.bloqueado,
        dados: {
          nome: c.nome,
          ...aparencia,
          tam: Number(c.tam) || 1,
          rot: numero(c.rot),
          desl: Math.max(0, numero(c.desl)),
          visao,
          livre: !!c.livre,
          vinculo: !!c.vinculo,
          vidaMax: Math.max(0, numero(c.vidaMax)),
          vida: Math.max(0, numero(c.vida)),
          vidaPublica: !!c.vidaPublica,
          marcas: marcasLimpas(c.marcas),
        },
      })
        .then(() => trocaFichaDoToken(e, fichaAntes, c.ficha || ''))
        .catch(() => undefined)
    },
    remover: () => {
      void removeElemento(e)
    },
  })
}

export function editaMeuToken(e: Elemento, origem?: Element | null): void {
  if (gm() || !e.meu) return
  const { vmin } = vocabAgora()
  const d = e.dados
  const max = num(d.vidaMax, 0)
  const vars = variantesDe(e)
  const campos: CampoForm[] = []
  if (vars.length > 1)
    campos.push({
      k: 'variante',
      rot: 'Variação',
      tipo: 'sel',
      ops: vars.map((v, i): [string, string] => [v.id, v.nome || 'Variação ' + (i + 1)]),
    })
  if (max > 0) campos.push({ k: 'vida', rot: 'Vida atual (máximo ' + String(max).replace('.', ',') + ')', tipo: 'num' })
  campos.push(camposDeMarcas())
  const fichaId = d.fichaId
  formulario(
    'Seu ' + vmin('token') + ' · ' + (d.nome ?? ''),
    campos,
    {
      variante: d.variante || vars[0]?.id || '',
      vida: num(d.vida, 0),
      marcas: (d.marcas ?? []).map((m) => ({ t: m.t, c: m.c })),
    },
    {
      origem,
      acao:
        fichaId == null
          ? undefined
          : {
              rot: 'Abrir a ' + vmin('ficha'),
              faz: () => {
                void abrirFichaPorId(cid(), fichaId)
              },
            },
      salvar: (c) => {
        const dados: Record<string, unknown> = { marcas: marcasLimpas(c.marcas) }
        if (vars.length > 1) dados.variante = c.variante
        if (max > 0) dados.vida = Math.min(max, Math.max(0, numero(c.vida)))
        quieto(mudaElemento(e, { dados }))
      },
    },
  )
}

/* ---------- PAREDE, NEVOA E DESENHO ---------- */

function editaParede(e: Elemento, origem?: Element | null): void {
  if (!gm()) return
  const d = e.dados
  formulario(
    'Editar · parede',
    [
      {
        k: 'kind',
        rot: 'Tipo',
        tipo: 'sel',
        ops: PAREDES,
        dica: 'Parede barra movimento e visão; janela, só movimento; porta fechada, os dois.',
      },
      { k: 'aberta', rot: 'Porta aberta (só vale para porta)', tipo: 'check' },
      { k: 'bloqueado', rot: 'Trancada', tipo: 'check', dica: 'Ninguém move nem edita até destrancar.' },
    ],
    { kind: d.kind || 'parede', aberta: !!d.aberta, bloqueado: !!e.bloqueado },
    {
      origem,
      rotRemover: 'Remover a parede',
      salvar: (c) => {
        if (e.bloqueado && c.bloqueado) {
          avisaTrancado('trancada')
          return
        }
        quieto(
          mudaElemento(
            e,
            { bloqueado: !!c.bloqueado, dados: { kind: c.kind, aberta: !!c.aberta } },
            'Não consegui salvar a parede',
          ),
        )
      },
      remover: () => {
        void removeElemento(e)
      },
    },
  )
}

function editaFog(e: Elemento, origem?: Element | null): void {
  if (!gm()) return
  const d = e.dados
  const traco = d.forma === 'traco'
  const T = lado()
  const campos: CampoForm[] = [
    {
      k: 'revela',
      rot: 'Revela (desmarcado, cobre de novo)',
      tipo: 'check',
      dica: 'A área mais nova vale sobre as mais antigas.',
    },
    { k: 'bloqueado', rot: 'Trancada', tipo: 'check' },
  ]
  if (traco) {
    campos.splice(
      1,
      0,
      { k: 'casas', rot: 'Diâmetro (casas)', tipo: 'num' },
      { k: 'ponta', rot: 'Formato', tipo: 'sel', ops: PONTAS, larg: 'p' },
      {
        k: 'borda',
        rot: 'Borda',
        tipo: 'sel',
        ops: [
          ['macia', 'Macia'],
          ['firme', 'Firme'],
        ],
        larg: 'p',
      },
    )
  }
  formulario(
    'Editar · ' + (traco ? 'pincel de névoa' : 'área de névoa'),
    campos,
    {
      revela: d.revela !== false,
      bloqueado: !!e.bloqueado,
      casas: Math.round((num(d.larg, 70) / T) * 100) / 100,
      ponta: d.ponta || 'redondo',
      borda: d.suave === false ? 'firme' : 'macia',
    },
    {
      origem,
      rotRemover: 'Remover a área',
      salvar: (c) => {
        if (e.bloqueado && c.bloqueado) {
          avisaTrancado('trancada')
          return
        }
        const dados: Record<string, unknown> = { revela: !!c.revela }
        if (traco) {
          dados.larg = Math.max(4, Math.round((numero(c.casas) || 1) * T))
          dados.ponta = c.ponta
          dados.suave = c.borda !== 'firme'
        }
        quieto(mudaElemento(e, { bloqueado: !!c.bloqueado, dados }, 'Não consegui salvar a área'))
      },
      remover: () => {
        void removeElemento(e)
      },
    },
  )
}

function editaDesenho(e: Elemento, origem?: Element | null): void {
  if (!gm()) return
  const { vmin } = vocabAgora()
  const d = e.dados
  const marca = d.forma === 'marca'
  const cheia = !marca && !formaAberta(d.forma)
  const campos: CampoForm[] = [
    { k: 'rotulo', rot: marca ? 'Texto' : 'Texto no desenho', obrig: marca, ph: marca ? '' : 'Opcional' },
    { k: 'cor', rot: 'Cor', tipo: 'sel', ops: CORES, larg: 'p' },
    { k: 'esp', rot: 'Espessura', tipo: 'num' },
  ]
  if (cheia) campos.push({ k: 'preench', rot: 'Preencher', tipo: 'check' })
  campos.push(
    { k: 'camada', rot: 'Camada', tipo: 'sel', ops: CAMADAS.map((c): [string, string] => [c, camadaNome(c)]) },
    { k: 'visivel', rot: 'Visível para os ' + vmin('jogadores'), tipo: 'check' },
    { k: 'bloqueado', rot: 'Trancado', tipo: 'check', dica: 'Ninguém move nem edita até destrancar.' },
  )
  formulario(
    'Editar · desenho',
    campos,
    {
      rotulo: d.rotulo ?? '',
      cor: d.cor || 'ouro',
      esp: num(d.esp, 3),
      preench: num(d.preench, 0) > 0,
      camada: camadaDe(e),
      visivel: e.visivel !== false,
      bloqueado: !!e.bloqueado,
    },
    {
      origem,
      rotRemover: 'Remover o desenho',
      salvar: (c) => {
        if (e.bloqueado && c.bloqueado) {
          avisaTrancado('trancado')
          return
        }
        quieto(
          mudaElemento(
            e,
            {
              visivel: !!c.visivel,
              camada: c.camada,
              bloqueado: !!c.bloqueado,
              dados: {
                rotulo: c.rotulo || '',
                cor: c.cor,
                esp: Math.min(12, Math.max(1, numero(c.esp) || 3)),
                preench: c.preench ? num(d.preench, 0) || 0.25 : 0,
              },
            },
            'Não consegui salvar o desenho',
          ),
        )
      },
      remover: () => {
        void removeElemento(e)
      },
    },
  )
}

export function novaMarca(p: Xy): void {
  const { vmin } = vocabAgora()
  formulario(
    'Nova marcação',
    [{ k: 'rotulo', rot: 'Texto', obrig: true, ph: 'Armadilha, saída, tesouro…' }],
    { rotulo: '' },
    {
      rotSalvar: 'Adicionar no ' + vmin('mapa'),
      salvar: (c) => {
        criaDesenho('marca', [[p.x, p.y]], c.rotulo)
      },
    },
  )
}

export function editaElemento(e: Elemento, origem?: Element | null): void {
  if (e.tipo === 'DESENHO') editaDesenho(e, origem)
  else if (e.tipo === 'PAREDE') editaParede(e, origem)
  else if (e.tipo === 'FOG') editaFog(e, origem)
  else if (gm()) void editaToken(e, origem)
  else editaMeuToken(e, origem)
}

/* ---------- HISTORICO ---------- */

type LinhaHistorico = {
  seq: number
  operacao: string
  tipo?: string
  nome?: string
  quem?: string
  meu?: boolean
  casas?: number | null
  desfeito?: boolean
  em: string
}

function textoHistorico(h: LinhaHistorico): string {
  const { vmin } = vocabAgora()
  const quem = h.meu ? 'Você' : (h.quem ?? '')
  let nome = h.nome || (h.tipo === 'DESENHO' ? 'um desenho' : vmin('token'))
  if (h.tipo === 'PAREDE') nome = 'uma parede'
  else if (h.tipo === 'FOG') nome = 'uma área de névoa'
  switch (h.operacao) {
    case 'criar':
      return quem + ' pôs ' + nome + ' no ' + vmin('mapa')
    case 'mudar':
      return h.casas == null ? quem + ' alterou ' + nome : quem + ' moveu ' + nome + ' · ' + distTexto(h.casas, grade())
    case 'remover':
      return quem + ' removeu ' + nome
    case 'desfazer':
      return quem + ' desfez ' + (h.casas == null ? 'uma ação em ' : 'o movimento de ') + nome
    case 'turno':
      return quem + ' começou um novo ' + vmin('turno')
    default:
      return quem + ' mudou o ' + vmin('mapa')
  }
}

function quando(em: string): string {
  return new Date(em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function Historico({ mid }: Readonly<{ mid: number }>) {
  const { vmin } = vocabAgora()
  const [linhas, setLinhas] = useState<LinhaHistorico[] | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    api<LinhaHistorico[]>('/api/c/' + cid() + '/mapas/' + mid + '/historico?limite=80')
      .then((l) => setLinhas(Array.isArray(l) ? l : []))
      .catch((e: unknown) => setErro(mensagemDeErro(e) || 'Não consegui ler o histórico'))
  }, [mid])
  useEffect(carrega, [carrega])
  if (erro)
    return (
      <ErroAoCarregar
        texto={erro}
        tentar={() => {
          setErro('')
          carrega()
        }}
      />
    )
  if (!linhas) return <CarregandoLista />
  if (!linhas.length) return <Vazio chave="historico">Nada aconteceu neste {vmin('mapa')} ainda.</Vazio>
  return (
    <ol className="mplista mphist">
      {linhas.map((h) => {
        const pode = !!h.meu && !h.desfeito && ['criar', 'mudar', 'remover'].includes(h.operacao)
        return (
          <li key={h.seq} className={'mpitem mphlin' + (h.desfeito ? ' desfeito' : '')}>
            <span className="cresce">
              {textoHistorico(h)}
              <span className="muted sm"> · {quando(h.em)}</span>
            </span>
            {h.desfeito && <span className="chip">Desfeito</span>}
            {pode && (
              <button
                type="button"
                className="btn sec m"
                data-mp-desfaz={h.seq}
                onClick={() => {
                  void desfaz(h.seq).then((r) => {
                    if (r) carrega()
                  })
                }}
              >
                Desfazer
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export function abreHistorico(origem?: Element | null): void {
  const mid = MP.id
  if (!mid) return
  const { vmin } = vocabAgora()
  janela(gm() ? 'Histórico do ' + vmin('mapa') : 'Seus movimentos', () => <Historico mid={mid} />, { origem })
}

/* ---------- ATALHOS ---------- */

type GrupoAtalhos = { titulo: string; itens: { teclas: string[]; faz: string }[] }

function gruposDeAtalhos(): GrupoAtalhos[] {
  const { vmin } = vocabAgora()
  const t = vmin('token')
  const ferramentas: GrupoAtalhos = {
    titulo: 'Ferramentas',
    itens: [
      { teclas: ['V'], faz: 'Volta para mover' },
      { teclas: ['R'], faz: 'Régua (reta ou trajeto)' },
      { teclas: ['A'], faz: 'Medir área: cone, círculo, linha' },
      { teclas: ['I'], faz: 'Apontar um ponto para todos' },
      { teclas: ['Esc'], faz: 'Apaga a medida, o rascunho ou a seleção' },
    ],
  }
  const g: GrupoAtalhos[] = [
    {
      titulo: 'Ver e mover',
      itens: [
        { teclas: ['Arrastar'], faz: 'Move o fundo; arrastar um ' + t + ' move o ' + t },
        { teclas: ['Roda'], faz: 'Aproxima e afasta' },
        { teclas: ['Dois dedos'], faz: 'No trackpad, movem o ' + vmin('mapa') + '; pinçar aproxima e afasta' },
        { teclas: ['+', '−'], faz: 'Aproxima e afasta pelo meio da tela' },
        { teclas: ['0'], faz: 'Alterna entre preencher a tela e ver o ' + vmin('mapa') + ' inteiro' },
        { teclas: ['←', '↑', '→', '↓'], faz: 'O ' + t + ' selecionado anda uma casa' },
        { teclas: ['Ctrl', 'Z'], faz: 'Desfaz a sua última ação' },
      ],
    },
    ferramentas,
  ]
  if (gm()) {
    ferramentas.itens.splice(1, 0, { teclas: ['S'], faz: 'Selecionar vários (Shift soma)' })
    g.push({
      titulo: 'Só para o ' + vmin('mestre'),
      itens: [
        {
          teclas: ['L', 'O', 'B', 'P', 'M', 'D'],
          faz: 'Linha, círculo, retângulo, polígono, marcação e desenho livre',
        },
        { teclas: ['W'], faz: 'Parede (um clique por ponto, Enter termina)' },
        { teclas: ['N'], faz: 'Área de névoa' },
        { teclas: ['F'], faz: 'Pincel de névoa' },
        { teclas: [']', '['], faz: 'Seleção para a frente ou para trás' },
        { teclas: ['Ctrl', 'A'], faz: 'Seleciona tudo' },
        { teclas: ['Delete'], faz: 'Remove a seleção' },
        {
          teclas: ['Alt'],
          faz: encaixando() ? 'Segurado no arraste, solta da grade' : 'Segurado no arraste, encaixa na grade',
        },
      ],
    })
  }
  g.push({
    titulo: 'No toque',
    itens: [
      { teclas: ['Um dedo'], faz: 'Move o fundo ou o ' + t },
      { teclas: ['Dois dedos'], faz: 'Aproximam e afastam' },
    ],
  })
  return g
}

export function mostraAtalhos(origem?: Element | null): void {
  janela(
    'Atalhos e gestos',
    () => (
      <div className="mpatalhos">
        {gruposDeAtalhos().map((g) => (
          <section key={g.titulo} className="mpatgrupo">
            <h3>{g.titulo}</h3>
            <dl>
              {g.itens.map((x) => (
                <div key={x.faz} className="mpatlin">
                  <dt>
                    {x.teclas.map((k) => (
                      <kbd key={k}>{k}</kbd>
                    ))}
                  </dt>
                  <dd>{x.faz}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    ),
    { larga: true, origem },
  )
}
