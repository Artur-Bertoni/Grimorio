import { fita, semente, type Ponto } from '@/immersion/kit/figures'
import { luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente, Sintetizador, TokenCor } from '@/immersion/types'

/* ---------- FAGULHAS ---------- */

type Fagulha = { x: number; y: number; vx: number; vy: number; v: number; d: number; r: number }

function calor(v: number): number {
  if (v > 0.62) return 0
  return v > 0.3 ? 1 : 2
}

function fagulhas(c: ContextoAmbiente) {
  let l: Fagulha[] = []
  const ponta = luz(c, 'gold2', 1, 32)
  const tons = [c.cor('gold2', 1), c.cor('blood2', 1), c.cor('blood', 1)]
  return {
    zera: () => {
      l = []
    },
    solta(x: number, y: number, n: number, forca: number, abre = 1.1, para = -Math.PI / 2) {
      for (let i = 0; i < n && l.length < 420; i++) {
        const a = para + (sorte() + sorte() - 1) * abre
        const v = sorte(0.25, 1) ** 1.3 * forca
        l.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v: 1, d: sorte(0.5, 1.5), r: sorte(0.7, 1.9) })
      }
    },
    passa(ctx: CanvasRenderingContext2D, dt: number, h: number) {
      ctx.save()
      ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
      ctx.lineCap = 'round'
      for (const s of l) {
        s.v -= dt * s.d
        s.vy += 760 * dt
        s.vx *= 1 - dt * 0.5
        s.x += s.vx * dt
        s.y += s.vy * dt
        if (s.y > h - 5 && s.vy > 0) {
          s.vy *= -0.42
          s.vx *= 0.7
          s.y = h - 5
        }
        if (s.v <= 0) continue
        ctx.globalAlpha = Math.min(1, s.v * 1.6)
        ctx.strokeStyle = tons[calor(s.v)] as string
        ctx.lineWidth = s.r * (0.5 + s.v * 0.6)
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * 0.026, s.y - s.vy * 0.026)
        ctx.stroke()
        if (s.v > 0.5) {
          const k = s.r * 4
          ctx.drawImage(ponta, s.x - k, s.y - k, k * 2, k * 2)
        }
      }
      ctx.restore()
      l = l.filter((s) => s.v > 0)
    },
  }
}

/* ---------- CORRENTES E GANCHOS ---------- */

function corrente(c: ContextoAmbiente, elos: number, gancho: boolean): HTMLCanvasElement {
  return tela(60, elos * 17 + (gancho ? 84 : 10), (g) => {
    g.translate(30, 4)
    const aro = (faz: () => void) => {
      for (const [cor, l] of [
        [c.cor('bg', 1), 7],
        [c.cor('line2', 1), 4.4],
        [c.cor('fg3', 0.75), 1.3],
      ] as const) {
        g.strokeStyle = cor
        g.lineWidth = l
        faz()
        g.stroke()
      }
    }
    g.lineCap = 'round'
    for (let i = 0; i < elos; i++)
      aro(() => {
        g.beginPath()
        if (i % 2) {
          g.moveTo(0, i * 17 - 1)
          g.lineTo(0, i * 17 + 18)
        } else g.roundRect(-6.5, i * 17 - 1, 13, 21, 6.5)
      })
    if (!gancho) return
    const y = elos * 17 + 4
    for (const [cor, l] of [
      [c.cor('bg', 1), 13],
      [c.cor('line2', 1), 9],
      [c.cor('fg3', 0.7), 2],
    ] as const) {
      g.strokeStyle = cor
      g.lineWidth = l
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(0, y + 16)
      g.bezierCurveTo(1, y + 26, 19, y + 30, 18, y + 46)
      g.bezierCurveTo(17, y + 64, -17, y + 66, -19, y + 45)
      g.stroke()
    }
  })
}

/* ---------- FERREIRO E BIGORNA ---------- */

const BIGORNA = new Path2D(
  'M-66-62H34C54-62 74-68 96-78 88-58 66-46 42-44 28-42 22-32 25-18L48-8V0H-48V-8L-28-18C-24-32-30-42-44-45L-66-50Z',
)
const TORSO = new Path2D(
  'M-22-150C-30-146-34-132-34-116-35-96-30-84-30-74-33-48-36-26-36-14L22-14C24-40 23-62 20-78 24-98 24-122 16-138 12-148-10-154-22-150Z',
)
const CABECA = new Path2D(
  'M-14-152L-15-164C-20-180-10-194 4-193 18-192 23-181 20-170L25-161 20-158 19-148C14-138 6-138-1-142L-1-148Z',
)

