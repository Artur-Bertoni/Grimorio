import { luz } from '@/immersion/kit/paint'
import { entre, type Cruzando, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- O TRENO E AS RENAS ---------- */

const CORPO_RENA = new Path2D(
  'M6 20C4 18 4 15 7 14L3 10C8 10 11 12 12 13 18 11 27 12 33 13 37 11 40 7 42 2L41 -2 44.500 0C48 -1 52 1 55 4 57 5.500 57 8 55 8.500 52 9 49 8.500 47 9 45 14 43 19 39 22 33 25 27 22 20 23 14 25 8 24 6 20Z',
)
const GALHADA = new Path2D(
  'M44 0C41 -5 37 -7 34 -13M39 -6C36 -7 33 -7 31 -9M41.500 -3.500C42 -8 41 -12 42 -16M46 0C46 -5 44 -9 47 -15M46 -6C48 -8 50 -9 50 -12',
)
const CASCO = new Path2D(
  'M8 12C2 9 -3 13 1 20 0 34 8 43 24 43H62C74 43 82 34 80 19 86 17 85 9 78 11 74 13 74 24 66 26 58 28 50 27 44 27H34C26 27 20 22 17 15 14 12 11 12 8 12Z',
)
const PATIM = new Path2D('M2 53H72C86 53 93 46 90 36M18 43 14 53M40 43 38 53M62 42 64 53')
const SACO = new Path2D(
  'M8 20C0 6 8 -10 22 -12L20 -18C24 -16 30 -16 33 -19L31 -12C42 -8 46 8 40 24L16 26C12 26 10 24 8 20Z',
)
const NOEL = new Path2D('M42 27C38 14 42 2 52 1 62 2 68 12 66 27ZM56 9 74 14C78 15 78 19 74 19L56 18Z')
const CABECA = new Path2D(
  'M47 -3C46 -8 48 -12 53 -13 58 -13 61 -10 61 -6 64 -5 64 -3 61 -2.500 63 4 60 11 54 12 48 11 45 4 47 -3Z',
)
const GORRO = new Path2D(
  'M45 -8C46 -16 52 -21 57 -20 60 -19 62 -13 62 -9ZM49 -16C44 -19 39 -17 36 -12A3.200 3.200 0 1 0 39.500 -9C40 -12 43 -13 47 -11Z',
)

function rena(ctx: CanvasRenderingContext2D, fase: number): void {
  ctx.fill(CORPO_RENA)
  ctx.lineWidth = 1.5
  ctx.stroke(GALHADA)
  for (const [x, y, f, frente] of [
    [11, 20, 0, 0],
    [15, 21, 0.7, 0],
    [35, 20, 2.6, 1],
    [38, 19, 3.3, 1],
  ] as const) {
    const a = Math.sin(fase + f) * 0.8 + (frente ? 0.35 : -0.25)
    const jx = x + Math.sin(a) * 10
    const jy = y + Math.cos(a) * 9
    const b = a + (frente ? -0.9 : -0.75) * (0.55 + 0.45 * Math.cos(fase + f))
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(jx, jy)
    ctx.stroke()
    ctx.lineWidth = 1.9
    ctx.beginPath()
    ctx.moveTo(jx, jy)
    ctx.lineTo(jx + Math.sin(b) * 11, jy + Math.cos(b) * 11)
    ctx.stroke()
  }
}

const PARES = 4
const VAO = 62
const ATRAS = 104

export function treno(c: ContextoAmbiente): Passagem {
  const cor = c.cor(c.claro ? 'fg' : 'bg', 1)
  const contra = luz(c, 'gold2', 0.1, 128)
  const po = luz(c, 'gold2', 1, 32)
  const nariz = luz(c, 'blood2', 1, 32)
  const lampiao = luz(c, 'gold2', 1, 48)

  function onde(p: number, q: Cruzando): [number, number] {
    const x = q.lado > 0 ? -0.22 + 1.44 * p : 1.22 - 1.44 * p
    const arco = Math.sin(Math.max(0, Math.min(1, x)) * Math.PI)
    return [q.w * x, q.h * (0.36 + q.sorteio * 0.12 - arco * 0.13 + Math.sin(p * 21) * 0.008)]
  }

  function desenha(q: Cruzando): void {
    const { ctx, w, h, t, p, lado } = q
    const k = Math.max(0.42, Math.min(1, Math.min(w, h * 1.7) / 1300))
    const forca = entre(p, 0, 0.05) * entre(p, 1, 0.95)
    const em = (d: number): [number, number, number] => {
      const passo = 1.44 * w
      const [px, py] = onde(p + (d * k) / passo, q)
      const [nx, ny] = onde(p + ((d + 8) * k) / passo, q)
      return [px, py, Math.atan2(ny - py, Math.abs(nx - px))]
    }
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (let i = 1; i < 44; i++) {
      const [rx, ry] = em(-46 - i * 7.5)
      const s = (4 + ((i * 11) % 7) * 1.9) * k
      ctx.globalAlpha = Math.max(0, forca * (1 - i / 44) * (0.5 + 0.45 * Math.sin(t * 8 + i * 2.1)))
      ctx.drawImage(po, rx - s / 2, ry + (26 + Math.sin(i * 1.7) * 13) * k - s / 2, s, s)
    }
    const [mx, my] = em(120)
    ctx.globalAlpha = forca * (c.claro ? 0.22 : 0.4)
    ctx.drawImage(contra, mx - 300 * k, my - 120 * k, 600 * k, 260 * k)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = forca * (c.claro ? 0.36 : 1)
    ctx.fillStyle = cor
    ctx.strokeStyle = cor
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const pega = (d: number, sobe = 0): void => {
      const [px, py, a] = em(d)
      ctx.save()
      ctx.translate(px, py)
      ctx.scale(k * lado, k)
      ctx.rotate(a)
      ctx.translate(0, sobe)
    }
    for (let i = PARES - 1; i >= 0; i--) {
      const balanca = Math.sin(t * 7 + i) * 1.6
      pega(ATRAS + i * VAO + 9, -7 + balanca)
      rena(ctx, t * 9 + i * 0.9 + 0.8)
      ctx.restore()
      pega(ATRAS + i * VAO, balanca)
      rena(ctx, t * 9 + i * 0.9)
      ctx.lineWidth = 0.9
      ctx.beginPath()
      ctx.moveTo(34, 14)
      ctx.lineTo(i ? 34 - VAO : -26, i ? 14 : 8)
      ctx.stroke()
      ctx.restore()
    }
    pega(0, 0)
    ctx.translate(-10, -4)
    for (const f of [SACO, NOEL, CABECA, GORRO, CASCO]) ctx.fill(f)
    ctx.lineWidth = 2.6
    ctx.stroke(PATIM)
    ctx.restore()
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    const [nx, ny] = em(ATRAS + (PARES - 1) * VAO + 56)
    ctx.globalAlpha = forca * (0.8 + 0.2 * Math.sin(t * 6))
    ctx.drawImage(nariz, nx - 13 * k, ny - 7 * k, 26 * k, 26 * k)
    const [lx, ly] = em(74)
    ctx.globalAlpha = forca * 0.85
    ctx.drawImage(lampiao, lx - 13 * k, ly - 6 * k, 26 * k, 26 * k)
  }
  return {
    dura: 16,
    som: [0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68].map((em, i) => ({
      em,
      vol: 0.05 + 0.03 * Math.sin((i / 7) * Math.PI),
      faz: (n, k) => {
        for (let j = 0; j < 6; j++) n.nota(2600 + ((j * 317) % 500) + k * 60, j * 0.13, 0.12, 0.4, 'sine')
      },
    })),
    desenha,
  }
}
