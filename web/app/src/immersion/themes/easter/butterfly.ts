import { tela } from '@/immersion/kit/paint'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- A BORBOLETA ---------- */

export function asa(c: ContextoAmbiente, cor: 'blood2' | 'gold' | 'ok'): HTMLCanvasElement {
  return tela(48, 64, (x) => {
    const g = x.createRadialGradient(2, 32, 4, 2, 32, 46)
    g.addColorStop(0, c.cor(cor, 0.5))
    g.addColorStop(0.65, c.cor(cor, 0.95))
    g.addColorStop(1, c.cor('fg', 0.8))
    x.fillStyle = g
    x.beginPath()
    x.moveTo(0, 31)
    x.bezierCurveTo(6, 6, 32, -2, 44, 5)
    x.bezierCurveTo(50, 20, 34, 34, 0, 33)
    x.fill()
    x.beginPath()
    x.moveTo(0, 33)
    x.bezierCurveTo(26, 32, 38, 42, 32, 54)
    x.bezierCurveTo(22, 64, 6, 52, 0, 36)
    x.fill()
    x.fillStyle = c.cor('bg', 0.75)
    for (const [px, py, r] of [
      [36, 9, 2.4],
      [40, 15, 1.8],
      [28, 49, 2.2],
    ] as const) {
      x.beginPath()
      x.arc(px, py, r, 0, Math.PI * 2)
      x.fill()
    }
  })
}

type Voo = { x: number; y: number; tam: number; ang: number; fase: number; t: number; alfa: number }

export function borboleta(ctx: CanvasRenderingContext2D, s: Voo, img: HTMLCanvasElement, corpo: string): void {
  const fecha = 0.22 + 0.78 * Math.abs(Math.sin(s.t * (6 + (s.fase % 3)) + s.fase))
  ctx.save()
  ctx.translate(s.x, s.y)
  ctx.rotate(s.ang)
  ctx.globalAlpha = s.alfa
  for (const lado of [1, -1]) {
    ctx.save()
    ctx.scale(lado * fecha, 1)
    ctx.drawImage(img, 0, -s.tam * 0.66, s.tam, s.tam * 1.33)
    ctx.restore()
  }
  ctx.fillStyle = corpo
  ctx.beginPath()
  ctx.ellipse(0, 0, s.tam * 0.06, s.tam * 0.36, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
