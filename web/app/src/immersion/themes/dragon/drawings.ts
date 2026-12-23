import type { SkinDado, TokenCor } from '@/immersion/types'

/* ---------- DADO: OBSIDIANA COM VEIOS DE BRASA ---------- */

function veios(ctx: CanvasRenderingContext2D, w: number, h: number, cor: (t: TokenCor, a?: number) => string): void {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  let semente = 7
  const sorte = () => {
    semente = (semente * 9301 + 49297) % 233280
    return semente / 233280
  }
  for (let i = 0; i < 9; i++) {
    let x = sorte() * w
    let y = sorte() * h
    ctx.strokeStyle = cor(i % 3 ? 'blood2' : 'gold2', 0.55)
    ctx.lineWidth = Math.max(1, w / 260) * (i % 3 ? 1 : 1.6)
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let k = 0; k < 6; k++) {
      x += (sorte() - 0.5) * w * 0.14
      y += (sorte() - 0.3) * h * 0.1
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.fillStyle = cor('fg', 0.05)
  for (let i = 0; i < 40; i++) ctx.fillRect(sorte() * w, sorte() * h, w / 120, h / 120)
  ctx.restore()
}

export const DADO: SkinDado = {
  corpo: 'bg3',
  corpo2: 'bg',
  numero: 'gold2',
  borda: 'blood',
  rugosidade: 0.35,
  metal: 0.2,
  brilho: 0.3,
  textura: veios,
  luz: 'blood2',
}
