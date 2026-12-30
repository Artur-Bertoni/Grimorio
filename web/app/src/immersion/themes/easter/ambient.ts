import { carimba, cenario, clarao, luz, sorte, tela } from '@/immersion/kit/paint'
import { passagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, ContextoAmbiente } from '@/immersion/types'
import { asa, borboleta } from './butterfly'
import { passaCoelho, revoada, ventania } from './passes'
import { primavera } from './scene'
import CEU from './sky'
import { bloco } from './block'

/* ---------- PETALA E BORBOLETA ---------- */

function petala(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(48, 48, (x) => {
    const g = x.createLinearGradient(8, 40, 40, 8)
    g.addColorStop(0, c.cor('blood2', 0.85))
    g.addColorStop(0.6, c.cor('blood2', 0.45))
    g.addColorStop(1, c.cor('gold2', 0.5))
    x.fillStyle = g
    x.beginPath()
    x.moveTo(9, 40)
    x.bezierCurveTo(4, 20, 18, 5, 38, 8)
    x.quadraticCurveTo(36, 12, 41, 14)
    x.bezierCurveTo(42, 30, 28, 42, 9, 40)
    x.fill()
    x.strokeStyle = c.cor('blood2', 0.5)
    x.lineWidth = 1
    x.beginPath()
    x.moveTo(10, 39)
    x.quadraticCurveTo(20, 24, 36, 12)
    x.stroke()
  })
}

/* ---------- PINTOR ---------- */

const fundo = cenario((c) => {
  const sol = luz(c, 'warn', 0.3, 128)
  const polen = luz(c, 'warn', 0.5, 32)
  const folha = petala(c)
  const asas = [asa(c, 'blood2'), asa(c, 'gold'), asa(c, 'ok')]
  const corpo = c.cor('fg', 0.8)
  const passa = passagem(
    c,
    passaCoelho(c),
    revoada((ctx, o) => {
      const img = asas[o.tipo]
      if (img) borboleta(ctx, o, img, corpo)
    }),
    ventania(c, folha),
  )
  const cena = primavera(c, (q) => passa(q.dt, q.w, q.h, q.t))
  return {
    antes: cena,
    semShader(q) {
      clarao(q, sol, q.w * 0.12, 0, Math.max(q.w, q.h) * 0.5, 0.5)
    },
    enxames: [
      {
        n: 14,
        nasce(s, w, h, primeira) {
          s.x = sorte(-w * 0.1, w)
          s.y = primeira ? sorte(0, h) : -24
          s.vx = sorte(10, 30)
          s.vy = sorte(14, 32)
          s.tam = sorte(9, 18)
          s.giro = sorte(-1, 1)
          s.vida = sorte(0.28, 0.65)
        },
        anda(s, q) {
          s.x += (s.vx + Math.sin(q.t * 0.8 + s.fase) * 22) * q.dt * q.ritmo
          s.y += (s.vy + Math.cos(q.t * 1.1 + s.fase) * 10) * q.dt * q.ritmo
          s.ang += s.giro * q.dt
          return s.y < q.h + 26 && s.x < q.w + 40
        },
        desenha: (s, q) => carimba(q, folha, s, s.vida),
      },
      {
        n: 18,
        nasce(s, w, h) {
          s.x = sorte(0, w)
          s.y = sorte(h * 0.4, h)
          s.vx = sorte(4, 14)
          s.vy = -sorte(2, 9)
          s.tam = sorte(2.5, 5)
          s.giro = 0
          s.vida = sorte(5, 11)
        },
        anda(s, q) {
          s.giro += q.dt
          s.x += (s.vx + Math.sin(q.t * 0.6 + s.fase) * 9) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          return s.giro < s.vida
        },
        desenha: (s, q) => clarao(q, polen, s.x, s.y, s.tam, Math.sin((s.giro / s.vida) * Math.PI) * 0.6),
      },
      {
        n: 4,
        nasce(s, w, h, primeira) {
          const dir = Math.random() < 0.5 ? 1 : -1 // NOSONAR
          s.vx = dir * sorte(24, 46)
          s.x = primeira ? sorte(0, w) : dir > 0 ? -30 : w + 30 // NOSONAR
          s.y = h * sorte(0.2, 0.85)
          s.vy = 0
          s.tam = sorte(11, 17)
          s.vida = sorte(0.55, 0.85)
          s.tipo = Math.floor(sorte(0, 3))
        },
        anda(s, q) {
          s.vy = Math.sin(q.t * 1.3 + s.fase) * 30 + Math.sin(q.t * 3.7 + s.fase) * 18
          s.x += s.vx * (0.7 + 0.5 * Math.sin(q.t * 0.9 + s.fase)) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          return s.x > -40 && s.x < q.w + 40
        },
        desenha(s, q) {
          const img = asas[s.tipo]
          if (img)
            borboleta(
              q.ctx,
              {
                x: s.x,
                y: s.y,
                tam: s.tam,
                fase: s.fase,
                t: q.t,
                alfa: s.vida,
                ang: Math.atan2(s.vy, s.vx) + Math.PI / 2,
              },
              img,
              corpo,
            )
        },
      },
    ],
  }
})

const ambiente: Ambiente = { fundo: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
