import type { SkinDado, TokenCor } from '@/immersion/types'

/* ---------- DADO: CRISTAL AMALDICOADO ---------- */

function veneno(ctx: CanvasRenderingContext2D, w: number, h: number, cor: (t: TokenCor, a?: number) => string): void {
  ctx.save()
  const r = ctx.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.55, Math.max(w, h) * 0.6)
  r.addColorStop(0, cor('blood2', 0.35))
  r.addColorStop(0.5, cor('blood', 0.12))
  r.addColorStop(1, cor('blood', 0))
  ctx.fillStyle = r
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = cor('gold2', 0.22)
  ctx.lineWidth = Math.max(1, w / 300)
  for (let i = 0; i < 6; i++) {
    ctx.beginPath()
    ctx.moveTo(w * (0.1 + i * 0.15), 0)
    ctx.lineTo(w * (0.05 + i * 0.17), h)
    ctx.stroke()
  }
  ctx.restore()
}

export const DADO: SkinDado = {
  corpo: 'bg4',
  corpo2: 'blood-dim',
  numero: 'blood2',
  borda: 'gold',
  rugosidade: 0.18,
  metal: 0.05,
  brilho: 0.35,
  transparencia: 0.25,
  textura: veneno,
  luz: 'blood2',
}
