import { luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import type { ContextoAmbiente, FabricaBloco } from '@/immersion/types'

/* ---------- ESCAMAS NO CANTO, ACESAS POR DENTRO ---------- */

const ESCAMA = 15

function couro(c: ContextoAmbiente, lado: number): HTMLCanvasElement {
  return tela(lado * 2, lado * 2, (g) => {
    g.scale(2, 2)
    const passo = ESCAMA * 0.62
    for (let fila = Math.ceil(lado / passo) + 1; fila >= 0; fila--) {
      const y = lado - fila * passo
      for (let i = -1; i <= lado / ESCAMA + 1; i++) {
        const x = i * ESCAMA + (fila % 2 ? ESCAMA / 2 : 0)
        const longe = Math.hypot(lado - x, lado - y) / lado
        const a = Math.max(0, 1 - longe * 1.02)
        if (a <= 0) continue
        const pele = g.createRadialGradient(x, y - 2, 1, x, y + 2, ESCAMA * 0.78)
        pele.addColorStop(0, c.cor('blood2', a * 0.9))
        pele.addColorStop(0.55, c.cor('blood', a * 0.9))
        pele.addColorStop(1, c.cor('bg', a))
        g.fillStyle = pele
        g.beginPath()
        g.moveTo(x - ESCAMA * 0.52, y - ESCAMA * 0.34)
        g.quadraticCurveTo(x - ESCAMA * 0.5, y + ESCAMA * 0.36, x, y + ESCAMA * 0.66)
        g.quadraticCurveTo(x + ESCAMA * 0.5, y + ESCAMA * 0.36, x + ESCAMA * 0.52, y - ESCAMA * 0.34)
        g.closePath()
        g.fill()
        g.strokeStyle = c.cor('gold2', a * 0.3)
        g.lineWidth = 0.7
        g.beginPath()
        g.moveTo(x - ESCAMA * 0.34, y + ESCAMA * 0.34)
        g.quadraticCurveTo(x - ESCAMA * 0.16, y + ESCAMA * 0.54, x, y + ESCAMA * 0.63)
        g.stroke()
      }
    }
  })
}

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const lado = Math.round(Math.min(150, h * 0.86, w * 0.42))
  const pele = couro(c, lado)
  const brasa = nevoa(c, 'warn')
  const ponto = luz(c, 'warn', 1, 24)
  const soltas = Array.from({ length: 7 }, () => ({
    x: sorte(0.55, 1),
    y: sorte(0, 1),
    v: sorte(0.09, 0.18),
    f: sorte(0, 6),
    s: sorte(1.6, 3),
  }))

  return ({ ctx, dt, t, p }) => {
    const sobe = 1 - (1 - Math.min(1, t / 1.5)) ** 3
    const desvio = (1 - sobe) * lado * 0.3
    ctx.globalAlpha = p * 0.85 * sobe
    ctx.drawImage(pele, w - lado + desvio, h - lado + desvio, lado, lado)
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    const respira = 0.5 + 0.5 * Math.sin(t * 1.1)
    const s = lado * (0.95 + 0.2 * respira)
    ctx.globalAlpha = p * (0.14 + 0.2 * respira)
    ctx.drawImage(brasa, w - s * 0.75, h - s * 0.7, s * 1.5, s * 1.5)
    for (const o of soltas) {
      o.y = (o.y + o.v * dt) % 1
      ctx.globalAlpha = p * Math.sin(o.y * Math.PI) * 0.7
      ctx.drawImage(ponto, o.x * w + Math.sin(t + o.f) * 5 - o.s, h * (1 - o.y * 0.8) - o.s, o.s * 2, o.s * 2)
    }
  }
}
