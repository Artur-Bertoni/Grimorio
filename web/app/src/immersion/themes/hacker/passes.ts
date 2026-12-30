import { fita, semente, type Ponto } from '@/immersion/kit/figures'
import { sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- DESENHO FEITO DE CARACTERES ---------- */

const SINAIS = '01<>/{}[]=+*#;:%$&|^~ABCDEF'
const NIVEIS = 8
const CW = 7
const CH = 10

type Pena = (g: CanvasRenderingContext2D, cw: number, ch: number, t: number, p: number) => void

function letras(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(SINAIS.length * CW * 2, NIVEIS * CH * 2, (g) => {
    g.scale(2, 2)
    g.font = '900 10px Consolas, monospace'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let n = 0; n < NIVEIS; n++) {
      const u = (n + 1) / NIVEIS
      const cor = c.claro
        ? 'blood'
        : (['blood', 'blood', 'blood2', 'blood2', 'blood2', 'gold2', 'gold2', 'fg'] as const)[n]
      g.fillStyle = c.cor(cor ?? 'fg', c.claro ? u : 0.28 + u * 0.72)
      for (let i = 0; i < SINAIS.length; i++) g.fillText(SINAIS[i] ?? '0', i * CW + CW / 2, n * CH + CH / 2 + 0.5)
    }
  })
}

function emLetras(c: ContextoAmbiente, atlas: HTMLCanvasElement) {
  const molde = tela(1, 1, () => {})
  const mg = molde.getContext('2d', { willReadFrequently: true })
  const saida = tela(1, 1, () => {})
  const sg = saida.getContext('2d')
  let ordem = new Float32Array(0)
  let desde = -1
  const mede = (cw: number, ch: number): void => {
    molde.width = cw
    molde.height = ch
    saida.width = cw * CW * 2
    saida.height = ch * CH * 2
    const r = semente(77)
    ordem = Float32Array.from({ length: cw * ch }, () => r())
  }
  const sinal = (
    sg: CanvasRenderingContext2D,
    d: Uint8ClampedArray,
    i: number,
    cw: number,
    junta: number,
    passo: number,
  ): void => {
    const a = (d[i * 4 + 3] ?? 0) / 255
    if (a < 0.05) return
    const o = ordem[i] ?? 0
    const vivo = junta * 1.25 - o
    if (vivo <= 0) return
    const x = i % cw
    const y = Math.floor(i / cw)
    const luz = ((d[i * 4] ?? 0) / 255) * a
    const n = Math.max(
      0,
      Math.min(NIVEIS - 1, Math.round((luz * 1.12 - 0.06) * (NIVEIS - 1) * (vivo < 0.12 ? 1.4 : 1))),
    )
    const q = Math.floor(o * 997 + (o > 0.8 ? passo : 0)) % SINAIS.length
    sg.drawImage(
      atlas,
      q * CW * 2,
      n * CH * 2,
      CW * 2,
      CH * 2,
      x * CW * 2,
      (y + Math.max(0, 0.1 - vivo) * 30) * CH * 2,
      CW * 2,
      CH * 2,
    )
  }
  return (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, p: number, pinta: Pena): void => {
    if (!mg || !sg) return
    const cw = Math.ceil(w / CW)
    const ch = Math.ceil(h / CH)
    if (molde.width !== cw || molde.height !== ch) mede(cw, ch)
    if (Math.abs(t - desde) > 1 / 18) {
      desde = t
      mg.setTransform(1, 0, 0, 1, 0, 0)
      mg.globalCompositeOperation = 'source-over'
      mg.globalAlpha = 1
      mg.clearRect(0, 0, cw, ch)
      mg.save()
      pinta(mg, cw, ch, t, p)
      mg.restore()
      const d = mg.getImageData(0, 0, cw, ch).data
      sg.clearRect(0, 0, saida.width, saida.height)
      const junta = ida(p, 0.2, 0.86)
      const passo = Math.floor(t * 5)
      for (let i = 0; i < cw * ch; i++) sinal(sg, d, i, cw, junta, passo)
    }
    ctx.globalAlpha = c.claro ? 0.75 : 0.95
    ctx.drawImage(saida, 0, 0, cw * CW, ch * CH)
  }
}

