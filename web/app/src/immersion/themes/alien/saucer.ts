import { luz, tela } from '@/immersion/kit/paint'
import { entre, type Cruzando, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- AS LUZES DE UM OVNI ---------- */

const LUZES = 11

function facho(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(160, 240, (g) => {
    const v = g.createLinearGradient(0, 0, 0, 240)
    v.addColorStop(0, c.cor('gold2', 0.62))
    v.addColorStop(0.35, c.cor('gold2', 0.2))
    v.addColorStop(1, c.cor('gold2', 0))
    g.fillStyle = v
    g.beginPath()
    g.moveTo(66, 0)
    g.lineTo(94, 0)
    g.lineTo(160, 240)
    g.lineTo(0, 240)
    g.fill()
    g.globalCompositeOperation = 'destination-in'
    const l = g.createLinearGradient(0, 0, 160, 0)
    l.addColorStop(0, c.cor('fg', 0))
    l.addColorStop(0.3, c.cor('fg', 0.55))
    l.addColorStop(0.5, c.cor('fg', 1))
    l.addColorStop(0.7, c.cor('fg', 0.55))
    l.addColorStop(1, c.cor('fg', 0))
    g.fillStyle = l
    g.fillRect(0, 0, 160, 240)
  })
}

function disco(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(320, 140, (g) => {
    const casco = g.createLinearGradient(0, 44, 0, 100)
    casco.addColorStop(0, c.cor('fg3', 0.75))
    casco.addColorStop(0.42, c.cor('bg3', 0.95))
    casco.addColorStop(1, c.cor('bg', 0.98))
    const cupula = g.createLinearGradient(0, 14, 0, 58)
    cupula.addColorStop(0, c.cor('gold2', 0.55))
    cupula.addColorStop(1, c.cor('bg3', 0.9))
    g.fillStyle = cupula
    g.beginPath()
    g.moveTo(108, 56)
    g.bezierCurveTo(114, 8, 206, 8, 212, 56)
    g.fill()
    g.fillStyle = casco
    g.beginPath()
    g.moveTo(6, 74)
    g.bezierCurveTo(70, 44, 250, 44, 314, 74)
    g.bezierCurveTo(250, 108, 70, 108, 6, 74)
    g.fill()
    g.strokeStyle = c.cor('gold2', 0.5)
    g.lineWidth = 1.4
    g.beginPath()
    g.moveTo(14, 72)
    g.bezierCurveTo(76, 47, 244, 47, 306, 72)
    g.stroke()
  })
}

export function visita(c: ContextoAmbiente): Passagem {
  const cores = [luz(c, 'gold2', 1, 64), luz(c, 'ok', 1, 64), luz(c, 'blood2', 1, 64)]
  const halo = luz(c, 'gold2', 0.2, 128)
  const cone = facho(c)
  const nave = disco(c)
  const soma: GlobalCompositeOperation = c.claro ? 'source-over' : 'lighter'

  function onde({ w, h, t, p, lado, sorteio }: Cruzando): [number, number] {
    const alvo = lado > 0 ? 0.24 + sorteio * 0.3 : 0.76 - sorteio * 0.3
    const chega = entre(p, 0, 0.26)
    const foge = Math.max(0, (p - 0.86) / 0.14) ** 3
    const fora = lado > 0 ? -0.2 : 1.2
    const x = fora + (alvo - fora) * chega + Math.sin(t * 0.7) * 0.012 + lado * foge * 1.3
    const y = 0.2 + sorteio * 0.12 - (1 - chega) * 0.1 + Math.sin(t * 1.3) * 0.012 - foge * 0.42
    return [w * x, h * y]
  }

  function desenha(q: Cruzando): void {
    const { ctx, w, h, t, p } = q
    const [x, y] = onde(q)
    const tam = Math.max(130, Math.min(280, w * 0.17))
    const foge = entre(p, 0.86, 0.94)
    ctx.translate(x, y)
    ctx.rotate(Math.sin(t * 0.9) * 0.05 + (1 - entre(p, 0, 0.26)) * 0.22 * q.lado + foge * -0.3 * q.lado)
    ctx.globalCompositeOperation = soma
    const desce = entre(p, 0.32, 0.42) * entre(p, 0.82, 0.74)
    if (desce > 0) {
      ctx.globalAlpha = desce * (0.62 + 0.1 * Math.sin(t * 9))
      const alto = (h * 0.95 - y) * (0.35 + 0.65 * desce)
      ctx.drawImage(cone, -tam * 0.62, tam * 0.08, tam * 1.24, alto)
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.32 + i / 5) % 1
        ctx.globalAlpha = desce * Math.sin(k * Math.PI) * 0.5
        ctx.drawImage(
          halo,
          -tam * (0.12 + 0.36 * k),
          tam * 0.1 + alto * k * 0.8 - tam * 0.03,
          tam * (0.24 + 0.72 * k),
          tam * 0.07,
        )
      }
    }
    ctx.globalAlpha = 0.5
    ctx.drawImage(halo, -tam * 0.95, -tam * 0.6, tam * 1.9, tam * 1.2)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = c.claro ? 0.5 : 0.92
    ctx.drawImage(nave, -tam / 2, -tam * 0.235, tam, tam * 0.4375)
    ctx.globalCompositeOperation = soma
    for (let i = 0; i < LUZES; i++) {
      const a = (i / LUZES) * Math.PI * 2 + t * 1.5
      const frente = Math.sin(a)
      if (frente < -0.12) continue
      const img = cores[i % cores.length] as HTMLCanvasElement
      const s = tam * (0.085 + 0.05 * frente) * (0.86 + 0.14 * Math.sin(t * 8 + i * 2.2))
      ctx.globalAlpha = Math.min(1, 0.45 + 0.6 * frente)
      ctx.drawImage(img, Math.cos(a) * tam * 0.42 - s / 2, tam * (0.004 + 0.052 * frente) - s / 2, s, s)
    }
    if (foge > 0) {
      ctx.globalAlpha = foge * 0.8
      ctx.drawImage(halo, -tam * (q.lado > 0 ? 3.2 : 0.2), -tam * 0.09, tam * 3.4, tam * 0.18)
    }
  }
  return { dura: 15, desenha }
}
