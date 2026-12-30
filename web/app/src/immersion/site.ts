import { iniciaBlocos } from './block-scene'
import { corDoToken } from './colors'
import { destinoDoEndereco, marcaVisto, piscaNovidade, temNovidade } from '@/shared/lib/news-marks'
import { CURSORES, cursorPermitido, vesteCursor } from './cursor'
import type { Ambiente, ContextoAmbiente, FabricaBloco, IdTema, Intensidade, PintorAmbiente, TokenCor } from './types'

const PASTAS: Record<string, string> = {
  floresta: 'forest',
  pergaminho: 'parchment',
  taverna: 'tavern',
  sangue: 'blood',
  abismo: 'abyss',
  veu: 'veil',
  luar: 'moonlight',
  noir: 'noir',
  dossie: 'dossier',
  cinza: 'steel',
  neon: 'neon',
  alien: 'alien',
  dragao: 'dragon',
  ouro: 'gold',
  maldicao: 'curse',
  vapor: 'steampunk',
  pirata: 'pirate',
  hacker: 'hacker',
  esqueleto: 'skeleton',
  natal: 'christmas',
  halloween: 'halloween',
  anonovo: 'new-year',
  pascoa: 'easter',
}

const AMBIENTES = import.meta.glob<{ default: Ambiente }>('./themes/*/ambient.ts')
const MUNDOS = import.meta.glob('./themes/*/theme.css')

const DENSIDADE: Partial<Record<Intensidade, number>> = { epico: 2.2, equilibrado: 1 }

/* ---------- PREFERENCIAS ---------- */

function preferencia(chave: 'particulas' | 'cursor'): boolean {
  try {
    return JSON.parse(localStorage.getItem('grim_imersao') || '{}')[chave] !== false
  } catch {
    return true
  }
}

function intensidade(): Intensidade {
  const i = document.documentElement.dataset.int
  return i === 'epico' || i === 'equilibrado' || i === 'minimo' || i === 'desligado' ? i : 'equilibrado'
}

/* ---------- CURSOR DA PAGINA ---------- */

async function cursor(): Promise<void> {
  const carrega = CURSORES[(document.documentElement.dataset.tema ?? 'sangue') as IdTema]
  if (!carrega || !cursorPermitido(preferencia('cursor'), intensidade())) return
  vesteCursor((await carrega()).default, true)
}

/* ---------- AMBIENTE DA PAGINA ---------- */

type Camada = {
  cv: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  c: ContextoAmbiente
  pintor: PintorAmbiente | null
}

function contexto(
  ctx: CanvasRenderingContext2D,
  i: Intensidade,
  d: number,
  mouse: ContextoAmbiente['mouse'],
): ContextoAmbiente {
  return {
    ctx,
    w: innerWidth,
    h: innerHeight,
    dpr: Math.min(devicePixelRatio || 1, 1.5),
    intensidade: i,
    densidade: d,
    claro: document.documentElement.dataset.esquema === 'light',
    cor: (t: TokenCor, a = 1) => corDoToken(t, a),
    mouse,
    clima: () => 'normal',
  }
}

function camada(classe: string, i: Intensidade, d: number, mouse: ContextoAmbiente['mouse']): Camada | null {
  const cv = document.createElement('canvas')
  cv.className = classe
  cv.setAttribute('aria-hidden', 'true')
  const ctx = cv.getContext('2d')
  if (!ctx) return null
  const c = contexto(ctx, i, d, mouse)
  return { cv, ctx, c, pintor: null }
}

function mede(k: Camada): void {
  k.c.w = innerWidth
  k.c.h = innerHeight
  k.cv.width = Math.round(k.c.w * k.c.dpr)
  k.cv.height = Math.round(k.c.h * k.c.dpr)
  k.ctx.setTransform(k.c.dpr, 0, 0, k.c.dpr, 0, 0)
  k.pintor?.redimensiona?.(k.c.w, k.c.h)
}

let para: () => void = () => undefined
let noBloco: { fabrica: FabricaBloco | null; i: Intensidade; d: number } = { fabrica: null, i: 'desligado', d: 0 }

