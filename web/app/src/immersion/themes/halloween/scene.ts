import { fita, semente, type Ponto } from '@/immersion/kit/figures'
import { assenta, duna, presenca } from '@/immersion/kit/ground'
import { luz, nevoa, tela, type Quadro } from '@/immersion/kit/paint'
import { retrato, type Escultura } from '@/immersion/kit/sculpt'
import type { ContextoAmbiente } from '@/immersion/types'
import { ABOBORA } from './sculpture'

/* ---------- A MESMA ABOBORA, NO ESCURO ---------- */

const LANTERNA: Escultura = {
  cores: ['gold', 'gold2', 'gold', 'ok', 'blood'],
  frag: ABOBORA.frag
    .replace('grao(p * 42.0)) * 0.72', 'grao(p * 42.0)) * 0.3')
    .replace('* 0.75 * acesa()', '* 0.13 * acesa()'),
}

/* ---------- O TERRENO DO CEMITERIO ---------- */

const CHAO = { base: 62, onda: 16, f: 2.6 }
const alturaDoChao = (h: number) => Math.max(92, Math.min(170, h * 0.17))
export const chaoEm = (x: number, h: number) => h - alturaDoChao(h) + CHAO.base + duna(x, CHAO.f) * CHAO.onda

function terreno(c: ContextoAmbiente, w: number, alto: number): HTMLCanvasElement {
  return tela(w * c.dpr, (alto + 60) * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    g.translate(0, 60)
    const r = semente(1031)
    const y = (x: number) => CHAO.base + duna(x, CHAO.f) * CHAO.onda
    const terra = c.cor(c.claro ? 'fg3' : 'bg', 1)
    const fio = c.cor('gold', c.claro ? 0.4 : 0.5)
    const cheio = c.claro ? 0.42 : 1

    g.globalAlpha = cheio
    g.lineCap = 'round'
    for (let i = 0, x = w * 0.3; x < w * 0.72; i++, x += 84 + r() * 90) {
      const l = 26 + r() * 14
      const alt = 36 + r() * 24
      const pinta = (cor: string, dx: number, dy: number) => {
        g.save()
        g.translate(x + dx, y(x) + 6 + dy)
        g.rotate(Math.sin(i * 2.3) * 0.1)
        g.fillStyle = cor
        g.beginPath()
        if (i % 3 === 2) {
          g.rect(-3.5, -alt * 1.12, 7, alt * 1.2)
          g.rect(-l * 0.42, -alt * 0.86, l * 0.84, 7)
        } else {
          g.moveTo(-l / 2, 6)
          g.lineTo(-l / 2, -alt + l / 2)
          g.arc(0, -alt + l / 2, l / 2, Math.PI, 0)
          g.lineTo(l / 2, 6)
        }
        g.fill()
        g.restore()
      }
      if (!c.claro) pinta(fio, 1.1, -0.9)
      pinta(terra, 0, 0)
    }

    const solo = () => {
      g.beginPath()
      g.moveTo(-4, alto + 4)
      for (let x = -4; x <= w + 6; x += 6) g.lineTo(x, y(x))
      g.lineTo(w + 6, alto + 4)
      g.closePath()
    }
    solo()
    g.fillStyle = terra
    g.fill()
    g.save()
    solo()
    g.clip()
    for (let i = 0; i < w / 16; i++) {
      const x = r() * w
      const yy = y(x) + 6 + r() * alto
      const v = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      const cor = i % 3 ? 'blood-dim' : 'blood'
      v.addColorStop(0, c.cor(cor, 0.3))
      v.addColorStop(1, c.cor(cor, 0))
      g.save()
      g.translate(x, yy)
      g.scale(30 + r() * 110, 5 + r() * 9)
      g.fillStyle = v
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    g.restore()

    g.globalAlpha = 1
    for (const [cor, n, l, a] of [
      [terra, 1.7, 19, cheio],
      [c.cor('gold', 1), 0.32, 14, c.claro ? 0.25 : 0.3],
    ] as const) {
      g.strokeStyle = cor
      g.globalAlpha = a
      g.lineWidth = 1.3
      g.beginPath()
      for (let i = 0; i < (w / 8) * n; i++) {
        const x = r() * w
        const s = l * (0.35 + r() * 0.65)
        const vira = (r() - 0.5) * s * 0.9
        g.moveTo(x, y(x) + 3)
        g.quadraticCurveTo(x + vira * 0.2, y(x) - s * 0.6, x + vira, y(x) - s)
      }
      g.stroke()
    }
    g.globalAlpha = cheio
    g.fillStyle = terra
    const estaca = (x: number, alt: number, gira: number) => {
      g.save()
      g.translate(x, y(x) + 6)
      g.rotate(gira)
      g.beginPath()
      g.moveTo(-3.6, 0)
      g.lineTo(-3.4, -alt)
      g.lineTo(0, -alt - 7)
      g.lineTo(3.4, -alt)
      g.lineTo(3.6, 0)
      g.fill()
      g.restore()
    }
    for (let x = w * 0.73, i = 0; x < w * 0.99; x += 19, i++)
      if (i % 7 !== 5) estaca(x, 33 + r() * 7, (r() - 0.5) * 0.14)
    g.beginPath()
    g.moveTo(w * 0.725, y(w * 0.73) - 13)
    g.lineTo(w * 0.995, y(w * 0.99) - 17)
    g.lineTo(w * 0.995, y(w * 0.99) - 13.5)
    g.lineTo(w * 0.725, y(w * 0.73) - 9)
    g.fill()
  })
}

