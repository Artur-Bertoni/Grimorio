import { semente } from '@/immersion/kit/figures'
import { luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, type Cruzando, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { barcoNaAgua, PORTINHOLAS } from './ship'

/* ---------- AS DUAS SALVAS ---------- */

const DURA = 24
const VOO = 1.5
const HORAS = [5, 5.5, 5.85, 6.4, 6.8, 7.3, 12.4, 12.8, 13.35, 13.7, 14.25, 14.6, 15.1] as const

type Tiro = { em: number; porta: number; x: number; y: number; saiu: boolean; caiu: boolean }
type Fumo = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  tipo: number
  gira: number
  cresce: number
  vida: number
  dura: number
}
type Coluna = { x: number; y: number; k: number; idade: number }
type Gota = { x: number; y: number; vx: number; vy: number; r: number; chao: number }

/* ---------- FUMACA DE POLVORA, EM ROLOS ---------- */

function rolos(c: ContextoAmbiente, n: number): HTMLCanvasElement {
  const claro = nevoa(c, 'fg2', 64)
  const escuro = nevoa(c, c.claro ? 'fg3' : 'bg3', 64)
  return tela(160, 160, (g) => {
    const r = semente(90 + n * 17)
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.28
      const d = Math.sqrt(r()) * 46
      const x = 80 + Math.cos(a) * d
      const y = 80 + Math.sin(a) * d * 0.8
      const s = 13 + r() * 17
      g.globalAlpha = 0.5
      g.drawImage(escuro, x - s, y - s * 0.7, s * 2, s * 2)
      g.globalAlpha = 0.42 * (1.1 - (y - 34) / 100)
      g.drawImage(claro, x - s * 0.8, y - s * 1.1, s * 1.5, s * 1.4)
    }
  })
}

/* ---------- O CANHONACO ---------- */

