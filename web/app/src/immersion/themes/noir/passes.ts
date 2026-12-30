import { cruza, fita, semente, type Ponto } from '@/immersion/kit/figures'
import { comoDeNoite, nevoa, sorte } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- O CARRO ---------- */

const LATARIA = new Path2D(
  'M-150-22C-153-34-148-44-136-49-124-54-108-56-94-58-84-74-66-88-42-91-18-94 10-93 28-86 40-80 48-70 54-61 80-60 108-58 128-53 142-49 150-40 151-28L150-18 134-17C132-40 96-44 88-17L-74-17C-78-44-116-42-120-16L-146-16Z',
)
const VIDROS = new Path2D(
  'M-82-60C-74-74-60-82-42-84L-40-60ZM-34-84C-22-86-12-86-4-85L-4-60H-34ZM3-85C14-85 24-80 32-73 38-68 41-64 42-60L3-60Z',
)
const PARALAMA = new Path2D(
  'M78-17C80-38 92-50 112-50 130-49 140-36 143-20L134-17C130-38 96-42 88-17ZM-130-16C-130-40-116-51-97-51-78-50-68-38-65-18L-74-17C-78-42-116-42-120-16Z',
)

function carro(g: CanvasRenderingContext2D, c: ContextoAmbiente, gira: number): void {
  const corpo = g.createLinearGradient(0, -94, 0, -14)
  corpo.addColorStop(0, c.cor('line2', 1))
  corpo.addColorStop(0.18, c.cor('bg4', 1))
  corpo.addColorStop(0.42, c.cor('bg2', 1))
  corpo.addColorStop(0.48, c.cor('fg3', 0.9))
  corpo.addColorStop(0.54, c.cor('bg3', 1))
  corpo.addColorStop(1, c.cor('bg', 1))
  g.fillStyle = corpo
  g.fill(LATARIA)
  const vidro = g.createLinearGradient(-80, -86, 40, -58)
  vidro.addColorStop(0, c.cor('bg', 1))
  vidro.addColorStop(0.45, c.cor('fg3', 0.55))
  vidro.addColorStop(0.55, c.cor('bg', 1))
  vidro.addColorStop(1, c.cor('bg', 1))
  g.fillStyle = vidro
  g.fill(VIDROS)
  const asa = g.createLinearGradient(0, -52, 0, -16)
  asa.addColorStop(0, c.cor('fg3', 1))
  asa.addColorStop(0.3, c.cor('bg4', 1))
  asa.addColorStop(1, c.cor('bg', 1))
  g.fillStyle = asa
  g.fill(PARALAMA)
  g.strokeStyle = c.cor('fg2', 0.5)
  g.lineWidth = 0.9
  g.stroke(new Path2D('M-88-60C-78-78-62-89-42-91-18-94 10-93 28-86M56-60C84-60 112-57 132-51M-60-32H72'))
  g.strokeStyle = c.cor('bg', 0.9)
  g.stroke(new Path2D('M-37-58V-20M0-58V-20M50-60C54-44 54-30 52-19'))
  g.fillStyle = c.cor('fg2', 0.9)
  g.fillRect(-30, -50, 7, 1.6)
  g.fillRect(6, -50, 7, 1.6)
  for (const x of [111, -97]) {
    g.save()
    g.translate(x, -17)
    g.fillStyle = c.cor('bg', 1)
    g.beginPath()
    g.arc(0, 0, 18, 0, 7)
    g.fill()
    const calota = g.createRadialGradient(-3, -4, 1, 0, 0, 11)
    calota.addColorStop(0, c.cor('fg', 0.95))
    calota.addColorStop(0.5, c.cor('fg3', 1))
    calota.addColorStop(1, c.cor('bg4', 1))
    g.fillStyle = calota
    g.beginPath()
    g.arc(0, 0, 10.5, 0, 7)
    g.fill()
    g.rotate(gira)
    g.strokeStyle = c.cor('bg', 0.7)
    g.lineWidth = 1.3
    for (let i = 0; i < 3; i++) {
      g.rotate(2.0944)
      g.beginPath()
      g.moveTo(4, 0)
      g.lineTo(10, 0)
      g.stroke()
    }
    g.restore()
  }
  g.fillStyle = c.cor('fg2', 1)
  g.beginPath()
  g.ellipse(146, -40, 3.4, 6.4, -0.1, 0, 7)
  g.fill()
  g.fillStyle = c.cor('blood2', 1)
  g.beginPath()
  g.ellipse(-148, -37, 2, 4.4, 0.1, 0, 7)
  g.fill()
  g.fillStyle = c.cor('fg3', 0.8)
  g.fillRect(138, -23, 17, 4)
  g.fillRect(-156, -23, 14, 4)
}

