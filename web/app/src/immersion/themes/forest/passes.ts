import { anda, CERVO, cruza, passaro, RAPOSA, semente, vulto } from '@/immersion/kit/figures'
import { presenca } from '@/immersion/kit/ground'
import { tela } from '@/immersion/kit/paint'
import { ida, passagem, type Cruzando } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- VINHAS NAS BORDAS ---------- */

type Vinha = { img: HTMLCanvasElement; x: number; l: number; larg: number; fase: number; vira: number }

function folha(g: CanvasRenderingContext2D, s: number, claro: string, escuro: string, veio: string): void {
  const v = g.createLinearGradient(0, -s * 0.5, 0, s * 0.5)
  v.addColorStop(0, claro)
  v.addColorStop(0.48, claro)
  v.addColorStop(0.52, escuro)
  v.addColorStop(1, escuro)
  g.fillStyle = v
  g.beginPath()
  g.moveTo(0, 0)
  g.bezierCurveTo(s * 0.12, -s * 0.52, s * 0.62, -s * 0.46, s * 1.12, 0)
  g.bezierCurveTo(s * 0.62, s * 0.46, s * 0.12, s * 0.52, 0, 0)
  g.fill()
  g.strokeStyle = veio
  g.lineWidth = 0.7
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(s * 1.02, 0)
  for (const u of [0.3, 0.52, 0.72]) {
    g.moveTo(s * u, 0)
    g.lineTo(s * (u + 0.16), -s * 0.2)
    g.moveTo(s * u, 0)
    g.lineTo(s * (u + 0.16), s * 0.2)
  }
  g.stroke()
}

function haste(c: ContextoAmbiente, l: number, r: () => number): HTMLCanvasElement {
  const larg = 110
  return tela(larg * c.dpr, l * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    const m = larg / 2
    const f = r() * 6
    const eixo = (y: number) => m + Math.sin(y / 46 + f) * 11 + Math.sin(y / 19 + f * 2) * 3
    g.lineCap = 'round'
    for (const [cor, w, dx] of [
      [c.cor('blood-dim', 1), 4.2, 0],
      [c.cor('blood', 0.9), 1.5, -0.8],
    ] as const) {
      g.strokeStyle = cor
      g.lineWidth = w
      g.beginPath()
      for (let y = 0; y <= l - 10; y += 5) g.lineTo(eixo(y) + dx, y)
      g.stroke()
    }
    const tons = [
      [c.cor('blood', 1), c.cor('blood-dim', 1)],
      [c.cor('ok', 0.72), c.cor('blood', 0.95)],
      [c.cor('blood2', 0.62), c.cor('blood', 1)],
    ] as const
    for (let y = 8, i = 0; y < l - 12; y += 9 + r() * 10, i++) {
      const ponta = 1 - (y / l) * 0.5
      const lado = i % 2 ? 1 : -1
      const [a, b] = tons[Math.floor(r() * 3)] ?? tons[0]
      g.save()
      g.translate(eixo(y), y)
      g.rotate((lado > 0 ? 0 : Math.PI) + lado * (0.35 + r() * 0.75))
      folha(g, (15 + r() * 13) * ponta, a, b, c.cor('bg', 0.42))
      g.restore()
      if (r() < 0.16) {
        g.strokeStyle = c.cor('blood2', 0.7)
        g.lineWidth = 1
        g.beginPath()
        const x = eixo(y)
        for (let k = 0; k < 26; k++) {
          const raio = 7 * (1 - k / 30)
          g.lineTo(x - lado * (12 + Math.cos(k * 0.5) * raio), y + 12 + Math.sin(k * 0.5) * raio)
        }
        g.stroke()
      }
    }
  })
}

