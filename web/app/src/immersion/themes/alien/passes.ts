import { luz, sorte, tela } from '@/immersion/kit/paint'
import { ida, passagem, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { visita } from './saucer'

/* ---------- UMA LUZ VARRE A TELA PROCURANDO ALGO ---------- */

function varredura(c: ContextoAmbiente): Passagem {
  const faixa = tela(256, 4, (g) => {
    const l = g.createLinearGradient(0, 0, 256, 0)
    l.addColorStop(0, c.cor('gold2', 0))
    l.addColorStop(0.72, c.cor('gold2', 0.12))
    l.addColorStop(0.94, c.cor('gold2', 0.34))
    l.addColorStop(0.985, c.cor('fg', 0.7))
    l.addColorStop(1, c.cor('gold2', 0))
    g.fillStyle = l
    g.fillRect(0, 0, 256, 4)
  })
  const ponto = luz(c, 'gold2', 1, 24)
  const achados = Array.from({ length: 26 }, () => ({ x: sorte(0.04, 0.96), y: sorte(0.06, 0.96), s: sorte(2, 4.5) }))
  return {
    dura: 10,
    som: { em: 0.1, vol: 0.04, faz: (s) => s.chiado(0, 3, 0.4, 900, 'bandpass', 4) },
    desenha({ ctx, w, h, p, lado }) {
      const larg = Math.min(420, w * 0.3)
      const anda = -0.05 + p * 1.35
      const x = lado > 0 ? anda * w : (1 - anda) * w
      const forca = ida(p, 0.1, 0.8)
      ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
      ctx.save()
      ctx.translate(x, 0)
      ctx.scale(lado, 1)
      ctx.globalAlpha = forca * (c.claro ? 0.3 : 0.4)
      ctx.drawImage(faixa, -larg, 0, larg, h)
      ctx.restore()
      for (const o of achados) {
        const passou = ((x - o.x * w) * lado) / w
        if (passou < 0 || passou > 0.24) continue
        ctx.globalAlpha = forca * (1 - passou / 0.24) * 0.8
        ctx.drawImage(ponto, o.x * w - o.s, o.y * h - o.s, o.s * 2, o.s * 2)
      }
    },
  }
}

/* ---------- METEOROS RISCAM O CEU ---------- */

function meteoros(c: ContextoAmbiente): Passagem {
  const cabeca = luz(c, 'gold2', 1, 32)
  let l: { em: number; x: number; y: number; s: number; d: number }[] = []
  return {
    dura: 9,
    comeca() {
      l = Array.from({ length: 9 }, (_, i) => ({
        em: 0.03 + i * 0.095 + sorte(-0.02, 0.03),
        x: sorte(0.05, 0.75),
        y: sorte(-0.05, 0.34),
        s: sorte(0.5, 1.1),
        d: sorte(0.1, 0.17),
      }))
    },
    desenha({ ctx, w, h, p, lado }) {
      ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
      ctx.lineCap = 'round'
      for (const o of l) {
        const q = (p - o.em) / o.d
        if (q <= 0 || q >= 1) continue
        const vai = q * w * 0.26 * o.s
        const x = (lado > 0 ? o.x * w : (1 - o.x) * w) + vai * lado
        const y = o.y * h + vai * 0.46
        const rabo = Math.min(vai, 150 * o.s)
        const forca = Math.sin(q * Math.PI)
        const risco = ctx.createLinearGradient(x, y, x - rabo * lado, y - rabo * 0.46)
        risco.addColorStop(0, c.cor('gold2', 0.9))
        risco.addColorStop(0.3, c.cor('gold', 0.4))
        risco.addColorStop(1, c.cor('gold', 0))
        ctx.globalAlpha = forca * 0.8
        ctx.strokeStyle = risco
        ctx.lineWidth = 1.5 * o.s
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - rabo * lado, y - rabo * 0.46)
        ctx.stroke()
        const s = 6 * o.s
        ctx.drawImage(cabeca, x - s, y - s, s * 2, s * 2)
      }
    },
  }
}

export const ceuAlheio = (c: ContextoAmbiente) => passagem(c, visita(c), varredura(c), meteoros(c))
