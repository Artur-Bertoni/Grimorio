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
import { ligaLocal, locais, localDoMapa } from './map-place'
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
import { abrirFichaPorId } from '@/features/sheets/sheet-window'
import { formulario, type CampoForm } from '@/shared/forms/form'
import { t } from '@/shared/i18n/i18n'
import { diaEHora, editaNumero, leNumero, medidaPadrao, numero as formata } from '@/shared/i18n/format'

type Membro = { usuarioId: number; nome?: string; login: string; papel: string }

function cid(): number {
  return lojaApp.get().cid ?? 0
}

function quieto(p: Promise<unknown>): void {
  p.catch(() => undefined)
}

function numero(v: unknown, padrao = 0): number {
  const n = leNumero(v)
  return Number.isFinite(n) ? n : padrao
}

function numeroValido(v: unknown): string {
  const n = numero(v, Number.NaN)
  return Number.isFinite(n) && n > 0 ? '' : t('Use um número maior que zero, como {{x}}.', { x: formata(1.5) })
}

function avisaTrancado(rot: string): void {
  aviso(
    t('Está {{rot}}: desmarque “{{x}}{{rot2}}” para salvar mudanças.', {
      rot,
      x: rot.charAt(0).toUpperCase(),
      rot2: rot.slice(1),
    }),
    'aviso',
  )
}

