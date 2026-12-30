import { comPassagem } from '@/immersion/kit/passage'
import { naRua } from './passes'
import {
  cor01,
  criaBolhas,
  engrossa,
  escorreFio,
  fluidoDisponivel,
  novoFio,
  pintaFluido,
  poeBolha,
  poeFio,
  type Fio,
  type Fisica,
  type Material,
} from '@/immersion/fluid'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import CEU from './sky'

/* ---------- RITMO DO CLIMA ---------- */

type Ritmo = { chuva: number; fumo: number; neon: number; luz: number; vel: number; pisca: number }

const CHAVES = ['chuva', 'fumo', 'neon', 'luz', 'vel', 'pisca'] as const

const RITMO: Record<Clima, Ritmo> = {
  normal: { chuva: 1, fumo: 1, neon: 1, luz: 1, vel: 1, pisca: 1 },
  combate: { chuva: 1.7, fumo: 1.3, neon: 1.4, luz: 0.8, vel: 1.6, pisca: 2.2 },
  descanso: { chuva: 0.55, fumo: 0.7, neon: 0.6, luz: 1.2, vel: 0.6, pisca: 0.5 },
  luto: { chuva: 0.3, fumo: 0.4, neon: 0.2, luz: 0.55, vel: 0.5, pisca: 0 },
}

function aproxima(r: Ritmo, alvo: Ritmo, k: number): void {
  for (const ch of CHAVES) r[ch] += (alvo[ch] - r[ch]) * k
}

const temClasse = (c: string) => document.documentElement.classList.contains(c)

/* ---------- FOLHAS PRE-DESENHADAS ---------- */

function folha(w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  return cv
}

function pintada(
  w: number,
  h: number,
  pinta: (g: CanvasRenderingContext2D, cv: HTMLCanvasElement) => void,
): HTMLCanvasElement {
  const cv = folha(w, h)
  const g = cv.getContext('2d')
  if (g) pinta(g, cv)
  return cv
}

function halo(c: ContextoAmbiente, tam: number, token: TokenCor, alfa: number): HTMLCanvasElement {
  return pintada(tam, tam, (g) => {
    const r = tam / 2
    const gr = g.createRadialGradient(r, r, 0, r, r, r)
    gr.addColorStop(0, c.cor(token, alfa))
    gr.addColorStop(0.45, c.cor(token, alfa * 0.35))
    gr.addColorStop(1, c.cor(token, 0))
    g.fillStyle = gr
    g.fillRect(0, 0, tam, tam)
  })
}

function vinheta(c: ContextoAmbiente): HTMLCanvasElement {
  const tam = 256
  return pintada(tam, tam, (g) => {
    const r = tam / 2
    const gr = g.createRadialGradient(r, r, 0, r, r, r)
    gr.addColorStop(0, c.cor('bg', 0))
    gr.addColorStop(0.4, c.cor('bg', 0))
    gr.addColorStop(1, c.cor('bg', 1))
    g.fillStyle = gr
    g.fillRect(0, 0, tam, tam)
  })
}