/* ---------- O ESPANTALHO ---------- */

const CHAPEU = new Path2D(
  'M-31-166C-20-174-12-175-12-176-13-190-9-206 2-214 8-219 15-215 13-211 9-206 13-192 15-177 23-176 31-171 35-164 22-160-16-158-31-166Z',
)
const SACO = new Path2D('M-14-168C-19-157-17-143-9-137L-11-131 9-131 8-137C17-143 19-158 14-168Z')
const CASACO = new Path2D(
  'M-13-134C-28-133-47-128-64-124L-67-108C-52-108-38-107-28-105L-25-74-31-44-23-49-19-36-12-47-5-34 1-46 9-35 14-48 23-40 26-50 32-44 26-76 29-105C40-107 53-108 68-107L65-123C47-128 28-133 13-134Z',
)

function palha(g: CanvasRenderingContext2D, x: number, y: number, dir: number, n: number, l: number, t: number): void {
  g.beginPath()
  for (let i = 0; i < n; i++) {
    const a = dir + ((i * 0.618) % 1) * 1.1 - 0.55 + Math.sin(t * 1.7 + i) * 0.05
    const s = l * (0.6 + ((i * 0.37) % 1) * 0.5)
    g.moveTo(x, y + ((i % 3) - 1) * 3)
    g.quadraticCurveTo(
      x + Math.cos(a) * s * 0.5,
      y + Math.sin(a) * s * 0.5 - 1,
      x + Math.cos(a) * s,
      y + Math.sin(a) * s + 2,
    )
  }
  g.stroke()
}

function corvoPousado(g: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, f: number): void {
  const bica = Math.max(0, Math.sin(t * 0.7 + f)) ** 14
  const olha = Math.sin(t * 0.43 + f * 2) > 0.2 ? 1 : -1
  g.save()
  g.translate(x, y)
  g.scale(s, Math.abs(s))
  g.beginPath()
  g.moveTo(-15, 3)
  g.bezierCurveTo(-10, -4, -5, -13, 3, -15)
  g.bezierCurveTo(9, -14, 10, -6, 5, -1)
  g.bezierCurveTo(1, 2, -4, 1, -7, 1)
  g.lineTo(-17, 7)
  g.closePath()
  g.fill()
  g.fillRect(0, -1, 1.2, 5)
  g.fillRect(3, -1, 1.2, 5)
  g.translate(4, -14)
  g.rotate(bica * 0.9)
  g.scale(olha, 1)
  g.beginPath()
  g.moveTo(-5, 3)
  g.bezierCurveTo(-6, -4, 0, -7, 4, -4)
  g.lineTo(12, -1.6)
  g.lineTo(4, 1)
  g.quadraticCurveTo(1, 5, -5, 3)
  g.fill()
  g.restore()
}

export type Susto = { olhos: number; corvos: number }

