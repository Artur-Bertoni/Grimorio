import { luz } from '@/immersion/kit/paint'
import { entre, type Cruzando, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- A BRUXA NA VASSOURA ---------- */

const VASSOURA = new Path2D('M46 77 190 58 190.500 61.500 47 81Z')
const PALHA = new Path2D(
  'M54 73C40 66 22 62 2 64L14 68 -4 71 12 74 -8 79 11 80.500 -4 87 15 86 2 94C24 93 42 89 55 82Z',
)
const CORPO = new Path2D(
  'M117 39C108 42 102 50 99 60L92 68C98 72 112 71 121 68 129 66 133 63 133 60 128 58 125 55 126 49 126 45 124 41 121 39Z',
)
const PERNA = new Path2D(
  'M104 67C116 68 126 70 130 74 128 82 122 89 117 95L126 98C130 98 131 101 128 102L108 101C107 97 109 95 111 93 114 87 116 82 116 79 110 78 104 76 99 73Z',
)
const BRACO = new Path2D('M119 43C126 45 134 51 141 57L152 60C154 61 153 64 151 64L139 63C131 60 122 56 117 51Z')
const CABECA = new Path2D(
  'M115 22C113 28 114 36 118 40 122 42 127 42 129 40L133 38.500 129.500 36.500 131 35 129.500 33.500 137 31.500 129.500 27C129 24 128 22 126 21Z',
)
const CHAPEU = new Path2D(
  'M99 26C107 22 113 20 114 19 113 11 107 4 96 -1 92 -3 89 -7 88 -11 100 -9 112 -4 119 3 123 8 126 13 128 17 134 16 142 17 147 20 135 25 112 29 99 26Z',
)
const GATO = new Path2D(
  'M160 61C158 56 160 50 165 47L164 41 168 44 172 44 175 40 176 47C177 50 175 53 172 54 173 57 173 60 172 60Z',
)

function pano(ctx: CanvasRenderingContext2D, t: number): void {
  const o = (f: number, a: number) => Math.sin(t * 6.2 + f) * a
  ctx.beginPath()
  ctx.moveTo(119, 38)
  ctx.bezierCurveTo(104, 39, 92, 43 + o(0, 2), 76, 42 + o(1, 4))
  ctx.bezierCurveTo(66, 41 + o(1.6, 5), 56, 44 + o(2.2, 6), 44, 41 + o(3, 8))
  ctx.quadraticCurveTo(53, 47 + o(2.8, 7), 51, 52 + o(3.1, 8))
  ctx.quadraticCurveTo(44, 53 + o(3.3, 8), 38, 57 + o(3.7, 9))
  ctx.quadraticCurveTo(51, 58 + o(3, 7), 53, 63 + o(3, 7))
  ctx.quadraticCurveTo(48, 66 + o(3.2, 7), 45, 70 + o(3.4, 7))
  ctx.bezierCurveTo(66, 70 + o(2, 4), 84, 72 + o(1, 2), 104, 68)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(117, 25)
  ctx.bezierCurveTo(106, 25 + o(0.4, 1.5), 98, 29 + o(1, 3), 86, 27 + o(1.8, 4))
  ctx.quadraticCurveTo(95, 32 + o(1.5, 3), 88, 34 + o(1.8, 4))
  ctx.quadraticCurveTo(99, 36 + o(1, 2), 96, 39 + o(1.3, 3))
  ctx.quadraticCurveTo(108, 40, 118, 38)
  ctx.closePath()
  ctx.fill()
}

function rabo(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.beginPath()
  ctx.moveTo(161, 59)
  ctx.quadraticCurveTo(152, 56 + Math.sin(t * 4) * 2, 153, 47 + Math.sin(t * 4 + 1) * 3)
  ctx.stroke()
}

function onde(p: number, q: Cruzando): [number, number] {
  const { w, h, lado, sorteio } = q
  const luaX = 0.5 + 0.27
  const luaY = 0.39 - 0.18 * Math.max(0, Math.min(1, (1.2 - w / h) / 0.7))
  const x = lado > 0 ? -0.15 + 1.3 * p : 1.15 - 1.3 * p
  const longe = x - luaX
  const y = luaY + longe * longe * (0.42 + sorteio * 0.2) * (sorteio > 0.5 ? -1 : 0.5) + Math.sin(p * 26) * 0.012
  return [w * x, h * Math.max(0.16, y)]
}

export function bruxa(c: ContextoAmbiente): Passagem {
  const cor = c.cor(c.claro ? 'fg' : 'bg', 1)
  const contra = luz(c, 'gold', 0.1, 128)
  const po = luz(c, 'gold2', 1, 32)

  function desenha(q: Cruzando): void {
    const { ctx, w, h, t, p, lado } = q
    const [x, y] = onde(p, q)
    const [fx, fy] = onde(p + 0.004, q)
    const k = Math.max(0.62, Math.min(1.25, Math.min(w, h * 1.6) / 1150))
    const forca = entre(p, 0, 0.06) * entre(p, 1, 0.94)
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (let i = 1; i < 26; i++) {
      const [rx, ry] = onde(p - i * 0.0052, q)
      ctx.globalAlpha = forca * (1 - i / 26) * (0.34 + 0.3 * Math.sin(t * 9 + i * 1.9))
      const s = (3 + ((i * 7) % 5) * 1.6) * k
      ctx.drawImage(po, rx - lado * 92 * k - s / 2, ry + (8 + Math.sin(i * 2.4) * 7) * k - s / 2, s, s)
    }
    ctx.globalAlpha = forca * (c.claro ? 0.2 : 0.42)
    ctx.drawImage(contra, x - 200 * k, y - 140 * k, 400 * k, 280 * k)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = forca * (c.claro ? 0.4 : 1)
    ctx.translate(x, y)
    ctx.rotate(Math.atan2(fy - y, Math.abs(fx - x)) * lado * 0.7)
    ctx.scale(k * lado, k)
    ctx.translate(-100, -50)
    ctx.fillStyle = cor
    ctx.strokeStyle = cor
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    for (const f of [VASSOURA, PALHA, PERNA, CORPO, BRACO, CABECA, CHAPEU, GATO]) ctx.fill(f)
    pano(ctx, t)
    rabo(ctx, t)
  }
  return {
    dura: 13,
    som: {
      em: 0.42,
      vol: 0.05,
      faz: (n) => {
        for (let j = 0; j < 5; j++) n.nota(760 - j * 55, j * 0.17, 0.13, 0.4 - j * 0.05, 'triangle', 560 - j * 45)
      },
    },
    desenha,
  }
}