function ferreiro(g: CanvasRenderingContext2D, ergue: number): void {
  const inclina = (1 - ergue) * 0.24
  for (const [dx, a] of [
    [-24, -0.12],
    [8, 0.16],
  ] as const)
    fita(
      g,
      [
        [dx, -40],
        [dx + a * 40, -22],
        [dx + a * 56, -4],
        [dx + a * 56 + 14, -1],
      ],
      (u) => 10 - u * 4.5,
    )
  g.save()
  g.translate(-8, -60)
  g.rotate(inclina)
  g.translate(8, 60)
  g.fill(TORSO)
  g.fill(CABECA)
  fita(
    g,
    [
      [10, -134],
      [32, -112],
      [58, -96],
      [82, -84],
    ],
    (u) => 9 - u * 4.4,
  )
  const a = -2.25 * ergue + 0.42 * (1 - ergue)
  const ox = -10
  const oy = -136
  const cx = ox + Math.cos(a) * 36
  const cy = oy + Math.sin(a) * 36
  const b = a - 0.55 - ergue * 0.35 + (1 - ergue) * 0.62
  const mx = cx + Math.cos(b) * 36
  const my = cy + Math.sin(b) * 36
  fita(
    g,
    [
      [ox - 4, oy],
      [cx, cy],
      [mx, my],
    ],
    (u) => 11.4 - u * 5.6,
  )
  g.translate(mx, my)
  g.rotate(b + 0.12 - ergue * 0.7)
  g.fillRect(-16, -2.6, 72, 5.2)
  g.beginPath()
  g.roundRect(48, -17, 19, 36, 3)
  g.fill()
  g.restore()
}

