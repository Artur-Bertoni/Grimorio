import { cruza } from '@/immersion/kit/figures'
import { comoDeNoite, luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- ROLO DE VAPOR ---------- */

function rolo(c: ContextoAmbiente): HTMLCanvasElement[] {
  const claro = c.claro ? 'bg2' : 'fg2'
  const sombra = 'line2'
  const a = nevoa(c, claro, 64)
  const b = nevoa(c, sombra, 64)
  return Array.from({ length: 4 }, () =>
    tela(220, 220, (g) => {
      for (let i = 0; i < 34; i++) {
        const an = sorte(0, 6.28)
        const d = sorte(0, 1) ** 0.6 * 62
        const s = sorte(46, 92)
        const x = 110 + Math.cos(an) * d
        const y = 110 + Math.sin(an) * d
        g.globalAlpha = 0.42
        g.drawImage(b, x - s / 2 + 7, y - s / 2 + 10, s, s)
        g.globalAlpha = 0.34
        g.drawImage(a, x - s / 2 - 4, y - s / 2 - 7, s * 0.92, s * 0.92)
      }
    }),
  )
}

function metal(
  g: CanvasRenderingContext2D,
  c: ContextoAmbiente,
  y0: number,
  y1: number,
  cor: 'gold' | 'line2' = 'line2',
): CanvasGradient {
  const v = g.createLinearGradient(0, y0, 0, y1)
  v.addColorStop(0, c.cor('bg4', 1))
  v.addColorStop(0.16, c.cor(cor === 'gold' ? 'gold2' : 'fg3', 1))
  v.addColorStop(0.3, c.cor(cor, 1))
  v.addColorStop(0.62, c.cor('bg3', 1))
  v.addColorStop(0.9, c.cor('bg', 1))
  v.addColorStop(1, c.cor(cor, 0.9))
  return v
}

/* ---------- A LOCOMOTIVA ---------- */

function rodas(g: CanvasRenderingContext2D, c: ContextoAmbiente, gira: number): void {
  const roda = (x: number, r: number, n: number) => {
    g.save()
    g.translate(x, -r)
    g.rotate(gira * (20 / r))
    g.strokeStyle = c.cor('fg3', 1)
    g.lineWidth = 3
    g.beginPath()
    g.arc(0, 0, r - 1.5, 0, 7)
    g.stroke()
    g.strokeStyle = c.cor('gold', 0.9)
    g.lineWidth = 1.5
    g.beginPath()
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3)
      g.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3))
    }
    g.stroke()
    g.fillStyle = c.cor('gold2', 1)
    g.beginPath()
    g.arc(0, 0, 3.6, 0, 7)
    g.fill()
    g.restore()
  }
  for (const x of [-66, -20, 26]) roda(x, 21, 12)
  for (const x of [70, 96]) roda(x, 11, 8)
  const bx = Math.cos(gira) * 12
  const by = Math.sin(gira) * 12 - 21
  g.strokeStyle = c.cor('fg2', 1)
  g.lineWidth = 3.4
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(-66 + bx, by)
  g.lineTo(26 + bx, by)
  g.moveTo(-20 + bx, by)
  g.lineTo(80 + Math.cos(gira) * 9, -27)
  g.stroke()
}