function espantalho(c: ContextoAmbiente) {
  const corpo = c.cor(c.claro ? 'fg3' : 'bg', 1)
  const fio = c.cor('gold2', 1)
  const olho = luz(c, 'gold2', 1, 32)
  const folha = tela(8, 8, () => undefined)
  return (q: Quadro, x: number, y: number, k: number, alfa: number, s: Susto): void => {
    const { ctx, t } = q
    const px = Math.ceil(260 * k * c.dpr)
    if (folha.width !== px) folha.width = folha.height = px
    const g = folha.getContext('2d')
    if (!g) return
    g.setTransform(c.dpr, 0, 0, c.dpr, 0, 0)
    g.clearRect(0, 0, 260 * k, 260 * k)
    const vento = Math.sin(t * 0.8) * 0.6 + Math.sin(t * 2.1) * 0.25
    const pinta = (cor: string, dx: number, dy: number, a: number) => {
      g.save()
      g.globalAlpha = a
      g.translate(130 * k + dx, 240 * k + dy)
      g.scale(k, k)
      g.fillStyle = cor
      g.strokeStyle = cor
      g.lineCap = 'round'
      g.fillRect(-3, -140, 6, 150)
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(-80, -119)
      g.lineTo(80, -116)
      g.stroke()
      g.lineWidth = 1.1
      palha(g, -66, -116, Math.PI, 11, 21, t)
      palha(g, 66, -115, 0, 11, 21, t)
      palha(g, -2, -133, Math.PI * 0.5, 9, 17, t)
      g.save()
      g.transform(1, 0, -vento * 0.045, 1, -vento * 5.4, 0)
      g.fill(CASACO)
      g.lineWidth = 1.2
      palha(g, -14, -44, Math.PI * 0.5, 8, 19, t)
      palha(g, 13, -44, Math.PI * 0.5, 8, 19, t)
      g.restore()
      const pano: Ponto[] = Array.from({ length: 7 }, (_, i) => [
        12 + i * 7 + vento * i * 1.2,
        -129 + i * 1.5 + Math.sin(t * 3 - i * 0.7) * i * 0.9,
      ])
      fita(g, pano, (u) => 4.6 - u * 2)
      g.save()
      g.translate(0, -133)
      g.rotate(0.13 + vento * 0.025 - s.olhos * 0.2)
      g.translate(0, 133)
      g.fill(SACO)
      g.lineWidth = 1
      palha(g, -12, -158, Math.PI * 0.8, 5, 13, t)
      palha(g, 12, -158, Math.PI * 0.2, 5, 13, t)
      g.fill(CHAPEU)
      g.restore()
      if (s.corvos < 1) {
        corvoPousado(g, -49, -124, -1.05, t, 0.4)
        corvoPousado(g, 55, -120, 1.15, t, 2.2)
      }
      g.restore()
    }
    if (!c.claro) pinta(fio, 1.3, -0.9, 0.62)
    pinta(corpo, 0, 0, 1)
    ctx.globalAlpha = alfa * (c.claro ? 0.5 : 1)
    ctx.drawImage(folha, x - 130 * k, y - 240 * k, 260 * k, 260 * k)
    if (s.olhos <= 0) return
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    const treme = 0.85 + 0.15 * Math.sin(t * 17)
    for (const dx of [-6, 5]) {
      const r = 19 * k
      ctx.globalAlpha = alfa * s.olhos * treme
      ctx.drawImage(olho, x + dx * k - r / 2, y - 153 * k - r * 0.36, r, r * 0.72)
    }
    ctx.globalAlpha = alfa * s.olhos * 0.35
    ctx.drawImage(olho, x - 60 * k, y - 210 * k, 120 * k, 120 * k)
    ctx.globalCompositeOperation = 'source-over'
  }
}

/* ---------- TEIAS NOS CANTOS ---------- */

