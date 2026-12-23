import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- FASE ---------- */

const SINODICO = 29.530588853
const LUA_NOVA = Date.UTC(2000, 0, 6, 18, 14)

export function faseDaLua(agora = Date.now()): number {
  const dias = (agora - LUA_NOVA) / 86400000
  return (((dias % SINODICO) + SINODICO) % SINODICO) / SINODICO
}

/* ---------- DESENHO ---------- */

const MARES: readonly (readonly [number, number, number])[] = [
  [-0.28, -0.22, 0.22],
  [0.18, -0.3, 0.15],
  [0.05, 0.12, 0.26],
  [-0.32, 0.3, 0.12],
  [0.36, 0.22, 0.1],
  [-0.05, -0.52, 0.07],
]

type Cores = { escuro: string; mar: string; borda: string; claro: CanvasGradient }

const cores = new WeakMap<HTMLCanvasElement, Cores>()

function coresDe(cv: HTMLCanvasElement, g: CanvasRenderingContext2D, r: number, c: ContextoAmbiente): Cores {
  let k = cores.get(cv)
  if (k) return k
  const m = r + 2
  const gr = g.createRadialGradient(m - r * 0.35, m - r * 0.35, r * 0.1, m, m, r)
  gr.addColorStop(0, c.cor('gold2', 1))
  gr.addColorStop(0.7, c.cor('gold2', 0.94))
  gr.addColorStop(1, c.cor('gold', 0.9))
  k = { escuro: c.cor('bg2', 0.92), mar: c.cor('line2', 0.32), borda: c.cor('gold2', 0.08), claro: gr }
  cores.set(cv, k)
  return k
}

export function desenhaLua(cv: HTMLCanvasElement, r: number, fase: number, c: ContextoAmbiente): void {
  const g = cv.getContext('2d')
  if (!g) return
  const k = c.dpr
  g.setTransform(k, 0, 0, k, 0, 0)
  const m = r + 2
  g.clearRect(0, 0, m * 2, m * 2)
  const cs = coresDe(cv, g, r, c)
  g.fillStyle = cs.escuro
  g.beginPath()
  g.arc(m, m, r, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = cs.borda
  g.lineWidth = 1
  g.stroke()
  const q = fase <= 0.5 ? fase : 1 - fase
  if (q < 0.004) return
  const rx = r * Math.abs(Math.cos(q * Math.PI * 2))
  g.save()
  if (fase > 0.5) {
    g.translate(m * 2, 0)
    g.scale(-1, 1)
  }
  g.beginPath()
  g.arc(m, m, r, -Math.PI / 2, Math.PI / 2, false)
  if (q < 0.25) g.ellipse(m, m, Math.max(0.01, rx), r, 0, Math.PI / 2, -Math.PI / 2, true)
  else g.ellipse(m, m, Math.max(0.01, rx), r, 0, Math.PI / 2, Math.PI * 1.5, false)
  g.closePath()
  g.fillStyle = cs.claro
  g.fill()
  g.clip()
  g.setTransform(k, 0, 0, k, 0, 0)
  g.fillStyle = cs.mar
  for (const [x, y, s] of MARES) {
    g.beginPath()
    g.arc(m + x * r, m + y * r, s * r, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
}