function locomotiva(g: CanvasRenderingContext2D, c: ContextoAmbiente): void {
  g.fillStyle = metal(g, c, -78, -34)
  g.beginPath()
  g.roundRect(-44, -78, 160, 44, 7)
  g.fill()
  g.fillStyle = c.cor('gold', 1)
  for (const x of [-26, 8, 42, 76]) {
    g.fillStyle = metal(g, c, -80, -33, 'gold')
    g.fillRect(x, -79, 4, 46)
  }
  g.fillStyle = metal(g, c, -76, -36, 'gold')
  g.beginPath()
  g.roundRect(108, -80, 13, 48, 5)
  g.fill()
  g.fillStyle = metal(g, c, -120, -78)
  g.fill(new Path2D('M88-78C90-96 86-108 82-118H108C104-108 100-96 102-78Z'))
  g.fillStyle = c.cor('gold', 1)
  g.fillRect(80, -121, 30, 4.4)
  g.fillStyle = metal(g, c, -98, -76, 'gold')
  g.fill(new Path2D('M30-78C29-92 34-98 42-98 50-98 55-92 54-78Z'))
  g.fill(new Path2D('M-8-78C-9-88-5-93 1-93 7-93 11-88 10-78Z'))
  g.fillRect(-1, -100, 4, 8)
  g.fillStyle = metal(g, c, -116, -28)
  g.beginPath()
  g.moveTo(-104, -30)
  g.lineTo(-104, -106)
  g.lineTo(-44, -106)
  g.lineTo(-44, -30)
  g.fill()
  g.fillStyle = c.cor('bg4', 1)
  g.fill(new Path2D('M-112-106C-96-116-54-116-36-106L-37-101H-111Z'))
  g.fillStyle = c.cor('gold2', 0.95)
  g.beginPath()
  g.roundRect(-94, -96, 17, 24, 3)
  g.roundRect(-71, -96, 17, 24, 3)
  g.fill()
  g.strokeStyle = c.cor('gold', 0.75)
  g.lineWidth = 1.2
  g.strokeRect(-99, -66, 50, 30)
  g.fillStyle = metal(g, c, -34, -18)
  g.fillRect(-112, -34, 232, 9)
  g.fillStyle = c.cor('gold', 0.8)
  g.fillRect(-112, -34, 232, 1.4)
  g.fillStyle = metal(g, c, -38, -16)
  g.beginPath()
  g.roundRect(68, -40, 30, 20, 4)
  g.fill()
  g.fillStyle = c.cor('fg3', 1)
  g.fill(new Path2D('M118-25L146-4H140L114-18ZM118-25L134-4H128L112-20Z'))
  g.fillStyle = metal(g, c, -92, -76, 'gold')
  g.beginPath()
  g.roundRect(112, -92, 13, 14, 4)
  g.fill()
}

function carga(g: CanvasRenderingContext2D, c: ContextoAmbiente, n: number): void {
  g.fillStyle = metal(g, c, -84, -26)
  g.beginPath()
  if (n === 0) {
    g.moveTo(-76, -66)
    g.lineTo(76, -66)
    g.lineTo(72, -28)
    g.lineTo(-72, -28)
  } else g.roundRect(-84, -86, 168, 58, 5)
  g.fill()
  if (n === 0) {
    g.fillStyle = c.cor('bg', 1)
    g.fill(new Path2D('M-72-64C-62-78-48-74-40-82-28-90-12-80 0-86 16-92 30-78 44-80 58-80 68-72 72-64Z'))
  } else {
    g.fillStyle = c.cor('bg4', 1)
    g.fill(new Path2D('M-90-84C-60-96 60-96 90-84L89-80H-89Z'))
    g.fillStyle = c.cor('gold2', 0.9)
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      g.roundRect(-74 + i * 26, -74, 17, 22, 3)
      g.fill()
    }
    g.fillStyle = c.cor('gold', 0.75)
    g.fillRect(-84, -46, 168, 1.6)
  }
  g.fillStyle = c.cor('bg4', 1)
  g.fillRect(-96, -28, 192, 6)
  for (const x of [-60, -36, 36, 60]) {
    g.fillStyle = c.cor('bg', 1)
    g.beginPath()
    g.arc(x, -10, 10.6, 0, 7)
    g.fill()
    g.strokeStyle = c.cor('fg3', 0.9)
    g.lineWidth = 2.2
    g.beginPath()
    g.arc(x, -10, 9, 0, 7)
    g.stroke()
    g.fillStyle = c.cor('gold', 1)
    g.beginPath()
    g.arc(x, -10, 2.6, 0, 7)
    g.fill()
  }
}

/* ---------- O DIRIGIVEL ---------- */