const cinza = (v: number, a = 1): string => {
  const n = Math.round(Math.max(0, Math.min(1, v)) * 255)
  return 'rgb(' + n + ' ' + n + ' ' + n + ' / ' + a + ')' // NOSONAR
}

function cidade(g: CanvasRenderingContext2D, x: number, y: number, onda: number): void {
  g.fillStyle = cinza(1)
  g.beginPath()
  g.arc(x, y, 1.6, 0, 7)
  g.fill()
  g.strokeStyle = cinza(1, 1 - onda)
  g.beginPath()
  g.arc(x, y, onda * 7, 0, 7)
  g.stroke()
}

function linha(g: CanvasRenderingContext2D, faz: (u: number) => readonly [number, number, number]): void {
  for (let i = 0; i < 40; i++) {
    const [x0, y0, z0] = faz(i / 40)
    const [x1, y1] = faz((i + 1) / 40)
    g.strokeStyle = cinza(z0 > 0 ? 0.62 : 0.2)
    g.beginPath()
    g.moveTo(x0, y0)
    g.lineTo(x1, y1)
    g.stroke()
  }
}

/* ---------- O COELHO ---------- */

function volume(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  a: number,
  [claro, escuro]: readonly [number, number],
): void {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(rx, ry)
  const v = g.createRadialGradient(0.25, -0.42, 0.05, 0, 0, 1)
  v.addColorStop(0, cinza(claro))
  v.addColorStop(0.62, cinza(claro * 0.62 + escuro * 0.38))
  v.addColorStop(1, cinza(escuro))
  g.fillStyle = v
  g.beginPath()
  g.arc(0, 0, 1, 0, 7)
  g.fill()
  g.restore()
}

function orelha(g: CanvasRenderingContext2D, x: number, y: number, a: number, l: number, luz: number): void {
  const pts: Ponto[] = Array.from({ length: 9 }, (_, i) => {
    const u = i / 8
    const b = a + u * u * 0.35 * Math.sign(a - 0.05)
    return [x + Math.sin(b) * l * u, y - Math.cos(b) * l * u]
  })
  g.fillStyle = cinza(luz)
  fita(g, pts, (u) => 7.6 * Math.sin(Math.min(1, 0.2 + u * 0.82) * Math.PI) ** 0.75 + 0.6)
  g.fillStyle = cinza(luz * 0.35)
  fita(g, pts.slice(1, 8), (u) => 3.6 * Math.sin((0.1 + u * 0.88) * Math.PI))
}

function rosto(g: CanvasRenderingContext2D, x: number, y: number, vira: number, pisca: number, mexe: number): void {
  orelha(g, x - 5 - vira * 4, y - 13, -0.24 - mexe * 0.3, 47, 0.62)
  orelha(g, x + 5 - vira * 6, y - 14, 0.16 + mexe * 0.12, 49, 0.88)
  volume(g, x, y, 17.5, 16, 0.1, [1, 0.4])
  volume(g, x + 10 * (1 - vira) + 2 * vira, y + 5.5, 9.6, 8, 0.1, [1, 0.55])
  g.fillStyle = cinza(0.02)
  const olhos = vira > 0.4 ? [-7, 8.6] : [4.5]
  for (const ox of olhos) {
    g.beginPath()
    g.ellipse(x + ox, y - 2.5, 3.1, 3.7 * pisca + 0.3, 0, 0, 7)
    g.fill()
  }
  g.fillStyle = cinza(1)
  if (pisca > 0.5)
    for (const ox of olhos) {
      g.beginPath()
      g.arc(x + ox + 1, y - 3.8, 1.1, 0, 7)
      g.fill()
    }
  g.fillStyle = cinza(0.12)
  g.beginPath()
  g.ellipse(x + 18 * (1 - vira) + 1.5 * vira, y + 3.6, 2.2, 1.6, 0, 0, 7)
  g.fill()
}

