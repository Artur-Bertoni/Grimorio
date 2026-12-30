import { medidaPadrao, numero } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { pt, arred, arredPts, num, type Elemento, type Mapa, type Pt, type Regras, type Xy } from './map-geometry'
import type { Rascunho } from './map-options'
import {
  MP,
  camadaDe,
  camadaTrancada,
  desenha,
  gm,
  guarda,
  lojaMapa,
  marcaAtivo,
  nomeDoTipo,
  podaSel,
  presoPeloMapa,
  regras,
  repinta,
  rota,
  selecao,
  selecionados,
  selecionaIds,
  sincroniza,
  trocaNaLista,
  unidade,
  zeraMapa,
} from './map-state'
import { marcaErro, marcaSalvando, marcaSalvo } from '@/shared/state/saving'
import { vocabAgora } from '@/shared/state/state'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { som } from '@/motion/sounds'

/* ---------- GRAVAR ---------- */

async function grava<T>(promessa: Promise<T>, msg: string): Promise<T> {
  marcaSalvando()
  try {
    const r = await promessa
    marcaSalvo()
    return r
  } catch (e) {
    marcaErro()
    aviso(mensagemDeErro(e) || msg, 'erro')
    throw e
  }
}

function quieto(p: Promise<unknown>): void {
  p.catch(() => undefined)
}

function avisaLimite(r: Elemento): void {
  const d = r.dados
  aviso(
    traduz('Passou do deslocamento deste turno: usou {{fmtN}} de {{fmtN2}} {{unidade}}.', {
      fmtN: fmtN(d.usado),
      fmtN2: fmtN(d.desl),
      unidade: unidade(),
    }),
    'aviso',
  )
}

function fmtN(v: unknown): string {
  return numero(num(v, 0))
}

export async function mover(e: Elemento, x: number, y: number, trilha?: Pt[]): Promise<void> {
  const ax = e.dados.x
  const ay = e.dados.y
  e.dados.x = x
  e.dados.y = y
  if (ax !== x || ay !== y) som('solta')
  desenha()
  const corpo: Record<string, unknown> = { dados: { x, y } }
  if (trilha?.length) corpo.trajeto = arredPts(trilha)
  try {
    const r = await grava(
      api<Elemento & { passou?: boolean }>(rota('/' + MP.id + '/elementos/' + e.id), { method: 'PUT', body: corpo }),
      traduz('Não consegui mover'),
    )
    if (r?.id) guarda(r)
    repinta()
    if (r?.passou) avisaLimite(r)
  } catch {
    e.dados.x = ax
    e.dados.y = ay
    desenha()
  }
}

export async function mudaElemento(e: Elemento, corpo: Record<string, unknown>, msg?: string): Promise<Elemento> {
  const r = await grava(
    api<Elemento>(rota('/' + MP.id + '/elementos/' + e.id), { method: 'PUT', body: corpo }),
    msg || traduz('Não consegui salvar o {{token}}', { token: vocabAgora().vmin('token') }),
  )
  if (r?.id) guarda(r)
  repinta()
  return r
}

export async function criaElemento(corpo: Record<string, unknown>, msg?: string): Promise<Elemento> {
  const r = await grava(
    api<Elemento>(rota('/' + MP.id + '/elementos'), { method: 'POST', body: corpo }),
    msg || traduz('Não consegui adicionar o {{token}}', { token: vocabAgora().vmin('token') }),
  )
  if (r?.id) {
    guarda(r)
    selecionaIds([r.id])
  }
  repinta()
  return r
}

export function criaDesenho(forma: string, pts: Pt[], rotulo = '', efeito = ''): void {
  const e = MP.estilo
  quieto(
    criaElemento(
      {
        tipo: 'DESENHO',
        visivel: e.vis,
        dados: {
          forma,
          pts: arredPts(pts),
          cor: e.cor,
          esp: e.esp,
          preench: efeito ? Math.max(e.preench, 0.25) : e.preench,
          rotulo,
          efeito,
        },
      },
      traduz('Não consegui adicionar o desenho'),
    ),
  )
}

type ItemLote = {
  id: number
  remover?: boolean
  bloqueado?: boolean
  visivel?: boolean
  ordem?: string
  camada?: string
  dados?: Record<string, unknown>
}

