import { comPassagem } from '@/immersion/kit/passage'
import { cenario, clarao, luz, sorte, tela, type Quadro } from '@/immersion/kit/paint'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, ContextoAmbiente } from '@/immersion/types'
import { mensagens } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- COLUNAS PARADAS, PARA QUANDO NAO HA SHADER ---------- */

const SINAIS = '01<>/{}[]=+*#;:%$&|^~'

function coluna(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(16, 320, (g) => {
    g.font = '14px Consolas, monospace'
    g.textAlign = 'center'
    for (let i = 0; i < 20; i++) {
      g.fillStyle = c.cor(i > 17 ? 'gold2' : 'blood2', 0.06 + (i / 20) ** 2 * 0.5)
      g.fillText(SINAIS[Math.floor(sorte(0, SINAIS.length))] ?? '0', 8, 14 + i * 16)
    }
  })
}

/* ---------- PINTOR ---------- */

const fundo = cenario((c) => {
  const colunas = c.ceu ? [] : Array.from({ length: 5 }, () => coluna(c))
  const no = luz(c, 'gold', 1, 32)

  function passaColunas({ ctx, w, h, t }: Quadro): void {
    const n = Math.max(3, Math.round(w / 110))
    for (let i = 0; i < n; i++) {
      const img = colunas[i % colunas.length]
      if (!img) continue
      ctx.globalAlpha = 0.65
      const alto = h + 640
      const y = ((((i * 0.37) % 1) * alto + t * (14 + (i % 4) * 8)) % alto) - 320
      ctx.drawImage(img, ((i + 0.5) / n) * w, y)
    }
  }

  return {
    semShader: passaColunas,
    enxames: [
      {
        n: 12,
        junto: 'lighter',
        nasce(s, w, h) {
          const passo = 34
          s.x = Math.round(sorte(0, w) / passo) * passo
          s.y = Math.round(sorte(0, h) / passo) * passo
          const lado = Math.random() < 0.5 // NOSONAR
          const v = sorte(50, 130) * (Math.random() < 0.5 ? -1 : 1) // NOSONAR
          s.vx = lado ? v : 0
          s.vy = lado ? 0 : v
          s.tam = sorte(6, 11)
          s.vida = sorte(1.6, 4.5)
          s.giro = 0
        },
        anda(s, q) {
          s.x += s.vx * q.dt * q.ritmo
          s.y += s.vy * q.dt * q.ritmo
          s.giro += q.dt
          return s.giro < s.vida
        },
        desenha(s, q) {
          const a = Math.sin(Math.min(1, s.giro / s.vida) * Math.PI)
          q.ctx.globalAlpha = a * 0.16
          q.ctx.fillStyle = c.cor('blood2', 1)
          const comp = 46
          if (s.vx) q.ctx.fillRect(s.vx > 0 ? s.x - comp : s.x, s.y - 0.5, comp, 1)
          else q.ctx.fillRect(s.x - 0.5, s.vy > 0 ? s.y - comp : s.y, 1, comp)
          clarao(q, no, s.x, s.y, s.tam, a * 0.6)
        },
      },
    ],
  }
})

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, mensagens)), miniatura: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
