import { luz, sorte, tela } from '@/immersion/kit/paint'
import type { ContextoAmbiente, FabricaBloco } from '@/immersion/types'

/* ---------- MOEDAS CAEM E SE EMPILHAM NO CANTO ---------- */

function deitada(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(96, 48, (g) => {
    const lado = g.createLinearGradient(4, 0, 92, 0)
    lado.addColorStop(0, c.cor('gold', 0.55))
    lado.addColorStop(0.3, c.cor('gold2', 1))
    lado.addColorStop(0.62, c.cor('gold', 1))
    lado.addColorStop(1, c.cor('blood-dim', 1))
    g.fillStyle = c.cor('bg', 1)
    g.beginPath()
    g.ellipse(48, 28, 44, 16, 0, 0, 6.283)
    g.rect(4, 18, 88, 10)
    g.ellipse(48, 18, 44, 16, 0, 0, 6.283)
    g.fill()
    g.fillStyle = lado
    g.fill()
    g.strokeStyle = c.cor('bg', 0.35)
    g.lineWidth = 1.5
    g.beginPath()
    for (let i = 0; i < 17; i++) {
      const a = 0.2 + (i / 16) * 2.74
      g.moveTo(48 + Math.cos(a) * 44, 18 + Math.sin(a) * 16)
      g.lineTo(48 + Math.cos(a) * 44, 28 + Math.sin(a) * 16)
    }
    g.stroke()
    const face = g.createLinearGradient(10, 4, 84, 32)
    face.addColorStop(0, c.cor('gold2', 1))
    face.addColorStop(0.5, c.cor('gold', 1))
    face.addColorStop(1, c.cor('gold2', 0.9))
    g.fillStyle = face
    g.beginPath()
    g.ellipse(48, 18, 43, 15, 0, 0, 6.283)
    g.fill()
    g.strokeStyle = c.cor('blood-dim', 0.6)
    g.lineWidth = 1.6
    g.beginPath()
    g.ellipse(48, 18, 33, 10.6, 0, 0, 6.283)
    g.stroke()
  })
}

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const moeda = deitada(c)
  const brilho = luz(c, 'gold2', 1, 40)
  const lado = Math.max(18, Math.min(27, h * 0.2))
  const grossa = lado * 0.112
  const teto = Math.max(3, Math.min(7, Math.floor((h * 0.34) / grossa)))
  const pilhas = [
    { x: w - lado * 0.9, n: teto },
    { x: w - lado * 2, n: Math.ceil(teto * 0.6) },
    { x: w - lado * 3.05, n: Math.ceil(teto * 0.3) },
  ]
  const moedas = pilhas
    .flatMap((o, k) =>
      Array.from({ length: o.n }, (_, i) => ({ x: o.x + sorte(-1.2, 1.2), i, em: i * 0.34 + k * 0.17 + 0.1 })),
    )
    .sort((a, b) => a.i - b.i)
  const pontos = Array.from({ length: 4 }, (_, i) => ({ x: w - lado * (0.6 + i * 0.75), f: i * 1.7 }))

  return ({ ctx, t, p }) => {
    const chao = h - lado * 0.44
    for (const o of moedas) {
      const q = t - o.em
      if (q <= 0) continue
      const alvo = chao - o.i * grossa
      const cai = Math.min(1, q / 0.55)
      const quica = q > 0.55 ? Math.abs(Math.sin((q - 0.55) * 11)) * Math.exp(-(q - 0.55) * 9) * 4 : 0
      ctx.globalAlpha = p * Math.min(1, q * 5)
      ctx.drawImage(moeda, o.x - lado / 2, alvo - (1 - cai * cai) * h * 0.5 - quica, lado, lado / 2)
    }
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (const o of pontos) {
      const s = 7 * Math.max(0, Math.sin(t * 0.9 + o.f)) ** 6
      ctx.globalAlpha = p * 0.8
      if (s > 0.3) ctx.drawImage(brilho, o.x - s, chao - 2 - s, s * 2, s * 2)
    }
  }
}
