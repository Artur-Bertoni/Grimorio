import { cenario, clarao, luz, sorte, type Quadro, type Solta } from '@/immersion/kit/paint'
import { passagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente } from '@/immersion/types'
import CEU from './sky'
import { acordado, descida, revoada } from './passes'
import { noiteDasBruxas } from './scene'
import { bruxa } from './witch'
import { bloco } from './block'

/* ---------- UM MORCEGO EM VOO ---------- */

function morcego({ ctx, t }: Quadro, s: Solta, cor: string): void {
  const bate = Math.sin(t * (9 + (s.fase % 3)) + s.fase)
  const a = s.tam
  const ponta = bate * a * 0.55
  const dobra = bate * a * 0.2
  ctx.save()
  ctx.translate(s.x, s.y)
  ctx.rotate(Math.max(-0.35, Math.min(0.35, s.vy / 160)) * Math.sign(s.vx))
  ctx.globalAlpha = s.vida
  ctx.fillStyle = cor
  ctx.beginPath()
  ctx.moveTo(0, -a * 0.16)
  ctx.lineTo(a * 0.06, -a * 0.3)
  ctx.lineTo(a * 0.12, -a * 0.12)
  ctx.quadraticCurveTo(a * 0.5, -a * 0.34 - dobra, a, -ponta)
  ctx.quadraticCurveTo(a * 0.78, a * 0.02 - ponta * 0.5, a * 0.68, a * 0.2 - ponta * 0.4)
  ctx.quadraticCurveTo(a * 0.52, a * 0.02 - dobra, a * 0.36, a * 0.2 - dobra * 0.6)
  ctx.quadraticCurveTo(a * 0.2, a * 0.06, 0, a * 0.3)
  ctx.quadraticCurveTo(-a * 0.2, a * 0.06, -a * 0.36, a * 0.2 - dobra * 0.6)
  ctx.quadraticCurveTo(-a * 0.52, a * 0.02 - dobra, -a * 0.68, a * 0.2 - ponta * 0.4)
  ctx.quadraticCurveTo(-a * 0.78, a * 0.02 - ponta * 0.5, -a, -ponta)
  ctx.quadraticCurveTo(-a * 0.5, -a * 0.34 - dobra, -a * 0.12, -a * 0.12)
  ctx.lineTo(-a * 0.06, -a * 0.3)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/* ---------- PINTOR ---------- */

const fundo = cenario((c) => {
  const lua = luz(c, 'gold', 0.4, 128)
  const bruma = luz(c, 'blood', 0.1, 128)
  const fogo = luz(c, 'gold2', 1, 32)
  const sombra = c.cor(c.claro ? 'fg3' : 'bg', 1)
  const cena = noiteDasBruxas(c)
  const passa = passagem(
    c,
    bruxa(c),
    revoada(c, cena.susto),
    descida(c, cena.doTopo, cena.desenhaAranha),
    acordado(cena.susto),
  )
  return {
    depois(q) {
      cena.pinta(q)
      passa(q.dt, q.w, q.h, q.t)
    },
    semShader(q) {
      clarao(q, lua, q.w * 0.77, q.h * 0.36, Math.min(q.w, q.h) * 0.3, 0.6)
      clarao(q, bruma, q.w * 0.25, q.h * 1.02, q.w * 0.45, 0.36)
      clarao(q, bruma, q.w * 0.8, q.h * 1.04, q.w * 0.4, 0.3)
    },
    enxames: [
      {
        n: 7,
        nasce(s, w, h, primeira) {
          const dir = Math.random() < 0.5 ? 1 : -1 // NOSONAR
          s.vx = dir * sorte(36, 78)
          s.x = primeira ? sorte(0, w) : dir > 0 ? -50 : w + 50 // NOSONAR
          s.y = h * sorte(0.12, 0.6)
          s.vy = 0
          s.tam = sorte(9, 21)
          s.vida = 0.55 + s.tam / 55
          s.giro = sorte(0.6, 1.4)
        },
        anda(s, q) {
          s.vy = Math.cos(q.t * s.giro + s.fase) * 34 + Math.sin(q.t * 2.7 + s.fase) * 12
          s.x += s.vx * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          return s.x > -60 && s.x < q.w + 60
        },
        desenha: (s, q) => morcego(q, s, sombra),
      },
      {
        n: 9,
        junto: 'lighter',
        nasce(s, w, h) {
          s.x = sorte(0, w)
          s.y = h * sorte(0.7, 1)
          s.vx = sorte(-10, 10)
          s.vy = -sorte(4, 13)
          s.tam = sorte(12, 26)
          s.giro = 0
          s.vida = sorte(5, 11)
        },
        anda(s, q) {
          s.giro += q.dt
          s.x += (s.vx + Math.sin(q.t * 0.7 + s.fase) * 12) * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          return s.giro < s.vida
        },
        desenha(s, q) {
          const a = Math.sin((s.giro / s.vida) * Math.PI)
          clarao(q, fogo, s.x, s.y, s.tam * (0.85 + 0.15 * Math.sin(q.t * 5 + s.fase)), a * 0.34)
          clarao(q, fogo, s.x, s.y, s.tam * 0.34, a * 0.8)
        },
      },
    ],
  }
})

const ambiente: Ambiente = { fundo: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