function grao(c: ContextoAmbiente): HTMLCanvasElement {
  const tam = 128
  return pintada(tam, tam, (g) => {
    const img = g.createImageData(tam, tam)
    const d = img.data
    for (let i = 3; i < d.length; i += 4) {
      const v = Math.random()
      d[i] = v > 0.6 ? Math.round(((v - 0.6) / 0.4) * 255) : 0
    }
    g.putImageData(img, 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = c.cor('fg')
    g.fillRect(0, 0, tam, tam)
  })
}

function persiana(c: ContextoAmbiente, w: number, h: number): HTMLCanvasElement {
  const k = 0.5
  return pintada(w * k, h * k, (g, cv) => pintaPersiana(g, cv, c, w, h, k))
}

function pintaPersiana(
  g: CanvasRenderingContext2D,
  cv: HTMLCanvasElement,
  c: ContextoAmbiente,
  w: number,
  h: number,
  k: number,
): void {
  const diag = Math.hypot(w, h)
  const largura = diag * 0.5
  const altura = diag * 0.6
  const passo = Math.max(16, h / 24)
  const faixa = passo * 0.6
  g.scale(k, k)
  g.translate(w * 0.64, h * 0.4)
  g.rotate(-0.4)
  g.transform(1, 0, -0.32, 1, 0, 0)
  const nada = c.cor('fg', 0)
  const luz = c.cor('fg', 0.06)
  const meia = c.cor('fg', 0.022)
  for (let y = -altura / 2; y < altura / 2; y += passo) {
    const gr = g.createLinearGradient(0, y, 0, y + faixa)
    gr.addColorStop(0, nada)
    gr.addColorStop(0.3, luz)
    gr.addColorStop(0.75, meia)
    gr.addColorStop(1, nada)
    g.fillStyle = gr
    g.fillRect(-largura / 2, y, largura, faixa)
  }
  g.globalCompositeOperation = 'destination-out'
  g.fillStyle = c.cor('fg', 1)
  g.fillRect(-passo * 0.2, -altura / 2, passo * 0.4, altura)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalCompositeOperation = 'destination-in'
  const cx = cv.width * 0.64
  const cy = cv.height * 0.4
  const m = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(cv.width, cv.height) * 0.6)
  m.addColorStop(0, c.cor('fg', 1))
  m.addColorStop(0.5, c.cor('fg', 0.8))
  m.addColorStop(1, c.cor('fg', 0))
  g.fillStyle = m
  g.fillRect(0, 0, cv.width, cv.height)
}

