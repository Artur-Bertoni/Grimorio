import { sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- LINHAS DE CODIGO SE ESCREVEM NO PE DO BLOCO ---------- */

const LETRAS = '01<>/{}[]=+*#$%&;:ABCDEF'
const CORPO = 9
const LINHA = 12

const letra = () => LETRAS[Math.floor(sorte(0, LETRAS.length))] ?? '0'

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const filas = h > 150 ? 3 : 2
  const passo = 6.4
  const x0 = Math.round(w * (w > 260 ? 0.44 : 0.1))
  const colunas = Math.max(8, Math.floor((w - x0 - 12) / passo))
  const linhas = Array.from({ length: filas }, (_, i) => ({
    y: h - 8 - i * LINHA,
    n: Math.round(colunas * [0.94, 0.62, 0.36][i]! * sorte(0.85, 1)), // NOSONAR
    l: Array.from({ length: colunas }, () => (sorte() < 0.16 ? ' ' : letra())),
    em: 0.15 + i * 0.5,
  }))
  let troca = 0

  return ({ ctx, dt, t, p }) => {
    ctx.font = `${CORPO}px monospace`
    ctx.textBaseline = 'alphabetic'
    troca -= dt
    if (troca <= 0) {
      troca = 0.16
      const o = linhas[Math.floor(sorte(0, filas))]
      if (o) o.l[Math.floor(sorte(0, o.n))] = letra()
    }
    ctx.fillStyle = c.cor('gold2', 1)
    for (const [i, o] of linhas.entries()) {
      const escritas = Math.min(o.n, Math.floor(Math.max(0, t - o.em) * 46))
      ctx.globalAlpha = p * [0.6, 0.38, 0.22][i]! // NOSONAR
      for (let k = 0; k < escritas; k++) ctx.fillText(o.l[k] ?? '', x0 + k * passo, o.y)
      if (escritas < o.n ? t > o.em : i === 0 && t % 1.2 < 0.6) {
        ctx.globalAlpha = p * 0.8
        ctx.fillRect(x0 + escritas * passo, o.y - 7.5, 5, 9)
      }
    }
  }
}
