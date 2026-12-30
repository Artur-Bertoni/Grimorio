import { cenario, clarao, luz, sorte } from '@/immersion/kit/paint'
import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente } from '@/immersion/types'
import { virada } from './passes'
import CEU from './sky'
import { bloco } from './block'

/* ---------- CONFETE DEVAGAR E BRILHO DE FAISCA ---------- */

const fundo = cenario((c) => {
  const quente = luz(c, 'gold2', 0.3, 128)
  const rubro = luz(c, 'blood2', 0.2, 128)
  const faisca = luz(c, 'gold2', 1, 32)
  return {
    semShader(q) {
      clarao(q, quente, q.w * 0.5, q.h * 1.05, q.w * 0.6, 0.24)
      for (let i = 0; i < 3; i++) {
        const k = q.t / (7 + i * 1.8) + i * 0.4
        const f = k % 1
        const vez = Math.floor(k)
        const x = q.w * (0.15 + ((vez * 53 + i * 31) % 70) / 100)
        const y = q.h * (0.14 + ((vez * 29 + i * 17) % 26) / 100)
        clarao(q, i % 2 ? rubro : quente, x, y, Math.min(q.w, q.h) * (0.1 + f * 0.22), (1 - f) ** 2 * 0.55)
      }
    },
    enxames: [
      {
        n: 26,
        junto: 'lighter',
        nasce(s, w, h, primeira) {
          s.x = sorte(0, w)
          s.y = primeira ? sorte(0, h) : -10
          s.vx = sorte(-6, 6)
          s.vy = sorte(8, 22)
          s.tam = sorte(3, 6)
          s.vida = sorte(0.3, 0.8)
        },
        anda(s, q) {
          s.x += (s.vx + Math.sin(q.t * 0.8 + s.fase) * 8) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          return s.y < q.h + 12
        },
        desenha: (s, q) => clarao(q, faisca, s.x, s.y, s.tam, s.vida * Math.max(0, Math.sin(q.t * 3.1 + s.fase))),
      },
    ],
  }
})

const frente = cenario((c) => {
  const cores = [c.cor('gold', 1), c.cor('gold2', 1), c.cor('blood2', 1), c.cor('fg2', 1)]
  return {
    enxames: [
      {
        n: 16,
        nasce(s, w, h, primeira) {
          s.x = sorte(0, w)
          s.y = primeira ? sorte(0, h) : -14
          s.vx = sorte(-10, 10)
          s.vy = sorte(20, 42)
          s.tam = sorte(4, 8)
          s.giro = sorte(1.4, 3.4)
          s.vida = sorte(0.22, 0.5)
          s.tipo = Math.floor(sorte(0, 4))
        },
        anda(s, q) {
          s.x += (s.vx + Math.sin(q.t * 0.9 + s.fase) * 22) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          s.ang += s.giro * q.dt * 0.5
          return s.y < q.h + 16
        },
        desenha(s, q) {
          const vira = Math.cos(q.t * s.giro + s.fase)
          q.ctx.save()
          q.ctx.translate(s.x, s.y)
          q.ctx.rotate(s.ang)
          q.ctx.scale(1, Math.max(0.12, Math.abs(vira)))
          q.ctx.globalAlpha = s.vida * (0.55 + 0.45 * Math.abs(vira))
          q.ctx.fillStyle = cores[s.tipo] ?? ''
          q.ctx.fillRect(-s.tam / 2, -s.tam * 0.28, s.tam, s.tam * 0.56)
          q.ctx.restore()
        },
      },
    ],
  }
})

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, virada)), frente }

export default { ...ambiente, bloco }