export function teia(c: ContextoAmbiente, lado: number, n: number): HTMLCanvasElement {
  return tela(lado * c.dpr, lado * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    const r = semente(n)
    const cor = (a: number) => c.cor(c.claro ? 'fg2' : 'fg', a)
    const raios = Array.from({ length: 8 }, (_, i) => ({
      a: (i / 7) * (Math.PI / 2 + 0.12) - 0.06 + (r() - 0.5) * 0.07,
      l: lado * (0.7 + r() * 0.28) * (i === 0 || i === 7 ? 1 : 0.86),
    }))
    g.lineCap = 'round'
    g.lineWidth = 0.9
    g.strokeStyle = cor(0.5)
    g.beginPath()
    for (const o of raios) {
      g.moveTo(0, 0)
      g.lineTo(Math.cos(o.a) * o.l, Math.sin(o.a) * o.l)
    }
    g.stroke()
    const gotas: Ponto[] = []
    for (let v = 0; v < 11; v++) {
      const d = ((v + 1.2) / 12.2) ** 1.12 * lado * 0.86
      g.strokeStyle = cor(0.46 - v * 0.022)
      g.lineWidth = 0.75
      g.beginPath()
      for (let i = 0; i < 7; i++) {
        const [p, q] = [raios[i], raios[i + 1]]
        if (!p || !q || (v > 5 && r() < 0.13)) continue
        const da = Math.min(d * (0.97 + r() * 0.06), p.l)
        const db = Math.min(d * (0.97 + r() * 0.06), q.l)
        const a: Ponto = [Math.cos(p.a) * da, Math.sin(p.a) * da]
        const b: Ponto = [Math.cos(q.a) * db, Math.sin(q.a) * db]
        const m: Ponto = [((a[0] + b[0]) / 2) * 0.87, ((a[1] + b[1]) / 2) * 0.87]
        g.moveTo(a[0], a[1])
        g.quadraticCurveTo(m[0], m[1], b[0], b[1])
        if (r() < 0.5) gotas.push([(a[0] + b[0]) * 0.25 + m[0] * 0.5, (a[1] + b[1]) * 0.25 + m[1] * 0.5])
      }
      g.stroke()
    }
    g.fillStyle = cor(0.75)
    for (const [x, y] of gotas) {
      g.beginPath()
      g.arc(x, y, 0.7 + r() * 0.9, 0, Math.PI * 2)
      g.fill()
    }
  })
}

export function aranha(g: CanvasRenderingContext2D, s: number, t: number, mexe: number): void {
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const l of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = -0.95 + i * 0.62
      const b = Math.sin(t * 7 + i * 1.6 + (l > 0 ? 0 : 1.4)) * 0.16 * mexe
      const jx = l * Math.cos(a + b) * s * 1.05
      const jy = Math.sin(a + b) * s * 0.9 - s * 0.35
      g.lineWidth = s * 0.115
      g.beginPath()
      g.moveTo(l * s * 0.16, -s * 0.1)
      g.lineTo(jx, jy)
      g.lineTo(jx + l * s * (0.36 - i * 0.07), jy + s * (0.35 + i * 0.22) * (i < 1 ? -0.7 : 1))
      g.stroke()
    }
  g.beginPath()
  g.ellipse(0, s * 0.36, s * 0.42, s * 0.52, 0, 0, Math.PI * 2)
  g.ellipse(0, -s * 0.2, s * 0.25, s * 0.27, 0, 0, Math.PI * 2)
  g.fill()
}

/* ---------- A CENA INTEIRA ---------- */

type Abobora = { x: number; pe: number; lado: number; gira: number; f: number }

