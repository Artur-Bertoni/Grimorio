import { carimba, cenario, clarao, luz, sorte, tela } from '@/immersion/kit/paint'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, ContextoAmbiente } from '@/immersion/types'
import { guirlanda, paisagem } from './scene'
import CEU from './sky'
import { noite } from './passes'
import { bloco } from './block'

/* ---------- O CRISTAL DE NEVE ---------- */

function cristal(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 64, (x) => {
    x.translate(32, 32)
    x.strokeStyle = c.cor('fg', 0.92)
    x.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      x.rotate(Math.PI / 3)
      x.lineWidth = 2.4
      x.beginPath()
      x.moveTo(0, 0)
      x.lineTo(0, -28)
      x.stroke()
      x.lineWidth = 1.6
      x.beginPath()
      for (const [y, l] of [
        [-11, 7],
        [-18, 8],
        [-24, 4],
      ] as const) {
        x.moveTo(-l, y - l * 0.7)
        x.lineTo(0, y)
        x.lineTo(l, y - l * 0.7)
      }
      x.stroke()
    }
  })
}

/* ---------- NEVE EM TRES DISTANCIAS ---------- */

function camadaDeNeve(img: HTMLCanvasElement, n: number, tam: [number, number], queda: [number, number], alfa: number) {
  return {
    n,
    nasce(
      s: { x: number; y: number; vx: number; vy: number; tam: number; vida: number },
      w: number,
      h: number,
      primeira?: boolean,
    ) {
      s.x = sorte(-20, w + 20)
      s.y = primeira ? sorte(0, h) : -20
      s.vx = sorte(-10, 6)
      s.vy = sorte(queda[0], queda[1])
      s.tam = sorte(tam[0], tam[1])
      s.vida = sorte(0.6, 1)
    },
    anda(
      s: { x: number; y: number; vx: number; vy: number; fase: number },
      q: { t: number; dt: number; h: number; ritmo: number },
    ) {
      s.y += s.vy * q.dt * q.ritmo
      s.x += (s.vx + Math.sin(q.t * 0.7 + s.fase) * 14) * q.dt * q.ritmo
      return s.y < q.h + 24
    },
    img,
    alfa,
  }
}

const fundo = cenario((c) => {
  const floco = luz(c, c.claro ? 'fg3' : 'fg', c.claro ? 0 : 0.55, 32)
  const forca = c.claro ? 0.5 : 1
  const janela = luz(c, 'gold2', 0.3, 128)
  const aurora = luz(c, 'ok', 0.1, 128)
  const longe = camadaDeNeve(floco, 70, [2.4, 4.4], [14, 28], 0.7 * forca)
  const meio = camadaDeNeve(floco, 44, [5, 9], [30, 54], 0.95 * forca)
  const passa = noite(c)
  const cena = paisagem(c, (q) => passa(q.dt, q.w, q.h, q.t))
  const enfeite = guirlanda(c)
  return {
    antes(q) {
      cena(q)
      enfeite(q)
    },
    semShader(q) {
      clarao(q, aurora, q.w * 0.3, q.h * 0.05, q.w * 0.5, 0.26)
      clarao(q, aurora, q.w * 0.75, q.h * 0.12, q.w * 0.42, 0.2)
      clarao(q, janela, q.w * 0.5, q.h * 1.02, q.w * 0.5, 0.18)
    },
    enxames: [
      {
        n: longe.n,
        nasce: longe.nasce,
        anda: longe.anda,
        desenha: (s, q) => clarao(q, floco, s.x, s.y, s.tam, s.vida * longe.alfa),
      },
      {
        n: meio.n,
        nasce: meio.nasce,
        anda: meio.anda,
        desenha: (s, q) => clarao(q, floco, s.x, s.y, s.tam, s.vida * meio.alfa),
      },
    ],
  }
})

const frente = cenario((c) => {
  const img = cristal(c)
  return {
    enxames: [
      {
        n: 13,
        nasce(s, w, h, primeira) {
          s.x = sorte(0, w)
          s.y = primeira ? sorte(0, h) : -30
          s.vx = sorte(-12, 6)
          s.vy = sorte(30, 58)
          s.tam = sorte(9, 18)
          s.giro = sorte(-0.5, 0.5)
          s.vida = sorte(0.24, 0.55)
        },
        anda(s, q) {
          s.y += s.vy * q.dt * q.ritmo
          s.x += (s.vx + Math.sin(q.t * 0.6 + s.fase) * 20) * q.dt * q.ritmo
          s.ang += s.giro * q.dt
          return s.y < q.h + 30
        },
        desenha: (s, q) => carimba(q, img, s, s.vida),
      },
    ],
  }
})

const ambiente: Ambiente = { fundo: comCeu(CEU, fundo), frente }

export default { ...ambiente, bloco }