/* ---------- O HOMEM DE CHAPEU ---------- */

const CASACO = new Path2D(
  'M-10-146C-20-143-25-134-26-122-28-100-25-88-24-78-28-60-32-44-33-34L-6-30 22-33C22-50 19-64 17-80 20-96 21-112 18-126 15-138 8-145-2-147Z',
)
const GOLA = new Path2D('M-13-146C-15-154-13-160-8-163L10-157C9-150 8-146 12-139L2-132-12-140Z')
const ROSTO = new Path2D('M-9-172C-9-182 9-184 12-174L13-168 16.5-163 13-161 12.5-156C10-152 4-152 0-153L-8-156Z')
const CHAPEU = new Path2D(
  'M-24-172C-18-177-14-178-11-179-12-190-9-199-2-200 2-198 5-198 9-199 15-196 15-186 15-179 20-178 26-176 29-171 20-172 6-172-6-171-14-170-20-170-24-172Z',
)

function homem(g: CanvasRenderingContext2D, passo: number, anda: number, braco: number): void {
  for (const s of [0, Math.PI]) {
    const a = Math.sin(passo + s) * 0.44 * anda
    const dobra = Math.max(0, Math.cos(passo + s)) * 0.5 * anda
    const jx = -4 + Math.sin(a) * 38
    const jy = -72 + Math.cos(a) * 38
    const px = jx + Math.sin(a - dobra) * 34
    const py = jy + Math.cos(a - dobra) * 34
    fita(
      g,
      [
        [-4, -72],
        [jx, jy],
        [px, py - 3],
        [px + 3, py - 1],
        [px + 13, py],
      ],
      (u) => (u < 0.55 ? 8 - u * 5 : 4.4 - u),
    )
  }
  g.save()
  g.translate(Math.sin(passo) * anda * 1.6, 0)
  g.fill(CASACO)
  g.restore()
  g.fill(GOLA)
  g.fill(ROSTO)
  g.fill(CHAPEU)
  const mx = 6 + braco * 13
  const my = -92 - braco * 64
  fita(
    g,
    [
      [-8, -136],
      [-2 + braco * 6, -112],
      [4 + braco * 12, -110 - braco * 8],
      [mx, my],
    ],
    (u) => 7.4 - u * 3.4,
  )
}

/* ---------- RAIO ---------- */

function ramos(w: number, h: number, r: () => number): Ponto[][] {
  const l: Ponto[][] = []
  const risca = (x: number, y: number, ang: number, passos: number, nivel: number): void => {
    const pts: Ponto[] = [[x, y]]
    for (let i = 0; i < passos; i++) {
      ang += (r() - 0.5) * 0.9
      ang = Math.max(0.5, Math.min(2.64, ang))
      const d = (h / 34) * (0.6 + r())
      x += Math.cos(ang) * d
      y += Math.sin(ang) * d
      pts.push([x, y])
      if (nivel < 2 && r() < 0.24) risca(x, y, ang + (r() < 0.5 ? -0.7 : 0.7), Math.round(passos * 0.36), nivel + 1)
    }
    l[nivel ? 'push' : 'unshift'](pts)
  }
  risca(w * (0.16 + r() * 0.68), -6, 1.57, 28, 0)
  return l
}

function chuvaNoCone(ctx: CanvasRenderingContext2D, lx: number, topo: number, k: number, t: number): void {
  ctx.beginPath()
  for (let i = 0; i < 34; i++) {
    const u = (t * 1.5 + i * 0.137) % 1
    const s = (((i * 53) % 34) / 34 - 0.5) * 2 * (14 + u * 104)
    ctx.moveTo(lx + s * k, topo + u * 318 * k)
    ctx.lineTo(lx + (s - 3) * k, topo + (u * 318 + 13) * k)
  }
  ctx.stroke()
}

function relampago(ctx: CanvasRenderingContext2D, r: Ponto[], tronco: boolean, vivo: number): void {
  for (const [l, a] of [
    [tronco ? 16 : 7, 0.16],
    [tronco ? 3.6 : 1.5, 1],
  ] as const) {
    ctx.globalAlpha = vivo * a
    ctx.lineWidth = l
    ctx.beginPath()
    for (const [x, y] of r) ctx.lineTo(x, y)
    ctx.stroke()
  }
}

