import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'

/* ---------- RITMO POR CLIMA ---------- */

type Ritmo = { vel: number; vivas: number; calor: number; cinzas: number; folego: number }

const RITMO: Record<Clima, Ritmo> = {
  normal: { vel: 1, vivas: 1, calor: 1, cinzas: 1, folego: 1 },
  combate: { vel: 1.8, vivas: 1, calor: 1.45, cinzas: 1.3, folego: 1.7 },
  descanso: { vel: 0.6, vivas: 0.6, calor: 0.8, cinzas: 0.5, folego: 0.6 },
  luto: { vel: 0.45, vivas: 0.2, calor: 0.4, cinzas: 1.4, folego: 0.3 },
}

const BRASAS_BASE = 50
const CINZAS_BASE = 10
const LINGUAS_BASE = 14

/* ---------- DESENHOS PRONTOS ---------- */

function tela(w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  const g = cv.getContext('2d')
  if (g) pinta(g)
  return cv
}

function brilho(c: ContextoAmbiente, nucleo: TokenCor, halo: TokenCor): HTMLCanvasElement {
  return tela(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, c.cor('fg', 0.9))
    r.addColorStop(0.14, c.cor(nucleo, 0.95))
    r.addColorStop(0.4, c.cor(halo, 0.4))
    r.addColorStop(1, c.cor(halo, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
  })
}

function covil(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(200, 100, (g) => {
    const r = g.createRadialGradient(100, 120, 4, 100, 120, 130)
    r.addColorStop(0, c.cor('gold2', 0.32))
    r.addColorStop(0.22, c.cor('warn', 0.26))
    r.addColorStop(0.55, c.cor('blood', 0.14))
    r.addColorStop(1, c.cor('blood', 0))
    g.fillStyle = r
    g.fillRect(0, 0, 200, 100)
  })
}

function lingua(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 160, (g) => {
    const l = g.createLinearGradient(0, 160, 0, 0)
    l.addColorStop(0, c.cor('gold2', 0.85))
    l.addColorStop(0.25, c.cor('warn', 0.75))
    l.addColorStop(0.6, c.cor('blood2', 0.45))
    l.addColorStop(1, c.cor('blood', 0))
    g.fillStyle = l
    g.beginPath()
    g.moveTo(4, 160)
    g.bezierCurveTo(0, 110, 20, 90, 24, 50)
    g.bezierCurveTo(30, 70, 34, 60, 32, 0)
    g.bezierCurveTo(46, 40, 64, 90, 60, 160)
    g.closePath()
    g.fill()
  })
}

function asa(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(256, 128, (g) => {
    const r = g.createRadialGradient(128, 64, 8, 128, 64, 128)
    r.addColorStop(0, c.cor('bg', 0.55))
    r.addColorStop(0.6, c.cor('bg', 0.3))
    r.addColorStop(1, c.cor('bg', 0))
    g.fillStyle = r
    g.beginPath()
    g.moveTo(0, 70)
    g.bezierCurveTo(50, 20, 90, 10, 128, 40)
    g.bezierCurveTo(166, 10, 206, 20, 256, 70)
    g.bezierCurveTo(206, 60, 170, 80, 128, 96)
    g.bezierCurveTo(86, 80, 50, 60, 0, 70)
    g.fill()
  })
}

function vinheta(c: ContextoAmbiente, w: number, h: number): HTMLCanvasElement {
  const lw = Math.max(32, w / 6)
  const lh = Math.max(32, h / 6)
  return tela(lw, lh, (g) => {
    const r = g.createRadialGradient(
      lw / 2,
      lh * 0.7,
      Math.min(lw, lh) * 0.2,
      lw / 2,
      lh * 0.6,
      Math.max(lw, lh) * 0.75,
    )
    r.addColorStop(0, c.cor('bg', 0))
    r.addColorStop(0.65, c.cor('bg', 0.35))
    r.addColorStop(1, c.cor('bg', 0.8))
    g.fillStyle = r
    g.fillRect(0, 0, lw, lh)
  })
}

/* ---------- PINTOR ---------- */

