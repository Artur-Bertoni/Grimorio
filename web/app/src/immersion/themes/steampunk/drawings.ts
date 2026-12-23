import type { SkinDado, TokenCor } from '@/immersion/types'

/* ---------- DADO: LATAO COM AZINHAVRE ---------- */

function azinhavre(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cor: (t: TokenCor, a?: number) => string,
): void {
  ctx.save()
  let semente = 23
  const sorte = () => {
    semente = (semente * 9301 + 49297) % 233280
    return semente / 233280
  }
  for (let i = 0; i < 14; i++) {
    const x = sorte() * w
    const y = sorte() * h
    const r = (w / 14) * (0.4 + sorte())
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, cor('blood2', 0.35))
    g.addColorStop(1, cor('blood2', 0))
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  ctx.strokeStyle = cor('bg', 0.25)
  ctx.lineWidth = Math.max(1, w / 240)
  for (let i = 0; i < 18; i++) {
    const y = (h * (i + 0.5)) / 18
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y + (sorte() - 0.5) * h * 0.01)
    ctx.stroke()
  }
  ctx.restore()
}

export const DADO: SkinDado = {
  corpo: 'gold',
  corpo2: 'warn',
  numero: 'bg',
  borda: 'line2',
  rugosidade: 0.4,
  metal: 0.85,
  brilho: 0.2,
  textura: azinhavre,
  luz: 'gold2',
}