function poste(
  ctx: CanvasRenderingContext2D,
  c: ContextoAmbiente,
  lx: number,
  topo: number,
  y: number,
  k: number,
  lado: number,
): void {
  const px = lx + 34 * k * lado
  ctx.fillStyle = c.cor(c.claro ? 'fg3' : 'bg', 1)
  ctx.fillRect(px - 2.6 * k, topo - 8 * k, 5.2 * k, y - topo + 8 * k)
  ctx.fillRect(px - 6 * k, y - 34 * k, 12 * k, 34 * k)
  ctx.beginPath()
  ctx.moveTo(px, topo - 10 * k)
  ctx.quadraticCurveTo(px - lado * 6 * k, topo - 30 * k, lx, topo - 16 * k)
  ctx.lineWidth = 3.4 * k
  ctx.strokeStyle = ctx.fillStyle
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(lx, topo - 3 * k, 19 * k, 14 * k, 0, Math.PI, 0)
  ctx.fill()
}

export function naRua(c: ContextoAmbiente) {
  const escuro = comoDeNoite(c)
  const farol = nevoa(c, 'fg')
  const morno = nevoa(c, 'gold')
  const vermelho = nevoa(c, 'blood2', 64)
  const fumo = nevoa(c, 'fg3', 64)
  const junto = c.claro ? 'source-over' : 'lighter'
  const denso = c.claro ? 0.4 : 1
  let raios: Ponto[][] = []
  let rolos: { em: number; x: number; f: number }[] = []

  return passagem(
    c,
    {
      dura: 12,
      som: [
        {
          em: 0.04,
          vol: 0.12,
          faz: (s) => {
            s.chiado(0, 4.4, 0.4, 520, 'lowpass')
            s.nota(58, 0, 4.2, 0.4, 'sawtooth', 74)
          },
        },
        { em: 0.46, vol: 0.12, faz: (s) => s.chiado(0, 3.4, 0.5, 900, 'bandpass', 0.7) },
      ],
      desenha(q) {
        const { ctx, w, h, t, lado } = q
        const k = Math.max(0.8, Math.min(1.35, h / 700))
        const x = cruza(q, 760 * k)
        const y = h * 0.945
        const perto = Math.exp(-(((x - w / 2) / (w * 0.42)) ** 2))
        ctx.globalCompositeOperation = junto
        const desl = -((x / w) * 2 - 1) * lado * w * 0.3
        for (let i = 0; i < 9; i++) {
          const by = h * (0.1 + i * 0.075)
          const g = ctx.createLinearGradient(w / 2 + desl - w * 0.34, 0, w / 2 + desl + w * 0.34, 0)
          g.addColorStop(0, c.cor('fg2', 0))
          g.addColorStop(0.5, c.cor('fg', 0.13 * denso))
          g.addColorStop(1, c.cor('fg2', 0))
          ctx.fillStyle = g
          ctx.globalAlpha = perto
          ctx.beginPath()
          ctx.moveTo(0, by - h * 0.05)
          ctx.lineTo(w, by + h * 0.05)
          ctx.lineTo(w, by + h * 0.083)
          ctx.lineTo(0, by - h * 0.017)
          ctx.fill()
        }
        ctx.translate(x, y)
        ctx.scale(lado * k, k)
        const feixe = ctx.createLinearGradient(146, 0, 620, 0)
        feixe.addColorStop(0, c.cor('fg', 0.5 * denso))
        feixe.addColorStop(0.3, c.cor('fg2', 0.17 * denso))
        feixe.addColorStop(1, c.cor('fg2', 0))
        ctx.fillStyle = feixe
        ctx.globalAlpha = 1
        ctx.beginPath()
        ctx.moveTo(148, -44)
        ctx.lineTo(620, -120)
        ctx.lineTo(620, 26)
        ctx.lineTo(148, -36)
        ctx.fill()
        ctx.globalCompositeOperation = 'source-over'
        ctx.save()
        ctx.globalAlpha = 0.9
        ctx.fillStyle = c.cor(c.claro ? 'fg3' : 'bg', 0.75)
        ctx.beginPath()
        ctx.ellipse(0, 1, 160, 7, 0, 0, 7)
        ctx.fill()
        ctx.translate(0, 3)
        ctx.scale(1, -0.62)
        ctx.globalAlpha = 0.16
        carro(ctx, escuro, t * 9)
        ctx.restore()
        ctx.globalAlpha = c.claro ? 0.8 : 1
        ctx.save()
        ctx.translate(0, Math.sin(t * 7) * 0.5)
        carro(ctx, escuro, t * 9)
        ctx.restore()
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = denso
        ctx.drawImage(farol, 108, -78, 78, 78)
        ctx.globalAlpha = 0.5 * denso
        ctx.drawImage(farol, 118, -4, 260, 34)
        ctx.globalAlpha = 0.85 * denso
        ctx.drawImage(vermelho, -178, -66, 58, 58)
        ctx.globalAlpha = 0.4 * denso
        ctx.drawImage(vermelho, -230, -2, 130, 26)
        for (let i = 0; i < 9; i++) {
          const u = (t * 2.4 + i / 9) % 1
          ctx.globalAlpha = (1 - u) * 0.16 * denso
          const s = 16 + u * 46
          ctx.drawImage(fumo, -120 - u * 110 - s / 2, -8 - Math.sin(u * 3) * 15 - s / 2, s * 1.6, s * 0.8)
        }
      },
    },
    {
      dura: 30,
      som: [
        ...[0.03, 0.07, 0.11, 0.15, 0.19, 0.23, 0.74, 0.78, 0.82, 0.86].map((em) => ({
          em,
          vol: 0.06,
          faz: (s: {
            chiado: (i: number, d: number, v: number, f: number, t?: BiquadFilterType, q?: number) => void
          }) => s.chiado(0, 0.07, 0.8, 640, 'bandpass', 2.4),
        })),
        {
          em: 0.4,
          vol: 0.1,
          faz: (s) => {
            s.chiado(0, 0.05, 0.9, 3800, 'bandpass', 3)
            s.chiado(0.12, 0.6, 0.35, 2600, 'highpass')
          },
        },
      ],
      comeca() {
        rolos = Array.from({ length: 34 }, (_, i) => ({ em: 0.45 + (i / 34) * 0.3, x: sorte(-6, 6), f: sorte(0, 6) }))
      },
      desenha({ ctx, w, h, t, p, lado: vem, sorteio }) {
        const lado = c.ceu ? -1 : vem
        const k = c.ceu ? h / 1270 : Math.max(0.78, Math.min(1.25, h / 760))
        const f = ida(p, 0.05, 0.95)
        const lx = c.ceu ? w * 0.14 + h * 0.035 : w * (lado > 0 ? 0.76 + sorteio * 0.12 : 0.24 - sorteio * 0.12)
        const y = h * (c.ceu ? 0.916 : 0.965)
        const topo = y - 330 * k
        const treme = 0.94 + Math.sin(t * 31) * 0.02 + (Math.sin(t * 2.3) > 0.985 ? -0.4 : 0)
        ctx.globalCompositeOperation = junto
        const cone = ctx.createLinearGradient(0, topo, 0, y)
        cone.addColorStop(0, c.cor('gold2', 0.42 * denso))
        cone.addColorStop(0.5, c.cor('gold', 0.13 * denso))
        cone.addColorStop(1, c.cor('gold', 0.05 * denso))
        ctx.fillStyle = cone
        ctx.globalAlpha = f * treme
        ctx.beginPath()
        ctx.moveTo(lx - 12 * k, topo)
        ctx.lineTo(lx - 128 * k, y)
        ctx.ellipse(lx, y, 128 * k, 17 * k, 0, Math.PI, 0, true)
        ctx.lineTo(lx + 12 * k, topo)
        ctx.fill()
        ctx.globalAlpha = f * treme * 0.6 * denso
        ctx.drawImage(morno, lx - 175 * k, y - 26 * k, 350 * k, 52 * k)
        ctx.strokeStyle = c.cor('fg2', 0.5)
        ctx.lineWidth = 0.8
        ctx.globalAlpha = f * 0.5
        chuvaNoCone(ctx, lx, topo, k, t)
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = f
        if (!c.ceu) poste(ctx, c, lx, topo, y, k, lado)
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = f * treme * denso
        ctx.drawImage(morno, lx - 58 * k, topo - 56 * k, 116 * k, 116 * k)
        ctx.drawImage(farol, lx - 17 * k, topo - 10 * k, 34 * k, 22 * k)
        ctx.globalCompositeOperation = 'source-over'
        const chega = entre(p, 0.02, 0.3)
        const sai = Math.max(0, (p - 0.72) / 0.28) ** 1.25
        const andando = Math.min(1, Math.min(chega, 1 - chega) * 14 + (sai > 0 ? Math.min(1, sai * 30) : 0))
        const hx = lx + lado * (-14 * k - (1 - chega) * (w * 0.55) - 0) + lado * sai * w * 0.45
        const braco = ida(Math.max(0, Math.min(1, (p - 0.34) / 0.16)), 0.25, 0.8)
        const chama = p > 0.4 && p < 0.452 ? 0.8 + Math.sin(t * 40) * 0.2 : 0
        const luzes = Math.max(0, 1 - Math.abs(hx - lx) / (150 * k))
        const passo = (hx / k) * 0.056
        const poe = (cor: string, dx: number, dy: number, a: number) => {
          ctx.save()
          ctx.translate(hx + dx, y - 1 + dy - Math.abs(Math.sin(passo)) * 1.6 * andando)
          ctx.scale(lado * k, k)
          ctx.fillStyle = cor
          ctx.globalAlpha = a
          homem(ctx, passo * lado, andando, braco)
          ctx.restore()
        }
        if (!c.claro) poe(c.cor('gold2', 1), 0, -1.6, f * (0.24 + luzes * 0.6))
        poe(c.cor(c.claro ? 'fg3' : 'bg', 1), 0, 0, f)
        const bx = hx + lado * 17 * k
        const by = y - 160 * k
        ctx.globalCompositeOperation = junto
        if (chama) {
          ctx.globalAlpha = chama * denso
          ctx.drawImage(morno, bx - 46 * k, by - 44 * k, 92 * k, 92 * k)
          ctx.drawImage(farol, bx - 1 * k, by - 9 * k, 9 * k, 15 * k)
        }
        if (p > 0.43) {
          const traga = 0.55 + Math.max(0, Math.sin(t * 1.1)) * 0.45
          ctx.globalAlpha = f * traga
          ctx.drawImage(vermelho, bx + (lado > 0 ? 0 : -12) * k, by - 5 * k, 12 * k, 12 * k)
        }
        for (const r of rolos) {
          const u = (p - r.em) / 0.17
          if (u <= 0 || u >= 1) continue
          const s = (9 + u * 62) * k
          ctx.globalAlpha = Math.sin(u * Math.PI) * 0.2 * denso
          ctx.drawImage(
            fumo,
            bx + lado * (6 + u * 26) * k + Math.sin(u * 8 + r.f) * 9 * k - s / 2 + r.x,
            by - u * 150 * k - s / 2,
            s,
            s,
          )
        }
      },
    },
    {
      dura: 8,
      som: [
        {
          em: 0.2,
          vol: 0.26,
          faz: (s, k) => {
            s.chiado(0, 0.5, 0.8, 900, 'lowpass')
            s.chiado(0.2, 3.6, 0.7, 150 + k * 40, 'lowpass')
            s.nota(46, 0.1, 3, 0.5, 'sine', 32)
          },
        },
      ],
      comeca(w, h) {
        raios = ramos(w, h * 0.8, semente(sorte(1, 1e6)))
      },
      desenha({ ctx, w, h, p }) {
        const pulso = (em: number, cai: number) => (p < em ? 0 : Math.exp(-(p - em) * cai))
        const b = Math.max(pulso(0.06, 26) * 0.75, pulso(0.14, 10))
        if (b < 0.01) return
        ctx.globalCompositeOperation = junto
        const ceu = ctx.createLinearGradient(0, 0, 0, h)
        ceu.addColorStop(0, c.cor('fg', 0.32 * denso))
        ceu.addColorStop(1, c.cor('fg2', 0.06 * denso))
        ctx.fillStyle = ceu
        ctx.globalAlpha = b
        ctx.fillRect(0, 0, w, h)
        const [x0, y0] = raios[0]?.[8] ?? [w / 2, 0]
        ctx.globalAlpha = b * 0.6 * denso
        ctx.drawImage(farol, x0 - w * 0.32, y0 - w * 0.32, w * 0.64, w * 0.64)
        ctx.lineJoin = 'round'
        ctx.strokeStyle = c.cor(c.claro ? 'fg3' : 'fg', 1)
        const vivo = Math.max(pulso(0.06, 44), pulso(0.14, 17))
        for (const [i, r] of raios.entries()) {
          relampago(ctx, r, i === 0, vivo)
        }
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = c.cor('bg', 1)
        ctx.globalAlpha = b * (c.claro ? 0.15 : 0.62)
        for (let i = 0; i < 15; i++) ctx.fillRect(0, (i / 15) * h, w, h * 0.021)
        ctx.fillRect(w * 0.333, 0, w * 0.011, h)
        ctx.fillRect(w * 0.666, 0, w * 0.011, h)
      },
    },
  )
}