function gota(c: ContextoAmbiente): HTMLCanvasElement {
  const tam = 32
  return pintada(tam, tam, (g) => {
    const r = tam / 2
    g.fillStyle = c.cor('fg', 0.1)
    g.beginPath()
    g.arc(r, r, r - 2, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = c.cor('bg', 0.4)
    g.lineWidth = 2.5
    g.beginPath()
    g.arc(r, r, r - 3, 0.15 * Math.PI, 0.85 * Math.PI)
    g.stroke()
    g.fillStyle = c.cor('fg', 0.3)
    g.beginPath()
    g.arc(r - r * 0.32, r - r * 0.35, r * 0.22, 0, Math.PI * 2)
    g.fill()
  })
}

/* ---------- LUGARES ---------- */

function xDaBorda(w: number): number {
  const u = Math.random()
  const esquerda = u < 0.5
  const k = Math.pow(esquerda ? u * 2 : (u - 0.5) * 2, 1.6) * w * 0.32
  return esquerda ? k : w - k
}

const entre = (a: number, b: number) => a + Math.random() * (b - a)

/* ---------- O ESCRITORIO (FUNDO) ---------- */

function escritorio(c: ContextoAmbiente, limpa: boolean, mini: boolean): PintorAmbiente {
  const shader = !!c.ceu
  const { ctx, mouse } = c
  let w = c.w
  let h = c.h
  const d = c.densidade
  const epico = c.intensidade === 'epico' && !mini
  const ritmo: Ritmo = { ...RITMO.normal }

  let luz = persiana(c, w, h)
  const fumo = halo(c, 64, 'fg2', 0.2)
  const neon = halo(c, 256, 'blood2', 1)
  const lampada = halo(c, 256, 'gold2', 1)
  const escuro = vinheta(c)
  const ladrilho = grao(c)
  const padrao = ctx.createPattern(ladrilho, 'repeat')
  const breu = c.cor('bg', 1)
  const cisco = c.cor('fg', 1)

  const nF = Math.round(8 * d)
  const fx = new Float32Array(nF)
  const fy = new Float32Array(nF)
  const fv = new Float32Array(nF)
  const ft = new Float32Array(nF)
  const fs = new Float32Array(nF)
  const fd = new Uint8Array(nF)

  const nP = Math.round(14 * d)
  const px = new Float32Array(nP)
  const py = new Float32Array(nP)
  const pvx = new Float32Array(nP)
  const pvy = new Float32Array(nP)
  const pf = new Float32Array(nP)

  const nasceFumo = (i: number, espalha: boolean) => {
    const direita = Math.random() < 0.3
    fd[i] = direita ? 1 : 0
    fx[i] = direita ? w * entre(0.86, 0.94) : w * entre(0.05, 0.12)
    fy[i] = h + 20
    ft[i] = entre(7, 12)
    fv[i] = espalha ? Math.random() * ft[i]! : ft[i]!
    fs[i] = Math.random() * 6
  }
  const nascePoeira = (i: number) => {
    px[i] = Math.random() * w
    py[i] = Math.random() * h
    pvx[i] = entre(-4, 4)
    pvy[i] = entre(-3, 3)
    pf[i] = Math.random() * 6
  }
  for (let i = 0; i < nF; i++) nasceFumo(i, true)
  for (let i = 0; i < nP; i++) nascePoeira(i)

  const nR = shader ? 0 : Math.round(70 * d)
  const rx = new Float32Array(nR)
  const ry = new Float32Array(nR)
  const rl = new Float32Array(nR)
  const rv = new Float32Array(nR)
  const nasceChuva = (i: number, espalha: boolean) => {
    rx[i] = Math.random() * (w + h * 0.3) - h * 0.3
    ry[i] = espalha ? Math.random() * h : -entre(10, 60)
    rl[i] = entre(10, 26)
    rv[i] = entre(520, 760)
  }
  for (let i = 0; i < nR; i++) nasceChuva(i, true)

  let piscaEm = entre(8, 18)
  let trocas = 0
  let trocaEm = 0
  let apagado = false
  let farolEm = entre(14, 26)
  let farol = -1
  let graoEm = 0
  let gx = 0
  let gy = 0
  let lan = 0
  let lx = w / 2
  let ly = h / 2

  function piscaNeon(t: number): void {
    if (temClasse('imx-sem-flashes') || ritmo.pisca < 0.05) {
      apagado = false
      trocas = 0
      piscaEm = t + 10
      return
    }
    if (trocas > 0) {
      if (t >= trocaEm) {
        apagado = !apagado
        trocas--
        trocaEm = t + entre(0.22, 0.45)
      }
      return
    }
    if (t >= piscaEm) {
      trocas = 2 * (1 + Math.floor(Math.random() * 2))
      trocaEm = t
      piscaEm = t + entre(14, 30) / Math.max(0.3, ritmo.pisca)
    }
  }

  function desenhaLuz(t: number): void {
    ctx.globalAlpha = Math.min(1, ritmo.luz * (0.85 + 0.15 * Math.sin(t * 0.11)))
    ctx.drawImage(luz, Math.sin(t * 0.017) * w * 0.025, Math.cos(t * 0.013) * h * 0.015, w, h)
    if (!epico) return
    if (farol < 0 && t >= farolEm) farol = 0
    if (farol >= 0) {
      const f = farol / 3.4
      ctx.globalAlpha = Math.sin(Math.PI * f) * 0.6 * ritmo.luz
      ctx.drawImage(luz, (f - 0.5) * w * 1.3, 0, w, h)
    }
  }

  function desenhaNeon(): void {
    const k = 0.075 * ritmo.neon * (apagado ? 0.35 : 1)
    if (k <= 0.002) return
    const r = Math.max(w, h) * 0.55
    ctx.globalAlpha = k
    ctx.drawImage(neon, w - r * 0.55, h * 0.28 - r, r * 2, r * 2)
    ctx.globalAlpha = k * 0.5
    ctx.drawImage(neon, w - r * 0.35, h * 0.72 - r * 0.2, r * 0.7, r * 0.4)
  }

  function desenhaFumo(dt: number, t: number): void {
    const vel = ritmo.vel
    for (let i = 0; i < nF; i++) {
      fv[i] = fv[i]! - dt * vel
      if (fv[i]! <= 0) nasceFumo(i, false)
      const total = ft[i]!
      const f = fv[i]! / total
      const idade = total - fv[i]!
      const sobe = idade * 26
      const x = fx[i]! + Math.sin(t * 0.45 + fs[i]!) * 14 * (1 - f) + (fd[i] ? -1 : 1) * sobe * 0.18
      const y = fy[i]! - sobe
      const r = 24 + (1 - f) * 110
      ctx.globalAlpha = Math.sin(Math.PI * (1 - f)) * 0.55 * Math.min(1.2, ritmo.fumo)
      ctx.drawImage(fumo, x - r, y - r, r * 2, r * 2)
    }
  }

  function desenhaChuva(dt: number): void {
    if (!nR) return
    ctx.strokeStyle = cisco
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.08 * Math.min(1.4, ritmo.chuva)
    ctx.beginPath()
    const n = Math.round(nR * Math.min(1, 0.4 + 0.6 * ritmo.chuva))
    for (let i = 0; i < nR; i++) {
      ry[i] = ry[i]! + rv[i]! * dt * ritmo.vel
      rx[i] = rx[i]! + rv[i]! * 0.28 * dt * ritmo.vel
      if (ry[i]! > h + 30) nasceChuva(i, false)
      if (i >= n) continue
      ctx.moveTo(rx[i]!, ry[i]!)
      ctx.lineTo(rx[i]! - rl[i]! * 0.28, ry[i]! - rl[i]!)
    }
    ctx.stroke()
  }

  function desenhaVoluta(t: number, ox: number, k: number, forca: number): void {
    ctx.strokeStyle = cisco
    for (let fio = 0; fio < 3; fio++) {
      const fase = k + fio * 1.7
      let px = ox
      let py = h
      for (let s = 1; s <= 24; s++) {
        const f = s / 24
        const y = h - f * h * 0.7
        const x = ox + Math.sin(f * 7 - t * 0.5 + fase) * 26 * f + Math.sin(f * 15 - t * 0.9 + fase * 2) * 9 * f * f
        ctx.globalAlpha = 0.05 * forca * Math.sin(Math.PI * f) * Math.min(1.2, ritmo.fumo)
        ctx.lineWidth = 0.8 + f * 5
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(x, y)
        ctx.stroke()
        px = x
        py = y
      }
    }
  }

  function desenhaPoeira(dt: number, t: number): void {
    ctx.fillStyle = cisco
    for (let i = 0; i < nP; i++) {
      px[i] = px[i]! + pvx[i]! * dt * ritmo.vel
      py[i] = py[i]! + pvy[i]! * dt * ritmo.vel
      if (px[i]! < -5 || px[i]! > w + 5 || py[i]! < -5 || py[i]! > h + 5) nascePoeira(i)
      ctx.globalAlpha = (0.04 + 0.14 * Math.max(0, Math.sin(pf[i]! + t * 0.5))) * ritmo.luz
      ctx.fillRect(px[i]!, py[i]!, 1.6, 1.6)
    }
  }

  function desenhaGrao(t: number): void {
    if (!padrao) return
    if (t >= graoEm) {
      graoEm = t + 0.42
      gx = Math.floor(Math.random() * 128)
      gy = Math.floor(Math.random() * 128)
    }
    ctx.globalAlpha = epico ? 0.07 : 0.05
    ctx.fillStyle = padrao
    ctx.translate(gx, gy)
    ctx.fillRect(-gx, -gy, w, h)
    ctx.translate(-gx, -gy)
  }

  function desenhaLanterna(dt: number): void {
    const quer = epico && mouse.ativo && !temClasse('imx-sem-cursor') ? 1 : 0
    lan += (quer - lan) * Math.min(1, dt * 4)
    if (lan < 0.01) return
    const k = Math.min(1, dt * 10)
    lx += (mouse.x - lx) * k
    ly += (mouse.y - ly) * k
    const r = Math.min(w, h) * 0.3
    ctx.globalAlpha = 0.3 * lan
    ctx.drawImage(escuro, lx - r, ly - r, r * 2, r * 2)
    ctx.fillStyle = breu
    ctx.fillRect(0, 0, w, Math.max(0, ly - r))
    ctx.fillRect(0, ly + r, w, Math.max(0, h - ly - r))
    ctx.fillRect(0, ly - r, Math.max(0, lx - r), r * 2)
    ctx.fillRect(lx + r, ly - r, Math.max(0, w - lx - r), r * 2)
    ctx.globalAlpha = 0.1 * lan
    ctx.drawImage(lampada, lx - r * 1.1, ly - r * 1.1, r * 2.2, r * 2.2)
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      luz = persiana(c, w, h)
    },
    quadro(dt, t) {
      if (limpa) ctx.clearRect(0, 0, w, h)
      if (d <= 0) return
      aproxima(ritmo, RITMO[c.clima()], Math.min(1, dt * 0.8))
      piscaNeon(t)
      if (farol >= 0) {
        farol += dt
        if (farol > 3.4) {
          farol = -1
          farolEm = t + entre(22, 42)
        }
      }
      if (!shader) {
        desenhaLuz(t)
        desenhaNeon()
        desenhaFumo(dt, t)
        desenhaChuva(dt)
        desenhaVoluta(t, w * 0.14, 0, 1)
        desenhaVoluta(t * 0.85, w * 0.9, 4, 0.6)
      }
      desenhaPoeira(dt, t)
      if (!shader) desenhaGrao(t)
      desenhaLanterna(dt)
      ctx.globalAlpha = 1
    },
  }
}

