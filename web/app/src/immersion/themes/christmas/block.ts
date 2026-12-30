import { luz, sorte, tela } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- NEVA DENTRO DO BLOCO, E A NEVE JUNTA NO PE ---------- */

const VAO = 74

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const neve = c.claro ? 'fg3' : 'fg'
  const floco = luz(c, neve, 1, 24)
  const luzes = [luz(c, 'gold2', 1, 40), luz(c, 'blood2', 1, 40), luz(c, 'ok', 1, 40)]
  const n = Math.round(Math.min(130, Math.max(26, (w * h) / 3400)) * Math.min(1.2, 0.7 + c.densidade * 0.25))
  const flocos = Array.from({ length: n }, () => ({
    x: Math.random(), // NOSONAR
    y: sorte(-1, 1),
    z: sorte(0.35, 1),
    f: sorte(0, 6.28),
  }))
  const colunas = Math.max(8, Math.ceil(w / 7))
  const monte = new Float32Array(colunas + 1)
  const teto = Math.min(15, h * 0.13)
  const geada = tela(130 * c.dpr, 90 * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    g.strokeStyle = c.cor(neve, c.claro ? 0.45 : 0.34)
    g.lineCap = 'round'
    const ramo = (x: number, y: number, a: number, l: number, nivel: number) => {
      const fx = x + Math.cos(a) * l
      const fy = y + Math.sin(a) * l
      g.lineWidth = 0.35 + nivel * 0.3
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(fx, fy)
      g.stroke()
      if (nivel === 0) return
      for (let i = 1; i < 6; i++)
        for (const d of [-1, 1])
          ramo(x + ((fx - x) * i) / 6, y + ((fy - y) * i) / 6, a + d * 1.05, l * 0.3 * (1.1 - i / 7), nivel - 1)
    }
    for (const [a, l] of [
      [0.08, 118],
      [0.42, 84],
      [0.8, 62],
      [1.2, 70],
      [1.5, 84],
    ] as const)
      ramo(0, 0, a, l, 2)
  })
  const barriga = (x: number) => {
    const u = (x % VAO) / VAO
    return 2 + 4 * u * (1 - u) * 5
  }

  const junta = (x: number, z: number): void => {
    const col = Math.max(1, Math.min(colunas - 1, Math.round(x * colunas)))
    for (let k = -4; k <= 4; k++) {
      const j = col + k
      if (j >= 0 && j <= colunas)
        monte[j] = Math.min(
          teto,
          (monte[j] ?? 0) + 1.5 * z * Math.exp((-k * k) / 6) * (1 - (monte[j] ?? 0) / (teto * 1.05)),
        )
    }
  }

  return ({ ctx, dt, t, p }) => {
    ctx.globalAlpha = Math.min(1, t * 1.1) * 0.9
    for (const [y, sy, k] of [
      [0, 1, 1],
      [h, -1, 0.8],
    ] as const) {
      ctx.save()
      ctx.translate(w, y)
      ctx.scale(-k, sy * k)
      ctx.drawImage(geada, 0, 0, 130, 90)
      ctx.restore()
    }

    for (const o of flocos) {
      o.y += (dt * (24 + o.z * 46)) / h
      o.x += (dt * Math.sin(t * 0.8 + o.f) * 9) / w
      const chao = 1 - (monte[Math.round(Math.max(0, Math.min(1, o.x)) * colunas)] ?? 0) / h
      if (o.y > chao) {
        junta(o.x, o.z)
        o.y = sorte(-0.2, -0.02)
        o.x = Math.random() // NOSONAR
        continue
      }
      if (o.y < 0) continue
      const s = 1.8 + o.z * o.z * 5
      ctx.globalAlpha = p * (0.2 + o.z * 0.5)
      ctx.drawImage(floco, o.x * w - s, o.y * h - s, s * 2, s * 2)
    }

    ctx.globalAlpha = 1
    const base = 3 * p
    const v = ctx.createLinearGradient(0, h - teto - 4, 0, h)
    v.addColorStop(0, c.cor(neve, c.claro ? 0.55 : 0.8))
    v.addColorStop(1, c.cor(neve, c.claro ? 0.24 : 0.34))
    ctx.fillStyle = v
    ctx.beginPath()
    ctx.moveTo(0, h + 1)
    for (let i = 0; i <= colunas; i++) {
      const a = monte[i] ?? 0
      ctx.lineTo((i / colunas) * w, h - base - a - Math.sin(i * 0.55) * 1.1)
    }
    ctx.lineTo(w, h + 1)
    ctx.fill()

    ctx.strokeStyle = c.cor('ok', 0.75)
    ctx.lineWidth = 1.3
    ctx.beginPath()
    const ate = Math.min(w, t * w * 1.7)
    for (let x = 0; x <= ate; x += 5) ctx.lineTo(x, barriga(x))
    ctx.stroke()
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (let x = 14, i = 0; x < ate; x += 24.7, i++) {
      const s = 9 + 2.5 * Math.sin(t * 2.6 + (i % 3) * 2.1)
      ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 2.6 + (i % 3) * 2.1)
      ctx.drawImage(luzes[i % 3] as HTMLCanvasElement, x - s, barriga(x) + 2.5 - s, s * 2, s * 2)
    }
  }
}