export async function lote(
  itens: ItemLote[],
  msg?: string,
): Promise<{ seq?: number; itens?: (Elemento & { removido?: boolean })[] }> {
  const r = await grava(
    api<{ seq?: number; itens?: (Elemento & { removido?: boolean })[] }>(rota('/' + MP.id + '/elementos'), {
      method: 'PUT',
      body: { itens },
    }),
    msg || traduz('Não consegui salvar'),
  )
  MP.seq = Math.max(MP.seq, r?.seq ?? 0)
  for (const x of r?.itens ?? []) {
    if (x.removido) MP.els = MP.els.filter((e) => e.id !== x.id)
    else guarda(x)
  }
  podaSel()
  repinta()
  return r
}

function itensDaAcao(k: string, els: Elemento[], valor?: string): ItemLote[] {
  if (k === 'trancar') {
    const tranca = !els.every((e) => e.bloqueado)
    return els.filter((e) => !!e.bloqueado !== tranca).map((e) => ({ id: e.id, bloqueado: tranca }))
  }
  const soltos = els.filter((e) => !e.bloqueado)
  if (k === 'visivel') {
    const comum = els.filter((e) => e.tipo === 'TOKEN' || e.tipo === 'DESENHO')
    const mostra = !comum.every((e) => e.visivel !== false)
    return comum.filter((e) => !e.bloqueado).map((e) => ({ id: e.id, visivel: mostra }))
  }
  if (k === 'frente' || k === 'tras') {
    const ord = [...soltos].sort((a, b) => MP.els.indexOf(a) - MP.els.indexOf(b))
    if (k === 'tras') ord.reverse()
    return ord.map((e) => ({ id: e.id, ordem: k }))
  }
  return soltos
    .filter((e) => (e.tipo === 'TOKEN' || e.tipo === 'DESENHO') && camadaDe(e) !== valor)
    .map((e) => ({ id: e.id, camada: valor }))
}

export function acaoSelecao(k: string, valor?: string): void {
  const todos = selecionados()
  const els = todos.filter((e) => !camadaTrancada(camadaDe(e)) && !presoPeloMapa(e))
  if (!todos.length) return
  if (k === 'remover') {
    removeSelecao(els, todos.length - els.length)
    return
  }
  const itens = itensDaAcao(k, els, valor)
  if (!itens.length) {
    aviso(traduz('Nada para mudar: o que está trancado precisa ser destrancado antes.'), 'aviso')
    return
  }
  quieto(lote(itens))
}

function removeSelecao(els: Elemento[], deFora: number): void {
  const soltos = els.filter((e) => !e.bloqueado)
  const presos = els.length - soltos.length + deFora
  if (!soltos.length) {
    aviso(traduz('Está trancado: destranque para remover.'), 'aviso')
    return
  }
  const mid = MP.id
  lote(
    soltos.map((e) => ({ id: e.id, remover: true })),
    traduz('Não consegui remover'),
  )
    .then((r) => {
      const ficou = presos === 1 ? traduz('(1 trancado ficou)') : traduz('({{presos}} trancados ficaram)', { presos })
      avisoAcao(
        (soltos.length === 1 ? traduz('1 removido') : traduz('{{n}} removidos', { n: soltos.length })) +
          (presos ? ' ' + ficou : ''),
        traduz('Desfazer'),
        () => {
          if (mid === MP.id) void desfazComAviso(r?.seq)
        },
      )
    })
    .catch(() => undefined)
}

export async function removeElemento(e: Elemento): Promise<void> {
  const mid = MP.id
  try {
    const r = await grava(
      api<{ seq?: number }>(rota('/' + mid + '/elementos/' + e.id), { method: 'DELETE' }),
      traduz('Não consegui remover'),
    )
    MP.els = MP.els.filter((x) => x.id !== e.id)
    podaSel()
    repinta()
    avisoAcao(traduz('{{nomeDoTipo}} removido', { nomeDoTipo: nomeDoTipo(e) }), traduz('Desfazer'), () => {
      if (mid === MP.id) void desfazComAviso(r?.seq)
    })
  } catch {
    return
  }
}

async function desfazComAviso(seq?: number): Promise<void> {
  if (await desfaz(seq)) aviso(traduz('Desfeito'))
}

type Desfeito = { seq?: number; id: number; el?: Elemento | null; outros?: { id: number; el?: Elemento | null }[] }