/* ---------- A AGUA NO VIDRO ---------- */

const AGUA: Fisica = { peso: 5.2, segura: 0.34, perde: 0.2, fino: 0.26, seca: 1.1, passo: 0.95 }
const PASSO_DA_BUSCA = 60

type Pousada = { x: number; y: number; r: number; alvo: number; torto: number; lado: number }

function agua(c: ContextoAmbiente, ritmo: Ritmo, mini: boolean, larg: () => [number, number]) {
  const b = criaBolhas(2600)
  const luz = cor01(c.cor(c.claro ? 'bg' : 'fg', 1))
  const material: Material = { cor: luz, fundo: cor01(c.cor(c.claro ? 'fg' : 'bg', 1)), brilho: luz, agua: true }
  const escala = mini ? 1 : Math.min(1, c.dpr) * (c.intensidade === 'epico' ? 0.85 : 0.65)
  const total = Math.max(6, Math.round(58 * Math.min(1.6, c.densidade)))
  const pousadas: Pousada[] = []
  let fios: Fio[] = []
  let falta = 0
  const pousa = (p: Pousada | null, cresce: boolean): Pousada => {
    const [w, h] = larg()
    const grande = Math.random() < 0.22
    const alvo = (grande ? entre(4, 6.4) : entre(1.4, 3.4)) * (mini ? 0.7 : 1)
    const n = p ?? { x: 0, y: 0, r: 0, alvo, torto: 0, lado: 0 }
    n.x = xDaBorda(w)
    n.y = Math.random() * h
    n.alvo = alvo
    n.r = cresce ? 0 : alvo * Math.random()
    n.torto = entre(0.2, 0.7)
    n.lado = entre(-1, 1)
    return n
  }
  for (let i = 0; i < total; i++) pousadas.push(pousa(null, false))

  function bebe(f: Fio): void {
    for (const p of pousadas) {
      const dx = p.x - f.x
      if (Math.abs(dx) > PASSO_DA_BUSCA) continue
      const perto = f.r + p.r
      if (dx * dx + (p.y - f.y) ** 2 > perto * perto) continue
      engrossa(f, p.r * 0.8)
      f.x += dx * 0.35
      pousa(p, true)
    }
  }

  return (dt: number): boolean => {
    const [w, h] = larg()
    b.n = 0
    const quantas = Math.min(total, Math.round(total * Math.min(1, 0.55 + 0.4 * ritmo.chuva)))
    for (let i = 0; i < quantas; i++) {
      const p = pousadas[i]!
      p.r += (p.alvo - p.r) * Math.min(1, dt * 0.35)
      p.alvo += dt * 0.05 * ritmo.chuva
      if (p.alvo > 7 && fios.length < 14) {
        const f = novoFio(p.x, p.y, p.r, 0)
        f.r = p.r
        f.incha = 0
        fios.push(f)
        pousa(p, true)
        continue
      }
      poeBolha(b, p.x, p.y, p.r)
      if (p.r > 2.2) poeBolha(b, p.x + p.lado * p.r * 0.5, p.y + p.r * p.torto, p.r * 0.74, 0.8)
    }
    falta -= dt * ritmo.chuva
    if (falta <= 0 && fios.length < (mini ? 3 : 9)) {
      falta = entre(0.9, 2.4)
      fios.push(novoFio(xDaBorda(w), Math.random() * h * 0.4, entre(4, 6.6) * (mini ? 0.6 : 1), 0))
    }
    for (const f of fios) {
      escorreFio(f, dt * Math.min(1.5, ritmo.vel), AGUA)
      bebe(f)
      if (f.parado) engrossa(f, dt * 1.4)
      f.rastro = f.rastro.filter((r) => {
        r.r -= dt * 0.12
        return r.r > 0.35
      })
      poeFio(b, f)
    }
    fios = fios.filter((f) => f.y < h + 30 || f.rastro.length > 0)
    c.ctx.globalAlpha = 0.8
    const deu = pintaFluido(c.ctx, b, w, h, escala, material)
    c.ctx.globalAlpha = 1
    return deu
  }
}