export function vinhas(c: ContextoAmbiente) {
  let feitas: Vinha[] = []
  let medida = ''
  const cede = presenca(0.42)
  function mede(w: number, h: number): void {
    const m = Math.round(w) + 'x' + Math.round(h)
    if (m === medida) return
    medida = m
    const r = semente(913)
    const [n, vao] = w < 700 ? [2, 14] : [Math.min(6, 3 + Math.round(w / 900)), 27]
    feitas = []
    for (const [lado, vira] of [
      [0, 1],
      [1, -1],
    ] as const)
      for (let i = 0; i < n; i++) {
        const l = h * (i === 0 ? 0.94 : 0.74 - i * (0.5 / n) + r() * 0.12)
        const dentro = i * vao + r() * 10 - 6
        feitas.push({
          img: haste(c, l, r),
          x: w * lado + dentro * vira,
          l,
          larg: 110,
          fase: r() * 6,
          vira,
        })
      }
  }
  return (dt: number, w: number, h: number, t: number): void => {
    if (w < innerWidth * 0.8 || h < 360) return
    mede(w, h)
    const { ctx } = c
    for (const [i, v] of feitas.entries()) {
      ctx.save()
      const livre = cede('v' + i, { x: v.x - 26, y: 64, w: 52, h: Math.max(40, v.l - 64) }, t, dt)
      ctx.globalAlpha = ((c.claro ? 0.62 : 0.86) - (i % 3) * 0.14) * livre
      ctx.translate(v.x, 0)
      ctx.transform(1, 0, Math.sin(t * 0.42 + v.fase) * 0.022, 1, 0, 0)
      ctx.scale(v.vira, 1)
      ctx.drawImage(v.img, -v.larg / 2, 0, v.larg, v.l)
      ctx.restore()
    }
  }
}

/* ---------- OS ANIMAIS QUE PASSAM ---------- */

export function animais(c: ContextoAmbiente) {
  const contraLuz = vulto(c, { halo: 'blood2', fio: 'blood2', forca: 0.3 })
  const noCeu = vulto(c, { halo: 'ok', fio: 'blood2', forca: 0.17 })
  const chao = (h: number) => h * 0.965

  function cervo({ ctx, w, h, p, lado }: Cruzando, tam: number, x: number, fase: number, alfa: number, some = 1): void {
    const k = tam / 200
    const olha = ida((p * 3) % 1, 0.4, 0.5) * 0.4
    ctx.lineCap = 'round'
    ctx.lineWidth = 2.6
    contraLuz(
      ctx,
      { x, y: chao(h), k, lado, alfa: alfa * some, halo: Math.min(w * 0.3, tam * 1.5), sobe: tam * 0.4 },
      () => anda(ctx, CERVO, fase, olha),
    )
  }

  return passagem(
    c,
    {
      dura: 34,
      desenha(q) {
        const tam = Math.max(150, Math.min(270, q.h * 0.27))
        const f = ida(q.p, 0.05, 0.95)
        const x = cruza(q, tam)
        cervo(q, tam * 0.66, x - q.lado * tam * 1.15, q.t * 3.6 + 2, f * 0.85)
        cervo(q, tam, x, q.t * 3, f)
      },
    },
    {
      dura: 15,
      desenha({ ctx, w, h, t, p, lado, sorteio }) {
        const f = ida(p, 0.06, 0.94)
        const n = 7
        for (let i = 0; i < n; i++) {
          const atraso = Math.abs(i - 2) * 0.034 + (i % 2) * 0.012
          const pp = p * 1.22 - atraso
          const x = lado > 0 ? w * (pp * 1.1 - 0.06) : w * (1.06 - pp * 1.1)
          const y = h * (0.2 + sorteio * 0.14) + (i - 2) * 26 + Math.sin(t * 0.7 + i) * 9 - p * h * 0.07
          const bate = t * (7.4 + (i % 3) * 0.5) + i * 1.9
          noCeu(ctx, { x, y, k: 0.92 + (i % 3) * 0.16, lado, alfa: f * 0.92, halo: 52 }, () => passaro(ctx, bate, 4))
        }
      },
    },
    {
      dura: 13,
      desenha(q) {
        const { ctx, w, h, t, p, lado } = q
        const tam = Math.max(120, Math.min(190, h * 0.18))
        const x = cruza(q, tam)
        contraLuz(
          ctx,
          {
            x,
            y: chao(h) + 4,
            k: tam / 150,
            lado,
            alfa: ida(p, 0.06, 0.94),
            halo: Math.min(w * 0.26, tam * 1.4),
            sobe: tam * 0.2,
          },
          () => anda(ctx, RAPOSA, t * 9.5, 0.06, 5),
        )
      },
    },
  )
}