export function oficina(c: ContextoAmbiente) {
  const r = semente(311)
  const correntes = [corrente(c, 15, true), corrente(c, 22, false), corrente(c, 10, true), corrente(c, 17, false)]
  const calor = nevoa(c, 'blood')
  const vivo = nevoa(c, 'blood2')
  const alvo = nevoa(c, 'gold2', 64)
  const fogo = fagulhas(c)
  const junto = c.claro ? 'source-over' : 'lighter'
  const denso = c.claro ? 0.5 : 1
  const fases = correntes.map(() => r() * 6)
  let bateu = -1
  let ultimo = 0
  let solda: { x: number; y: number; q: number }[] = []

  const bigorna = (em: number) => ({
    em,
    vol: 0.12,
    faz: (s: Sintetizador, k: number) => {
      s.nota(1180 + k * 60, 0, 0.9, 0.5, 'sine')
      s.nota(2954 + k * 130, 0, 0.6, 0.3, 'sine')
      s.nota(4870, 0, 0.25, 0.16, 'sine')
      s.chiado(0, 0.05, 0.8, 2600, 'bandpass', 2)
    },
  })
  const GOLPES = [0.16, 0.27, 0.38, 0.5, 0.61, 0.72]
  const martelo = (n: number, p: number): number => {
    if (n < 0) return entre((p - 0.72) / 0.14, 0, 1) * 0.35
    const antes = n > 0 ? (GOLPES[n - 1] as number) : 0.06
    const u = (p - antes) / ((GOLPES[n] as number) - antes)
    return u < 0.62 ? entre(u, 0.06, 0.6) : 1 - entre(u, 0.72, 1) ** 2.4
  }
  const metal = (q: number): TokenCor => {
    if (q > 0.7) return 'gold2'
    if (q > 0.42) return 'blood2'
    return q > 0.12 ? 'blood' : 'line2'
  }
  const cordao = (ctx: CanvasRenderingContext2D, o: { x: number; y: number; q: number }, f: number): void => {
    ctx.globalAlpha = f * 0.95
    ctx.fillStyle = c.cor(metal(o.q), 1)
    ctx.beginPath()
    ctx.ellipse(o.x, o.y, 5.2, 4.2, 0, 0, 7)
    ctx.fill()
    ctx.strokeStyle = c.cor('bg', 0.5)
    ctx.lineWidth = 0.9
    ctx.stroke()
    if (o.q > 0.1) {
      ctx.globalCompositeOperation = junto
      ctx.globalAlpha = f * o.q * 0.3 * denso
      ctx.drawImage(vivo, o.x - 20, o.y - 20, 40, 40)
      ctx.globalCompositeOperation = 'source-over'
    }
  }
  const arco = (ctx: CanvasRenderingContext2D, x: number, y: number, R: number, t: number): void => {
    const b = 0.72 + Math.sin(t * 47) * 0.14 + Math.sin(t * 29) * 0.12
    ctx.globalCompositeOperation = junto
    ctx.globalAlpha = b * 0.32 * denso
    ctx.drawImage(alvo, x - R, y - R, R * 2, R * 2)
    ctx.globalAlpha = b * denso
    ctx.drawImage(alvo, x - 48, y - 48, 96, 96)
    ctx.drawImage(alvo, x - 17, y - 17, 34, 34)
    ctx.globalCompositeOperation = 'source-over'
  }

  const passa = passagem(
    c,
    {
      dura: 15,
      som: GOLPES.map(bigorna),
      comeca() {
        fogo.zera()
        bateu = -1
      },
      desenha({ ctx, w, h, dt, t, p, lado }) {
        const k = Math.max(0.85, Math.min(1.45, h / 720))
        const f = ida(p, 0.08, 0.93)
        const x = lado > 0 ? w * 0.15 : w * 0.85
        const y = h * 0.985
        const n = GOLPES.findIndex((g) => p < g)
        const ergue = martelo(n, p)
        const ax = x + lado * 92 * k
        const ay = y - 66 * k
        const golpe = n < 0 ? GOLPES.length : n
        if (golpe > 0 && golpe !== bateu) {
          bateu = golpe
          ultimo = t
          fogo.solta(ax, ay, 74, 780 * k, 1.35)
          fogo.solta(ax, ay, 26, 420 * k, 2.6)
        }
        const quente = Math.exp(-(t - ultimo) * 5) * (golpe > 0 ? 1 : 0)
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = f * (0.42 + quente * 0.5) * denso
        ctx.drawImage(calor, ax - 330 * k, ay - 260 * k, 660 * k, 460 * k)
        ctx.globalAlpha = f * (0.55 + quente * 0.45) * denso
        ctx.drawImage(vivo, ax - 96 * k, ay - 66 * k, 192 * k, 120 * k)
        ctx.globalCompositeOperation = 'source-over'
        const poe = (cor: string, dx: number, dy: number, a: number) => {
          ctx.save()
          ctx.translate(x + dx, y + dy)
          ctx.scale(lado * k, k)
          ctx.fillStyle = cor
          ctx.globalAlpha = a
          ferreiro(ctx, ergue)
          ctx.translate(92, 0)
          ctx.fill(BIGORNA)
          ctx.restore()
        }
        if (!c.claro) poe(c.cor('blood2', 1), lado * 1.6, -1.6, f * (0.5 + quente * 0.5))
        poe(c.cor(c.claro ? 'fg3' : 'bg', 1), 0, 0, f)
        ctx.save()
        ctx.translate(ax, ay)
        ctx.scale(lado * k, k)
        const barra = ctx.createLinearGradient(-44, 0, 34, 0)
        barra.addColorStop(0, c.cor('blood', 1))
        barra.addColorStop(0.45, c.cor('blood2', 1))
        barra.addColorStop(0.8, c.cor('gold2', 1))
        barra.addColorStop(1, c.cor('blood2', 1))
        ctx.fillStyle = barra
        ctx.globalAlpha = f
        ctx.beginPath()
        ctx.roundRect(-44, -3.4, 82, 7, 2)
        ctx.fill()
        ctx.restore()
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = f * quente * denso
        ctx.drawImage(alvo, ax - 70 * k, ay - 70 * k, 140 * k, 140 * k)
        fogo.passa(ctx, dt, h)
      },
    },
    {
      dura: 15,
      som: [
        { em: 0.18, vol: 0.12, faz: (s) => s.chiado(0, 6, 0.6, 420, 'lowpass') },
        { em: 0.2, vol: 0.09, faz: (s) => s.chiado(0, 5.6, 0.4, 3400, 'highpass') },
        { em: 0.04, vol: 0.07, faz: (s) => s.nota(98, 0, 1.6, 0.4, 'sawtooth', 82) },
      ],
      comeca() {
        fogo.zera()
      },
      desenha({ ctx, w, h, dt, t, p, lado, sorteio }) {
        const k = Math.max(0.85, Math.min(1.4, h / 760))
        const f = ida(p, 0.1, 0.9)
        const x = lado > 0 ? w * (0.1 + sorteio * 0.09) : w * (0.9 - sorteio * 0.09)
        const desce = entre(p, 0, 0.13) * entre(p, 1, 0.87)
        const cy = h * 0.2 * desce - 60 * (1 - desce)
        const vira = entre(p, 0.13, 0.22) * entre(p, 0.78, 0.68)
        const bx = x + lado * 58 * k
        const by = cy + 38 * k
        const corre = entre(p, 0.2, 0.25) * entre(p, 0.76, 0.7)
        const chao = h * 0.972
        if (corre > 0) {
          const topo = by + (p > 0.7 ? entre(p, 0.7, 0.76) * (chao - by) : 0)
          const pe = by + entre(p, 0.2, 0.25) * (chao - by)
          ctx.globalCompositeOperation = junto
          ctx.globalAlpha = corre * 0.6 * denso
          ctx.drawImage(calor, bx - 170 * k, by - 60, 340 * k, chao - by + 190)
          const jato = (l: number, cor: string, a: number) => {
            ctx.strokeStyle = cor
            ctx.globalAlpha = a
            ctx.lineWidth = l
            ctx.lineCap = 'round'
            ctx.beginPath()
            for (let i = 0; i <= 26; i++) {
              const u = i / 26
              const yy = topo + (pe - topo) * u
              ctx.lineTo(bx + lado * Math.min(1, u * 5) * 7 * k + Math.sin(u * 13 - t * 15) * (1 + u * 1.6), yy)
            }
            ctx.stroke()
          }
          jato(22 * k, c.cor('blood', 1), 0.35 * denso)
          ctx.globalCompositeOperation = 'source-over'
          jato(11 * k, c.cor('blood2', 1), 0.95)
          jato(5 * k, c.cor('gold2', 1), 1)
          if (pe >= chao - 4) {
            if (sorte() < dt * 34) fogo.solta(bx + lado * 7 * k, chao - 8, 5, 520 * k, 1.5)
            ctx.globalCompositeOperation = junto
            ctx.globalAlpha = corre * 0.95 * denso
            ctx.drawImage(vivo, bx - 150 * k, chao - 44 * k, 300 * k, 88 * k)
            ctx.drawImage(alvo, bx - 58 * k, chao - 32 * k, 128 * k, 60 * k)
          }
        }
        const resta = entre(p, 0.22, 0.6)
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = f * entre(p, 0.24, 0.4) * (c.claro ? 0.7 : 0.9)
        const poca = ctx.createLinearGradient(bx - 170 * k * resta, 0, bx + 170 * k * resta, 0)
        poca.addColorStop(0, c.cor('blood', 0))
        poca.addColorStop(0.3, c.cor('blood', 1))
        poca.addColorStop(0.5, c.cor(corre > 0 ? 'gold2' : 'blood2', 1))
        poca.addColorStop(0.7, c.cor('blood', 1))
        poca.addColorStop(1, c.cor('blood', 0))
        ctx.fillStyle = poca
        ctx.beginPath()
        ctx.ellipse(bx, chao + 6, 175 * k * resta + 1, 7 * k, 0, 0, 7)
        ctx.fill()
        ctx.save()
        ctx.globalAlpha = f
        ctx.translate(x, cy)
        ctx.scale(lado * k, k)
        ctx.strokeStyle = c.cor('line2', 1)
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(0, -cy / k - 10)
        ctx.lineTo(0, -34)
        ctx.moveTo(-52, 14)
        ctx.quadraticCurveTo(-50, -34, 0, -38)
        ctx.quadraticCurveTo(50, -34, 52, 14)
        ctx.stroke()
        ctx.translate(0, 12)
        ctx.rotate(vira * 0.62)
        const cad = ctx.createLinearGradient(-52, 0, 52, 0)
        cad.addColorStop(0, c.cor('bg', 1))
        cad.addColorStop(0.24, c.cor('fg3', 1))
        cad.addColorStop(0.42, c.cor('line2', 1))
        cad.addColorStop(1, c.cor('bg', 1))
        ctx.fillStyle = cad
        ctx.fill(new Path2D('M-52-26H48L66-31 56-12 44 46C40 58-40 58-44 46Z'))
        ctx.fillStyle = c.cor('bg4', 1)
        ctx.fillRect(-52, -4, 106, 5)
        ctx.fillRect(-47, 26, 95, 5)
        ctx.fillStyle = c.cor('fg3', 0.9)
        for (let i = 0; i < 7; i++) {
          ctx.beginPath()
          ctx.arc(-44 + i * 14.6, -1.5, 1.7, 0, 7)
          ctx.arc(-40 + i * 13.4, 28.5, 1.6, 0, 7)
          ctx.fill()
        }
        const boca = ctx.createLinearGradient(-50, 0, 60, 0)
        boca.addColorStop(0, c.cor('blood', 1))
        boca.addColorStop(0.7, c.cor('gold2', 1))
        boca.addColorStop(1, c.cor('blood2', 1))
        ctx.fillStyle = boca
        ctx.beginPath()
        ctx.ellipse(3, -27, 51, 6.4, -0.03, 0, 7)
        ctx.fill()
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = f * 0.8 * denso
        ctx.drawImage(vivo, -86, -78, 176, 104)
        ctx.restore()
        fogo.passa(ctx, dt, h)
      },
    },
    {
      dura: 14,
      som: [0.05, 0.3, 0.55].map((em) => ({
        em,
        vol: 0.08,
        faz: (s) => {
          for (let i = 0; i < 26; i++)
            s.chiado(i * 0.115 + sorte(0, 0.05), 0.05, sorte(0.3, 0.9), 3600, 'bandpass', 1.6)
          s.nota(100, 0, 3, 0.25, 'sawtooth')
        },
      })),
      comeca() {
        solda = []
        fogo.zera()
      },
      desenha({ ctx, w, h, dt, t, p, lado }) {
        const u = entre(p, 0.05, 0.05) + Math.max(0, Math.min(1, (p - 0.06) / 0.7))
        const anda = Math.min(1, u)
        const lx = lado > 0 ? 34 : w - 34
        const alto = h * 0.13
        const total = h * 0.74 + w * 0.3
        const s = anda * total
        const canto = h * 0.74
        const em = (q: number): Ponto => (q < canto ? [lx, alto + q] : [lx + lado * (q - canto), alto + canto])
        const [x, y] = em(s)
        const ligado = p > 0.06 && p < 0.76
        if (ligado && (!solda.length || Math.hypot(x - solda.at(-1)!.x, y - solda.at(-1)!.y) > 5))
          solda.push({ x, y, q: 1 })
        const f = entre(p, 1, 0.9)
        for (const o of solda) o.q = Math.max(0, o.q - dt * 0.42)
        ctx.lineCap = 'round'
        for (const o of solda) {
          cordao(ctx, o, f)
        }
        if (ligado) {
          arco(ctx, x, y, Math.min(w, h) * 0.5, t)
          if (sorte() < dt * 40) fogo.solta(x, y, Math.round(sorte(2, 7)), 430, 1.5, lado > 0 ? -0.7 : -2.44)
        }
        fogo.passa(ctx, dt, h)
      },
    },
  )

  return (dt: number, w: number, h: number, t: number): void => {
    if (w > 600) {
      const k = Math.max(0.8, Math.min(1.2, h / 850))
      for (const [i, img] of correntes.entries()) {
        const x = [0.022, 0.058, 0.978, 0.945][i]! * w
        c.ctx.save()
        c.ctx.globalAlpha = c.claro ? 0.3 : 0.82
        c.ctx.translate(x, -12)
        c.ctx.rotate(Math.sin(t * (0.5 + i * 0.07) + fases[i]!) * 0.022)
        c.ctx.drawImage(img, -30 * k, 0, 60 * k, img.height * k)
        c.ctx.restore()
      }
    }
    passa(dt, w, h, t)
  }
}
