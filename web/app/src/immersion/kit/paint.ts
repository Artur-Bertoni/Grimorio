import type { Clima, ContextoAmbiente, FabricaPintor, PintorAmbiente, TokenCor } from '@/immersion/types'

/* ---------- FIGURAS PRONTAS ---------- */

export function tela(w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  const g = cv.getContext('2d')
  if (g) pinta(g)
  return cv
}

export function luz(c: ContextoAmbiente, cor: TokenCor, nucleo = 0.85, lado = 48): HTMLCanvasElement {
  return tela(lado, lado, (g) => {
    const m = lado / 2
    const r = g.createRadialGradient(m, m, 0, m, m, m)
    r.addColorStop(0, c.cor('fg', nucleo))
    r.addColorStop(0.16, c.cor(cor, 0.9))
    r.addColorStop(0.5, c.cor(cor, 0.22))
    r.addColorStop(1, c.cor(cor, 0))
    g.fillStyle = r
    g.fillRect(0, 0, lado, lado)
  })
}

export function nevoa(c: ContextoAmbiente, cor: TokenCor, lado = 128): HTMLCanvasElement {
  return tela(lado, lado, (g) => {
    const m = lado / 2
    const r = g.createRadialGradient(m, m, 0, m, m, m)
    for (const [u, a] of [
      [0, 1],
      [0.25, 0.72],
      [0.5, 0.32],
      [0.75, 0.08],
      [1, 0],
    ] as const)
      r.addColorStop(u, c.cor(cor, a))
    g.fillStyle = r
    g.fillRect(0, 0, lado, lado)
  })
}

/* ---------- OBJETO QUE CONTINUA ESCURO NO ESQUEMA CLARO ---------- */

const DE_NOITE: Partial<Record<TokenCor, TokenCor>> = {
  bg: 'fg',
  bg2: 'fg',
  bg3: 'fg2',
  bg4: 'fg2',
  line2: 'fg3',
  fg: 'bg2',
  fg2: 'bg4',
  fg3: 'line2',
}

export function comoDeNoite(c: ContextoAmbiente): ContextoAmbiente {
  return c.claro ? { ...c, cor: (k, a) => c.cor(DE_NOITE[k] ?? k, a) } : c
}

export const sorte = (de = 0, ate = 1): number => de + Math.random() * (ate - de) // NOSONAR

/* ---------- RITMO DO CLIMA ---------- */

const RITMO: Record<Clima, number> = { normal: 1, combate: 1.8, descanso: 0.55, luto: 0.4 }

/* ---------- UM ENXAME DE COISAS SOLTAS ---------- */

export type Solta = {
  x: number
  y: number
  vx: number
  vy: number
  tam: number
  ang: number
  giro: number
  fase: number
  tipo: number
  vida: number
}

export type Quadro = { ctx: CanvasRenderingContext2D; w: number; h: number; dt: number; t: number; ritmo: number }

export type Enxame = {
  n: number
  nasce: (s: Solta, w: number, h: number, primeira: boolean) => void
  anda: (s: Solta, q: Quadro) => boolean
  desenha: (s: Solta, q: Quadro) => void
  junto?: GlobalCompositeOperation
}

export type Cenario = {
  enxames: Enxame[]
  semShader?: (q: Quadro) => void
  antes?: (q: Quadro) => void
  depois?: (q: Quadro) => void
}

const nova = (): Solta => ({ x: 0, y: 0, vx: 0, vy: 0, tam: 1, ang: 0, giro: 0, fase: 0, tipo: 0, vida: 1 })

export function cenario(monta: (c: ContextoAmbiente) => Cenario): FabricaPintor {
  return (c): PintorAmbiente => {
    const { ctx } = c
    const m = monta(c)
    let w = c.w
    let h = c.h
    const grupos = m.enxames.map((e) => ({
      e,
      l: Array.from({ length: Math.round(e.n * Math.min(2, c.densidade)) }, () => {
        const s = nova()
        s.fase = sorte(0, 6.28)
        e.nasce(s, w, h, true)
        return s
      }),
    }))
    return {
      redimensiona(nw, nh) {
        w = nw
        h = nh
      },
      quadro(dt, t) {
        ctx.clearRect(0, 0, w, h)
        if (c.densidade <= 0) return
        const q: Quadro = { ctx, w, h, dt, t, ritmo: RITMO[c.clima()] }
        if (!c.ceu) m.semShader?.(q)
        m.antes?.(q)
        for (const { e, l } of grupos) {
          ctx.globalCompositeOperation = e.junto ?? 'source-over'
          for (const s of l) {
            if (!e.anda(s, q)) e.nasce(s, w, h, false)
            e.desenha(s, q)
          }
        }
        ctx.globalCompositeOperation = 'source-over'
        m.depois?.(q)
        ctx.globalAlpha = 1
      },
      fim() {
        for (const g of grupos) g.l.length = 0
      },
    }
  }
}

/* ---------- DESENHAR UMA FIGURA GIRADA ---------- */

export function carimba(q: Quadro, img: HTMLCanvasElement, s: Solta, alfa: number, largura = 1): void {
  const { ctx } = q
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, alfa))
  ctx.translate(s.x, s.y)
  ctx.rotate(s.ang)
  if (largura !== 1) ctx.scale(largura, 1)
  ctx.drawImage(img, -s.tam / 2, -s.tam / 2, s.tam, s.tam)
  ctx.restore()
}

export function clarao(q: Quadro, img: HTMLCanvasElement, x: number, y: number, tam: number, alfa: number): void {
  q.ctx.globalAlpha = Math.max(0, Math.min(1, alfa))
  q.ctx.drawImage(img, x - tam / 2, y - tam / 2, tam, tam)
}