function camposDeMarcas(): CampoForm {
  return {
    k: 'marcas',
    rot: t('Marcas (condições, efeitos, status)'),
    tipo: 'grupo',
    um: t('marca'),
    novo: () => ({ t: '', c: 'aviso' }),
    campos: [
      { k: 't', rot: t('Marca'), ph: t('Envenenado, Concentrado…') },
      { k: 'c', rot: t('Cor'), tipo: 'sel', ops: CORES() },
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
  const ops: [string, string][] = [['', t('Nenhuma')]]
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
  localId: string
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
    escala: editaNumero(g.escala ?? medidaPadrao().escala),
    unidade: g.unidade ?? medidaPadrao().unidade,
    diagonal: g.diagonal || '121',
    quem: r.quem || 'dono',
    limite: r.limite || 'aviso',
    cenaId: m.cenaId ?? '',
    localId: localDoMapa(m.id)?.id ?? '',
  }
  const tamanho: CampoForm[] = m.imagem
    ? []
    : [
        {
          k: 'colunas',
          rot: t('Casas na largura'),
          tipo: 'num',
          obrig: true,
          dica: t('Sem imagem, o tamanho do {{mapa}} é o da grade.', { mapa: vmin('mapa') }),
        },
        { k: 'linhas', rot: t('Casas na altura'), tipo: 'num', obrig: true },
      ]
  formulario<CopiaMapa>(
    t('Editar · {{mapa}}', { mapa: vmin('mapa') }),
    [
      { k: 'nome', rot: t('Nome'), obrig: true },
      { k: 'cenaId', rot: t('{{cena}} ligada', { cena: Vm('cena') }), tipo: 'sel', ops: opcoesCena() },
      {
        k: 'localId',
        rot: Vm('local'),
        tipo: 'sel',
        ops: [['', t('Nenhum')], ...locais().map((x): [string, string] => [x.id, x.nome])],
      },
      { k: 'imagem', rot: t('Imagem do {{mapa}}', { mapa: vmin('mapa') }), tipo: 'img' },
      ...tamanho,
      { tipo: 'secao', rot: t('Grade') },
      {
        k: 'tipo',
        rot: t('Formato'),
        tipo: 'sel',
        larg: 'p',
        ops: [
          ['quadrado', t('Quadrada')],
          ['hex', t('Hexagonal')],
          ['nenhum', t('Sem grade')],
        ],
      },
      {
        k: 'tam',
        rot: t('Casa (px)'),
        tipo: 'num',
        dica: t('Ajuste até a grade cobrir as casas desenhadas na imagem.'),
      },
      { k: 'opac', rot: t('Opacidade (%)'), tipo: 'num', dica: t('0 esconde a grade.') },
      { tipo: 'secao', rot: t('Medida') },
      { k: 'escala', rot: t('Cada casa vale'), valida: numeroValido, ph: formata(medidaPadrao().escala), larg: 'p' },
      { k: 'unidade', rot: t('Unidade'), ph: t('m, pés, km'), larg: 'p' },
      {
        k: 'diagonal',
        rot: t('Diagonal'),
        tipo: 'sel',
        ops: [
          ['121', t('Alternada: 1, 2, 1…')],
          ['1', t('Uma casa por casa')],
          ['eu', t('Em linha reta')],
        ],
        dica: t('Como a régua e o deslocamento contam a diagonal. No hexágono conta-se hexágono a hexágono.'),
      },
      { tipo: 'secao', rot: t('Turno') },
      {
        k: 'quem',
        rot: t('Quem move os {{tokens}}', { tokens: vmin('tokens') }),
        tipo: 'sel',
        ops: [
          ['dono', t('Cada {{jogador}} move só o seu', { jogador: vmin('jogador') })],
          ['todos', t('Qualquer {{jogador}} move qualquer um', { jogador: vmin('jogador') })],
        ],
        dica: t('O {{mestre}} move todos. Um {{token}} também pode ser liberado no formulário dele.', {
          mestre: vmin('mestre'),
          token: vmin('token'),
        }),
      },
      {
        k: 'limite',
        rot: t('Passou do deslocamento'),
        tipo: 'sel',
        ops: [
          ['aviso', t('Só avisa')],
          ['bloqueio', t('Não deixa mover')],
        ],
        dica: t('Vale para os {{tokens}} com deslocamento por turno. O {{mestre}} nunca é barrado.', {
          tokens: vmin('tokens'),
          mestre: vmin('mestre'),
        }),
      },
      { k: 'ox', rot: t('Deslocar a grade na horizontal (px)'), tipo: 'num', larg: 'm', av: true },
      {
        k: 'oy',
        rot: t('Deslocar a grade na vertical (px)'),
        tipo: 'num',
        larg: 'm',
        av: true,
        dica: t('Para alinhar a grade com a imagem.'),
      },
    ],
    copia,
    {
      origem,
      rotRemover: t('Apagar {{mapa}}', { mapa: vmin('mapa') }),
      salvar: (c) => {
        const t = num(c.tam, 70) || 70
        const dim = c.imagem
          ? {}
          : {
              largura: Math.round(Math.max(1, num(c.colunas, 1)) * t),
              altura: Math.round(Math.max(1, num(c.linhas, 1)) * t),
            }
        ligaLocal(m.id, c.localId)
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
              escala: String(numero(c.escala, medidaPadrao().escala)),
              unidade: c.unidade || '',
              diagonal: c.diagonal || '121',
            },
          }),
        )
      },
      remover: () => {
        void confirmar(
          t('O {{mapa}} {{nome}} e todos os {{tokens}} dele somem. A imagem continua na Biblioteca.', {
            mapa: vmin('mapa'),
            nome: m.nome,
            tokens: vmin('tokens'),
          }),
          {
            titulo: t('Apagar este {{mapa}}?', { mapa: vmin('mapa') }),
            sim: t('Apagar'),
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
    t('Novo {{mapa}} em branco', { mapa: vmin('mapa') }),
    [
      {
        k: 'nome',
        rot: t('Nome'),
        obrig: true,
        ph: t('Taverna, masmorra, cidade…'),
        dica: t('Começa com 30 por 20 casas.'),
      },
    ],
    { nome: '' },
    {
      rotSalvar: t('Criar'),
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
    t('Novo {{mapa}}', { mapa: vmin('mapa') }),
    [
      { k: 'nome', rot: t('Nome'), obrig: true, ph: t('Taverna, masmorra, cidade…') },
      {
        k: 'imagem',
        rot: t('Imagem do {{mapa}}', { mapa: vmin('mapa') }),
        tipo: 'img',
        dica: t('Sem imagem, o {{mapa}} nasce em branco, com 30 por 20 casas.', { mapa: vmin('mapa') }),
      },
    ],
    { nome: '', imagem: '' },
    {
      rotSalvar: t('Criar'),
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
    t('Novo {{token}}', { token: vmin('token') }),
    [
      { k: 'nome', rot: t('Nome'), obrig: true },
      { k: 'img', rot: t('Imagem'), tipo: 'img' },
      { k: 'tam', rot: t('Tamanho'), tipo: 'sel', ops: TAMANHOS() },
      { k: 'visivel', rot: t('Visível para os {{jogadores}}', { jogadores: vmin('jogadores') }), tipo: 'check' },
    ],
    { nome: '', img: '', tam: '1', visivel: true },
    {
      rotSalvar: t('Adicionar no {{mapa}}', { mapa: vmin('mapa') }),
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
    aviso(mensagemDeErro(e) || t('Não consegui ler as {{fichas}}', { fichas: vmin('fichas') }), 'erro')
    return
  }
  const id = await escolheDaLista(
    t('Escolher a {{ficha}}', { ficha: vmin('ficha') }),
    fs.map((f) => ({ id: f.id, nome: f.nome, sub: f.dono || '', img: iconeDe(f) })),
    t('Nenhuma {{ficha}} nesta {{campanha}} ainda.', { ficha: vmin('ficha'), campanha: vmin('campanha') }),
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
    t('Escolher o {{npc}}', { npc: vmin('npc') }),
    npcs.map((n) => ({
      id: n.id,
      nome: n.nome || Vm('npc'),
      img: typeof n.img === 'string' && n.img ? IMG(n.img, 'mini') : '',
    })),
    t('Nenhum {{npc}} no elenco ainda.', { npc: vmin('npc') }),
    origem,
  )
  const n = npcs.find((x) => String(x.id) === id)
  if (!n) return
  const f = (await carregaFichas(cid())).find((x) => x.id === Number(n.fichaId))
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
        ...(f ? { fichaId: f.id, vinculo: true, ...vidaDaFicha(f), ...visaoDaFicha(f) } : {}),
      },
    })
    aviso(
      t('{{token}} posto escondido. Mostre aos {{jogadores}} no formulário dele.', {
        token: Vm('token'),
        jogadores: vmin('jogadores'),
      }),
      'ok',
    )
  } catch {
    return
  }
}