function dirigivel(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(680, 330, (g) => {
    g.scale(2, 2)
    g.translate(170, 64)
    const balao = new Path2D('M-150 0C-140-34-70-54 0-54 74-54 136-34 150 0 136 34 74 54 0 54-70 54-140 34-150 0Z')
    g.fillStyle = c.cor('bg4', 1)
    g.fill(new Path2D('M-128-14L-166-46-160-8-166 0-160 8-166 46-128 14Z'))
    const v = g.createRadialGradient(24, -40, 8, 0, 0, 160)
    v.addColorStop(0, c.cor('gold2', 1))
    v.addColorStop(0.3, c.cor('gold', 1))
    v.addColorStop(0.62, c.cor('line2', 1))
    v.addColorStop(1, c.cor('bg', 1))
    g.fillStyle = v
    g.fill(balao)
    g.save()
    g.clip(balao)
    g.strokeStyle = c.cor('bg', 0.42)
    g.lineWidth = 1
    for (let i = -6; i <= 6; i++) {
      g.beginPath()
      g.ellipse(0, 0, 150, Math.abs(i) * 9, 0, i < 0 ? Math.PI : 0, i < 0 ? Math.PI * 2 : Math.PI)
      g.stroke()
    }
    for (let x = -120; x <= 120; x += 30) {
      g.beginPath()
      g.ellipse(x * 1.02, 0, 7, 56, 0, x < 0 ? 1.57 : -1.57, x < 0 ? 4.71 : 1.57)
      g.stroke()
    }
    const s = g.createLinearGradient(0, -20, 0, 56)
    s.addColorStop(0, c.cor('bg', 0))
    s.addColorStop(1, c.cor('bg', 0.75))
    g.fillStyle = s
    g.fillRect(-160, -20, 320, 80)
    g.restore()
    g.strokeStyle = c.cor('fg3', 0.7)
    g.lineWidth = 0.8
    g.beginPath()
    for (let i = -4; i <= 4; i++) {
      g.moveTo(i * 17, 53 - Math.abs(i) * 0.7)
      g.lineTo(i * 11, 74)
    }
    g.stroke()
    g.fillStyle = metal(g, c, 72, 96, 'gold')
    g.fill(new Path2D('M-54 72H50C60 74 64 80 60 88 54 95 44 96 34 96H-40C-52 95-58 86-54 72Z'))
    g.fillStyle = c.cor('gold2', 1)
    for (let i = 0; i < 7; i++) {
      g.beginPath()
      g.roundRect(-42 + i * 13, 77, 8, 8, 2)
      g.fill()
    }
    g.fillStyle = c.cor('fg3', 1)
    g.fillRect(-72, 82, 20, 3)
  })
}