export function noiteDasBruxas(c: ContextoAmbiente) {
  const susto: Susto = { olhos: 0, corvos: 0 }
  const cede = presenca(0.16)
  const figura = espantalho(c)
  const pes = assenta(c, {
    sombra: c.claro ? 'fg' : 'bg',
    ar: 'blood-dim',
    chao: c.claro ? 'fg3' : 'bg',
    ceu: 'blood2',
    forca: c.claro ? 0.3 : 0.85,
  })
  const brasa = luz(c, 'gold', 0.12, 128)
  const vapor = nevoa(c, c.claro ? 'bg4' : 'blood2')
  const teias = [teia(c, 230, 13), teia(c, 170, 47)]
  const preto = c.cor(c.claro ? 'fg2' : 'bg', 1)
  const brilho = c.cor('gold', 0.9)
  let medida = ''
  let solo: HTMLCanvasElement | null = null
  let topo = 60
  let olhou = -1

  const monte = (w: number, h: number): Abobora[] => {
    const largo = w >= 760
    const T = largo ? Math.max(120, Math.min(230, h * 0.24)) : Math.min(120, w * 0.3)
    const l: Abobora[] = [
      { x: w - T * 1.36, pe: 20, lado: T * 0.62, gira: 5.1, f: 1.2 },
      { x: w - T * 0.62, pe: 30, lado: T, gira: 0.3, f: 0 },
      { x: w - T * 1.02, pe: 48, lado: T * 0.44, gira: 2.6, f: 2.4 },
    ]
    if (largo)
      l.push(
        { x: T * 0.42, pe: 34, lado: T * 0.72, gira: 4.2, f: 3.1 },
        { x: T * 0.92, pe: 46, lado: T * 0.42, gira: 1.4, f: 4.4 },
        { x: w * 0.43, pe: 36, lado: T * 0.36, gira: 3.4, f: 5.2 },
      )
    return l
  }

  function pinta(q: Quadro): void {
    const { ctx, w, h, t, dt } = q
    if (w < innerWidth * 0.8 || h < 360) return
    const alto = alturaDoChao(h)
    const m = Math.round(w) + 'x' + Math.round(alto)
    if (m !== medida) {
      medida = m
      solo = terreno(c, w, alto)
    }
    if (olhou < 0 || t - olhou > 0.5) {
      olhou = t
      topo = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 60
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1

    const balanca = Math.sin(t * 0.6) * 0.008
    for (const [i, img] of teias.entries()) {
      const s = i ? 170 : 230
      const k = w < 700 ? 0.55 : 1
      const some = cede('teia' + i, { x: i ? w - s * k * 0.8 : 0, y: topo, w: s * k * 0.8, h: s * k * 0.7 }, t, dt)
      ctx.save()
      ctx.globalAlpha = some * (c.claro ? 0.5 : 0.62)
      ctx.translate(i ? w : 0, topo)
      ctx.scale(i ? -k : k, k)
      ctx.rotate(balanca)
      ctx.drawImage(img, 0, 0, s, s)
      ctx.restore()
    }

    if (w >= 760) {
      const k = Math.max(0.85, Math.min(1.7, h / 640))
      const x = w * 0.2
      const y = chaoEm(x, h) + 6
      const some = cede('espantalho', { x: x - 60 * k, y: y - 205 * k, w: 120 * k, h: 190 * k }, t, dt)
      figura(q, x, y, k, some, susto)
    }

    ctx.globalAlpha = 1
    if (solo) ctx.drawImage(solo, 0, h - alto - 60, w, alto + 60)
    const plano = () => {
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, chaoEm(x, h) + 1)
      ctx.lineTo(w + 12, h)
      ctx.closePath()
    }
    for (const [i, o] of monte(w, h).entries()) {
      const y = chaoEm(o.x, h) + o.pe
      const img = retrato(c, LANTERNA, o.lado * c.dpr, 1, o.gira)
      if (!img) continue
      const some = cede(
        'a' + i,
        { x: o.x - o.lado * 0.4, y: y - o.lado * 0.8, w: o.lado * 0.8, h: o.lado * 0.74 },
        t,
        dt,
      )
      const no = { x: o.x, y: y + o.lado * 0.12, lado: o.lado, alfa: some, vao: 0.11 }
      const chama = 0.8 + 0.12 * Math.sin(t * 9 + o.f) * Math.sin(t * 3.7 + o.f * 2) + 0.08 * Math.sin(t * 21 + o.f)
      if (c.claro) pes.sombra(ctx, img, no, plano)
      ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
      const r = o.lado * 1.5
      ctx.globalAlpha = some * chama * (c.claro ? 0.2 : 0.75)
      ctx.drawImage(brasa, o.x - r, y - r * 0.18, r * 2, r * 0.42)
      ctx.globalAlpha = some * chama * (c.claro ? 0.12 : 0.34)
      ctx.drawImage(brasa, o.x - r * 0.8, y - o.lado * 0.42 - r * 0.8, r * 1.6, r * 1.6)
      ctx.globalCompositeOperation = 'source-over'
      pes.figura(ctx, img, no)
    }

    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (let i = 0; i < 7; i++) {
      const u = (i * 0.37 + t * (0.006 + (i % 3) * 0.003)) % 1.3
      const x = (u - 0.15) * w
      const l = w * (0.2 + (i % 3) * 0.06)
      ctx.globalAlpha = (c.claro ? 0.3 : 0.1) * Math.sin(Math.min(1, Math.max(0, u / 1.3)) * Math.PI)
      ctx.drawImage(vapor, x - l, h - alto * (0.5 + (i % 2) * 0.24) - 34, l * 2, 96)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
  }

  return {
    pinta,
    susto,
    doTopo: () => topo,
    desenhaAranha(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      s: number,
      t: number,
      mexe: number,
      alfa: number,
    ) {
      ctx.save()
      ctx.globalAlpha = alfa
      ctx.translate(x, y)
      if (!c.claro) {
        ctx.save()
        ctx.translate(s * 0.06, -s * 0.05)
        ctx.fillStyle = brilho
        ctx.strokeStyle = brilho
        aranha(ctx, s, t, mexe)
        ctx.restore()
      }
      ctx.fillStyle = preto
      ctx.strokeStyle = preto
      aranha(ctx, s, t, mexe)
      ctx.restore()
    },
  }
}