export async function desfaz(seq?: number | string): Promise<Desfeito | null> {
  const mid = MP.id
  if (!mid) return null
  try {
    const r = await api<Desfeito>(rota('/' + mid + '/desfazer'), {
      method: 'POST',
      body: seq ? { seq: Number(seq) } : {},
    })
    if (mid !== MP.id || !r) return r
    MP.seq = Math.max(MP.seq, r.seq ?? 0)
    const todos = [r, ...(r.outros ?? [])]
    for (const x of todos) {
      if (x.el) guarda(x.el)
      else MP.els = MP.els.filter((e) => e.id !== x.id)
    }
    const vivos = todos.filter((x) => x.el).map((x) => x.id)
    if (vivos.length) selecionaIds(vivos)
    else podaSel()
    repinta()
    return r
  } catch (e) {
    const nada = (e as { status?: number })?.status === 409
    aviso(
      nada ? traduz('Não há nada seu para desfazer') : mensagemDeErro(e) || traduz('Não consegui desfazer'),
      nada ? 'aviso' : 'erro',
    )
    return null
  }
}

/* ---------- MAPA ---------- */

export async function criaMapa(corpo: Record<string, unknown>): Promise<Mapa> {
  const m = await grava(
    api<Mapa>(rota(), {
      method: 'POST',
      body: { ...corpo, grid: { ...medidaPadrao(), ...(corpo.grid as object | undefined) } },
    }),
    traduz('Não consegui criar o {{mapa}}', { mapa: vocabAgora().vmin('mapa') }),
  )
  MP.lista.push(m)
  MP.querAbrir = m.id
  await sincroniza()
  return m
}

export async function salvaMapa(corpo: Record<string, unknown>): Promise<Mapa> {
  const m = await grava(
    api<Mapa>(rota('/' + MP.id), { method: 'PUT', body: corpo }),
    traduz('Não consegui salvar o {{mapa}}', { mapa: vocabAgora().vmin('mapa') }),
  )
  MP.mapa = m
  trocaNaLista(m)
  repinta()
  return m
}

export function salvaRegras(mais: Regras): Promise<Mapa> {
  return salvaMapa({ regras: { ...regras(), ...mais } })
}

export async function ativa(id: number, liga: boolean): Promise<void> {
  const r = await grava(
    api<{ ativo?: number | null }>(rota('/' + id + '/ativo'), { method: 'POST', body: { ativo: liga } }),
    traduz('Não consegui trocar o {{mapa}} ativo', { mapa: vocabAgora().vmin('mapa') }),
  )
  marcaAtivo(r ? r.ativo : null)
}

export async function apagaMapa(id: number): Promise<void> {
  await grava(
    api(rota('/' + id), { method: 'DELETE' }),
    traduz('Não consegui apagar o {{mapa}}', { mapa: vocabAgora().vmin('mapa') }),
  )
  if (id === MP.id) zeraMapa()
  await sincroniza()
}

export function ping(p: Xy): void {
  if (!MP.id) return
  if (lojaMapa.get().modo !== 'sse') {
    MP.pings.push({ x: p.x, y: p.y, quem: '', t: Date.now() })
    som('ping')
    desenha()
  }
  api(rota('/' + MP.id + '/ping'), { method: 'POST', body: { x: arred(p.x), y: arred(p.y) } }).catch(() => undefined)
}

export async function leva(c: { x: number; y: number; z: number }): Promise<void> {
  if (!MP.id) return
  await grava(
    api(rota('/' + MP.id + '/leva'), {
      method: 'POST',
      body: { x: arred(c.x), y: arred(c.y), z: Math.round(c.z * 100) / 100 },
    }),
    traduz('Não consegui levar a visão de todos'),
  )
}

export function alternaPorta(e: Elemento): void {
  som('porta')
  MP.portaSom = Date.now()
  quieto(mudaElemento(e, { dados: { aberta: !e.dados.aberta } }, traduz('Não consegui mexer na porta')))
}

export function trocaVariante(e: Elemento, id: string): void {
  const d = e.dados
  const v = (d.vars ?? []).find((x) => x.id === id)
  if (!v || d.variante === id) return
  const antes = { variante: d.variante, img: d.img }
  d.variante = id
  d.img = v.img
  desenha()
  mudaElemento(e, { dados: { variante: id } }, traduz('Não consegui trocar a variação')).catch(() => {
    d.variante = antes.variante
    d.img = antes.img
    desenha()
  })
}

/* ---------- PAREDE E NEVOA ---------- */