export function novoToken(ancora: HTMLElement, centro: Xy | null): void {
  const { Vm, vmin } = vocabAgora()
  menu(
    ancora,
    t('De onde vem o {{token}}', { token: vmin('token') }),
    [
      {
        valor: 'avulso',
        rotulo: t('{{token}} avulso', { token: Vm('token') }),
        dica: t('Nome e imagem à sua escolha'),
      },
      {
        valor: 'ficha',
        rotulo: t('De uma {{ficha}}', { ficha: vmin('ficha') }),
        dica: t('Fica com quem é dono da {{ficha}}', { ficha: vmin('ficha') }),
      },
      {
        valor: 'npc',
        rotulo: t('De um {{npc}} do elenco', { npc: vmin('npc') }),
        dica: t('Nasce escondido dos {{jogadores}}', { jogadores: vmin('jogadores') }),
      },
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
  const base: [string, string][] = [['0', t('Só o {{mestre}}', { mestre: vmin('mestre') })]]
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
      depois
        ? t('{{token}} ligado à {{ficha}}.', { token: Vm('token'), ficha: vmin('ficha') })
        : t('{{token}} desligado da {{ficha}}.', { token: Vm('token'), ficha: vmin('ficha') }),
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
  const un = unidade() || t('unidades do {{mapa}}', { mapa: vmin('mapa') })
  const aparencia: CampoForm =
    vars.length > 1
      ? {
          k: 'variante',
          rot: t('Variação'),
          tipo: 'sel',
          ops: vars.map((v, i): [string, string] => [v.id, v.nome || t('Variação {{i}}', { i: i + 1 })]),
          dica: t(
            'A imagem vem da {{ficha}}. No {{mapa}}, a faixa em cima do {{token}} selecionado troca com um clique.',
            { ficha: vmin('ficha'), mapa: vmin('mapa'), token: vmin('token') },
          ),
        }
      : { k: 'img', rot: t('Imagem'), tipo: 'img' }
  const campos: CampoForm[] = [
    { k: 'nome', rot: t('Nome'), obrig: true },
    {
      k: 'ficha',
      rot: Vm('ficha'),
      tipo: 'sel',
      ops: [['', t('Nenhuma')] as [string, string]].concat(
        fichasDaCampanha(cid()).map((f): [string, string] => [
          String(f.id),
          f.nome + (f.jogador ? ' · ' + (f.dono ?? '') : ''),
        ]),
      ),
      dica: t('O {{token}} acompanha a {{ficha}} e passa a ser de quem é dono dela.', {
        token: vmin('token'),
        ficha: vmin('ficha'),
      }),
    },
    aparencia,
    { k: 'tam', rot: t('Tamanho'), tipo: 'sel', ops: TAMANHOS(), larg: 'p' },
    { tipo: 'secao', rot: t('Vida e marcas') },
    { k: 'vida', rot: t('Vida atual'), tipo: 'num' },
    { k: 'vidaMax', rot: t('Vida máxima'), tipo: 'num', dica: t('0 tira a barra de vida.') },
    { k: 'vidaPublica', rot: t('Os {{jogadores}} veem a vida', { jogadores: vmin('jogadores') }), tipo: 'check' },
    camposDeMarcas(),
    { tipo: 'secao', rot: t('Movimento e visão') },
    {
      k: 'desl',
      rot: t('Deslocamento'),
      tipo: 'num',
      ph: un,
      dica: t('Quanto anda por turno, em {{un}}. 0 é sem limite.', { un }),
    },
    {
      k: 'visao',
      rot: t('Visão (casas)'),
      tipo: 'num',
      dica: t('Vazio usa o padrão ({{visaoPadrao}}). 0 é cego.', { visaoPadrao: visaoPadrao() }),
    },
    {
      k: 'dono',
      rot: t('Quem controla'),
      tipo: 'sel',
      ops: donos,
      dica: t(
        'Com a iniciativa em andamento, o {{jogador}} só move o {{token}} na vez da entrada que aponta para ele.',
        { jogador: vmin('jogador'), token: vmin('token') },
      ),
    },
    { k: 'visivel', rot: t('Visível para os {{jogadores}}', { jogadores: vmin('jogadores') }), tipo: 'check' },
    { k: 'livre', rot: t('Qualquer {{jogador}} pode mover', { jogador: vmin('jogador') }), tipo: 'check' },
    {
      k: 'rot',
      rot: t('Rotação (graus)'),
      tipo: 'num',
      av: true,
      dica: t('Para onde o {{token}} está virado; 0 é para cima.', { token: vmin('token') }),
    },
    {
      k: 'camada',
      rot: t('Camada'),
      tipo: 'sel',
      av: true,
      ops: CAMADAS.map((c): [string, string] => [c, camadaNome(c)]),
    },
    {
      k: 'bloqueado',
      rot: t('Trancado'),
      tipo: 'check',
      av: true,
      dica: t('Trancado, ninguém move nem edita este {{token}}, nem você, até destrancar.', { token: vmin('token') }),
    },
  ]
  if (d.fichaId != null)
    campos.push({
      k: 'vinculo',
      rot: t('Segue a {{ficha}} de origem', { ficha: vmin('ficha') }),
      tipo: 'check',
      av: true,
    })
  return campos
}

async function editaToken(e: Elemento, origem?: Element | null): Promise<void> {
  if (!gm()) return
  const [donos] = await Promise.all([opcoesDono(), carregaFichas(cid()).catch(() => [])])
  const { vmin } = vocabAgora()
  const d = e.dados
  const vars = variantesDe(e)
  if (!donos.some((o) => o[0] === String(e.dono ?? 0))) donos.push([String(e.dono), t('Outra pessoa')])
  const tam = TAMANHOS().some((o) => Number(o[0]) === Number(d.tam)) ? String(Number(d.tam)) : '1'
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
  formulario<CopiaToken>(t('Editar · {{token}}', { token: vmin('token') }), camposDoToken(e, donos), copia, {
    origem,
    rotRemover: t('Remover do {{mapa}}', { mapa: vmin('mapa') }),
    acao:
      fichaId == null
        ? undefined
        : {
            rot: t('Abrir a {{ficha}}', { ficha: vmin('ficha') }),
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
      rot: t('Variação'),
      tipo: 'sel',
      ops: vars.map((v, i): [string, string] => [v.id, v.nome || t('Variação {{i}}', { i: i + 1 })]),
    })
  if (max > 0) campos.push({ k: 'vida', rot: t('Vida atual (máximo {{x}})', { x: formata(max) }), tipo: 'num' })
  campos.push(camposDeMarcas())
  const fichaId = d.fichaId
  formulario(
    t('Seu {{token}} · {{nome}}', { token: vmin('token'), nome: d.nome ?? '' }),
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
              rot: t('Abrir a {{ficha}}', { ficha: vmin('ficha') }),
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
    t('Editar · parede'),
    [
      {
        k: 'kind',
        rot: t('Tipo'),
        tipo: 'sel',
        ops: PAREDES(),
        dica: t('Parede barra movimento e visão; janela, só movimento; porta fechada, os dois.'),
      },
      { k: 'aberta', rot: t('Porta aberta (só vale para porta)'), tipo: 'check' },
      { k: 'bloqueado', rot: t('Trancada'), tipo: 'check', dica: t('Ninguém move nem edita até destrancar.') },
    ],
    { kind: d.kind || 'parede', aberta: !!d.aberta, bloqueado: !!e.bloqueado },
    {
      origem,
      rotRemover: t('Remover a parede'),
      salvar: (c) => {
        if (e.bloqueado && c.bloqueado) {
          avisaTrancado('trancada')
          return
        }
        quieto(
          mudaElemento(
            e,
            { bloqueado: !!c.bloqueado, dados: { kind: c.kind, aberta: !!c.aberta } },
            t('Não consegui salvar a parede'),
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
      rot: t('Revela (desmarcado, cobre de novo)'),
      tipo: 'check',
      dica: t('A área mais nova vale sobre as mais antigas.'),
    },
    { k: 'bloqueado', rot: t('Trancada'), tipo: 'check' },
  ]
  if (traco) {
    campos.splice(
      1,
      0,
      { k: 'casas', rot: t('Diâmetro (casas)'), tipo: 'num' },
      { k: 'ponta', rot: t('Formato'), tipo: 'sel', ops: PONTAS(), larg: 'p' },
      {
        k: 'borda',
        rot: t('Borda'),
        tipo: 'sel',
        ops: [
          ['macia', t('Macia')],
          ['firme', t('Firme')],
        ],
        larg: 'p',
      },
    )
  }
  formulario(
    traco ? t('Editar · pincel de névoa') : t('Editar · área de névoa'),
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
      rotRemover: t('Remover a área'),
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
        quieto(mudaElemento(e, { bloqueado: !!c.bloqueado, dados }, t('Não consegui salvar a área')))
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
    { k: 'rotulo', rot: marca ? t('Texto') : t('Texto no desenho'), obrig: marca, ph: marca ? '' : t('Opcional') },
    { k: 'cor', rot: t('Cor'), tipo: 'sel', ops: CORES(), larg: 'p' },
    { k: 'esp', rot: t('Espessura'), tipo: 'num' },
  ]
  if (cheia) campos.push({ k: 'preench', rot: t('Preencher'), tipo: 'check' })
  campos.push(
    { k: 'camada', rot: t('Camada'), tipo: 'sel', ops: CAMADAS.map((c): [string, string] => [c, camadaNome(c)]) },
    { k: 'visivel', rot: t('Visível para os {{jogadores}}', { jogadores: vmin('jogadores') }), tipo: 'check' },
    { k: 'bloqueado', rot: t('Trancado'), tipo: 'check', dica: t('Ninguém move nem edita até destrancar.') },
  )
  formulario(
    t('Editar · desenho'),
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
      rotRemover: t('Remover o desenho'),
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
            t('Não consegui salvar o desenho'),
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
    t('Nova marcação'),
    [{ k: 'rotulo', rot: t('Texto'), obrig: true, ph: t('Armadilha, saída, tesouro…') }],
    { rotulo: '' },
    {
      rotSalvar: t('Adicionar no {{mapa}}', { mapa: vmin('mapa') }),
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
  const quem = h.meu ? t('Você') : (h.quem ?? '')
  let nome = h.nome || (h.tipo === 'DESENHO' ? t('um desenho') : vmin('token'))
  if (h.tipo === 'PAREDE') nome = t('uma parede')
  else if (h.tipo === 'FOG') nome = t('uma área de névoa')
  switch (h.operacao) {
    case 'criar':
      return t('{{quem}} pôs {{nome}} no {{mapa}}', { quem, nome, mapa: vmin('mapa') })
    case 'mudar':
      return h.casas == null
        ? t('{{quem}} alterou {{nome}}', { quem, nome })
        : t('{{quem}} moveu {{nome}} · {{distTexto}}', { quem, nome, distTexto: distTexto(h.casas, grade()) })
    case 'remover':
      return t('{{quem}} removeu {{nome}}', { quem, nome })
    case 'desfazer':
      return h.casas == null
        ? t('{{quem}} desfez uma ação em {{nome}}', { quem, nome })
        : t('{{quem}} desfez o movimento de {{nome}}', { quem, nome })
    case 'turno':
      return t('{{quem}} começou um novo {{turno}}', { quem, turno: vmin('turno') })
    default:
      return t('{{quem}} mudou o {{mapa}}', { quem, mapa: vmin('mapa') })
  }
}

function quando(em: string): string {
  return diaEHora(new Date(em))
}

function Historico({ mid }: Readonly<{ mid: number }>) {
  const { vmin } = vocabAgora()
  const [linhas, setLinhas] = useState<LinhaHistorico[] | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    api<LinhaHistorico[]>('/api/c/' + cid() + '/mapas/' + mid + '/historico?limite=80')
      .then((l) => setLinhas(Array.isArray(l) ? l : []))
      .catch((e: unknown) => setErro(mensagemDeErro(e) || t('Não consegui ler o histórico')))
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
  if (!linhas.length)
    return <Vazio chave="historico">{t('Nada aconteceu neste {{mapa}} ainda.', { mapa: vmin('mapa') })}</Vazio>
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
            {h.desfeito && <span className="chip">{t('Desfeito')}</span>}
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
                {t('Desfazer')}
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
  janela(
    gm() ? t('Histórico do {{mapa}}', { mapa: vmin('mapa') }) : t('Seus movimentos'),
    () => <Historico mid={mid} />,
    { origem },
  )
}

/* ---------- ATALHOS ---------- */

type GrupoAtalhos = { titulo: string; itens: { teclas: string[]; faz: string }[] }

function gruposDeAtalhos(): GrupoAtalhos[] {
  const { vmin } = vocabAgora()
  const tok = vmin('token')
  const ferramentas: GrupoAtalhos = {
    titulo: t('Ferramentas'),
    itens: [
      { teclas: ['V'], faz: t('Volta ao cursor') },
      { teclas: ['R'], faz: t('Régua (reta ou trajeto)') },
      { teclas: ['A'], faz: t('Medir área: cone, círculo, linha') },
      { teclas: ['I'], faz: t('Apontar um ponto para todos') },
      { teclas: [t('Esc')], faz: t('Apaga a medida, o rascunho ou a seleção') },
    ],
  }
  const g: GrupoAtalhos[] = [
    {
      titulo: t('Ver e mover'),
      itens: [
        { teclas: [t('Arrastar')], faz: t('Move o fundo; arrastar um {{tok}} move o {{tok}}', { tok }) },
        { teclas: [t('Roda')], faz: t('Aproxima e afasta') },
        { teclas: ['Shift', t('Roda')], faz: t('Anda para os lados') },
        { teclas: [t('Ctrl'), t('Roda')], faz: t('Anda para cima e para baixo') },
        {
          teclas: [t('Dois dedos')],
          faz: t('No trackpad, movem o {{mapa}}; pinçar aproxima e afasta', { mapa: vmin('mapa') }),
        },
        { teclas: ['+', '−'], faz: t('Aproxima e afasta pelo meio da tela') },
        { teclas: ['0'], faz: t('Alterna entre preencher a tela e ver o {{mapa}} inteiro', { mapa: vmin('mapa') }) },
        { teclas: ['←', '↑', '→', '↓'], faz: t('O {{tok}} selecionado anda uma casa', { tok }) },
        { teclas: [t('Ctrl'), 'Z'], faz: t('Desfaz a sua última ação') },
      ],
    },
    ferramentas,
  ]
  if (gm()) {
    ferramentas.itens.splice(1, 0, { teclas: ['S'], faz: t('Selecionar vários (Shift soma)') })
    g.push({
      titulo: t('Só para o {{mestre}}', { mestre: vmin('mestre') }),
      itens: [
        {
          teclas: ['L', 'O', 'B', 'P', 'M', 'D'],
          faz: t('Linha, círculo, retângulo, polígono, marcação e desenho livre'),
        },
        { teclas: ['W'], faz: t('Parede (um clique por ponto, Enter termina)') },
        { teclas: ['N'], faz: t('Área de névoa') },
        { teclas: ['F'], faz: t('Pincel de névoa') },
        { teclas: [']', '['], faz: t('Seleção para a frente ou para trás') },
        { teclas: [t('Ctrl'), 'A'], faz: t('Seleciona tudo') },
        { teclas: ['Delete'], faz: t('Remove a seleção') },
        {
          teclas: ['Alt'],
          faz: encaixando() ? t('Segurado no arraste, solta da grade') : t('Segurado no arraste, encaixa na grade'),
        },
      ],
    })
  }
  g.push({
    titulo: t('No toque'),
    itens: [
      { teclas: [t('Um dedo')], faz: t('Move o fundo ou o {{tok}}', { tok }) },
      { teclas: [t('Dois dedos')], faz: t('Aproximam e afastam') },
    ],
  })
  return g
}

export function mostraAtalhos(origem?: Element | null): void {
  janela(
    t('Atalhos e gestos'),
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
