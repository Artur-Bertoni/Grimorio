import { comPassagem } from '@/immersion/kit/passage'
import { cenario, clarao, luz, sorte } from '@/immersion/kit/paint'
import { comCeu } from '@/immersion/sky'
import type { Ambiente } from '@/immersion/types'
import { desperta } from './passes'
import CEU from './sky'

/* ---------- PINTOR: FAGULHAS DAS TOCHAS E POEIRA DE OSSO ---------- */

const fundo = cenario((c) => {
  const brasa = luz(c, 'blood2', 1, 32)
  const poeira = luz(c, 'gold', 0.2, 32)
  const tocha = luz(c, 'blood2', 0.3, 128)
  return {
    semShader(q) {
      const lado = Math.max(q.w, q.h) * 0.7
      const f = 0.4 + Math.sin(q.t * 5) * 0.03 + Math.sin(q.t * 11.3) * 0.02
      clarao(q, tocha, 0, q.h * 0.62, lado, f)
      clarao(q, tocha, q.w, q.h * 0.55, lado, f * 0.9)
    },
    enxames: [
      {
        n: 16,
        junto: 'lighter',
        nasce(s, w, h) {
          const esq = Math.random() < 0.5 // NOSONAR
          s.x = esq ? sorte(0, w * 0.07) : sorte(w * 0.93, w)
          s.y = h * sorte(0.5, 0.64)
          s.vx = (esq ? 1 : -1) * sorte(6, 34)
          s.vy = -sorte(24, 70)
          s.tam = sorte(3, 7)
          s.giro = 0
          s.vida = sorte(2.2, 5.5)
        },
        anda(s, q) {
          s.giro += q.dt
          s.x += (s.vx + Math.sin(q.t * 2.2 + s.fase) * 16) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          return s.giro < s.vida
        },
        desenha(s, q) {
          const f = 1 - s.giro / s.vida
          clarao(q, brasa, s.x, s.y, s.tam * (0.5 + f * 0.6), f * (0.6 + 0.4 * Math.sin(q.t * 9 + s.fase)))
        },
      },
      {
        n: 18,
        nasce(s, w, h, primeira) {
          s.x = sorte(0, w)
          s.y = primeira ? sorte(0, h) : -8
          s.vy = sorte(4, 12)
          s.vx = sorte(-4, 4)
          s.tam = sorte(2.5, 5)
          s.vida = sorte(0.2, 0.55)
        },
        anda(s, q) {
          s.y += s.vy * q.dt * q.ritmo
          s.x += (s.vx + Math.sin(q.t * 0.5 + s.fase) * 5) * q.dt
          return s.y < q.h + 10
        },
        desenha(s, q) {
          clarao(q, poeira, s.x, s.y, s.tam, s.vida * (0.6 + 0.4 * Math.sin(q.t * 0.9 + s.fase)))
        },
      },
    ],
  }
})

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, desperta)), miniatura: comCeu(CEU, fundo) }

export default ambiente
