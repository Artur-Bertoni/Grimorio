import { semente } from '@/immersion/kit/figures'
import { comoDeNoite, luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente, TokenCor } from '@/immersion/types'

/* ---------- MOEDA GIRANDO E JOIA LAPIDADA ---------- */

const GIROS = 16
const LADO = 72

function moedas(c: ContextoAmbiente): HTMLCanvasElement[] {
  return Array.from({ length: GIROS }, (_, i) =>
    tela(LADO, LADO, (g) => {
      const a = (i / GIROS) * Math.PI
      const sx = Math.cos(a)
      const r = LADO * 0.42
      const larg = Math.max(0.06, Math.abs(sx))
      const grosso = Math.sin(a) * 7
      g.translate(LADO / 2, LADO / 2)
      const borda = g.createLinearGradient(0, -r, 0, r)
      borda.addColorStop(0, c.cor('gold2', 1))
      borda.addColorStop(0.5, c.cor('gold', 1))
      borda.addColorStop(1, c.cor('bg4', 1))
      g.fillStyle = borda
      for (const x of [-grosso / 2, 0, grosso / 2]) {
        g.beginPath()
        g.ellipse(x, 0, r * larg, r, 0, 0, 7)
        g.fill()
      }
      g.translate((sx > 0 ? 1 : -1) * (grosso / 2), 0)
      g.scale(larg, 1)
      const face = g.createLinearGradient(-r, -r, r, r)
      const claro = 0.4 + 0.6 * Math.abs(Math.cos(a - 0.5))
      face.addColorStop(0, c.cor('fg', claro))
      face.addColorStop(0.28, c.cor('gold2', 1))
      face.addColorStop(0.6, c.cor('gold', 1))
      face.addColorStop(1, c.cor('bg4', 1))
      g.fillStyle = c.cor('gold', 1)
      g.beginPath()
      g.arc(0, 0, r * 0.96, 0, 7)
      g.fill()
      g.fillStyle = face
      g.fill()
      g.lineWidth = 1.6
      g.strokeStyle = c.cor('bg', 0.42)
      g.beginPath()
      g.arc(0, 0, r * 0.76, 0, 7)
      g.stroke()
      g.lineWidth = 1.5
      g.lineJoin = 'round'
      for (const [dx, cor] of [
        [1, c.cor('fg', 0.55)],
        [0, c.cor('bg', 0.6)],
      ] as const) {
        g.strokeStyle = cor
        g.save()
        g.translate(dx, dx)
        g.beginPath()
        for (let k = 0; k < 6; k++) {
          const b = (k / 6) * Math.PI * 2 - Math.PI / 2
          const n = b + Math.PI / 3
          g.moveTo(Math.cos(b) * r * 0.54, Math.sin(b) * r * 0.54)
          g.lineTo(Math.cos(n) * r * 0.54, Math.sin(n) * r * 0.54)
        }
        for (let k = 0; k < 3; k++) {
          const b = (k / 3) * Math.PI * 2 - Math.PI / 2
          const n = b + (Math.PI * 2) / 3
          g.moveTo(Math.cos(b) * r * 0.34, Math.sin(b) * r * 0.34)
          g.lineTo(Math.cos(n) * r * 0.34, Math.sin(n) * r * 0.34)
          g.moveTo(Math.cos(b) * r * 0.34, Math.sin(b) * r * 0.34)
          g.lineTo(Math.cos(b) * r * 0.54, Math.sin(b) * r * 0.54)
        }
        g.stroke()
        g.restore()
      }
    }),
  )
}

