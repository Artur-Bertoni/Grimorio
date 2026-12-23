import { bola, caixa, fogo, type Pincel, rr, sombra } from './paint-base'
import { type Casa, ciclo, hash, type OpcObj, U } from './plan'

/* ---------- OBJETOS ---------- */

const VELAS: readonly Casa[] = [
  [0.25, 0.3],
  [0.75, 0.3],
  [0.25, 0.7],
  [0.75, 0.7],
]
const BOCAS: readonly Casa[] = [
  [0.3, 0.3],
  [0.7, 0.3],
  [0.3, 0.7],
  [0.7, 0.7],
]

type PintaObj = (g: Pincel, X: number, Y: number, W: number, H: number, o: OpcObj) => void

export const OBJ: Record<string, PintaObj> = {
  mesa: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, caixa(g, X, Y, W, H, d), U * 0.06, g.cor('#7a5030'), g.cor('#7a5030', -0.45), U * 0.03)
    c.fillStyle = g.cor('#7a5030', 0.15)
    c.fillRect(X + d * 1.6, Y + d * 1.6, W - 3.2 * d, U * 0.03)
  },
  mesaRedonda: (g, X, Y, W, H) => {
    const c = g.ctx
    const r = Math.min(W, H) * 0.38
    sombra(g, () => bola(c, X + W / 2, Y + H / 2, r, '#000'))
    bola(c, X + W / 2, Y + H / 2, r, g.cor('#7a5030'), g.cor('#7a5030', -0.45), U * 0.03)
  },
  cadeira: (g, X, Y, W, H) => {
    const s = U * 0.42
    rr(g.ctx, [X + (W - s) / 2, Y + (H - s) / 2, s, s], U * 0.06, g.cor('#5c3b22'), g.cor('#5c3b22', -0.4), U * 0.025)
  },
  balcao: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.08
    rr(c, caixa(g, X, Y, W, H, d), U * 0.05, g.cor('#5a3920'), g.cor('#5a3920', -0.45), U * 0.03)
    c.fillStyle = g.cor('#8a6040')
    if (W < H) c.fillRect(X + d * 2, Y + d * 2, U * 0.12, H - 4 * d)
    else c.fillRect(X + d * 2, Y + d * 2, W - 4 * d, U * 0.12)
  },
  barril: (g, X, Y, W, H) => {
    const c = g.ctx
    const r = Math.min(W, H) * 0.36
    const x = X + W / 2
    const y = Y + H / 2
    sombra(g, () => bola(c, x, y, r, '#000'))
    bola(c, x, y, r, g.cor('#7a4c26'), g.cor('#3a2716'), U * 0.035)
    bola(c, x, y, r * 0.62, null, g.cor('#3a2716'), U * 0.02)
    bola(c, x, y, r * 0.15, g.cor('#3a2716'))
  },
  caixote: (g, X, Y, W, H) => {
    const c = g.ctx
    const [x, y, w, h] = caixa(g, X, Y, W, H, U * 0.1)
    rr(c, [x, y, w, h], 2, g.cor('#9b7444'), g.cor('#5f4424'), U * 0.03)
    c.strokeStyle = g.cor('#5f4424')
    c.lineWidth = U * 0.025
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + w, y + h)
    c.moveTo(x + w, y)
    c.lineTo(x, y + h)
    c.stroke()
  },
  bau: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.14
    const x = X + d
    const y = Y + d * 1.3
    const w = W - 2 * d
    const h = H - 2.6 * d
    sombra(g, () => c.fillRect(x, y, w, h))
    rr(c, [x, y, w, h], 3, g.cor('#6a4122'), g.cor('#3a2414'), U * 0.03)
    c.fillStyle = g.cor('#c9a24a')
    c.fillRect(x + w * 0.2, y, U * 0.05, h)
    c.fillRect(x + w * 0.8 - U * 0.05, y, U * 0.05, h)
    c.fillRect(x + w / 2 - U * 0.04, y + h * 0.35, U * 0.08, h * 0.3)
  },
  cama: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const [x, y, w, h] = caixa(g, X, Y, W, H, U * 0.1)
    rr(c, [x, y, w, h], 4, g.cor('#5e3b22'), g.cor('#3a2414'), U * 0.025)
    const cob = o.cor || '#7a2e2e'
    if (W > H) {
      rr(c, [x + w * 0.3, y + U * 0.04, w * 0.68, h - U * 0.08], 3, g.cor(cob))
      rr(c, [x + U * 0.05, y + h * 0.15, w * 0.22, h * 0.7], 4, g.cor('#e8e2d4'))
    } else {
      rr(c, [x + U * 0.04, y + h * 0.3, w - U * 0.08, h * 0.68], 3, g.cor(cob))
      rr(c, [x + w * 0.15, y + U * 0.05, w * 0.7, h * 0.22], 4, g.cor('#e8e2d4'))
    }
  },
  lareira: (g, X, Y, W, H) => {
    const c = g.ctx
    rr(c, [X + 2, Y + 2, W - 4, H - 4], 3, g.cor('#5a5550'), g.cor('#36322e'), U * 0.04)
    rr(c, [X + W * 0.22, Y + H * 0.22, W * 0.56, H * 0.56], 2, g.cor('#1e1510'))
    fogo(c, X + W / 2, Y + H / 2, Math.min(W, H) * 0.3)
  },
  fogueira: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.36
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      bola(
        c,
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
        U * 0.08,
        g.cor('#6e6a64', ((i % 3) - 1) * 0.15),
        g.cor('#3a3632'),
        U * 0.015,
      )
    }
    bola(c, x, y, r * 0.8, g.cor('#2a1d14'))
    fogo(c, x, y, r * 1.1)
  },
  arvore: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.48
    sombra(g, () => bola(c, x + U * 0.06, y + U * 0.06, r, '#000'))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      bola(c, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.58, g.cor('#2c5226'))
    }
    bola(c, x - r * 0.15, y - r * 0.15, r * 0.55, g.cor('#3d6c31'))
    bola(c, x - r * 0.3, y - r * 0.3, r * 0.22, g.cor('#5b8a44'))
  },
  arbusto: (g, X, Y, W, H) => {
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.3
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      bola(g.ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.65, g.cor('#3a6630', (i % 2) * 0.1))
    }
  },
  rocha: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.42
    const s = o.s || 1
    const forma = () => {
      c.beginPath()
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        const k = 0.72 + hash(i, s, 3) * 0.3
        if (i) c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k)
        else c.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k)
      }
      c.closePath()
    }
    sombra(g, () => {
      forma()
      c.fill()
    })
    forma()
    c.fillStyle = g.cor('#77726b')
    c.fill()
    c.strokeStyle = g.cor('#46423d')
    c.lineWidth = U * 0.03
    c.stroke()
    bola(c, x - r * 0.25, y - r * 0.25, r * 0.25, g.cor('#8f8a82'))
  },
  coluna: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.38
    sombra(g, () => bola(c, x, y, r, '#000'))
    bola(c, x, y, r, g.cor('#8b857c'), g.cor('#55504a'), U * 0.035)
    bola(c, x, y, r * 0.7, null, g.cor('#6e6961'), U * 0.02)
  },
  trono: (g, X, Y, W, H) => {
    rr(g.ctx, [X + W * 0.1, Y + H * 0.05, W * 0.8, H * 0.4], 4, g.cor('#8a6a2a'), g.cor('#5a4418'), U * 0.03)
    rr(g.ctx, [X + W * 0.18, Y + H * 0.35, W * 0.64, H * 0.55], 4, g.cor('#7c1f1f'), g.cor('#4a1212'), U * 0.03)
  },
  tapete: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 2, g.cor(o.cor || '#6e2323'))
    c.strokeStyle = g.cor('#b8913a')
    c.lineWidth = U * 0.025
    c.strokeRect(X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d)
  },
  estrado: (g, X, Y, W, H) => rr(g.ctx, [X + 2, Y + 2, W - 4, H - 4], 4, g.cor('#8d877d'), g.cor('#5e5952'), U * 0.03),
  palco: (g, X, Y, W, H) => rr(g.ctx, [X + 3, Y + 3, W - 6, H - 6], 3, g.cor('#6a4527'), g.cor('#3d2716'), U * 0.04),
  estante: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    const x = X + d
    const y = Y + d
    const w = W - 2 * d
    const h = H - 2 * d
    const deitada = W >= H
    rr(c, [x, y, w, h], 2, g.cor('#5a3920'), g.cor('#36220f'), U * 0.03)
    const n = Math.floor((deitada ? w : h) / (U * 0.12))
    for (let i = 0; i < n; i++) {
      c.fillStyle = g.cor(ciclo(['#7a2e2e', '#2e4a7a', '#2e6a3a', '#8a6a2a', '#5a2e6a'], i))
      if (deitada) c.fillRect(x + i * U * 0.12 + 3, y + 3, U * 0.09, h - 6)
      else c.fillRect(x + 3, y + i * U * 0.12 + 3, w - 6, U * 0.09)
    }
  },
  poco: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.42
    sombra(g, () => bola(c, x, y, r, '#000'))
    bola(c, x, y, r, g.cor('#7d776e'), g.cor('#4a4640'), U * 0.04)
    bola(c, x, y, r * 0.62, g.cor('#1f3f52'))
  },
  carroca: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.15
    const deit = W > H
    c.fillStyle = g.cor('#262019')
    for (const k of [0.2, 0.75]) {
      if (deit) {
        c.fillRect(X + W * k, Y + d * 0.4, U * 0.3, U * 0.12)
        c.fillRect(X + W * k, Y + H - d * 0.4 - U * 0.12, U * 0.3, U * 0.12)
      } else {
        c.fillRect(X + d * 0.4, Y + H * k, U * 0.12, U * 0.3)
        c.fillRect(X + W - d * 0.4 - U * 0.12, Y + H * k, U * 0.12, U * 0.3)
      }
    }
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#8a6038'), g.cor('#4a321c'), U * 0.035)
    c.strokeStyle = g.cor('#4a321c')
    c.lineWidth = U * 0.015
    c.beginPath()
    for (let i = 1; i < 4; i++) {
      if (deit) {
        c.moveTo(X + d, Y + d + (i * (H - 2 * d)) / 4)
        c.lineTo(X + W - d, Y + d + (i * (H - 2 * d)) / 4)
      } else {
        c.moveTo(X + d + (i * (W - 2 * d)) / 4, Y + d)
        c.lineTo(X + d + (i * (W - 2 * d)) / 4, Y + H - d)
      }
    }
    c.stroke()
  },
  barraca: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.08
    rr(c, caixa(g, X, Y, W, H, d), 4, g.cor('#a8946a'), g.cor('#6a5a3c'), U * 0.03)
    c.fillStyle = g.cor('#8a7752')
    if (W >= H) c.fillRect(X + d, Y + H / 2, W - 2 * d, H / 2 - d)
    else c.fillRect(X + W / 2, Y + d, W / 2 - d, H - 2 * d)
    c.strokeStyle = g.cor('#5a4a2e')
    c.lineWidth = U * 0.03
    c.beginPath()
    if (W >= H) {
      c.moveTo(X + d, Y + H / 2)
      c.lineTo(X + W - d, Y + H / 2)
    } else {
      c.moveTo(X + W / 2, Y + d)
      c.lineTo(X + W / 2, Y + H - d)
    }
    c.stroke()
  },
  feno: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#c9a64b'), g.cor('#8a7030'), U * 0.025)
    c.strokeStyle = g.cor('#9a7d34')
    c.lineWidth = U * 0.015
    c.beginPath()
    for (let i = 1; i < 4; i++) {
      c.moveTo(X + d, Y + d + (i * (H - 2 * d)) / 4)
      c.lineTo(X + W - d, Y + d + (i * (H - 2 * d)) / 4)
    }
    c.stroke()
  },
  espantalho: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    c.strokeStyle = g.cor('#5a3b22')
    c.lineWidth = U * 0.06
    c.beginPath()
    c.moveTo(x - W * 0.35, y)
    c.lineTo(x + W * 0.35, y)
    c.moveTo(x, y - H * 0.3)
    c.lineTo(x, y + H * 0.35)
    c.stroke()
    bola(c, x, y - H * 0.25, U * 0.13, g.cor('#a08a50'), g.cor('#5a4a2a'), U * 0.02)
  },
  animal: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const cor = o.cor || '#6b4a2e'
    c.save()
    c.translate(X + W / 2, Y + H / 2)
    c.rotate(o.rot || 0)
    c.beginPath()
    c.ellipse(0, 0, W * 0.36, H * 0.2, 0, 0, Math.PI * 2)
    c.fillStyle = g.cor(cor)
    c.fill()
    bola(c, W * 0.36, 0, U * 0.1, g.cor(cor, -0.15))
    c.restore()
  },
  carro: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.08
    const cor = o.cor || '#7a2a2a'
    rr(c, caixa(g, X, Y, W, H, d), U * 0.2, g.cor(cor), g.cor(cor, -0.5), U * 0.03)
    c.fillStyle = g.cor('#28313a')
    if (W > H) {
      c.fillRect(X + W * 0.28, Y + d * 2, W * 0.12, H - 4 * d)
      c.fillRect(X + W * 0.66, Y + d * 2, W * 0.1, H - 4 * d)
    } else {
      c.fillRect(X + d * 2, Y + H * 0.28, W - 4 * d, H * 0.12)
      c.fillRect(X + d * 2, Y + H * 0.66, W - 4 * d, H * 0.1)
    }
  },
  poste: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const gr = c.createRadialGradient(x, y, 0, x, y, U * 0.9)
    gr.addColorStop(0, '#f5d77a')
    gr.addColorStop(1, 'transparent')
    c.save()
    c.globalAlpha = 0.28
    c.fillStyle = gr
    c.fillRect(x - U, y - U, U * 2, U * 2)
    c.restore()
    bola(c, x, y, U * 0.1, g.cor('#3a3c40'), g.cor('#1c1d20'), U * 0.02)
  },
  lixeira: (g, X, Y, W, H) =>
    rr(g.ctx, [X + W * 0.2, Y + H * 0.2, W * 0.6, H * 0.6], 3, g.cor('#4b5a4b'), g.cor('#2a332a'), U * 0.025),
  console: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#262c33'), g.cor('#131619'), U * 0.03)
    c.save()
    c.shadowColor = '#43b8c9'
    c.shadowBlur = U * 0.15
    rr(c, [X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d], 3, g.cor('#43b8c9', -0.1))
    c.restore()
  },
  reator: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.45
    bola(c, x, y, r, g.cor('#4f5760'), g.cor('#22272c'), U * 0.05)
    bola(c, x, y, r * 0.7, g.cor('#2b3138'))
    const gr = c.createRadialGradient(x, y, 0, x, y, r * 0.6)
    gr.addColorStop(0, '#e6fbff')
    gr.addColorStop(0.4, '#4cc9e0')
    gr.addColorStop(1, 'transparent')
    c.fillStyle = gr
    c.beginPath()
    c.arc(x, y, r * 0.6, 0, Math.PI * 2)
    c.fill()
  },
  tanque: (g, X, Y, W, H) => {
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.38
    bola(g.ctx, x, y, r, g.cor('#7fc4c9'), g.cor('#6d7378'), U * 0.05)
    bola(g.ctx, x - r * 0.3, y - r * 0.3, r * 0.2, g.cor('#d9f3f5'))
  },
  bancada: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#b8bcc0'), g.cor('#6d7378'), U * 0.03)
    for (let i = 0; i < 3; i++) {
      const x = X + d * 2 + (W - 4 * d) * hash(i, Math.round(X), 5)
      const y = Y + d * 2 + (H - 4 * d) * hash(i, Math.round(Y), 6)
      bola(c, x, y, U * 0.05, g.cor(ciclo(['#43b8c9', '#c9a04a', '#7a2e2e'], i)))
    }
  },
  maca: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.12
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#e3e6e8'), g.cor('#8a9095'), U * 0.03)
    if (W > H) rr(c, [X + d * 1.5, Y + H * 0.3, W * 0.18, H * 0.4], 3, g.cor('#ffffff'))
    else rr(c, [X + W * 0.3, Y + d * 1.5, W * 0.4, H * 0.18], 3, g.cor('#ffffff'))
  },
  mesaCirurgia: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.12
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#9aa3a8'), g.cor('#5a6166'), U * 0.03)
    const gr = c.createRadialGradient(X + W / 2, Y + H / 2, 0, X + W / 2, Y + H / 2, Math.max(W, H) * 0.7)
    gr.addColorStop(0, '#fffbe8')
    gr.addColorStop(1, 'transparent')
    c.save()
    c.globalAlpha = 0.35
    c.fillStyle = gr
    c.fillRect(X - W * 0.2, Y - H * 0.2, W * 1.4, H * 1.4)
    c.restore()
  },
  estatua: (g, X, Y, W, H) => {
    rr(g.ctx, [X + W * 0.12, Y + H * 0.12, W * 0.76, H * 0.76], 3, g.cor('#6f6a62'), g.cor('#46423d'), U * 0.03)
    bola(g.ctx, X + W / 2, Y + H / 2, Math.min(W, H) * 0.26, g.cor('#a39e95'), g.cor('#6f6a62'), U * 0.02)
  },
  altar: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#6f6a62'), g.cor('#3f3b36'), U * 0.035)
    c.fillStyle = g.cor('#d8d2c4')
    c.fillRect(X + d * 2, Y + H / 2 - U * 0.04, W - 4 * d, U * 0.08)
    for (const [qx, qy] of VELAS) bola(c, X + W * qx, Y + H * qy, U * 0.04, '#f2c14e')
  },
  tumulo: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.12
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#7b766e'), g.cor('#4a4640'), U * 0.03)
    c.strokeStyle = g.cor('#4a4640')
    c.lineWidth = U * 0.03
    c.beginPath()
    if (W > H) {
      c.moveTo(X + W * 0.3, Y + H / 2)
      c.lineTo(X + W * 0.7, Y + H / 2)
      c.moveTo(X + W * 0.4, Y + H * 0.3)
      c.lineTo(X + W * 0.4, Y + H * 0.7)
    } else {
      c.moveTo(X + W / 2, Y + H * 0.3)
      c.lineTo(X + W / 2, Y + H * 0.7)
      c.moveTo(X + W * 0.3, Y + H * 0.4)
      c.lineTo(X + W * 0.7, Y + H * 0.4)
    }
    c.stroke()
  },
  ossos: (g, X, Y, W, H) => {
    const c = g.ctx
    c.strokeStyle = g.cor('#d9d2c0')
    c.lineWidth = U * 0.035
    c.lineCap = 'round'
    c.beginPath()
    for (let i = 0; i < 3; i++) {
      const x = X + W * (0.2 + 0.6 * hash(i, Math.round(X), 2))
      const y = Y + H * (0.2 + 0.6 * hash(i, Math.round(Y), 3))
      const a = hash(i, Math.round(X + Y), 4) * Math.PI
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * U * 0.22, y + Math.sin(a) * U * 0.22)
    }
    c.stroke()
    bola(c, X + W * 0.6, Y + H * 0.4, U * 0.08, g.cor('#d9d2c0'))
  },
  escada: (g, X, Y, W, H) => {
    const c = g.ctx
    rr(c, [X + 3, Y + 3, W - 6, H - 6], 2, g.cor('#4f4a44'), g.cor('#2e2a26'), U * 0.03)
    for (let i = 0; i < 5; i++) {
      c.fillStyle = g.cor('#8a847b', -i * 0.12)
      if (W >= H) c.fillRect(X + 4 + (i * (W - 8)) / 5, Y + 4, (W - 8) / 5 - 2, H - 8)
      else c.fillRect(X + 4, Y + 4 + (i * (H - 8)) / 5, W - 8, (H - 8) / 5 - 2)
    }
  },
  alcapao: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.15
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 2, g.cor('#5e3d22'), g.cor('#2e1d10'), U * 0.03)
    c.fillStyle = g.cor('#8a8378')
    c.fillRect(X + d * 1.5, Y + H * 0.3, U * 0.12, U * 0.05)
    c.fillRect(X + d * 1.5, Y + H * 0.65, U * 0.12, U * 0.05)
  },
  canhao: (g, X, Y, W, H, o) => {
    const c = g.ctx
    c.save()
    c.translate(X + W / 2, Y + H / 2)
    c.rotate(o.rot || 0)
    rr(c, [-W * 0.2, -H * 0.28, W * 0.4, H * 0.56], 3, g.cor('#5a3b22'))
    rr(c, [-W * 0.12, -H * 0.48, W * 0.24, H * 0.6], U * 0.08, g.cor('#2b2b2b'), g.cor('#111111'), U * 0.02)
    c.restore()
  },
  mastro: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    sombra(g, () => bola(c, x, y, U * 0.2, '#000'))
    bola(c, x, y, U * 0.2, g.cor('#6a4526'), g.cor('#3a2414'), U * 0.03)
    bola(c, x, y, U * 0.08, g.cor('#3a2414'))
  },
  leme: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.32
    c.strokeStyle = g.cor('#7a5030')
    c.lineWidth = U * 0.04
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3)
    }
    c.stroke()
    bola(c, x, y, r, null, g.cor('#7a5030'), U * 0.05)
  },
  vaso: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    bola(c, x, y, U * 0.18, g.cor('#8a5a3a'))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      bola(c, x + Math.cos(a) * U * 0.12, y + Math.sin(a) * U * 0.12, U * 0.1, g.cor('#3f6f33', (i % 2) * 0.15))
    }
  },
  sofa: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.1
    const cor = o.cor || '#4a5a7a'
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], U * 0.12, g.cor(cor), g.cor(cor, -0.45), U * 0.03)
    c.strokeStyle = g.cor(cor, -0.3)
    c.lineWidth = U * 0.02
    c.beginPath()
    if (W > H) {
      c.moveTo(X + W / 2, Y + d * 2)
      c.lineTo(X + W / 2, Y + H - d * 2)
    } else {
      c.moveTo(X + d * 2, Y + H / 2)
      c.lineTo(X + W - d * 2, Y + H / 2)
    }
    c.stroke()
  },
  fogao: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#454545'), g.cor('#222222'), U * 0.03)
    for (const [qx, qy] of BOCAS) bola(c, X + W * qx, Y + H * qy, U * 0.08, null, g.cor('#888888'), U * 0.02)
  },
  pia: (g, X, Y, W, H) => {
    const d = U * 0.12
    rr(g.ctx, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#b8bec2'), g.cor('#6d7378'), U * 0.03)
    rr(g.ctx, [X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d], 6, g.cor('#8e969b'))
  },
  banheira: (g, X, Y, W, H) => {
    const d = U * 0.1
    rr(g.ctx, [X + d, Y + d, W - 2 * d, H - 2 * d], U * 0.2, g.cor('#e8eaec'), g.cor('#8a9095'), U * 0.03)
    rr(g.ctx, [X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d], U * 0.16, g.cor('#bcd8e0'))
  },
  trilho: (g, X, Y, W, H) => {
    const c = g.ctx
    const deit = W >= H
    c.fillStyle = g.cor('#5a3b22')
    const n = Math.round((deit ? W : H) / (U * 0.25))
    for (let i = 0; i < n; i++) {
      if (deit) c.fillRect(X + i * U * 0.25, Y + H * 0.2, U * 0.1, H * 0.6)
      else c.fillRect(X + W * 0.2, Y + i * U * 0.25, W * 0.6, U * 0.1)
    }
    c.fillStyle = g.cor('#8a8f94')
    if (deit) {
      c.fillRect(X, Y + H * 0.3, W, U * 0.04)
      c.fillRect(X, Y + H * 0.66, W, U * 0.04)
    } else {
      c.fillRect(X + W * 0.3, Y, U * 0.04, H)
      c.fillRect(X + W * 0.66, Y, U * 0.04, H)
    }
  },
  carrinho: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.15
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#5a4a3a'), g.cor('#2a221a'), U * 0.03)
    for (let i = 0; i < 4; i++)
      bola(c, X + W * (0.3 + 0.4 * hash(i, 1, 9)), Y + H * (0.3 + 0.4 * hash(i, 2, 9)), U * 0.06, g.cor('#8d8378'))
  },
  nave: (g, X, Y, W, H) => {
    const c = g.ctx
    const casco = () => {
      c.beginPath()
      c.moveTo(X + W * 0.95, Y + H / 2)
      c.lineTo(X + W * 0.1, Y + H * 0.1)
      c.lineTo(X + W * 0.25, Y + H / 2)
      c.lineTo(X + W * 0.1, Y + H * 0.9)
      c.closePath()
    }
    sombra(g, () => {
      casco()
      c.fill()
    })
    casco()
    c.fillStyle = g.cor('#8a949e')
    c.fill()
    c.strokeStyle = g.cor('#3d444c')
    c.lineWidth = U * 0.04
    c.stroke()
    bola(c, X + W * 0.62, Y + H / 2, U * 0.18, g.cor('#43b8c9', -0.2))
  },
  contentor: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.08
    const cor = o.cor || '#5d6e50'
    rr(c, caixa(g, X, Y, W, H, d), 2, g.cor(cor), g.cor(cor, -0.5), U * 0.03)
    c.fillStyle = g.cor(cor, -0.25)
    const deit = W >= H
    const n = Math.floor((deit ? W : H) / (U * 0.2))
    for (let i = 1; i < n; i++) {
      if (deit) c.fillRect(X + i * U * 0.2, Y + d, U * 0.03, H - 2 * d)
      else c.fillRect(X + d, Y + i * U * 0.2, W - 2 * d, U * 0.03)
    }
  },
  faixa: (g, X, Y, W, H) => {
    const c = g.ctx
    c.fillStyle = g.cor('#e3dcc0')
    if (W >= H) c.fillRect(X + W * 0.15, Y + H / 2 - U * 0.03, W * 0.7, U * 0.06)
    else c.fillRect(X + W / 2 - U * 0.03, Y + H * 0.15, U * 0.06, H * 0.7)
  },
  zebra: (g, X, Y, W, H) => {
    const c = g.ctx
    c.fillStyle = g.cor('#e3dcc0')
    const deit = W >= H
    const n = Math.round((deit ? W : H) / (U * 0.25))
    for (let i = 0; i < n; i += 2) {
      if (deit) c.fillRect(X + i * U * 0.25, Y + U * 0.1, U * 0.25, H - U * 0.2)
      else c.fillRect(X + U * 0.1, Y + i * U * 0.25, W - U * 0.2, U * 0.25)
    }
  },
  tronco: (g, X, Y, W, H) => {
    const d = U * 0.22
    rr(g.ctx, [X + U * 0.08, Y + d, W - U * 0.16, H - 2 * d], U * 0.12, g.cor('#6a4526'), g.cor('#3a2414'), U * 0.025)
    bola(g.ctx, X + W - U * 0.18, Y + H / 2, (H - 2 * d) / 2 - 2, g.cor('#a07a50'))
  },
  bigorna: (g, X, Y, W, H) =>
    rr(g.ctx, [X + W * 0.2, Y + H * 0.3, W * 0.6, H * 0.4], 3, g.cor('#2e2e30'), g.cor('#111111'), U * 0.02),
  antena: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    bola(c, x, y, Math.min(W, H) * 0.4, g.cor('#9aa6b2'), g.cor('#3d444c'), U * 0.04)
    bola(c, x, y, Math.min(W, H) * 0.12, g.cor('#3d444c'))
    c.strokeStyle = g.cor('#3d444c')
    c.lineWidth = U * 0.03
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + W * 0.3, y - H * 0.3)
    c.stroke()
  },
}
