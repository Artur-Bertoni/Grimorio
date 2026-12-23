import { corDoToken } from './colors'
import { CURSORES, cursorPermitido, vesteCursor } from './cursor'
import type { Ambiente, ContextoAmbiente, IdTema, Intensidade, PintorAmbiente, TokenCor } from './types'

const AMBIENTES: Record<string, () => Promise<{ default: Ambiente }>> = {
  floresta: () => import('./themes/forest/ambient'),
  pergaminho: () => import('./themes/parchment/ambient'),
  taverna: () => import('./themes/tavern/ambient'),
  sangue: () => import('./themes/blood/ambient'),
  abismo: () => import('./themes/abyss/ambient'),
  veu: () => import('./themes/veil/ambient'),
  luar: () => import('./themes/moonlight/ambient'),
  noir: () => import('./themes/noir/ambient'),
  dossie: () => import('./themes/dossier/ambient'),
  cinza: () => import('./themes/steel/ambient'),
  neon: () => import('./themes/neon/ambient'),
  dragao: () => import('./themes/dragon/ambient'),
  ouro: () => import('./themes/gold/ambient'),
  maldicao: () => import('./themes/curse/ambient'),
  vapor: () => import('./themes/steampunk/ambient'),
}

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

async function liga(): Promise<void> {
  const r = document.documentElement
  const tema = r.dataset.tema ?? 'sangue'
  const i = intensidade()
  const d = DENSIDADE[i] ?? 0
  const carrega = AMBIENTES[tema]
  if (!d || !carrega || !preferencia('particulas')) return
  const amb = (await carrega()).default
  const cv = document.createElement('canvas')
  cv.className = 'ambsite'
  cv.setAttribute('aria-hidden', 'true')
  document.body.prepend(cv)
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const mouse = { x: -1, y: -1, ativo: false }
  const dpr = Math.min(devicePixelRatio || 1, 1.5)
  const c: ContextoAmbiente = {
    ctx,
    w: innerWidth,
    h: innerHeight,
    dpr,
    intensidade: i,
    densidade: d,
    claro: r.dataset.esquema === 'light',
    cor: (t: TokenCor, a = 1) => corDoToken(t, a),
    mouse,
    clima: () => 'normal',
  }
  const mede = () => {
    c.w = innerWidth
    c.h = innerHeight
    cv.width = Math.round(c.w * dpr)
    cv.height = Math.round(c.h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    pintor?.redimensiona?.(c.w, c.h)
  }
  let pintor: PintorAmbiente | null = null
  mede()
  pintor = amb.fundo(c)
  pintor.redimensiona?.(c.w, c.h)
  addEventListener('resize', mede)
  addEventListener(
    'pointermove',
    (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      mouse.ativo = true
    },
    { passive: true },
  )
  let antes = 0
  let t = 0
  let raf = 0
  const laco = (agora: number) => {
    const dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 0
    antes = agora
    t += dt
    pintor?.quadro(dt, t)
    raf = requestAnimationFrame(laco)
  }
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf)
    antes = 0
    if (!document.hidden) raf = requestAnimationFrame(laco)
  })
  raf = requestAnimationFrame(laco)
}

await Promise.all([cursor(), liga()]).catch(() => undefined)