export function criaForma(forma: string, pts: Pt[]): void {
  if (MP.ferramenta === 'parede') {
    quieto(
      criaElemento(
        { tipo: 'PAREDE', dados: { kind: MP.paredeKind, pts: arredPts(pts), aberta: false } },
        traduz('Não consegui adicionar a parede'),
      ),
    )
    return
  }
  if (MP.ferramenta === 'fog') {
    quieto(
      criaElemento(
        { tipo: 'FOG', dados: { forma, pts: arredPts(pts), revela: MP.fogRevela } },
        traduz('Não consegui desenhar a névoa'),
      ),
    )
    return
  }
  criaDesenho(forma, pts)
}

export function criaTraco(r: Rascunho): void {
  quieto(
    criaElemento(
      {
        tipo: 'FOG',
        dados: {
          forma: 'traco',
          pts: arredPts(r.pts.length > 100 ? afina(r.pts) : r.pts),
          larg: r.larg,
          ponta: r.ponta,
          suave: r.suave !== false,
          revela: MP.fogRevela,
        },
      },
      traduz('Não consegui pintar a névoa'),
    ),
  )
}

function afina(pts: Pt[]): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < 100; i++) out.push(pt(pts, Math.round((i * (pts.length - 1)) / 99)))
  return out
}

export async function cobreTudo(): Promise<void> {
  const l = MP.els.filter((e) => e.tipo === 'FOG')
  if (!l.length) return
  await lote(
    l.map((e) => ({ id: e.id, remover: true })),
    traduz('Não consegui cobrir o mapa'),
  )
}

export async function revelaTudo(): Promise<void> {
  const m = MP.mapa
  if (!m) return
  await cobreTudo()
  await criaElemento(
    {
      tipo: 'FOG',
      dados: {
        forma: 'retangulo',
        pts: [
          [0, 0],
          [m.largura, m.altura],
        ],
        revela: true,
      },
    },
    traduz('Não consegui revelar o mapa'),
  )
}

export function trancaCamada(id: string): void {
  const t = [...(regras().trancadas ?? [])]
  const i = t.indexOf(id)
  if (i >= 0) t.splice(i, 1)
  else t.push(id)
  quieto(salvaRegras({ trancadas: t }))
}

export function alternaTrancaTudo(): void {
  const tranca = !regras().trancaTudo
  salvaRegras({ trancaTudo: tranca })
    .then(() => {
      selecionaIds(
        selecao().filter((id) => {
          const e = MP.els.find((x) => x.id === id)
          return !!e && !presoPeloMapa(e)
        }),
      )
      repinta()
      aviso(tranca ? traduz('Trancado: só os personagens se movem') : traduz('Elementos do mapa destrancados'), 'ok')
    })
    .catch(() => undefined)
}

/* ---------- ROTA DO JOGADOR ---------- */

export function chaveRota(e: Elemento, x: number, y: number): string {
  return e.id + ':' + arred(x) + ',' + arred(y)
}

export function rotaDoServidor(e: Elemento, x: number, y: number, trilha: Pt[]): Pt[] | false | null {
  if (gm() || !MP.vista?.paredes) return null
  MP.rota ??= {}
  const R = MP.rota
  const chave = chaveRota(e, x, y)
  if (R.chave === chave) return R.r ?? null
  if (R.indo !== chave) {
    R.quer = { chave, id: e.id, x: arred(x), y: arred(y), trajeto: arredPts(trilha.slice(1, -1)) }
    pedeRota()
  }
  return null
}

function pedeRota(): void {
  const R = MP.rota
  if (!R || R.indo || !R.quer) return
  const q = R.quer
  R.quer = null
  R.indo = q.chave
  api<{ livre?: boolean; semCaminho?: boolean; pts?: Pt[] }>(rota('/' + MP.id + '/rota'), {
    method: 'POST',
    body: { id: q.id, x: q.x, y: q.y, trajeto: q.trajeto },
  })
    .then((r) => {
      R.chave = q.chave
      if (r.livre) R.r = null
      else R.r = r.semCaminho ? false : (r.pts ?? null)
      aplicaRota(q.chave, R.r)
    })
    .catch(() => undefined)
    .finally(() => {
      R.indo = null
      pedeRota()
    })
}

function aplicaRota(chave: string, r: Pt[] | false | null | undefined): void {
  const a = MP.medida
  if (a?.rotaChave !== chave) return
  a.semCaminho = r === false
  a.contorno = Array.isArray(r)
  if (Array.isArray(r)) a.trilha = r
  desenha()
}

/* ---------- TURNO ---------- */

export async function novoTurno(): Promise<void> {
  if (!gm()) return
  await api(rota('/turno'), { method: 'POST' }).catch(() => null)
}
