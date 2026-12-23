import type { SkinDado, TokenCor } from '@/immersion/types'

/* ---------- DADO: OURO CRAVEJADO ---------- */

type Cor = (t: TokenCor, a?: number) => string

const JOIAS: TokenCor[] = ['blood', 'ok', 'fg']
const ANGULOS = [-90, 30, 150]

function lustro(ctx: CanvasRenderingContext2D, w: number, h: number, cor: Cor): void {
  const l = ctx.createLinearGradient(0, 0, w, h)
  l.addColorStop(0, cor('fg', 0.35))
  l.addColorStop(0.35, cor('gold2', 0))
  l.addColorStop(0.65, cor('warn', 0.18))
  l.addColorStop(1, cor('fg', 0.2))
  ctx.fillStyle = l
  ctx.fillRect(0, 0, w, h)
}

function filigrana(ctx: CanvasRenderingContext2D, w: number, h: number, cor: Cor): void {
  const m = w / 2
  ctx.strokeStyle = cor('warn', 0.55)
  ctx.lineWidth = Math.max(1, w / 110)
  ctx.beginPath()
  ctx.arc(m, h / 2, w * 0.43, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2
    const x = m + Math.cos(a) * w * 0.43
    const y = h / 2 + Math.sin(a) * w * 0.43
    ctx.moveTo(x + w * 0.025, y)
    ctx.arc(x, y, w * 0.025, 0, Math.PI * 2)
  }
  ctx.stroke()
}

function joia(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tom: TokenCor, cor: Cor): void {
  ctx.fillStyle = cor('gold2', 1)
  ctx.beginPath()
  ctx.arc(x, y, r * 1.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = cor('warn', 0.9)
  ctx.lineWidth = Math.max(1, r * 0.18)
  ctx.stroke()
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
  g.addColorStop(0, cor('fg', 1))
  g.addColorStop(0.35, cor(tom, 1))
  g.addColorStop(1, cor('bg', 0.9))
  ctx.fillStyle = g
  ctx.beginPath()
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8
    const px = x + Math.cos(a) * r
    const py = y + Math.sin(a) * r
    if (k === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = cor('fg', 0.45)
  ctx.lineWidth = Math.max(1, r * 0.1)
  ctx.beginPath()
  ctx.moveTo(x - r * 0.6, y)
  ctx.lineTo(x + r * 0.6, y)
  ctx.moveTo(x, y - r * 0.6)
  ctx.lineTo(x, y + r * 0.6)
  ctx.stroke()
  ctx.fillStyle = cor('fg', 0.95)
  ctx.beginPath()
  ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.2, 0, Math.PI * 2)
  ctx.fill()
}

function cravejado(ctx: CanvasRenderingContext2D, w: number, h: number, cor: Cor): void {
  ctx.save()
  lustro(ctx, w, h, cor)
  filigrana(ctx, w, h, cor)
  const r = w * 0.055
  ANGULOS.forEach((g, i) => {
    const a = (g * Math.PI) / 180
    joia(ctx, w / 2 + Math.cos(a) * w * 0.31, h / 2 + Math.sin(a) * h * 0.31, r, JOIAS[i] ?? 'blood', cor)
  })
  ctx.restore()
}

export const DADO: SkinDado = {
  corpo: 'gold2',
  corpo2: 'gold',
  numero: 'bg',
  borda: 'gold2',
  rugosidade: 0.22,
  metal: 0.95,
  brilho: 0.35,
  textura: cravejado,
  luz: 'gold2',
}
