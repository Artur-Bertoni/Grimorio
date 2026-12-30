import { nevoa, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- A FOTO QUE SE REVELA ---------- */

function cenaDaFoto(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(236, 236, (g) => {
    const papel = c.claro ? 'fg' : 'bg'
    const luz = c.claro ? 'bg2' : 'fg'
    const v = g.createLinearGradient(0, 0, 0, 236)
    v.addColorStop(0, c.cor(papel, 1))
    v.addColorStop(0.62, c.cor('fg3', 0.85))
    v.addColorStop(1, c.cor(papel, 1))
    g.fillStyle = v
    g.fillRect(0, 0, 236, 236)
    const facho = nevoa(c, luz)
    g.globalAlpha = 0.75
    g.drawImage(facho, 74, 26, 200, 200)
    g.globalAlpha = 1
    g.fillStyle = c.cor(papel, 1)
    for (const [x, y, w] of [
      [0, 96, 44],
      [44, 122, 30],
      [176, 74, 26],
      [202, 108, 34],
    ] as const)
      g.fillRect(x, y, w, 236 - y)
    g.fillStyle = c.cor(luz, 0.75)
    for (let i = 0; i < 15; i++) g.fillRect([8, 24, 52, 183, 208, 222][i % 6]! + (i % 2), 112 + i * 7, 4, 5)
    g.fillStyle = c.cor(papel, 1)
    g.fill(
      new Path2D(
        'M112 236C110 200 108 176 112 156 114 146 122 140 130 137 130 132 128 128 127 122L116 121C115 117 122 115 128 114 128 106 132 101 138 101 144 100 149 104 150 112 158 113 165 116 164 120L152 121C152 127 150 132 148 136 158 140 165 148 167 158 171 180 169 206 170 236Z',
      ),
    )
    g.globalAlpha = 0.16
    for (let i = 0; i < 900; i++) {
      g.fillStyle = c.cor(i % 2 ? luz : papel, 1)
      g.fillRect((i * 97.3) % 236, (i * 53.7) % 236, 1.2, 1.2)
    }
  })
}

/* ---------- QUEM PASSA DIANTE DA LAMPADA ---------- */

const PERFIL = new Path2D(
  'M-190 420C-186 250-160 176-96 146-62 130-44 120-42 96L-44 62C-66 40-72 4-66-32L-118-36C-124-52-92-60-64-66-62-112-44-142-12-150 6-154 14-146 30-148 58-150 70-114 74-76 104-72 132-60 128-48 116-38 96-36 78-36L80-14 96 12C98 18 92 20 84 22L84 34 78 40 80 48 72 56C72 70 62 78 44 76L34 80C32 100 40 120 62 134 122 166 156 236 162 420Z',
)

export function naMesa(c: ContextoAmbiente) {
  const foto = cenaDaFoto(c)
  const claro = nevoa(c, c.claro ? 'bg2' : 'fg')
  const clarao = nevoa(c, c.claro ? 'bg2' : 'fg')
  const sombra = tela(260, 220, (g) => {
    g.translate(118, 74)
    g.scale(0.46, 0.46)
    g.fillStyle = c.cor(c.claro ? 'fg' : 'bg', 1)
    g.fill(PERFIL)
  })
  const vista = tela(1, 1, () => {})
  const papel = c.cor(c.claro ? 'bg2' : 'fg2', 1)
  const tinta = c.cor(c.claro ? 'fg' : 'bg', 1)

  return passagem(
    c,
    {
      dura: 17,
      som: [0.1, 0.42, 0.68].map((em) => ({ em, vol: 0.05, faz: (s) => s.chiado(0, 0.5, 0.5, 2300, 'bandpass', 1.2) })),
      desenha({ ctx, w, h, p, lado, sorteio }) {
        const f = ida(p, 0.1, 0.9)
        const R = Math.max(64, Math.min(120, h * 0.135))
        const vai = entre(p, 0.02, 0.98)
        const x0 = w * (0.5 - lado * (0.44 - vai * 0.88))
        const x = x0 + Math.sin(p * 17) * w * 0.02
        const y = h * (0.34 + sorteio * 0.2) + Math.sin(p * 11) * h * 0.16
        const dpr = ctx.canvas.width / w
        ctx.save()
        ctx.globalAlpha = f * (c.claro ? 0.2 : 0.6)
        ctx.fillStyle = tinta
        ctx.translate(x + 9, y + 15)
        ctx.beginPath()
        ctx.arc(0, 0, R * 1.09, 0, 7)
        ctx.arc(-9, -15, R, 0, 7, true)
        ctx.fill()
        ctx.rotate(0.82 * lado + (lado < 0 ? Math.PI : 0))
        ctx.fillRect(R * 1.05, -10, R * 1.75, 20)
        ctx.restore()
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, R, 0, 7)
        ctx.clip()
        const L = Math.ceil(R * 2 * dpr)
        if (vista.width !== L) vista.width = vista.height = L
        const g = vista.getContext('2d')
        if (g) {
          g.clearRect(0, 0, L, L)
          g.drawImage(ctx.canvas, (x - R) * dpr, (y - R) * dpr, L, L, 0, 0, L, L)
          ctx.globalAlpha = 1
          ctx.clearRect(x - R, y - R, R * 2, R * 2)
          for (let i = 0; i < 5; i++) {
            const z = 1 + f * (0.62 + i * 0.07)
            ctx.beginPath()
            ctx.arc(x, y, R * (1 - i * 0.13), 0, 7)
            ctx.save()
            ctx.clip()
            ctx.clearRect(x - R, y - R, R * 2, R * 2)
            ctx.drawImage(vista, x - R * z, y - R * z, R * 2 * z, R * 2 * z)
            ctx.restore()
          }
        }
        ctx.globalAlpha = f * (c.claro ? 0.4 : 0.12)
        ctx.drawImage(claro, x - R * 1.15, y - R * 1.25, R * 1.7, R * 1.7)
        ctx.restore()
        ctx.translate(x, y)
        ctx.save()
        ctx.rotate(0.82 * lado + (lado < 0 ? Math.PI : 0))
        const cabo = ctx.createLinearGradient(0, -11, 0, 11)
        cabo.addColorStop(0, c.cor(c.claro ? 'fg3' : 'bg4', 1))
        cabo.addColorStop(0.3, c.cor(c.claro ? 'line2' : 'fg3', 1))
        cabo.addColorStop(1, tinta)
        ctx.globalAlpha = f
        ctx.fillStyle = cabo
        ctx.beginPath()
        ctx.roundRect(R * 1.04, -5, R * 0.3, 10, 2)
        ctx.roundRect(R * 1.3, -10, R * 1.45, 20, 9)
        ctx.fill()
        ctx.restore()
        const aro = ctx.createLinearGradient(-R, -R, R, R)
        aro.addColorStop(0, c.cor('bg2', 1))
        aro.addColorStop(0.35, c.cor('fg3', 1))
        aro.addColorStop(0.55, c.cor('line2', 1))
        aro.addColorStop(1, tinta)
        ctx.globalAlpha = f
        ctx.strokeStyle = aro
        ctx.lineWidth = R * 0.095
        ctx.beginPath()
        ctx.arc(0, 0, R * 1.03, 0, 7)
        ctx.stroke()
        ctx.strokeStyle = c.cor('bg2', 0.75)
        ctx.lineWidth = 2.4
        ctx.lineCap = 'round'
        ctx.globalAlpha = f * 0.6
        ctx.beginPath()
        ctx.arc(0, 0, R * 0.86, 3.5, 4.5)
        ctx.stroke()
      },
    },
    {
      dura: 18,
      som: [
        {
          em: 0.012,
          vol: 0.13,
          faz: (s) => {
            s.chiado(0, 0.05, 0.9, 2600, 'bandpass', 3)
            s.nota(2400, 0.04, 0.7, 0.1, 'sine', 5200)
          },
        },
        { em: 0.1, vol: 0.12, faz: (s) => s.chiado(0, 0.12, 0.7, 520, 'lowpass') },
      ],
      desenha({ ctx, w, h, p, lado, sorteio }) {
        const flash = p < 0.012 ? 0 : Math.exp(-(p - 0.012) * 52)
        if (flash > 0.01) {
          ctx.globalAlpha = flash * (c.claro ? 0.8 : 0.4)
          const r = Math.max(w, h) * 0.8
          ctx.drawImage(clarao, w / 2 - r, h * 0.4 - r, r * 2, r * 2)
        }
        const cai = entre(p, 0.055, 0.105)
        if (cai <= 0) return
        const f = entre(p, 0.055, 0.075) * entre(p, 1, 0.9)
        const T = Math.max(150, Math.min(250, h * 0.29))
        const k = (T / 250) * (1.7 - cai * 0.7)
        const x = w * (lado > 0 ? 0.24 + sorteio * 0.1 : 0.76 - sorteio * 0.1)
        ctx.translate(x, h * 0.44 + (1 - cai) * -60)
        ctx.rotate(lado * (0.12 + (1 - cai) * 0.7))
        ctx.scale(k, k)
        const alto = (1 - cai) * 46 + 5
        ctx.fillStyle = tinta
        for (let i = 0; i < 5; i++) {
          ctx.globalAlpha = f * (c.claro ? 0.055 : 0.18)
          ctx.fillRect(-133 + alto * 0.5 - i * 3, -145 + alto - i * 2, 266 + i * 6, 306 + i * 5)
        }
        ctx.globalAlpha = f
        ctx.fillStyle = papel
        ctx.fillRect(-133, -148, 266, 306)
        ctx.fillStyle = c.cor('line', c.claro ? 0.35 : 0.2)
        ctx.fillRect(-133, 150, 266, 8)
        const revela = entre(p, 0.12, 0.52)
        ctx.fillStyle = tinta
        ctx.fillRect(-118, -133, 236, 236)
        ctx.globalAlpha = f * revela
        ctx.drawImage(foto, -118, -133)
        ctx.globalAlpha = f * (1 - revela) * 0.4
        ctx.drawImage(claro, -160, -190, 330, 330)
        ctx.globalAlpha = f * 0.12
        ctx.fillStyle = papel
        ctx.beginPath()
        ctx.moveTo(-118, -133)
        ctx.lineTo(30, -133)
        ctx.lineTo(-90, 103)
        ctx.lineTo(-118, 103)
        ctx.fill()
        const risca = entre(p, 0.58, 0.7)
        if (risca > 0) {
          ctx.globalAlpha = f * 0.92
          ctx.strokeStyle = c.cor('blood', 1)
          ctx.lineWidth = 4.6
          ctx.lineCap = 'round'
          ctx.beginPath()
          for (let i = 0; i <= 60 * risca; i++) {
            const a = -2.3 + (i / 60) * 7.1
            const r = 41 + Math.sin(a * 1.7) * 3.4 + i * 0.09
            ctx.lineTo(20 + Math.cos(a) * r * 0.92, -16 + Math.sin(a) * r)
          }
          ctx.stroke()
        }
      },
    },
    {
      dura: 15,
      som: [0.1, 0.24, 0.38, 0.62, 0.76, 0.9].map((em) => ({
        em,
        vol: 0.07,
        faz: (s) => s.chiado(0, 0.09, 0.8, 380, 'lowpass'),
      })),
      desenha({ ctx, w, h, p, lado }) {
        const f = ida(p, 0.1, 0.9)
        const para = p < 0.44 ? entre(p, 0, 0.44) * 0.5 : 0.5 + entre(p, 0.58, 1) * 0.5
        const k = (h / 220) * 1.35
        const x =
          lado > 0 ? -260 * k * 0.6 + (w + 260 * k * 1.2) * para : w + 260 * k * 0.6 - (w + 260 * k * 1.2) * para
        ctx.imageSmoothingQuality = 'high'
        for (let i = 0; i < 4; i++) {
          const s = k * (1 + i * 0.035)
          ctx.save()
          ctx.translate(x, h * 0.2 + Math.abs(Math.sin(p * 21)) * 7)
          ctx.scale(lado * s, s)
          ctx.globalAlpha = f * (c.claro ? 0.055 : 0.16)
          ctx.drawImage(sombra, -118, -34 - i)
          ctx.restore()
        }
      },
    },
  )
}