function sentado(g: CanvasRenderingContext2D, vira: number, pisca: number, mexe: number, respira: number): void {
  volume(g, -40, -12, 9, 8.6, 0, [1, 0.72])
  volume(g, -13, -28 - respira, 29, 28 + respira, -0.34, [0.94, 0.3])
  volume(g, 10, -42 - respira, 16, 21, 0.24, [0.95, 0.4])
  volume(g, -17, -17, 19, 17, 0.1, [0.98, 0.34])
  volume(g, -5, -3.4, 18, 4.6, 0, [1, 0.5])
  volume(g, 17, -15, 5, 15, -0.1, [1, 0.5])
  volume(g, 20, -3, 9, 3.8, 0, [1, 0.55])
  rosto(g, 24, -66 - respira * 1.5, vira, pisca, mexe)
}

function correndo(g: CanvasRenderingContext2D, fase: number): void {
  const e = Math.sin(fase)
  const abre = 0.5 + 0.5 * e
  const y = -30 - Math.max(0, Math.sin(fase * 1 - 0.6)) * 26
  g.save()
  g.translate(0, y)
  g.rotate(Math.cos(fase) * 0.2)
  volume(g, -38 - abre * 6, -6, 8, 7.4, 0, [1, 0.72])
  g.fillStyle = cinza(0.72)
  for (const d of [0, 6]) {
    const tx = -24 - abre * 46 + (1 - abre) * 40 + d
    fita(
      g,
      [
        [-22 + d, 6],
        [-26 - abre * 14 + (1 - abre) * 22 + d, 18 - abre * 4],
        [tx, 22 + (1 - abre) * 6 - abre * 5],
        [tx + 10, 24 + (1 - abre) * 6 - abre * 4],
      ],
      (u) => 8.6 - u * 5.4,
    )
    const fx = 22 + abre * 42 - (1 - abre) * 24 + d
    fita(
      g,
      [
        [20 + d, 4],
        [22 + abre * 20 - (1 - abre) * 8 + d, 16],
        [fx, 20 + (1 - abre) * 7 - abre * 6],
      ],
      (u) => 6 - u * 3,
    )
  }
  volume(g, -8, -1, 30 + abre * 7, 19 - abre * 3, -0.06, [0.97, 0.32])
  volume(g, -20, 1, 18, 16, 0, [1, 0.36])
  volume(g, 18, -5, 16, 13, 0.1, [0.96, 0.4])
  g.save()
  g.translate(36 + abre * 5, -17)
  g.rotate(0.1)
  orelha(g, -7, -8, -1.0 - abre * 0.3, 44, 0.6)
  orelha(g, -3, -10, -0.82 - abre * 0.3, 46, 0.9)
  volume(g, 0, 0, 16, 13.6, 0.16, [1, 0.42])
  volume(g, 9, 4.4, 8.6, 6.6, 0.1, [1, 0.55])
  g.fillStyle = cinza(0.02)
  g.beginPath()
  g.arc(4.6, -2.4, 3, 0, 7)
  g.fill()
  g.fillStyle = cinza(1)
  g.beginPath()
  g.arc(5.6, -3.6, 1, 0, 7)
  g.fill()
  g.restore()
  g.restore()
}

/* ---------- O OLHO ---------- */