export function canhoes(c: ContextoAmbiente, linha: (h: number) => number): Passagem {
  const barco = barcoNaAgua(c)
  const fumacas = [0, 1, 2, 3].map((n) => rolos(c, n))
  const branca = nevoa(c, 'fg2')
  const fogo = luz(c, 'gold2', 1, 64)
  const pingo = luz(c, 'fg2', 0.9, 24)
  const bala = c.cor(c.claro ? 'fg' : 'bg', 1)
  const junto = c.claro ? 'source-over' : 'lighter'
  let tiros: Tiro[] = []
  let fumos: Fumo[] = []
  let colunas: Coluna[] = []
  let gotas: Gota[] = []

  type Cena = Cruzando & { s: number; tam: number; mar: number; x0: number; y0: number; brilho: number }

  const boca = (q: Cena, i: number): [number, number] => [
    q.x0 + q.lado * (((PORTINHOLAS[i] ?? 170) - 163) / 330) * q.tam,
    q.y0 - (29 / 330) * q.tam,
  ]

  function atira(q: Cena, o: Tiro): void {
    const u = q.s - o.em
    if (u < 0) return
    q.brilho += Math.exp(-u * 7)
    if (o.saiu) return
    o.saiu = true
    if (u > 1) {
      o.caiu = true
      return
    }
    const { tam, lado } = q
    const [bx, by] = boca(q, o.porta)
    for (let i = 0; i < 12; i++)
      fumos.push({
        x: bx + sorte(-3, 3),
        y: by + sorte(-2, 5),
        vx: sorte(-0.2, 0.2) * tam - lado * tam * 0.03,
        vy: sorte(-0.1, 0.07) * tam,
        r: tam * sorte(0.02, 0.04),
        tipo: i % 4,
        gira: sorte(0, 6.28),
        cresce: tam * sorte(0.045, 0.1),
        vida: 0,
        dura: sorte(6, 10),
      })
  }

  function rola({ ctx, dt, lado, tam, brilho }: Cena, o: Fumo): void {
    const u = o.vida / o.dura
    const freia = Math.exp(-o.vida * 0.9)
    o.x += (o.vx * freia - lado * tam * 0.012) * dt
    o.y += (o.vy * freia - tam * 0.018) * dt
    o.r += o.cresce * freia * dt * 1.6 + tam * 0.004 * dt
    ctx.globalAlpha = entre(u, 0, 0.04) * (1 - u) ** 1.3 * (c.claro ? 0.22 : 0.42 + Math.min(0.3, brilho * 0.25))
    ctx.save()
    ctx.translate(o.x, o.y)
    ctx.rotate(o.gira + o.vida * (o.tipo % 2 ? 0.05 : -0.05))
    ctx.drawImage(fumacas[o.tipo] ?? branca, -o.r * 1.6, -o.r * 1.6, o.r * 3.2, o.r * 3.2)
    ctx.restore()
  }

  function espirra(x: number, y: number, k: number, perto: number): void {
    colunas.push({ x, y, k, idade: 0 })
    for (let i = 0; i < 26; i++)
      gotas.push({
        x: x + sorte(-6, 6),
        y,
        vx: sorte(-62, 62) * perto,
        vy: -sorte(90, 390) * perto,
        r: sorte(1, 3.2) * perto,
        chao: y + sorte(0, 8),
      })
  }

  function clareia({ ctx, tam }: Cena, u: number, bx: number, by: number): void {
    if (u >= 0.5) return
    const r = tam * (0.2 + u * 0.16)
    ctx.globalCompositeOperation = junto
    ctx.globalAlpha = Math.exp(-u * 6.5)
    ctx.drawImage(fogo, bx - r, by - r * 0.7, r * 2, r * 1.4)
    ctx.globalCompositeOperation = 'source-over'
  }

  function voa(q: Cena, o: Tiro): void {
    const { ctx, w, h, mar } = q
    const u = q.s - o.em
    if (u < 0) return
    const [bx, by] = boca(q, o.porta)
    clareia(q, u, bx, by)
    if (o.caiu) return
    const v = u / VOO
    const perto = 0.35 + o.y * 0.65
    const tx = o.x * w
    const ty = mar + (h - mar) * (0.12 + o.y * 0.7)
    if (v >= 1) {
      o.caiu = true
      espirra(tx, ty, perto * Math.min(1, h / 900 + 0.15), perto)
      return
    }
    const k = v ** 1.5
    ctx.globalAlpha = entre(v, 0, 0.06) * (c.claro ? 0.5 : 0.95)
    ctx.fillStyle = bala
    ctx.strokeStyle = c.cor('gold2', 0.55)
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.arc(bx + (tx - bx) * k, by + (ty - by) * k - Math.sin(v * Math.PI) * h * 0.13, 1.2 + k * 6 * perto, 0, 7)
    ctx.fill()
    ctx.stroke()
  }

  function ergue({ ctx }: Cena, o: Coluna): void {
    const u = o.idade / 1.5
    const alto = Math.sin(Math.min(1, u) * Math.PI * 0.86 + 0.14) * 118 * o.k
    const some = 1 - entre(o.idade, 0.55, 1.5)
    for (let i = 0; i < 7 && some > 0; i++) {
      const v = i / 6
      const r = (17 - v * 10 + u * 8) * o.k
      ctx.globalAlpha = some * (0.4 - v * 0.22)
      ctx.drawImage(branca, o.x - r + Math.sin(i * 2.4 + o.x) * 4 * o.k, o.y - alto * v - r * 1.6, r * 2, r * 3)
    }
    ctx.strokeStyle = c.cor('fg2', 0.7)
    for (let i = 0; i < 3; i++) {
      const a = o.idade / 2.6 - i * 0.12
      if (a <= 0) continue
      ctx.globalAlpha = (1 - o.idade / 2.6) * 0.4
      ctx.lineWidth = 1.4 * (1 - a) + 0.3
      ctx.beginPath()
      ctx.ellipse(o.x, o.y + 2, (14 + a * 92) * o.k, (3 + a * 17) * o.k, 0, 0, 7)
      ctx.stroke()
    }
  }

  function cai({ dt }: Cena, o: Gota): boolean {
    o.vy += 460 * dt
    o.x += o.vx * dt
    o.y += o.vy * dt
    return o.y < o.chao || o.vy < 0
  }

  return {
    dura: DURA,
    som: HORAS.flatMap((em, i) => [
      {
        em: em / DURA,
        vol: 0.12,
        faz: (s) => {
          s.nota(82 - (i % 3) * 7, 0, 0.7, 0.9, 'sine', 30)
          s.chiado(0, 0.9, 0.6, 260, 'lowpass')
        },
      },
      { em: (em + VOO) / DURA, vol: 0.05, faz: (s) => s.chiado(0, 0.8, 0.5, 900, 'lowpass') },
    ]),
    comeca() {
      fumos = []
      colunas = []
      gotas = []
      tiros = HORAS.map((em, i) => ({
        em,
        porta: (i * 3) % PORTINHOLAS.length,
        x: ((i * 0.37 + sorte(0, 0.2)) % 1) * 0.84 + 0.08,
        y: sorte(0.22, 0.9),
        saiu: false,
        caiu: false,
      }))
    },
    desenha(z) {
      const { ctx, w, h, t, dt, p, lado, sorteio } = z
      const tam = Math.max(150, Math.min(330, w * 0.18))
      const mar = linha(h)
      const x0 = w * (0.36 + sorteio * 0.28) + lado * (p - 0.4) * w * 0.12
      const y0 = mar + h * 0.018 + Math.sin(t * 0.7) * 2
      const q: Cena = { ...z, s: p * DURA, tam, mar, x0, y0, brilho: 0 }
      for (const o of tiros) atira(q, o)

      ctx.globalCompositeOperation = junto
      ctx.globalAlpha = Math.min(0.6, q.brilho * 0.5) * (c.claro ? 0.5 : 1)
      ctx.drawImage(fogo, x0 - tam * 0.9, y0 - tam * 0.55, tam * 1.8, tam * 0.9)
      ctx.globalCompositeOperation = 'source-over'
      const forca = ida(p, 0.13, 0.62, 0.78) * (c.claro ? 0.45 : 1)
      if (forca > 0) barco(ctx, { x: x0, y: y0, tam, lado, t, forca })
      ctx.globalCompositeOperation = 'source-over'

      fumos = fumos.filter((o) => (o.vida += dt) < o.dura)
      for (const o of fumos) rola(q, o)
      for (const o of tiros) voa(q, o)
      colunas = colunas.filter((o) => (o.idade += dt) < 2.6)
      for (const o of colunas) ergue(q, o)
      gotas = gotas.filter((o) => cai(q, o))
      ctx.globalAlpha = c.claro ? 0.4 : 0.7
      for (const o of gotas) ctx.drawImage(pingo, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2)
    },
  }
}
