import { luz, nevoa, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco, TokenCor } from '@/immersion/types'

/* ---------- FOGOS NO FUNDO, BOLHAS NO PE E CONFETE NO AR ---------- */

const CORES: readonly TokenCor[] = ['gold2', 'blood2', 'ok', 'warn']
const VIDA = 1.9

type Estouro = { em: number; x: number; y: number; r: number; cor: TokenCor; raios: { a: number; v: number }[] }

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const halos = CORES.map((x) => nevoa(c, x))
  const ponto = luz(c, 'gold2', 1, 24)
  let conta = 0
  const estoura = (em: number): Estouro => {
    const i = conta++
    return {
      em,
      x: w * ([0.8, 0.2, 0.56, 0.92, 0.36][i % 5] as number) + sorte(-20, 20),
      y: h * sorte(0.18, 0.5),
      r: Math.min(130, Math.max(44, Math.min(w * 0.3, h * 0.55))) * sorte(0.75, 1.1),
      cor: CORES[i % 4] as TokenCor,
      raios: Array.from({ length: 46 }, (_, j) => ({
        a: (j / 46) * 6.283 + sorte(0, 0.1),
        v: j % 3 ? sorte(0.75, 1) : sorte(0.3, 0.6),
      })),
    }
  }
  const fogos = [estoura(0.1), estoura(0.55), estoura(1.25)]
  const bolhas = Array.from({ length: Math.round(Math.min(60, w / 9)) }, () => ({
    x: Math.random(), // NOSONAR
    y: Math.random(), // NOSONAR
    s: sorte(0.8, 3.2),
    f: sorte(0, 6),
  }))
  const papel = Array.from({ length: Math.round(Math.min(46, w / 13)) }, (_, i) => ({
    x: Math.random(), // NOSONAR
    y: sorte(-0.6, 0),
    v: sorte(26, 54),
    f: sorte(0, 6),
    cor: CORES[i % 4] as TokenCor,
    s: sorte(2.4, 4.6),
  }))
  const forte = c.claro ? 0.5 : 0.62

  const riscos = (ctx: CanvasRenderingContext2D, o: Estouro, abre: number, antes: number, cai: number): void => {
    const base = ctx.globalAlpha
    for (const [larg, a] of [
      [3.6, 0.16],
      [1.25, 1],
    ] as const) {
      ctx.globalAlpha = base * a
      ctx.strokeStyle = c.cor(o.cor, 1)
      ctx.lineWidth = larg
      ctx.beginPath()
      for (const r of o.raios) {
        const ca = Math.cos(r.a) * o.r * r.v
        const sa = Math.sin(r.a) * o.r * r.v
        ctx.moveTo(o.x + ca * antes, o.y + sa * antes + cai * 0.7)
        ctx.lineTo(o.x + ca * abre, o.y + sa * abre + cai)
      }
      ctx.stroke()
    }
  }
  const borda = (ctx: CanvasRenderingContext2D, t: number, p: number): void => {
    const volta = 2 * (w + h)
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 26; i++) {
        let d = (((t * 0.3 + k / 2) % 1) * volta - i * 5 + volta) % volta
        let x = 1
        let y: number
        if (d < w) [x, y] = [d, 1]
        else if ((d -= w) < h) [x, y] = [w - 1, d]
        else if ((d -= h) < w) [x, y] = [w - d, h - 1]
        else y = h - (d - w)
        const s = 7 * (1 - i / 28)
        ctx.globalAlpha = p * (1 - i / 26) * 0.8
        ctx.drawImage(ponto, x - s, y - s, s * 2, s * 2)
      }
  }
  const queima = (ctx: CanvasRenderingContext2D, o: Estouro, q: number, p: number): void => {
    const abre = 1 - Math.exp(-3.4 * q)
    const antes = 1 - Math.exp(-3.4 * Math.max(0, q - 0.16))
    const some = Math.min(1, ((VIDA - q) / VIDA) * 1.5)
    const cai = o.r * 0.16 * q * q
    const halo = halos[CORES.indexOf(o.cor)] as HTMLCanvasElement
    ctx.globalAlpha = p * 0.22 * some * (1 - q / VIDA)
    ctx.drawImage(halo, o.x - o.r * 1.5, o.y - o.r * 1.5, o.r * 3, o.r * 3)
    ctx.globalAlpha = p * forte * some
    riscos(ctx, o, abre, antes, cai)
    ctx.globalAlpha = p * forte * some
    ctx.fillStyle = c.cor(c.claro ? o.cor : 'fg', 1)
    ctx.beginPath()
    for (const r of o.raios) {
      const x = o.x + Math.cos(r.a) * o.r * r.v * abre
      const y = o.y + Math.sin(r.a) * o.r * r.v * abre + cai
      ctx.moveTo(x + 1, y)
      ctx.arc(x, y, 1, 0, 6.283)
    }
    ctx.fill()
  }

  const champanhe = (ctx: CanvasRenderingContext2D, dt: number, t: number): void => {
    const sobe = Math.min(1, t / 1.2)
    const nivel = Math.min(19, h * 0.15) * (1 - (1 - sobe) ** 3)
    const taca = ctx.createLinearGradient(0, h - nivel, 0, h)
    taca.addColorStop(0, c.cor('gold2', c.claro ? 0.2 : 0.16))
    taca.addColorStop(1, c.cor('gold', c.claro ? 0.42 : 0.4))
    const onda = (x: number) => h - nivel + Math.sin(x * 0.03 + t * 2.1) * 2.2 + Math.sin(x * 0.011 - t * 1.4) * 2.4
    ctx.globalAlpha = 1
    ctx.fillStyle = taca
    ctx.beginPath()
    ctx.moveTo(0, h + 1)
    for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, onda(x))
    ctx.lineTo(w + 8, h + 1)
    ctx.fill()
    ctx.strokeStyle = c.cor('gold2', 0.7)
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, onda(x))
    ctx.stroke()
    ctx.strokeStyle = c.cor(c.claro ? 'gold' : 'fg', 0.75)
    ctx.lineWidth = 0.8
    ctx.beginPath()
    for (const o of bolhas) {
      o.y -= (dt * (0.4 + o.s * 0.22)) / 1.4
      if (o.y < 0) o.y += 1
      const x = o.x * w + Math.sin(t * 3 + o.f) * 1.6
      const y = h + 2 - o.y * (nivel + 4)
      ctx.moveTo(x + o.s, y)
      ctx.arc(x, y, o.s, 0, 6.283)
    }
    ctx.stroke()
  }

  return ({ ctx, dt, t, p }) => {
    const junta = c.claro ? 'source-over' : 'lighter'
    ctx.globalCompositeOperation = junta
    ctx.lineCap = 'round'
    for (const [i, o] of fogos.entries()) {
      const q = t - o.em
      if (q < 0) continue
      if (q > VIDA) {
        fogos[i] = estoura(t + sorte(0.1, 0.7))
        continue
      }
      queima(ctx, o, q, p)
    }

    ctx.globalCompositeOperation = 'source-over'
    champanhe(ctx, dt, t)

    for (const o of papel) {
      o.y += (dt * o.v) / h
      if (o.y > 1.02) o.y = sorte(-0.4, -0.02)
      if (o.y < 0) continue
      ctx.save()
      ctx.globalAlpha = p * 0.62 * Math.min(1, (1 - o.y) * 5)
      ctx.translate(o.x * w + Math.sin(t * 1.6 + o.f) * 10, o.y * h)
      ctx.rotate(t * 2 + o.f)
      ctx.scale(1, Math.cos(t * 5 + o.f))
      ctx.fillStyle = c.cor(o.cor, 1)
      ctx.fillRect(-o.s / 2, -o.s, o.s, o.s * 2)
      ctx.restore()
    }

    ctx.globalCompositeOperation = junta
    borda(ctx, t, p)
  }
}