function olho(g: CanvasRenderingContext2D, abre: number, mx: number, my: number, t: number): void {
  const l = 50
  const a = 33 * abre
  const borda = new Path2D()
  borda.moveTo(-l, 3)
  borda.bezierCurveTo(-l * 0.6, -a * 1.1, l * 0.45, -a * 1.45, l, -1)
  borda.bezierCurveTo(l * 0.55, a * 0.95, -l * 0.45, a * 1.15, -l, 3)
  g.save()
  g.clip(borda)
  const branco = g.createRadialGradient(0, -4, 4, 0, 0, l)
  branco.addColorStop(0, cinza(0.6))
  branco.addColorStop(0.7, cinza(0.42))
  branco.addColorStop(1, cinza(0.14))
  g.fillStyle = branco
  g.fillRect(-l, -30, l * 2, 60)
  const x = mx * 17
  const y = my * 6 - 1
  g.fillStyle = cinza(0.08)
  g.beginPath()
  g.arc(x, y, 23.5, 0, 7)
  g.fill()
  for (let i = 0; i < 40; i++) {
    const b = (i / 40) * Math.PI * 2
    const v = 0.5 + 0.5 * Math.abs(Math.sin(i * 12.9))
    g.strokeStyle = cinza(v)
    g.lineWidth = 2.3
    g.beginPath()
    g.moveTo(x + Math.cos(b) * 9, y + Math.sin(b) * 9)
    g.lineTo(x + Math.cos(b) * 21, y + Math.sin(b) * 21)
    g.stroke()
  }
  g.fillStyle = cinza(0)
  g.beginPath()
  g.arc(x, y, 8.6 + Math.sin(t * 1.4) * 1.1, 0, 7)
  g.fill()
  g.fillStyle = cinza(1)
  g.beginPath()
  g.arc(x - 7, y - 8, 3.8, 0, 7)
  g.fill()
  const s = g.createLinearGradient(0, -a, 0, a * 0.4)
  s.addColorStop(0, cinza(0, 0.75))
  s.addColorStop(1, cinza(0, 0))
  g.fillStyle = s
  g.fillRect(-l, -32, l * 2, 64)
  g.restore()
  g.strokeStyle = cinza(0.95)
  g.lineWidth = 2.2
  g.stroke(borda)
  g.lineWidth = 1.6
  g.strokeStyle = cinza(0.5)
  g.beginPath()
  g.moveTo(-l * 0.94, -5 - a * 0.36)
  g.bezierCurveTo(-l * 0.5, -a * 1.3 - 12, l * 0.45, -a * 1.55 - 12, l * 0.96, -9 - a * 0.24)
  g.stroke()
  g.strokeStyle = cinza(0.85)
  for (let i = 0; i < 13; i++) {
    const u = 0.1 + (i / 12) * 0.82
    const bx = -l + u * l * 2
    const by = -a * 1.06 * Math.sin(u * Math.PI) ** 0.8 + 1
    const d = (u - 0.45) * 1.5
    g.beginPath()
    g.moveTo(bx, by)
    g.quadraticCurveTo(
      bx + d * 4,
      by - 5 * abre,
      bx + d * 11,
      by - (5 + 5 * Math.sin(u * Math.PI)) * (abre * 1.5 - 0.5),
    )
    g.stroke()
  }
}

/* ---------- AS PASSAGENS ---------- */

