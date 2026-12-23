import type { SkinDado, TokenCor } from '@/immersion/types'

/* ---------- DADO: MADEIRA ESCURA ---------- */

function veio(ctx: CanvasRenderingContext2D, w: number, h: number, cor: (t: TokenCor, a?: number) => string): void {
  ctx.save()
  ctx.lineCap = 'round'
  for (let i = 0; i < 14; i++) {
    const y0 = (h * (i + 0.5)) / 14
    ctx.strokeStyle = cor(i % 3 ? 'bg' : 'fg3', i % 3 ? 0.35 : 0.14)
    ctx.lineWidth = Math.max(1, w / 220) * (i % 4 ? 1 : 1.8)
    ctx.beginPath()
    for (let x = 0; x <= w; x += w / 24) {
      const y = y0 + Math.sin((x / w) * Math.PI * 2 + i * 0.9) * h * 0.012 + Math.sin((x / w) * 13 + i) * h * 0.004
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.strokeStyle = cor('bg', 0.45)
  ctx.lineWidth = Math.max(1, w / 180)
  for (let k = 0; k < 3; k++) {
    ctx.beginPath()
    ctx.ellipse(w * 0.68, h * 0.38, w * (0.03 + k * 0.025), h * (0.012 + k * 0.012), 0.1, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

export const DADO: SkinDado = {
  corpo: 'bg4',
  corpo2: 'bg3',
  numero: 'gold2',
  borda: 'line2',
  rugosidade: 0.82,
  metal: 0.04,
  brilho: 0.12,
  textura: veio,
  luz: 'blood2',
}