function joia(c: ContextoAmbiente, cor: TokenCor, lados: number, estica: number): HTMLCanvasElement {
  return tela(LADO, LADO, (g) => {
    g.translate(LADO / 2, LADO / 2)
    g.scale(1, estica)
    const R = LADO * 0.4
    const m = R * 0.54
    const p = (k: number, r: number, d = 0) => {
      const a = ((k + d) / lados) * Math.PI * 2 - Math.PI / 2
      return [Math.cos(a) * r, Math.sin(a) * r] as const
    }
    const face = (pts: (readonly [number, number])[], luzes: number) => {
      g.beginPath()
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.closePath()
      g.fillStyle = c.cor('bg', 1)
      g.fill()
      g.fillStyle = c.cor(cor, 0.45 + luzes * 0.55)
      g.fill()
      g.fillStyle = c.cor('fg', Math.max(0, luzes - 0.45) * 0.95)
      g.fill()
      g.strokeStyle = c.cor('fg', 0.2)
      g.lineWidth = 0.6
      g.stroke()
    }
    for (let k = 0; k < lados; k++) {
      const luzes = 0.5 + 0.5 * Math.cos((k / lados) * Math.PI * 2 + 0.9)
      face([p(k, R), p(k + 1, R), p(k, m, 0.5)], luzes * 0.85)
      face([p(k, R), p(k, m, 0.5), p(k, m, -0.5)], luzes)
    }
    face(
      Array.from({ length: lados }, (_, k) => p(k, m, 0.5)),
      0.62,
    )
    const v = g.createLinearGradient(-m, -m, m, m)
    v.addColorStop(0, c.cor('fg', 0.75))
    v.addColorStop(0.45, c.cor('fg', 0.05))
    v.addColorStop(1, c.cor('bg', 0.25))
    g.fillStyle = v
    g.fill()
  })
}

/* ---------- O TESOURO AMONTOADO NOS CANTOS ---------- */

function monte(c: ContextoAmbiente, faces: HTMLCanvasElement[], joias: HTMLCanvasElement[], n: number) {
  const W = 620
  const H = 230
  const peca = (r: () => number, rara: boolean): [HTMLCanvasElement | undefined, number, number] =>
    r() < 0.075 && rara
      ? [joias[Math.floor(r() * joias.length)], 25 + r() * 10, r() - 0.5]
      : [faces[Math.floor(4 + r() * 8) % GIROS], 27 + r() * 7, Math.PI / 2 + (r() - 0.5) * 0.9]
  return tela(W * c.dpr, H * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    const r = semente(n)
    const alto = (x: number) => (1 - (x / W) ** 0.72) * 168 + Math.sin(x / 38) * 7
    for (let fila = 0; fila < 8; fila++)
      for (let x = 4; x < W; x += 13) {
        const y = H - alto(x) + 8 + fila * 25 + r() * 16
        if (y > H + 20 || x > W * 0.97) continue
        const [img, s, a] = peca(r, fila < 5)
        if (!img) continue
        g.save()
        g.translate(x + r() * 9, y)
        g.rotate(a)
        g.drawImage(img, -s / 2, -s / 2, s, s)
        g.restore()
      }
    g.globalCompositeOperation = 'source-atop'
    const v = g.createLinearGradient(0, 50, 0, H)
    v.addColorStop(0, c.cor('bg', 0))
    v.addColorStop(1, c.cor('bg', c.claro ? 0.2 : 0.72))
    g.fillStyle = v
    g.fillRect(0, 0, W, H)
    const l = g.createLinearGradient(0, 0, W, 0)
    l.addColorStop(0.5, c.cor('bg', 0))
    l.addColorStop(1, c.cor('bg', c.claro ? 0.2 : 0.8))
    g.fillStyle = l
    g.fillRect(0, 0, W, H)
  })
}

/* ---------- O BAU ---------- */