export function maquinas(c: ContextoAmbiente) {
  const escuro = comoDeNoite(c)
  const rolos = rolo(c)
  const brasa = nevoa(c, 'gold')
  const farol = luz(c, 'gold2', 1, 64)
  const navio = dirigivel(escuro)
  const junto = c.claro ? 'source-over' : 'lighter'
  const denso = c.claro ? 0.45 : 1
  type Sopro = {
    x: number
    y: number
    vx: number
    vy: number
    r: number
    v: number
    vida: number
    a: number
    i: number
  }
  let sopros: Sopro[] = []
  let sobra = 0

  const sopra = (x: number, y: number, vx: number, vy: number, r: number, vida: number) => {
    if (sopros.length < 150)
      sopros.push({ x, y, vx, vy, r, v: vida, vida, a: sorte(0, 6.28), i: Math.floor(sorte(0, 4)) })
  }
  const passaSopros = (ctx: CanvasRenderingContext2D, dt: number, t: number, cresce: number, alfa: number) => {
    for (const s of sopros) {
      s.v -= dt
      s.x += (s.vx + Math.sin(t * 0.9 + s.a) * 16) * dt
      s.y += s.vy * dt
      s.vy *= 1 - dt * 0.24
      s.r += cresce * dt
      if (s.v <= 0) continue
      const u = s.v / s.vida
      ctx.save()
      ctx.translate(s.x, s.y)
      ctx.rotate(s.a + (1 - u) * 1.2 * (s.i % 2 ? 1 : -1))
      ctx.globalAlpha = Math.min(1, (1 - u) * 7) * u ** 0.8 * alfa
      ctx.drawImage(rolos[s.i] as HTMLCanvasElement, -s.r, -s.r, s.r * 2, s.r * 2)
      ctx.restore()
    }
    sopros = sopros.filter((s) => s.v > 0)
  }

  return passagem(
    c,
    {
      dura: 13,
      som: [
        { em: 0.03, vol: 0.13, faz: (s) => s.chiado(0, 5.5, 0.6, 2600, 'highpass') },
        { em: 0.05, vol: 0.09, faz: (s) => s.chiado(0, 6, 0.5, 210, 'lowpass') },
      ],
      comeca() {
        sopros = []
        sobra = 0
      },
      desenha({ ctx, w, h, t, dt, p, sorteio }) {
        const x = w * (sorteio < 0.5 ? 0.16 + sorteio * 0.3 : 0.62 + (sorteio - 0.5) * 0.44)
        const k = Math.max(0.75, h / 820)
        const jorra = entre(p, 0.02, 0.1) * entre(p, 0.68, 0.56)
        sobra += dt * 26 * jorra
        while (sobra >= 1) {
          sobra--
          sopra(
            x + sorte(-15, 15) * k,
            h + 20,
            sorte(-26, 26) * k,
            -sorte(210, 330) * k,
            sorte(38, 66) * k,
            sorte(3.4, 5.4),
          )
        }
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = jorra * 0.5 * denso
        ctx.drawImage(brasa, x - 210 * k, h - 190 * k, 420 * k, 300 * k)
        ctx.globalCompositeOperation = 'source-over'
        passaSopros(ctx, dt, t, 46 * k, c.claro ? 0.5 : 0.62)
        ctx.globalCompositeOperation = junto
        for (let i = 0; i < 22; i++) {
          const u = (t * (0.5 + (i % 5) * 0.09) + i * 0.317) % 1
          const s = (2.4 + (i % 3)) * k * (1 - u * 0.5)
          ctx.globalAlpha = jorra * (1 - u) * 0.9 * denso
          ctx.drawImage(
            farol,
            x + Math.sin(i * 7.1 + u * 4) * (20 + u * 130) * k - s * 2,
            h - u * h * 0.62 - s * 2,
            s * 4,
            s * 4,
          )
        }
      },
    },
    {
      dura: 19,
      som: [
        ...Array.from({ length: 22 }, (_, i) => ({
          em: 0.04 + i * 0.041,
          vol: 0.09,
          faz: (s: {
            chiado: (i: number, d: number, v: number, f: number, t?: BiquadFilterType, q?: number) => void
          }) => {
            s.chiado(0, 0.16, 0.8, 620, 'bandpass', 1.1)
            s.chiado(0.19, 0.13, 0.5, 480, 'bandpass', 1.1)
          },
        })),
        {
          em: 0.36,
          vol: 0.1,
          faz: (s) => [466, 587, 698].forEach((f) => s.nota(f, 0, 1.5, 0.3, 'triangle', f * 0.98)),
        },
      ],
      comeca() {
        sopros = []
        sobra = 0
      },
      desenha(q) {
        const { ctx, w, h, t, dt, p, lado } = q
        const k = Math.max(0.85, Math.min(1.35, h / 760))
        const y = h * 0.965
        const l = 198 * k
        const n = 5
        const x = cruza(q, n * l * 1.25) + lado * n * l * 0.4
        const f = ida(p, 0.06, 0.94)
        ctx.globalAlpha = f * (c.claro ? 0.5 : 1)
        ctx.fillStyle = c.cor('bg4', 1)
        ctx.fillRect(0, y, w, 3.4 * k)
        for (let i = 0; i < w / (22 * k); i++) ctx.fillRect(i * 22 * k, y + 3 * k, 12 * k, 5 * k)
        sobra += dt * 7
        while (sobra >= 1) {
          sobra--
          sopra(
            x + lado * 95 * k,
            y - 122 * k,
            -lado * sorte(40, 90) * k,
            -sorte(60, 110) * k,
            sorte(16, 26) * k,
            sorte(3.2, 4.8),
          )
        }
        passaSopros(ctx, dt, t, 30 * k, c.claro ? 0.4 : 0.55)
        const treme = Math.sin(t * 19) * 0.5
        ctx.globalAlpha = c.claro ? 0.85 : 1
        for (let i = 1; i < n; i++) {
          ctx.save()
          ctx.translate(x - lado * (i * l - 12 * k), y + Math.sin(t * 17 + i) * 0.4)
          ctx.scale(lado * k, k)
          carga(ctx, escuro, i === 1 ? 0 : 1)
          ctx.globalCompositeOperation = junto
          ctx.globalAlpha = 0.24 * denso
          if (i > 1) ctx.drawImage(brasa, -110, -120, 220, 110)
          ctx.restore()
        }
        ctx.save()
        ctx.translate(x, y + treme * 0.6)
        ctx.scale(lado * k, k)
        locomotiva(ctx, escuro)
        rodas(ctx, escuro, t * 7)
        ctx.globalCompositeOperation = junto
        const g = ctx.createLinearGradient(122, 0, 480, 0)
        g.addColorStop(0, c.cor('gold2', 0.5 * denso))
        g.addColorStop(1, c.cor('gold', 0))
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(122, -87)
        ctx.lineTo(480, -160)
        ctx.lineTo(480, -8)
        ctx.lineTo(122, -82)
        ctx.fill()
        ctx.globalAlpha = denso
        ctx.drawImage(farol, 98, -110, 50, 50)
        ctx.globalAlpha = (0.55 + Math.sin(t * 11) * 0.12) * denso
        ctx.drawImage(brasa, -122, -134, 96, 96)
        ctx.drawImage(brasa, -92, -36, 78, 44)
        ctx.restore()
      },
    },
    {
      dura: 40,
      som: [0.12, 0.45].map((em) => ({
        em,
        vol: 0.07,
        faz: (s) => {
          s.chiado(0, 7, 0.4, 170, 'lowpass')
          s.nota(87, 0, 6, 0.3, 'triangle', 83)
        },
      })),
      desenha(q) {
        const { ctx, h, t, p, lado } = q
        const k = Math.max(0.8, Math.min(1.5, h / 640))
        const x = cruza(q, 420 * k)
        const y = h * 0.27 + Math.sin(t * 0.5) * 9
        const f = ida(p, 0.06, 0.94)
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = 0.34 * f * denso
        ctx.drawImage(brasa, x - 270 * k, y - 130 * k, 540 * k, 300 * k)
        ctx.globalCompositeOperation = 'source-over'
        ctx.translate(x, y)
        ctx.rotate(Math.sin(t * 0.4) * 0.02)
        ctx.scale(lado * k, k)
        ctx.globalAlpha = f * (c.claro ? 0.8 : 1)
        ctx.drawImage(navio, -170, -64, 340, 165)
        ctx.strokeStyle = c.cor('fg2', 0.55)
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.ellipse(-73, 83, 1.6, 15 * Math.abs(Math.sin(t * 24)) + 2, 0, 0, 7)
        ctx.stroke()
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = f * 0.6 * denso
        ctx.drawImage(farol, 48, 72, 24, 24)
        ctx.globalAlpha = f * 0.28 * denso
        const g = ctx.createLinearGradient(56, 90, 150, 260)
        g.addColorStop(0, c.cor('gold2', 0.7))
        g.addColorStop(1, c.cor('gold2', 0))
        ctx.fillStyle = g
        const a = Math.sin(t * 0.6) * 40
        ctx.beginPath()
        ctx.moveTo(56, 90)
        ctx.lineTo(70 + a, 280)
        ctx.lineTo(150 + a, 280)
        ctx.lineTo(62, 90)
        ctx.fill()
      },
    },
  )
}
