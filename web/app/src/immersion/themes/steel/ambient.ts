import { cenario, clarao, luz, nevoa, sorte, tela, type Quadro } from '@/immersion/kit/paint'
import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, ContextoAmbiente } from '@/immersion/types'
import { oficina } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- CHAPA, PARA QUANDO NAO HA SHADER ---------- */

function chapa(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(420, 260, (g) => {
    const v = g.createLinearGradient(0, 0, 420, 260)
    v.addColorStop(0, c.cor('bg4', 0.5))
    v.addColorStop(0.4, c.cor('line2', 0.4))
    v.addColorStop(1, c.cor('bg3', 0.5))
    g.fillStyle = v
    g.fillRect(2, 2, 416, 256)
    for (let y = 3; y < 258; y += 2) {
      g.fillStyle = c.cor(Math.sin(y * 1.7) > 0 ? 'fg' : 'bg', 0.05)
      g.fillRect(2, y, 416, 1)
    }
    g.strokeStyle = c.cor('bg', 0.8)
    g.lineWidth = 3
    g.strokeRect(0, 0, 420, 260)
    for (let x = 21; x < 420; x += 42)
      for (const y of [16, 244]) {
        const r = g.createRadialGradient(x - 1.4, y - 1.6, 0.4, x, y, 5)
        r.addColorStop(0, c.cor('gold2', 0.6))
        r.addColorStop(0.6, c.cor('line2', 0.8))
        r.addColorStop(1, c.cor('bg', 0))
        g.fillStyle = r
        g.fillRect(x - 6, y - 6, 12, 12)
      }
  })
}

/* ---------- PINTOR ---------- */

const fundo = cenario((c) => {
  const placa = c.ceu ? null : chapa(c)
  const calor = nevoa(c, 'blood')
  const brasa = luz(c, 'blood2', 0.9, 32)
  const quente = luz(c, 'gold2', 0.9, 32)
  const junto = c.claro ? 'source-over' : 'lighter'

  function semShader({ ctx, w, h, t }: Quadro): void {
    if (placa)
      for (let y = 0, n = 0; y < h; y += 260, n++)
        for (let x = n % 2 ? -210 : 0; x < w; x += 420) {
          ctx.globalAlpha = 0.5
          ctx.drawImage(placa, x, y)
        }
    ctx.globalCompositeOperation = junto
    const r = Math.max(w, h) * 0.42
    for (const x of [0, w]) {
      ctx.globalAlpha = 0.34 + Math.sin(t * 3.1 + x) * 0.03
      ctx.drawImage(calor, x - r, h - r * 0.7, r * 2, r * 1.6)
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  return {
    semShader,
    enxames: [
      {
        n: 30,
        junto,
        nasce(s, w, h, primeira) {
          const beira = sorte(0, 1) ** 2 * w * 0.24
          s.x = Math.random() < 0.5 ? beira : w - beira // NOSONAR
          s.y = primeira ? sorte(h * 0.3, h) : h + 8
          s.vy = -sorte(26, 84)
          s.vx = sorte(-7, 7)
          s.tam = sorte(3, 8)
          s.vida = sorte(0.5, 1)
          s.tipo = Math.random() < 0.3 ? 1 : 0 // NOSONAR
        },
        anda(s, q) {
          s.x += (s.vx + Math.sin(q.t * 1.3 + s.fase) * 13) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          s.vida -= q.dt * 0.085 * q.ritmo
          return s.vida > 0 && s.y > -10
        },
        desenha(s, q) {
          const a = Math.min(1, s.vida * 2.4) * (0.7 + 0.3 * Math.sin(q.t * 9 + s.fase * 4))
          clarao(q, s.tipo ? quente : brasa, s.x, s.y, s.tam, a * (c.claro ? 0.6 : 0.95))
        },
      },
    ],
  }
})

const ambiente: Ambiente = {
  fundo: comCeu(CEU, comPassagem(fundo, oficina)),
  miniatura: comCeu(CEU, fundo),
}

export default { ...ambiente, bloco }