export function mensagens(c: ContextoAmbiente) {
  const atlas = letras(c)
  const poe = emLetras(c, atlas)
  let mx = 0
  let my = 0
  let cidades: { a: number; b: number }[] = []

  const teclas = (n: number, em: number): Passagem['som'] =>
    Array.from({ length: n }, (_, i) => ({
      em: em + i * 0.018 + (i % 3) * 0.006,
      vol: 0.05,
      faz: (s, k) => s.chiado(0, 0.03, 0.8, 2400 + k * 1500, 'bandpass', 5),
    }))

  const coelho: Passagem = {
    dura: 17,
    som: teclas(9, 0.02),
    desenha({ ctx, w, h, t, p, lado, sorteio }) {
      poe(ctx, w, h, t, p < 0.5 ? p : Math.max(0.5, p * 0.86), (g, cw, ch) => {
        const k = (ch * 0.62) / 118
        const foge = Math.max(0, (p - 0.66) / 0.3)
        const x = cw * (0.5 - lado * (0.16 + sorteio * 0.1)) + lado * foge * cw * 1.05
        g.translate(x, ch * 0.88)
        g.scale(((lado * k * CH) / CW) * 1, k)
        if (foge > 0) {
          correndo(g, foge * 27)
          return
        }
        const vira = entre(p, 0.34, 0.38) * entre(p, 0.6, 0.56)
        const pisca = Math.abs(p - 0.46) < 0.008 || Math.abs(p - 0.5) < 0.007 ? 0.05 : 1
        const mexe = Math.max(0, Math.sin(p * 90)) * (p > 0.24 && p < 0.33 ? 1 : 0)
        sentado(g, vira, pisca, mexe, Math.sin(t * 3) * 0.8)
      })
    },
  }

  const espia: Passagem = {
    dura: 15,
    som: [
      { em: 0.04, vol: 0.08, faz: (s) => s.nota(74, 0, 3.6, 0.6, 'sine', 62) },
      { em: 0.5, vol: 0.05, faz: (s) => s.chiado(0, 0.3, 0.6, 3000, 'bandpass', 6) },
    ],
    desenha({ ctx, w, h, t, dt, p }) {
      const m = c.mouse
      const k = 1 - Math.exp(-dt * 4)
      const ax = m.x >= 0 ? (m.x / w) * 2 - 1 : Math.sin(t * 0.8)
      const ay = m.y >= 0 ? (m.y / h) * 2 - 1 : Math.sin(t * 0.5) * 0.4
      mx += (Math.max(-1, Math.min(1, ax)) - mx) * k
      my += (Math.max(-1, Math.min(1, ay)) - my) * k
      poe(ctx, w, h, t, p, (g, cw, ch) => {
        const e = Math.min((cw * 0.8) / 112, (ch * CH * 0.86) / (CW * 88))
        g.translate(cw / 2, ch * 0.47)
        g.scale(e, (e * CW) / CH)
        const pisca = Math.min(1, Math.abs(p - 0.46) * 34, Math.abs(p - 0.68) * 34)
        olho(g, Math.max(0.04, entre(p, 0.12, 0.27) * entre(p, 0.93, 0.84) * pisca), mx, my, t)
      })
    },
  }

  const rotas = (
    g: CanvasRenderingContext2D,
    em: (a: number, b: number) => readonly [number, number, number],
    p: number,
  ): void => {
    const corre = (p * 5) % 1
    for (let i = 0; i < cidades.length - 1; i++) {
      const a = cidades[i] as { a: number; b: number }
      const b = cidades[i + 1] as { a: number; b: number }
      if (entre(p, 0.2 + i * 0.04, 0.3 + i * 0.04) < 1) continue
      for (let q = 0; q < 24; q++) {
        const u = q / 24
        const [x, y, z] = em(a.a + (b.a - a.a) * u, a.b + (b.b - a.b) * u)
        if (z < 0) continue
        g.fillStyle = cinza(Math.abs(u - corre) < 0.07 ? 1 : 0.45)
        const alto = 1 + Math.sin(u * Math.PI) * 0.16
        g.fillRect(x * alto - 0.6, y * alto - 0.6, 1.2, 1.2)
      }
    }
  }

  const globo: Passagem = {
    dura: 16,
    som: teclas(7, 0.03),
    comeca() {
      cidades = Array.from({ length: 11 }, () => ({ a: sorte(0, 6.28), b: sorte(-0.95, 0.95) }))
    },
    desenha({ ctx, w, h, t, p }) {
      poe(ctx, w, h, t, p, (g, cw, ch) => {
        const R = Math.min(cw * 0.4 * (CW / CH), ch * 0.42)
        g.translate(cw / 2, ch * 0.5)
        g.scale(CH / CW, 1)
        const fundo = g.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, 0, R)
        fundo.addColorStop(0, cinza(0.16, 0.5))
        fundo.addColorStop(1, cinza(0.05, 0.2))
        g.fillStyle = fundo
        g.beginPath()
        g.arc(0, 0, R, 0, 7)
        g.fill()
        const gira = t * 0.35
        const em = (a: number, b: number): readonly [number, number, number] => {
          const x = Math.cos(b) * Math.sin(a + gira)
          const z = Math.cos(b) * Math.cos(a + gira)
          const y = Math.sin(b)
          return [x * R, (y * 0.94 - z * 0.34) * R, z * 0.94 + y * 0.34]
        }
        g.lineWidth = 0.9
        for (let i = 0; i < 9; i++) linha(g, (u) => em((i * Math.PI) / 4.5, (u - 0.5) * Math.PI))
        for (let i = -3; i <= 3; i++) linha(g, (u) => em(u * Math.PI * 2, i * 0.38))
        for (const [i, o] of cidades.entries()) {
          const [x, y, z] = em(o.a, o.b)
          if (z < 0) continue
          cidade(g, x, y, (t * 0.6 + i * 0.3) % 1)
        }
        rotas(g, em, p)
      })
    },
  }

  return passagem(c, coelho, espia, globo)
}
