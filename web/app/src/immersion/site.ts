import { corDoToken } from './colors'
import { destinoDoEndereco, marcaVisto, piscaNovidade, temNovidade } from '@/shared/lib/news-marks'
import { CURSORES, cursorPermitido, vesteCursor } from './cursor'
import type { Ambiente, ContextoAmbiente, IdTema, Intensidade, PintorAmbiente, TokenCor } from './types'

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

function camada(classe: string, i: Intensidade, d: number, mouse: ContextoAmbiente['mouse']): Camada | null {
  const cv = document.createElement('canvas')
  cv.className = classe
  cv.setAttribute('aria-hidden', 'true')
  const ctx = cv.getContext('2d')
  if (!ctx) return null
  const c: ContextoAmbiente = {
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

async function liga(): Promise<void> {
  const tema = document.documentElement.dataset.tema ?? 'sangue'
  const i = intensidade()
  const d = DENSIDADE[i] ?? 0
  const carrega = AMBIENTES[`./themes/${PASTAS[tema]}/ambient.ts`]
  if (!d || !carrega || !preferencia('particulas')) return
  const amb = (await carrega()).default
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
  addEventListener('resize', () => camadas.forEach(mede))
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
    for (const k of camadas) k.pintor?.quadro(dt, t)
    raf = requestAnimationFrame(laco)
  }
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf)
    antes = 0
    if (!document.hidden) raf = requestAnimationFrame(laco)
  })
  raf = requestAnimationFrame(laco)
}

/* ---------- O MUNDO DO TEMA ---------- */

function mundo(): Promise<unknown> {
  if (!document.querySelector('.atmo')) return Promise.resolve()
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

await Promise.all([mundo(), cursor(), liga()]).catch(() => undefined)
