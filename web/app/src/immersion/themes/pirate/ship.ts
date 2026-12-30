import { luz, tela } from '@/immersion/kit/paint'
import { entre, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- O GALEAO ---------- */

const LINHA_DAGUA = 214
const CASCO = new Path2D(
  'M26 134 34 176C40 204 54 216 74 218H232C254 214 270 194 281 170L306 156 303 153 274 163C258 172 236 176 212 176H126L122 166H86L82 150H50L47 134Z',
)
const FRISOS = new Path2D('M36 170H84M84 180H262M40 190H266M36 158H82')
const MASTROS = new Path2D('M86 168V54M150 176V6M214 176V34M268 168 316 136')
const VERGAS = new Path2D(
  'M68 72H106M122 24H178M116 62H184M112 108H188M190 48H238M186 84H243M182 124H246M70 116 108 96',
)
const CABOS = new Path2D(
  'M150 8 62 150M150 8 214 36M86 56 30 136M86 56 150 60M214 36 312 138M214 84 312 138M150 60 126 172M150 60 178 174M214 84 196 174M214 84 240 172M86 72 70 150M86 72 104 164',
)
const BUJARRONAS = new Path2D('M219 44C238 72 270 108 308 136 276 132 244 130 222 126 230 100 226 70 219 44Z')
const LATINA = new Path2D('M70 117 108 96C112 118 108 142 100 154 90 152 78 152 66 152 62 140 64 126 70 117Z')

const VELAS: readonly (readonly [number, number, number, number, number])[] = [
  [87, 73, 94, 17, 20],
  [150, 25, 58, 26, 31],
  [150, 63, 104, 32, 36],
  [150, 109, 158, 36, 40],
  [214, 49, 80, 22, 27],
  [214, 85, 120, 27, 31],
  [214, 125, 162, 31, 34],
]

function vela(g: CanvasRenderingContext2D, [x, y, b, a, c]: readonly [number, number, number, number, number]): void {
  g.beginPath()
  g.moveTo(x - a, y)
  g.lineTo(x + a, y)
  g.quadraticCurveTo(x + a + 13, (y + b) / 2, x + c + 3, b)
  g.quadraticCurveTo(x + 6, b - 11, x - c + 2, b)
  g.quadraticCurveTo(x - a + 5, (y + b) / 2, x - a, y)
  g.closePath()
}

export function galeao(c: ContextoAmbiente): HTMLCanvasElement {
  const [casco, pano1, pano2] = c.claro ? (['fg', 'fg2', 'fg3'] as const) : (['bg', 'bg3', 'line2'] as const)
  return tela(660, 460, (g) => {
    g.scale(2, 2)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.strokeStyle = c.cor(casco, 0.75)
    g.lineWidth = 0.6
    g.stroke(CABOS)
    g.strokeStyle = c.cor(casco, 1)
    g.lineWidth = 3
    g.stroke(MASTROS)
    const pano = (x: number, l: number): CanvasGradient => {
      const s = g.createLinearGradient(x - l, 0, x + l + 10, 0)
      s.addColorStop(0, c.cor(casco, 1))
      s.addColorStop(0.55, c.cor(pano1, 1))
      s.addColorStop(0.86, c.cor(pano2, 1))
      s.addColorStop(1, c.cor('gold', 0.8))
      return s
    }
    g.fillStyle = pano(258, 50)
    g.fill(BUJARRONAS)
    g.fillStyle = pano(88, 24)
    g.fill(LATINA)
    for (const v of VELAS) {
      vela(g, v)
      g.fillStyle = pano(v[0], v[4])
      g.fill()
      g.strokeStyle = c.cor(casco, 0.35)
      g.lineWidth = 0.7
      for (const f of [-0.45, 0, 0.45]) {
        g.beginPath()
        g.moveTo(v[0] + v[3] * f, v[1] + 1)
        g.quadraticCurveTo(v[0] + v[3] * f + 9, (v[1] + v[2]) / 2, v[0] + v[4] * f + 3, v[2] - 7)
        g.stroke()
      }
    }
    g.strokeStyle = c.cor(casco, 1)
    g.lineWidth = 2
    g.stroke(VERGAS)
    const madeira = g.createLinearGradient(0, 134, 0, 218)
    madeira.addColorStop(0, c.cor(pano1, 1))
    madeira.addColorStop(0.5, c.cor(pano1, 1))
    madeira.addColorStop(1, c.cor(casco, 1))
    g.fillStyle = madeira
    g.fill(CASCO)
    g.strokeStyle = c.cor('gold', 0.4)
    g.lineWidth = 0.8
    g.stroke(FRISOS)
    g.strokeStyle = c.cor('gold2', 0.35)
    g.stroke(CASCO)
    g.fillStyle = c.cor('gold2', 0.95)
    for (const x of PORTINHOLAS) g.fillRect(x, 183.5, 4.5, 4)
    for (const [x, y] of [
      [40, 161],
      [50, 161],
      [60, 161],
      [70, 161],
      [38, 142],
    ] as const)
      g.fillRect(x, y, 5, 5.5)
    g.fillStyle = c.cor(casco, 1)
    g.fillRect(143, 18, 14, 5)
  })
}

/* ---------- NA AGUA, COM REFLEXO E LAMPIOES ---------- */

export const PORTINHOLAS = Array.from({ length: 9 }, (_, i) => 98 + i * 18)

type NaAgua = { x: number; y: number; tam: number; lado: 1 | -1; t: number; forca: number }

export function barcoNaAgua(c: ContextoAmbiente) {
  const nave = galeao(c)
  const lampiao = luz(c, 'gold2', 1, 64)
  const bruma = luz(c, 'gold2', 0, 128)
  const preto = c.cor(c.claro ? 'fg' : 'bg', 1)

  function bandeira(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, l: number): void {
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 0; i <= 8; i++) ctx.lineTo(x - (i / 8) * l, y + Math.sin(t * 5 - i * 0.9) * i * 0.34 + i * 0.35)
    for (let i = 8; i >= 0; i--) ctx.lineTo(x - (i / 8) * l, y + l * 0.55 + Math.sin(t * 5 - i * 0.9) * i * 0.34)
    ctx.fillStyle = preto
    ctx.fill()
  }

  return (ctx: CanvasRenderingContext2D, { x, y, tam, lado, t, forca }: NaAgua): void => {
    const k = tam / 330
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    ctx.globalAlpha = forca * 0.3
    ctx.drawImage(bruma, x - tam * 0.8, y - tam * 0.72, tam * 1.6, tam * 0.95)
    ctx.globalCompositeOperation = 'source-over'
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(lado, 1)
    ctx.rotate(Math.sin(t * 0.55) * 0.02)
    ctx.scale(k, k)
    ctx.globalAlpha = forca
    ctx.drawImage(nave, -165, -LINHA_DAGUA, 330, 230)
    ctx.translate(-165, -LINHA_DAGUA)
    bandeira(ctx, t, 150, -2, 30)
    bandeira(ctx, t + 1, 86, 48, 18)
    ctx.restore()
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.rect(-tam * 0.5, 0, tam, tam * 0.3)
    ctx.clip()
    ctx.scale(lado, -0.42)
    for (let i = 0; i < 9; i++) {
      const fatia = tam * 0.075
      ctx.globalAlpha = forca * 0.42 * (1 - i / 9)
      ctx.drawImage(
        nave,
        0,
        (LINHA_DAGUA - 24 - i * 24) * 2,
        660,
        48,
        -tam / 2 + Math.sin(t * 1.6 + i * 1.3) * (1 + i * 0.9),
        -(i + 1) * fatia,
        tam,
        fatia,
      )
    }
    ctx.restore()
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    const pisca = 0.75 + Math.sin(t * 3.1) * 0.1 + Math.sin(t * 7.3) * 0.07
    const acesa = (dx: number, dy: number, s: number) => {
      ctx.globalAlpha = forca * pisca
      ctx.drawImage(lampiao, x + lado * dx * k - s / 2, y - dy * k - s / 2, s, s)
      ctx.globalAlpha = forca * pisca * 0.3
      ctx.drawImage(lampiao, x + lado * dx * k - s * 0.3, y + 3, s * 0.6, s * 1.5)
    }
    acesa(-134, 88, 46 * k)
    acesa(120, 52, 30 * k)
  }
}

/* ---------- A TRAVESSIA ---------- */

export function navio(c: ContextoAmbiente, linha: (h: number) => number): Passagem {
  const barco = barcoNaAgua(c)
  return {
    dura: 52,
    primeira: [8, 18],
    desenha({ ctx, w, h, t, p, lado }) {
      const tam = Math.max(170, Math.min(400, w * 0.23))
      const x = lado > 0 ? -tam * 0.6 + (w + tam * 1.2) * p : w + tam * 0.6 - (w + tam * 1.2) * p
      const y = linha(h) + h * 0.022 + Math.sin(t * 0.7) * 2.4
      barco(ctx, { x, y, tam, lado, t, forca: entre(p, 0, 0.04) * entre(p, 1, 0.96) * (c.claro ? 0.45 : 1) })
    },
  }
}