type Brasa = {
  x: number
  y: number
  vx: number
  vy: number
  vida: number
  total: number
  tam: number
  fase: number
  freq: number
  cor: number
  viva: boolean
}
type Cinza = { x: number; y: number; vy: number; giro: number; ang: number; tam: number; fase: number }
type Voo = { t: number; dur: number; lado: number; y: number; espera: number }
type Lingua = { x: number; fase: number; freq: number; alt: number; larg: number }

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const { ctx } = c
  let w = c.w
  let h = c.h
  const densa = c.densidade
  const epico = c.intensidade === 'epico'
  const brilhos = [brilho(c, 'gold2', 'warn'), brilho(c, 'gold2', 'blood2'), brilho(c, 'blood2', 'blood')]
  const fogo = covil(c)
  const sombra = asa(c)
  const chama = lingua(c)
  const nLinguas = Math.round(LINGUAS_BASE * densa)
  const linguas: Lingua[] = Array.from({ length: nLinguas }, (_, i) => ({
    x: (i + 0.5) / Math.max(1, nLinguas),
    fase: Math.random() * Math.PI * 2,
    freq: 1.6 + Math.random() * 1.8,
    alt: 0.1 + Math.random() * (epico ? 0.12 : 0.07),
    larg: 0.9 + Math.random() * 0.6,
  }))
  let vin = vinheta(c, w, h)
  const corCinza = c.cor('fg3', 0.5)
  const corCinzaClara = c.cor('fg2', 0.35)

  const brasas: Brasa[] = Array.from({ length: Math.round(BRASAS_BASE * densa) }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    vida: 0,
    total: 1,
    tam: 1,
    fase: 0,
    freq: 1,
    cor: 0,
    viva: false,
  }))
  const cinzas: Cinza[] = Array.from({ length: Math.round(CINZAS_BASE * densa) }, () => ({
    x: 0,
    y: 0,
    vy: 0,
    giro: 0,
    ang: 0,
    tam: 1,
    fase: 0,
  }))
  const voo: Voo = { t: 0, dur: 3.2, lado: 1, y: 0.2, espera: 8 + Math.random() * 10 }
  let cota = 0

  function nasceBrasa(b: Brasa, espalhada: boolean): void {
    b.x = w * (0.5 + (Math.random() - 0.5) * (Math.random() < 0.7 ? 0.6 : 1))
    b.y = espalhada ? h * (0.3 + Math.random() * 0.75) : h + 8 + Math.random() * 24
    b.vx = (Math.random() - 0.5) * 18
    b.vy = -(30 + Math.random() * 60)
    b.total = 3.5 + Math.random() * 5
    b.vida = espalhada ? b.total * Math.random() : b.total
    b.tam = 0.8 + Math.random() * (epico ? 2.2 : 1.6)
    b.fase = Math.random() * Math.PI * 2
    b.freq = 0.8 + Math.random() * 1.8
    b.cor = Math.floor(Math.random() * brilhos.length)
    b.viva = true
  }

  function nasceCinza(k: Cinza, espalhada: boolean): void {
    k.x = Math.random() * w
    k.y = espalhada ? Math.random() * h : -10
    k.vy = 10 + Math.random() * 18
    k.giro = (Math.random() - 0.5) * 2
    k.ang = Math.random() * Math.PI
    k.tam = 1.5 + Math.random() * 2.5
    k.fase = Math.random() * Math.PI * 2
  }

  for (const b of brasas) nasceBrasa(b, true)
  for (const k of cinzas) nasceCinza(k, true)

  function folego(t: number, r: Ritmo): number {
    const ciclo = 7 / r.folego
    const f = Math.sin((t / ciclo) * Math.PI * 2)
    return 0.72 + 0.28 * f * f * Math.sign(f)
  }

  function luz(k: number, r: Ritmo): void {
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = Math.min(1, (epico ? 0.95 : 0.8) * k * r.calor)
    const lw = w * 1.6
    const lh = h * 0.7
    ctx.drawImage(fogo, (w - lw) / 2, h - lh, lw, lh)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = Math.max(0, Math.min(1, 1.3 - k * 0.5))
    ctx.drawImage(vin, 0, 0, w, h)
  }

  function passaLinguas(t: number, r: Ritmo): void {
    if (!linguas.length) return
    ctx.globalCompositeOperation = 'lighter'
    const passo = w / linguas.length
    for (const f of linguas) {
      const pulso = 0.72 + Math.sin(t * f.freq + f.fase) * 0.2 + Math.sin(t * f.freq * 2.7 + f.fase) * 0.08
      const alt = h * f.alt * pulso * Math.min(1.5, r.calor)
      const larg = passo * 1.3 * f.larg
      ctx.globalAlpha = Math.min(1, 0.55 * r.calor)
      ctx.drawImage(chama, f.x * w - larg / 2 + Math.sin(t * 1.3 + f.fase) * 6, h - alt, larg, alt + 4)
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  function afastaDoMouse(b: Brasa, dt: number): void {
    const m = c.mouse
    if (!m.ativo) return
    const dx = b.x - m.x
    const dy = b.y - m.y
    const d2 = dx * dx + dy * dy
    if (d2 >= 6400 || d2 <= 1) return
    const f = (1 - d2 / 6400) * 70 * dt
    const d = Math.sqrt(d2)
    b.x += (dx / d) * f
    b.y += (dy / d) * f
  }

  function passaBrasas(dt: number, t: number, r: Ritmo): void {
    ctx.globalCompositeOperation = 'lighter'
    const limite = Math.round(brasas.length * r.vivas)
    for (let i = 0; i < brasas.length; i++) {
      const b = brasas[i]
      if (!b) continue
      if (!b.viva) {
        if (i < limite && cota > 0) {
          cota--
          nasceBrasa(b, false)
        }
        continue
      }
      b.vida -= dt
      if (b.vida <= 0 || b.y < -20) {
        b.viva = false
        continue
      }
      b.x += (b.vx + Math.sin(t * b.freq + b.fase) * 22) * r.vel * dt
      b.y += b.vy * r.vel * dt
      afastaDoMouse(b, dt)
      const p = b.vida / b.total
      ctx.globalAlpha = Math.max(0, Math.min(1, p * 1.8) * (0.7 + Math.sin(t * b.freq * 3 + b.fase) * 0.3))
      const s = b.tam * 7
      const img = brilhos[b.cor] ?? brilhos[0]
      if (img) ctx.drawImage(img, b.x - s / 2, b.y - s / 2, s, s)
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  function passaCinzas(dt: number, t: number, r: Ritmo): void {
    const n = Math.round(cinzas.length * Math.min(1, 0.5 * r.cinzas + 0.3))
    for (let i = 0; i < n; i++) {
      const k = cinzas[i]
      if (!k) continue
      k.y += k.vy * r.vel * dt
      k.x += Math.sin(t * 0.6 + k.fase) * 12 * dt
      k.ang += k.giro * dt
      if (k.y > h + 10) nasceCinza(k, false)
      ctx.save()
      ctx.translate(k.x, k.y)
      ctx.rotate(k.ang)
      ctx.globalAlpha = 0.6
      ctx.fillStyle = i % 3 ? corCinza : corCinzaClara
      ctx.fillRect(-k.tam / 2, -k.tam / 4, k.tam, k.tam / 2)
      ctx.restore()
    }
  }

  function passaVoo(dt: number): void {
    if (!epico) return
    if (voo.espera > 0) {
      voo.espera -= dt
      if (voo.espera <= 0) {
        voo.t = 0
        voo.lado = Math.random() < 0.5 ? 1 : -1
        voo.y = 0.08 + Math.random() * 0.25
      }
      return
    }
    voo.t += dt
    const p = voo.t / voo.dur
    if (p >= 1) {
      voo.espera = 18 + Math.random() * 16
      return
    }
    const sw = w * 0.9
    const sh = sw * 0.5
    const x = voo.lado > 0 ? -sw + (w + sw) * p : w - (w + sw) * p
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.7
    ctx.drawImage(sombra, x, h * voo.y - sh / 2 + Math.sin(p * Math.PI * 3) * 14, sw, sh)
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      vin = vinheta(c, w, h)
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (densa <= 0) return
      const r = RITMO[c.clima()]
      cota = Math.min(cota + dt * brasas.length * 0.22 * r.vel, 4)
      luz(folego(t, r), r)
      passaVoo(dt)
      passaCinzas(dt, t, r)
      passaLinguas(t, r)
      passaBrasas(dt, t, r)
      ctx.globalAlpha = 1
    },
    fim() {
      brasas.length = 0
      cinzas.length = 0
      linguas.length = 0
    },
  }
}

const ambiente: Ambiente = { fundo }

export default ambiente
