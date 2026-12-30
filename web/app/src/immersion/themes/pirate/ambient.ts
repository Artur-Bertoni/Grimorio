import { cenario, clarao, luz, sorte } from '@/immersion/kit/paint'
import { comCeu } from '@/immersion/sky'
import type { Ambiente } from '@/immersion/types'
import { travessias } from './passes'
import CEU from './sky'
import { bloco } from './block'

/* ---------- PINTOR ---------- */

const fundo = cenario((c) => {
  const brilho = luz(c, 'gold2')
  const epico = c.intensidade === 'epico'
  const linha = (h: number) => h * 0.67
  const cruza = travessias(c, linha)

  return {
    semShader({ ctx, w, h }) {
      const g = ctx.createLinearGradient(0, linha(h), 0, h)
      g.addColorStop(0, c.cor('line2', 0.35))
      g.addColorStop(1, c.cor('bg', 0))
      ctx.globalAlpha = 1
      ctx.fillStyle = g
      ctx.fillRect(0, linha(h), w, h - linha(h))
    },
    depois: (q) => cruza(q.dt, q.w, q.h, q.t),
    enxames: [
      {
        n: epico ? 22 : 14,
        junto: 'lighter',
        nasce(s, w, h, primeira) {
          s.x = sorte(0, w)
          s.y = primeira ? sorte(linha(h), h) : h + 6
          s.vy = -sorte(6, 18)
          s.vx = sorte(-6, 10)
          s.tam = sorte(3, 8)
          s.vida = sorte(0.5, 1)
        },
        anda(s, q) {
          s.x += (s.vx + Math.sin(q.t * 0.8 + s.fase) * 8) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          return s.y > linha(q.h) * 0.82
        },
        desenha(s, q) {
          const sobe = Math.min(1, (s.y - linha(q.h) * 0.82) / (q.h * 0.12))
          clarao(q, brilho, s.x, s.y, s.tam, sobe * s.vida * (0.35 + 0.35 * Math.sin(q.t * 2 + s.fase * 3)))
        },
      },
    ],
  }
})

const ambiente: Ambiente = { fundo: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