function bau(c: ContextoAmbiente, tampa: boolean): HTMLCanvasElement {
  return tela(480, 320, (g) => {
    g.scale(2, 2)
    const madeira = (y0: number, y1: number) => {
      const v = g.createLinearGradient(0, y0, 0, y1)
      v.addColorStop(0, c.cor('blood', 0.9))
      v.addColorStop(0.35, c.cor('bg4', 1))
      v.addColorStop(1, c.cor('bg', 1))
      return v
    }
    const ferro = (x0: number, x1: number) => {
      const v = g.createLinearGradient(x0, 0, x1, 0)
      v.addColorStop(0, c.cor('bg4', 1))
      v.addColorStop(0.3, c.cor('gold2', 1))
      v.addColorStop(0.65, c.cor('gold', 1))
      v.addColorStop(1, c.cor('bg4', 1))
      return v
    }
    const corpo = tampa
      ? new Path2D('M22 112C22 52 58 34 120 34S218 52 218 112Z')
      : new Path2D('M22 72H218L210 154H30Z')
    g.fillStyle = c.cor('bg', 1)
    g.fill(corpo)
    g.fillStyle = madeira(tampa ? 34 : 72, tampa ? 112 : 154)
    g.fill(corpo)
    g.save()
    g.clip(corpo)
    g.strokeStyle = c.cor('bg', 0.6)
    g.lineWidth = 1.4
    for (const y of tampa ? [58, 78, 96] : [92, 112, 132]) {
      g.beginPath()
      g.moveTo(10, y)
      g.lineTo(230, y)
      g.stroke()
    }
    for (const x of [48, 120, 192]) {
      g.fillStyle = ferro(x - 9, x + 9)
      g.fillRect(x - 8, 20, 16, 150)
      g.fillStyle = c.cor('bg', 0.55)
      for (const y of [48, 68, 88, 102, 122, 142]) {
        g.beginPath()
        g.arc(x, y, 1.8, 0, 7)
        g.fill()
      }
    }
    g.fillStyle = ferro(0, 240)
    g.fillRect(0, tampa ? 102 : 72, 240, 10)
    if (!tampa) g.fillRect(0, 146, 240, 10)
    g.restore()
    g.strokeStyle = c.cor('gold2', 0.6)
    g.lineWidth = 1.4
    g.stroke(corpo)
    if (!tampa) {
      g.fillStyle = ferro(104, 136)
      g.fill(new Path2D('M103 68H137V96C137 106 103 106 103 96Z'))
      g.fillStyle = c.cor('bg', 0.9)
      g.fill(new Path2D('M120 80A4 4 0 0 1 122.500 87L124 95H116L117.500 87A4 4 0 0 1 120 80Z'))
    }
  })
}

/* ---------- O QUE ACONTECE ---------- */

type Peca = {
  x: number
  y: number
  vx: number
  vy: number
  t: number
  g: number
  a: number
  va: number
  q: number
  em: number
  z: number
}