/* ---------- O VIDRO (FRENTE) ---------- */

const RASTRO = 10

function vidro(c: ContextoAmbiente, limpa: boolean, mini: boolean): PintorAmbiente {
  const { ctx, mouse } = c
  let w = c.w
  let h = c.h
  const d = c.densidade
  const epico = c.intensidade === 'epico' && !mini
  const ritmo: Ritmo = { ...RITMO.normal }
  const bolha = gota(c)
  const trilha = c.cor('fg', 1)
  const lampada = epico ? halo(c, 256, 'gold2', 1) : null
  const padrao = epico ? ctx.createPattern(grao(c), 'repeat') : null

  const nG = Math.round(32 * d)
  const gx = new Float32Array(nG)
  const gy = new Float32Array(nG)
  const gr = new Float32Array(nG)
  const gv = new Float32Array(nG)
  const gt = new Float32Array(nG)
  const ga = new Float32Array(nG)

  const nC = Math.max(1, Math.round(6 * d))
  const cx = new Float32Array(nC)
  const cy = new Float32Array(nC)
  const cv = new Float32Array(nC)
  const cr = new Float32Array(nC)
  const cp = new Float32Array(nC)
  const cs = new Float32Array(nC)
  const vivo = new Uint8Array(nC)
  const rastro = new Float32Array(nC * RASTRO * 2)
  const nr = new Uint8Array(nC)

  const nasceGota = (i: number, espalha: boolean) => {
    gx[i] = xDaBorda(w)
    gy[i] = Math.random() * h
    gr[i] = entre(1.5, mini ? 3 : 4.5)
    gt[i] = entre(6, 14)
    gv[i] = espalha ? Math.random() * gt[i]! : gt[i]!
    ga[i] = entre(0.45, 0.65)
  }
  for (let i = 0; i < nG; i++) nasceGota(i, true)

  const chove = fluidoDisponivel() ? agua(c, ritmo, mini, () => [w, h]) : null
  let proxima = entre(0.5, 2)
  let graoEm = 0
  let ox = 0
  let oy = 0
  let lan = 0
  let lx = w / 2
  let ly = h / 2

  function solta(t: number): void {
    if (t < proxima) return
    proxima = t + entre(1.1, 2.4) / Math.max(0.2, ritmo.chuva)
    for (let i = 0; i < nC; i++) {
      if (vivo[i]) continue
      vivo[i] = 1
      cx[i] = xDaBorda(w)
      cy[i] = Math.random() * h * 0.5
      cr[i] = entre(2.5, 4.5)
      cv[i] = entre(70, 170)
      cp[i] = 0
      cs[i] = Math.random() * 6
      nr[i] = 1
      rastro[i * RASTRO * 2] = cx[i]!
      rastro[i * RASTRO * 2 + 1] = cy[i]!
      return
    }
  }

  function anota(i: number): void {
    const b = i * RASTRO * 2
    const n = nr[i]!
    const ux = rastro[b + (n - 1) * 2]!
    const uy = rastro[b + (n - 1) * 2 + 1]!
    if (cy[i]! - uy < 14 && Math.abs(cx[i]! - ux) < 14) return
    if (n < RASTRO) {
      rastro[b + n * 2] = cx[i]!
      rastro[b + n * 2 + 1] = cy[i]!
      nr[i] = n + 1
      return
    }
    for (let k = 0; k < RASTRO - 1; k++) {
      rastro[b + k * 2] = rastro[b + k * 2 + 2]!
      rastro[b + k * 2 + 1] = rastro[b + k * 2 + 3]!
    }
    rastro[b + (RASTRO - 1) * 2] = cx[i]!
    rastro[b + (RASTRO - 1) * 2 + 1] = cy[i]!
  }

  function escorre(dt: number): void {
    ctx.strokeStyle = trilha
    for (let i = 0; i < nC; i++) {
      if (!vivo[i]) continue
      if (cp[i]! > 0) cp[i] = cp[i]! - dt
      else {
        cy[i] = cy[i]! + cv[i]! * dt * ritmo.vel
        cx[i] = cx[i]! + Math.sin(cy[i]! * 0.045 + cs[i]!) * 0.35
        if (Math.random() < dt * 0.9) cp[i] = entre(0.12, 0.5)
      }
      anota(i)
      if (cy[i]! > h + 12) {
        vivo[i] = 0
        continue
      }
      const b = i * RASTRO * 2
      const n = nr[i]!
      ctx.globalAlpha = 0.15
      ctx.lineWidth = cr[i]! * 0.55
      ctx.beginPath()
      ctx.moveTo(rastro[b]!, rastro[b + 1]!)
      for (let k = 1; k < n; k++) ctx.lineTo(rastro[b + k * 2]!, rastro[b + k * 2 + 1]!)
      ctx.lineTo(cx[i]!, cy[i]!)
      ctx.stroke()
      const r = cr[i]! * 1.3
      ctx.globalAlpha = 0.65
      ctx.drawImage(bolha, cx[i]! - r, cy[i]! - r, r * 2, r * 2)
    }
  }

  function pousa(dt: number): void {
    const limite = Math.min(nG, Math.round(nG * Math.min(1, 0.62 * ritmo.chuva)))
    for (let i = 0; i < nG; i++) {
      gv[i] = gv[i]! - dt
      if (gv[i]! <= 0) nasceGota(i, false)
      if (i >= limite) continue
      const idade = gt[i]! - gv[i]!
      const env = Math.min(1, idade / 0.6, gv[i]! / 1.5)
      const r = gr[i]!
      ctx.globalAlpha = ga[i]! * env
      ctx.drawImage(bolha, gx[i]! - r, gy[i]! - r, r * 2, r * 2)
    }
  }

  function filme(dt: number, t: number): void {
    if (padrao) {
      if (t >= graoEm) {
        graoEm = t + 0.42
        ox = Math.floor(Math.random() * 128)
        oy = Math.floor(Math.random() * 128)
      }
      ctx.globalAlpha = 0.025
      ctx.fillStyle = padrao
      ctx.translate(ox, oy)
      ctx.fillRect(-ox, -oy, w, h)
      ctx.translate(-ox, -oy)
    }
    if (!lampada) return
    const quer = mouse.ativo && !temClasse('imx-sem-cursor') ? 1 : 0
    lan += (quer - lan) * Math.min(1, dt * 4)
    if (lan < 0.01) return
    const k = Math.min(1, dt * 10)
    lx += (mouse.x - lx) * k
    ly += (mouse.y - ly) * k
    const r = Math.min(w, h) * 0.32
    ctx.globalAlpha = 0.045 * lan
    ctx.drawImage(lampada, lx - r, ly - r, r * 2, r * 2)
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      for (let i = 0; i < nG; i++) if (gx[i]! > w || gy[i]! > h) nasceGota(i, true)
    },
    quadro(dt, t) {
      if (limpa) ctx.clearRect(0, 0, w, h)
      if (d <= 0) return
      aproxima(ritmo, RITMO[c.clima()], Math.min(1, dt * 0.8))
      if (!chove?.(dt)) {
        solta(t)
        pousa(dt)
        escorre(dt)
      }
      filme(dt, t)
      ctx.globalAlpha = 1
    },
  }
}

/* ---------- MINIATURA ---------- */

function miniatura(c: ContextoAmbiente): PintorAmbiente {
  const a = comCeu(CEU, (k) => escritorio(k, true, true))(c)
  const b = vidro(c, false, true)
  return {
    redimensiona(w, h) {
      a.redimensiona?.(w, h)
      b.redimensiona?.(w, h)
    },
    quadro(dt, t) {
      a.quadro(dt, t)
      b.quadro(dt, t)
    },
  }
}

const ambiente: Ambiente = {
  fundo: comCeu(
    CEU,
    comPassagem((c) => escritorio(c, true, false), naRua),
  ),
  frente: (c) => vidro(c, true, false),
  miniatura,
}

export default ambiente