async function liga(): Promise<void> {
  para()
  noBloco = { ...noBloco, fabrica: null }
  const tema = document.documentElement.dataset.tema ?? 'sangue'
  const i = intensidade()
  const d = DENSIDADE[i] ?? 0
  const carrega = AMBIENTES[`./themes/${PASTAS[tema]}/ambient.ts`]
  if (!d || !carrega || !preferencia('particulas')) return
  const amb = (await carrega()).default
  noBloco = { fabrica: amb.bloco ?? null, i, d }
  const mouse = { x: -1, y: -1, ativo: false }
  const camadas: Camada[] = []
  const fundo = camada('ambsite', i, d, mouse)
  if (!fundo) return
  document.body.prepend(fundo.cv)
  mede(fundo)
  fundo.pintor = amb.fundo(fundo.c)
  camadas.push(fundo)
  const frente = amb.frente && document.querySelector('.atmo') ? camada('ambsite frente', i, d, mouse) : null
  if (frente && amb.frente) {
    fundo.cv.after(frente.cv)
    mede(frente)
    frente.pintor = amb.frente(frente.c)
    camadas.push(frente)
  }
  const fim = new AbortController()
  const { signal } = fim
  addEventListener('resize', () => camadas.forEach(mede), { signal })
  addEventListener(
    'pointermove',
    (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      mouse.ativo = true
    },
    { passive: true, signal },
  )
  let antes = 0
  let t = 0
  let raf = 0
  const laco = (agora: number) => {
    const dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 0
    antes = agora
    t += dt
    for (const k of camadas) k.pintor?.quadro(dt, t)
    raf = requestAnimationFrame(laco)
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      cancelAnimationFrame(raf)
      antes = 0
      if (!document.hidden) raf = requestAnimationFrame(laco)
    },
    { signal },
  )
  raf = requestAnimationFrame(laco)
  para = () => {
    fim.abort()
    cancelAnimationFrame(raf)
    for (const k of camadas) k.cv.remove()
    para = () => undefined
  }
}

/* ---------- TROCA DE TEMA SEM SAIR DA PAGINA ---------- */

function ouveOTema(): void {
  const r = document.documentElement
  const pele = () => r.dataset.tema + ':' + r.dataset.esquema
  let vestida = pele()
  new MutationObserver(() => {
    if (pele() === vestida) return
    vestida = pele()
    Promise.all([mundo(), cursor(), liga()]).catch(() => undefined)
  }).observe(r, { attributes: true, attributeFilter: ['data-tema', 'data-esquema'] })
}

/* ---------- TEMA SORTEADO ---------- */

async function sorteia(): Promise<void> {
  if (!localStorage.getItem('grim_sorteio')) return
  const m = await import('@/theme/draw')
  m.preparaSorteio()
}

/* ---------- O MUNDO DO TEMA ---------- */

function mundo(): Promise<unknown> {
  if (!document.querySelector('.atmo')) return Promise.resolve()
  if (document.documentElement.dataset.tema === 'sangue')
    import('./themes/blood/drip').then((m) => m.ligaEscorrido()).catch(() => undefined)
  const carrega = MUNDOS[`./themes/${PASTAS[document.documentElement.dataset.tema ?? 'sangue']}/theme.css`]
  return carrega ? carrega() : Promise.resolve()
}

/* ---------- NOVIDADES NAS ABAS ---------- */

function marcasDoSite(): void {
  const aqui = destinoDoEndereco(location.pathname + location.hash)
  if (aqui) piscaNovidade(marcaVisto(aqui.chave))
  for (const el of document.querySelectorAll<HTMLAnchorElement>('nav.abas-site a[href]')) {
    const d = destinoDoEndereco(el.getAttribute('href') ?? '')
    const tem = !!d && temNovidade(d.chave)
    const marca = el.querySelector('.marcanova')
    if (tem && !marca) {
      const m = document.createElement('span')
      m.className = 'marcanova'
      m.setAttribute('aria-hidden', 'true')
      el.append(m)
    } else if (!tem && marca) marca.remove()
  }
}

marcasDoSite()
new MutationObserver(marcasDoSite).observe(document.body, { childList: true })

ouveOTema()
iniciaBlocos({
  fabrica: () => noBloco.fabrica,
  contexto: (ctx, w, h, dpr) => ({ ...contexto(ctx, noBloco.i, noBloco.d, { x: -1, y: -1, ativo: false }), w, h, dpr }),
})
await Promise.all([mundo(), cursor(), liga(), sorteia()]).catch(() => undefined)