export function riquezas(c: ContextoAmbiente) {
  const faces = moedas(c)
  const joias = [joia(c, 'blood2', 8, 1), joia(c, 'ok', 4, 1.18), joia(c, 'fg2', 6, 1), joia(c, 'blood', 10, 1.12)]
  const brilho = luz(c, 'gold2', 1, 128)
  const calor = nevoa(c, 'gold2')
  const cantos = [monte(c, faces, joias, 313), monte(c, faces, joias, 787)]
  const base = bau(comoDeNoite(c), false)
  const tampa = bau(comoDeNoite(c), true)
  let pecas: Peca[] = []
  const junto = c.claro ? 'source-over' : 'lighter'

  function peca(ctx: CanvasRenderingContext2D, o: Peca, alfa: number): void {
    const j = o.q < 4
    const img = j ? joias[o.q] : faces[Math.floor((((o.g % 1) + 1) % 1) * GIROS)]
    if (!img) return
    ctx.save()
    ctx.translate(o.x, o.y)
    ctx.rotate(o.a)
    ctx.globalAlpha = alfa
    ctx.drawImage(img, -o.t / 2, -o.t / 2, o.t, o.t)
    ctx.restore()
    const pisca = Math.max(0, Math.sin(o.g * 12.5 + o.em * 40)) ** 14
    if (pisca < 0.05) return
    ctx.globalCompositeOperation = junto
    ctx.globalAlpha = alfa * pisca
    ctx.drawImage(brilho, o.x - o.t * 0.9, o.y - o.t * 0.9, o.t * 1.8, o.t * 1.8)
    ctx.globalCompositeOperation = 'source-over'
  }

  const tinido = (em: number, vol = 0.09) => ({
    em,
    vol,
    faz: (s: { nota: (f: number, i: number, d: number, v: number, t?: OscillatorType) => void }, k: number) => {
      for (let i = 0; i < 9; i++)
        s.nota(2300 + ((i * 677 + k * 1900) % 2600), i * (0.05 + k * 0.03), 0.22, 0.32, 'sine')
    },
  })

  const passa = passagem(
    c,
    {
      dura: 12,
      som: [0.06, 0.16, 0.26, 0.36, 0.46, 0.56, 0.68].map((x) => tinido(x)),
      comeca(w) {
        const n = Math.round(Math.min(170, w * 0.09) * Math.min(1.3, 0.6 + c.densidade * 0.35))
        pecas = Array.from({ length: n }, () => {
          const z = sorte()
          return {
            x: sorte(0, w),
            y: -60,
            vx: sorte(-26, 26),
            vy: sorte(60, 240) * (0.6 + z * 0.6),
            t: 11 + z * z * 24,
            g: sorte(0, 1),
            a: sorte(0, 6),
            va: sorte(-2.4, 2.4),
            q: Math.floor(sorte(0, 22)),
            em: sorte(0, 1) ** 0.8 * 0.72,
            z,
          }
        }).sort((a, b) => a.z - b.z)
      },
      desenha({ ctx, w, h, dt, p }) {
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = ida(p, 0.2, 0.7) * (c.claro ? 0.14 : 0.2)
        ctx.drawImage(calor, -w * 0.15, -h * 0.75, w * 1.3, h * 1.3)
        ctx.globalCompositeOperation = 'source-over'
        for (const o of pecas) {
          if (p < o.em || o.y > h + 80) continue
          o.vy += 620 * dt
          o.x += o.vx * dt
          o.y += o.vy * dt
          o.g += dt * (1.2 + o.z * 1.6)
          o.a += o.va * dt
          const chao = h - 6 - (1 - o.z) * 34
          if (o.y > chao && o.vy > 0 && o.em * 100 - Math.floor(o.em * 100) > 0.35) {
            if (o.vy > 160) {
              o.vy *= -0.36
              o.vx *= 1.5
            } else o.vy = 40
          }
          peca(ctx, o, (0.45 + o.z * 0.55) * entre(p, 1, 0.94))
        }
      },
    },
    {
      dura: 11,
      som: [tinido(0.3, 0.1), tinido(0.42), tinido(0.54)],
      comeca() {
        pecas = []
      },
      desenha({ ctx, w, h, dt, t, p, sorteio }) {
        const T = Math.max(190, Math.min(330, h * 0.34))
        const x = w * (0.3 + sorteio * 0.4)
        const sobe = entre(p, 0, 0.16) * entre(p, 1, 0.86)
        const y = h + T * 0.05 - T * 0.62 * sobe
        const abre = entre(p, 0.2, 0.34) * entre(p, 0.86, 0.76)
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = abre * (0.6 + Math.sin(t * 5) * 0.05) * (c.claro ? 0.4 : 1)
        ctx.drawImage(calor, x - T * 1.5, y - T * 1.25, T * 3, T * 2.4)
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.2 + Math.sin(t * 0.4 + i) * 0.05
          ctx.save()
          ctx.translate(x, y + T * 0.06)
          ctx.rotate(a)
          ctx.globalAlpha = abre * (0.1 + 0.07 * Math.sin(t * 1.3 + i * 2))
          ctx.drawImage(calor, 0, -T * 0.09, T * 2.7, T * 0.18)
          ctx.restore()
        }
        ctx.globalCompositeOperation = 'source-over'
        if (p > 0.28 && p < 0.7 && pecas.length < 90 && sorte() < 0.75)
          pecas.push({
            x: x + sorte(-T * 0.2, T * 0.2),
            y: y + 4,
            vx: sorte(-190, 190),
            vy: -sorte(430, 820) * (T / 330) ** 0.5,
            t: sorte(17, 32),
            g: sorte(),
            a: sorte(0, 6),
            va: sorte(-3, 3),
            q: Math.floor(sorte(0, 18)),
            em: sorte(),
            z: 1,
          })
        ctx.save()
        ctx.translate(x, y)
        const k = T / 240
        ctx.scale(k, k)
        ctx.globalAlpha = 1
        ctx.save()
        ctx.translate(0, 6 - abre * 26)
        ctx.scale(1, 1 - abre * 0.42)
        ctx.drawImage(tampa, -120, -112, 240, 160)
        ctx.restore()
        ctx.restore()
        for (const o of pecas) {
          o.vy += 760 * dt
          o.x += o.vx * dt
          o.y += o.vy * dt
          o.g += dt * 2
          o.a += o.va * dt
          if (o.y < h + 60) peca(ctx, o, entre(p, 1, 0.92))
        }
        ctx.globalAlpha = 1
        ctx.drawImage(base, x - 120 * k, y - 72 * k, 240 * k, 160 * k)
      },
    },
    {
      dura: 7,
      som: { em: 0.1, vol: 0.07, faz: (s) => s.acorde([1047, 1319, 1568, 2093], 0, 1.8, 0.4, 'sine', 0.12) },
      desenha({ ctx, w, h, t, p, lado }) {
        const x = lado > 0 ? w * (p * 1.5 - 0.25) : w * (1.25 - p * 1.5)
        ctx.globalCompositeOperation = junto
        ctx.save()
        ctx.translate(x, h / 2)
        ctx.rotate(0.35)
        ctx.globalAlpha = ida(p, 0.12, 0.85) * (c.claro ? 0.2 : 0.26)
        ctx.drawImage(calor, -w * 0.09, -h, w * 0.18, h * 2)
        ctx.restore()
        for (let i = 0; i < 110; i++) {
          const px = ((i * 0.6180339) % 1) * w
          const py = ((i * 0.7548776) % 1) * h
          const perto = Math.max(0, 1 - Math.abs(px + (py - h / 2) * 0.36 - x) / (w * 0.09))
          if (perto <= 0) continue
          const s = (9 + (i % 5) * 7) * (0.6 + 0.4 * Math.sin(t * 9 + i))
          ctx.globalAlpha = perto
          ctx.drawImage(brilho, px - s, py - s, s * 2, s * 2)
        }
      },
    },
  )

  return (dt: number, w: number, h: number, t: number): void => {
    if (w >= innerWidth * 0.8 && h >= 360) {
      const { ctx } = c
      const l = Math.min(620, w * 0.36)
      const a = (l / 620) * 230
      for (const [i, img] of cantos.entries()) {
        ctx.save()
        ctx.globalAlpha = c.claro ? 0.8 : 0.95
        if (i) {
          ctx.translate(w, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(img, 0, h - a, l, a)
        ctx.globalCompositeOperation = junto
        for (let k = 0; k < 7; k++) {
          const x = ((k * 0.37 + i * 0.21) % 0.62) * l
          const y = h - a * (0.68 - (x / l) * 0.62) + ((k * 23) % 40)
          const s = 11 + (k % 3) * 6
          ctx.globalAlpha = Math.max(0, Math.sin(t * (0.7 + k * 0.13) + k * 2 + i)) ** 10
          ctx.drawImage(brilho, x - s, y - s, s * 2, s * 2)
        }
        ctx.restore()
      }
      ctx.globalAlpha = 1
    }
    passa(dt, w, h, t)
  }
}
