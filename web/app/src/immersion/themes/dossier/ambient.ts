import { tela } from '@/immersion/kit/paint'
import { comPassagem } from '@/immersion/kit/passage'
import { naMesa } from './passes'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente } from '@/immersion/types'
import CEU from './sky'
import { quadroDePistas } from './board'
import { desenhaQuadroDePistas, type Alfinete, type CoresBarbante } from './red-string'

/* ---------- SORTEIO FIXO ---------- */

function sorteio(semente: number): () => number {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ---------- CORES ---------- */

type Cores = {
  papel: string
  ficha: string
  pasta: string
  borda: string
  tinta: string
  carimbo: string
  azul: string
  sombra: string
  fita: string
  cafe: string
  clipe: string
  foto: string
  vulto: string
  poeira: string
  barbante: CoresBarbante
}

function coresDe(c: ContextoAmbiente): Cores {
  return {
    papel: c.cor('bg2', 0.82),
    ficha: c.cor('bg2', 0.9),
    pasta: c.cor('bg4', 0.62),
    borda: c.cor('line2', 0.35),
    tinta: c.cor('fg', 0.075),
    carimbo: c.cor('blood2', 0.15),
    azul: c.cor('gold', 0.09),
    sombra: c.cor('fg', 0.028),
    fita: c.cor('warn', 0.13),
    cafe: c.cor('warn', 0.1),
    clipe: c.cor('fg3', 0.38),
    foto: c.cor('fg3', 0.2),
    vulto: c.cor('fg', 0.1),
    poeira: c.cor('fg3', 1),
    barbante: {
      linha: c.cor('blood', 0.42),
      sombra: c.cor('fg', 0.1),
      alfinete: c.cor('blood2', 0.7),
      reflexo: c.cor('bg2', 0.65),
    },
  }
}

/* ---------- OBJETOS DA MESA ---------- */

type Ctx = CanvasRenderingContext2D

function folha(ctx: Ctx, cs: Cores, w: number, h: number, cor: string): void {
  ctx.fillStyle = cs.sombra
  for (let k = 1; k <= 3; k++) ctx.fillRect(-w / 2 + k * 1.1, -h / 2 + k * 1.8, w, h)
  ctx.fillStyle = cor
  ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.strokeStyle = cs.borda
  ctx.lineWidth = 0.8
  ctx.strokeRect(-w / 2, -h / 2, w, h)
}

function linhasDatilografadas(
  ctx: Ctx,
  cs: Cores,
  r: () => number,
  w: number,
  h: number,
  de: number,
  passo: number,
): void {
  ctx.fillStyle = cs.tinta
  const esp = Math.max(1, h * 0.011)
  for (let y = -h / 2 + de; y < h / 2 - passo; y += passo) {
    const curta = r() < 0.18
    const tam = (curta ? 0.3 + r() * 0.25 : 0.68 + r() * 0.2) * w * 0.84
    ctx.fillRect(-w * 0.42 + (r() - 0.5) * 1.2, y + (r() - 0.5) * 0.8, tam, esp)
  }
}

function carimbo(ctx: Ctx, cs: Cores, s: number, texto: string, x: number, y: number, ang: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(ang)
  const fonte = Math.max(7, s * 0.075)
  ctx.font = `700 ${fonte}px "Special Elite", "Courier New", monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const largura = ctx.measureText(texto).width + fonte * 1.1
  ctx.strokeStyle = cs.carimbo
  ctx.lineWidth = Math.max(1, fonte * 0.16)
  ctx.strokeRect(-largura / 2, -fonte * 0.85, largura, fonte * 1.7)
  ctx.fillStyle = cs.carimbo
  ctx.fillText(texto, 0, fonte * 0.05)
  ctx.restore()
}

function clipe(ctx: Ctx, cs: Cores, s: number, x: number, y: number): void {
  const a = s * 0.035
  const h = s * 0.13
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.12)
  ctx.strokeStyle = cs.clipe
  ctx.lineWidth = Math.max(1, s * 0.009)
  ctx.beginPath()
  ctx.moveTo(-a * 0.5, h * 0.55)
  ctx.lineTo(-a * 0.5, -h * 0.45)
  ctx.arc(0, -h * 0.45, a * 0.5, Math.PI, 0)
  ctx.lineTo(a * 0.5, h * 0.7)
  ctx.arc(0, h * 0.7, a * 0.5, 0, Math.PI)
  ctx.lineTo(-a * 0.5 - a * 0.25, -h * 0.6)
  ctx.arc(-a * 0.125, -h * 0.6, a * 0.625, Math.PI, 0)
  ctx.lineTo(a * 0.5, -h * 0.2)
  ctx.stroke()
  ctx.restore()
}

function fita(ctx: Ctx, cs: Cores, s: number, x: number, y: number, ang: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(ang)
  ctx.fillStyle = cs.fita
  ctx.fillRect(-s * 0.09, -s * 0.025, s * 0.18, s * 0.05)
  ctx.restore()
}

function cafe(ctx: Ctx, cs: Cores, r: () => number, s: number, x: number, y: number): void {
  const raio = s * (0.13 + r() * 0.04)
  ctx.strokeStyle = cs.cafe
  ctx.lineWidth = Math.max(1.5, s * 0.016)
  ctx.beginPath()
  ctx.arc(x, y, raio, r() * 6, r() * 6 + 4.6)
  ctx.stroke()
  ctx.lineWidth = Math.max(1, s * 0.006)
  ctx.beginPath()
  ctx.arc(x + raio * 0.08, y - raio * 0.05, raio * 0.92, 0, Math.PI * 2)
  ctx.stroke()
}

type Tipo = 'papel' | 'pasta' | 'ficha' | 'foto'

const CARIMBOS = ['CONFIDENCIAL', 'ARQUIVADO', 'URGENTE', 'NEGADO']

type Mesa = { ctx: Ctx; cs: Cores; r: () => number; s: number; pinos: Alfinete[] }

function papelDatilografado({ ctx, cs, r, s }: Mesa): void {
  const w = s * 0.78
  const h = s * 1.04
  folha(ctx, cs, w, h, cs.papel)
  linhasDatilografadas(ctx, cs, r, w, h, h * 0.16, h * 0.055)
  if (r() < 0.55)
    carimbo(
      ctx,
      cs,
      s,
      CARIMBOS[Math.floor(r() * CARIMBOS.length)] ?? 'ARQUIVADO',
      w * 0.12,
      h * 0.22,
      -0.28 + r() * 0.2,
    )
  if (r() < 0.5) clipe(ctx, cs, s, -w * 0.3, -h / 2 + s * 0.02)
}

function pastaComFolha({ ctx, cs, r, s }: Mesa): void {
  const w = s * 1.02
  const h = s * 0.74
  ctx.save()
  ctx.translate(s * 0.05, -s * 0.07)
  ctx.rotate(0.05)
  folha(ctx, cs, w * 0.92, h * 0.95, cs.papel)
  linhasDatilografadas(ctx, cs, r, w * 0.92, h * 0.95, h * 0.1, h * 0.07)
  ctx.restore()
  ctx.fillStyle = cs.pasta
  ctx.fillRect(-w / 2, -h / 2 - h * 0.09, w * 0.32, h * 0.1)
  folha(ctx, cs, w, h, cs.pasta)
  ctx.fillStyle = cs.ficha
  ctx.fillRect(-w * 0.18, -h * 0.3, w * 0.36, h * 0.12)
  ctx.fillStyle = cs.tinta
  ctx.fillRect(-w * 0.14, -h * 0.25, w * 0.22, Math.max(1, h * 0.016))
}

function fichaPautada({ ctx, cs, r, s, pinos }: Mesa): void {
  const w = s * 0.62
  const h = s * 0.4
  folha(ctx, cs, w, h, cs.ficha)
  ctx.fillStyle = cs.carimbo
  ctx.fillRect(-w / 2, -h / 2 + h * 0.2, w, Math.max(1, h * 0.012))
  ctx.fillStyle = cs.azul
  for (let k = 0.36; k < 0.95; k += 0.13) ctx.fillRect(-w / 2, -h / 2 + h * k, w, Math.max(1, h * 0.008))
  linhasDatilografadas(ctx, cs, r, w, h, h * 0.1, h * 0.26)
  pinos.push(ponto(ctx, 0, -h * 0.38))
}

function fotoDoSuspeito({ ctx, cs, r, s, pinos }: Mesa): void {
  const w = s * 0.42
  const h = s * 0.5
  folha(ctx, cs, w, h, cs.ficha)
  const lado = w * 0.84
  ctx.fillStyle = cs.foto
  ctx.fillRect(-lado / 2, -h / 2 + w * 0.08, lado, lado)
  ctx.fillStyle = cs.vulto
  const cx = (r() - 0.5) * lado * 0.3
  const topo = -h / 2 + w * 0.08
  ctx.beginPath()
  ctx.arc(cx, topo + lado * 0.42, lado * 0.16, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(cx, topo + lado, lado * 0.32, lado * 0.3, 0, Math.PI, 0)
  ctx.fill()
  fita(ctx, cs, s, 0, -h / 2, (r() - 0.5) * 0.4)
  pinos.push(ponto(ctx, 0, -h * 0.42))
}

const DESENHO_DO_TIPO: Record<Tipo, (m: Mesa) => void> = {
  papel: papelDatilografado,
  pasta: pastaComFolha,
  ficha: fichaPautada,
  foto: fotoDoSuspeito,
}

function objeto(m: Mesa, tipo: Tipo, x: number, y: number, ang: number): void {
  m.ctx.save()
  m.ctx.translate(x, y)
  m.ctx.rotate(ang)
  DESENHO_DO_TIPO[tipo](m)
  m.ctx.restore()
}

function ponto(ctx: Ctx, x: number, y: number): Alfinete {
  const m = ctx.getTransform()
  const d = m.a ? Math.hypot(m.a, m.b) : 1
  return { x: (m.a * x + m.c * y + m.e) / d, y: (m.b * x + m.d * y + m.f) / d }
}

function desenhaMesa(ctx: Ctx, cs: Cores, w: number, h: number, rico: boolean): void {
  const r = sorteio(1931)
  const s = Math.max(30, Math.min(230, Math.min(w, h) * 0.3))
  const n = Math.max(5, Math.min(rico ? 15 : 11, Math.round((w * h) / 120000)))
  const tipos: Tipo[] = ['papel', 'pasta', 'foto', 'ficha', 'papel', 'foto', 'ficha']
  const m: Mesa = { ctx, cs, r, s, pinos: [] }
  for (let k = 0; k < 2; k++)
    cafe(ctx, cs, r, s, k ? w * (0.86 + r() * 0.08) : w * (0.04 + r() * 0.1), h * (0.25 + r() * 0.6))
  const faixa = w < 700 ? 0.16 : 0.2
  for (let i = 0; i < n; i++) {
    const x = i % 2 === 0 ? w * (r() * faixa - 0.03) : w * (1.03 - r() * faixa)
    const y = h * ((i + r()) / n) * 1.05 - h * 0.02
    const tipo = tipos[(i + Math.floor(r() * 3)) % tipos.length] ?? 'papel'
    objeto(m, tipo, x, y, (r() - 0.5) * 0.5)
  }
  if (w > 900) objeto(m, 'pasta', w * (0.42 + r() * 0.16), h * 1.02, (r() - 0.5) * 0.2)
  const raio = Math.max(2.5, s * 0.022)
  ligaLado(
    ctx,
    m.pinos.filter((p) => p.x < w / 2),
    cs.barbante,
    rico,
    raio,
  )
  ligaLado(
    ctx,
    m.pinos.filter((p) => p.x >= w / 2),
    cs.barbante,
    rico,
    raio,
  )
}

function ligaLado(ctx: Ctx, lado: Alfinete[], cores: CoresBarbante, rico: boolean, raio: number): void {
  lado.sort((a, b) => a.y - b.y)
  const ligacoes: [number, number][] = []
  for (let i = 1; i < lado.length; i++) ligacoes.push([i - 1, i])
  if (rico && lado.length > 3) ligacoes.push([0, lado.length - 1])
  desenhaQuadroDePistas(ctx, lado, ligacoes, cores, raio)
}

/* ---------- GRADIENTES PRONTOS ---------- */

function gradiente(tam: number, paradas: [number, string][]): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = tam
  cv.height = tam
  const g = cv.getContext('2d')
  if (!g) return cv
  const rg = g.createRadialGradient(tam / 2, tam / 2, 0, tam / 2, tam / 2, tam / 2)
  for (const [o, cor] of paradas) rg.addColorStop(o, cor)
  g.fillStyle = rg
  g.fillRect(0, 0, tam, tam)
  return cv
}

/* ---------- O PINTOR ---------- */

const ALVO: Record<
  Clima,
  { ritmo: number; balanco: number; sombra: number; morno: number; alerta: number; poeira: number }
> = {
  normal: { ritmo: 1, balanco: 1, sombra: 1, morno: 1, alerta: 0, poeira: 1 },
  combate: { ritmo: 2.2, balanco: 3.2, sombra: 1.25, morno: 0.4, alerta: 1, poeira: 1 },
  descanso: { ritmo: 0.5, balanco: 0.5, sombra: 0.8, morno: 1.9, alerta: 0, poeira: 1 },
  luto: { ritmo: 0.35, balanco: 0.3, sombra: 1.5, morno: 0, alerta: 0, poeira: 0.45 },
}

const MAX_POEIRA = 48

type Estado = (typeof ALVO)[Clima]

function aproxima(atual: Estado, alvo: Estado, k: number): void {
  atual.ritmo += (alvo.ritmo - atual.ritmo) * k
  atual.balanco += (alvo.balanco - atual.balanco) * k
  atual.sombra += (alvo.sombra - atual.sombra) * k
  atual.morno += (alvo.morno - atual.morno) * k
  atual.alerta += (alvo.alerta - atual.alerta) * k
  atual.poeira += (alvo.poeira - atual.poeira) * k
}

/* ---------- A SOMBRA DO VENTILADOR DE TETO ---------- */

const PA = new Path2D(
  'M10-4L36-6C48-18 72-24 104-25 128-26 148-27 160-27 171-27 177-22 178-14 179-7 184-3 196 0 184 3 179 7 178 14 177 22 171 27 160 27 148 27 128 26 104 25 72 24 48 18 36 6L10 4Z',
)

function sombraDoVentilador(cor: string): HTMLCanvasElement {
  return tela(800, 800, (g) => {
    g.scale(2, 2)
    g.translate(200, 200)
    g.fillStyle = cor
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2)
      for (const k of [1.03, 1.02, 1.01, 1, 0.99, 0.98, 0.97]) {
        g.save()
        g.scale(k, k)
        g.globalAlpha = 0.2
        g.fill(PA)
        g.restore()
      }
    }
    g.globalAlpha = 0.8
    g.beginPath()
    g.arc(0, 0, 24, 0, 7)
    g.fill()
  })
}

function pintor(c: ContextoAmbiente): PintorAmbiente {
  const shader = !!c.ceu
  const { ctx } = c
  const rico = c.intensidade === 'epico'
  const cs = coresDe(c)
  const base = document.createElement('canvas')
  const sombra = gradiente(128, [
    [0, c.cor('fg', 0)],
    [0.42, c.cor('fg', 0)],
    [1, c.cor('fg', 0.15)],
  ])
  const morno = gradiente(128, [
    [0, c.cor('warn', 0.08)],
    [0.6, c.cor('warn', 0.025)],
    [1, c.cor('warn', 0)],
  ])
  const alerta = gradiente(128, [
    [0, c.cor('blood', 0)],
    [0.55, c.cor('blood', 0)],
    [1, c.cor('blood', 0.1)],
  ])
  const ventilador = sombraDoVentilador(c.cor(c.claro ? 'fg3' : 'bg', 1))
  const n = Math.min(MAX_POEIRA, Math.round(20 * c.densidade))
  const px = new Float32Array(n)
  const py = new Float32Array(n)
  const vx = new Float32Array(n)
  const vy = new Float32Array(n)
  const fase = new Float32Array(n)
  const tam = new Float32Array(n)
  const atual = { ...ALVO.normal }
  let w = c.w
  let h = c.h
  let helice = 0
  let vivo = true

  function monta(): void {
    base.width = Math.max(1, Math.round(w * c.dpr))
    base.height = Math.max(1, Math.round(h * c.dpr))
    const b = base.getContext('2d')
    if (!b) return
    b.setTransform(c.dpr, 0, 0, c.dpr, 0, 0)
    b.clearRect(0, 0, w, h)
    desenhaMesa(b, cs, w, h, rico)
  }

  function espalha(): void {
    const r = sorteio(77)
    for (let i = 0; i < n; i++) {
      px[i] = w * (0.08 + r() * 0.55)
      py[i] = h * (0.05 + r() * 0.75)
      vx[i] = (r() - 0.5) * 9
      vy[i] = (r() - 0.3) * 6
      fase[i] = r() * Math.PI * 2
      tam[i] = 0.9 + r() * 1.3
    }
  }

  function gira(dt: number): void {
    helice += dt * 0.32 * atual.ritmo
    const r = Math.max(w * 0.62, h * 0.95)
    ctx.save()
    ctx.translate(w * 0.86, h * 0.03)
    ctx.rotate(helice)
    ctx.globalAlpha = c.claro ? 0.13 : 0.34
    ctx.drawImage(ventilador, -r, -r, r * 2, r * 2)
    ctx.restore()
  }

  function poeira(dt: number, t: number, lx: number, ly: number, alcance: number): void {
    const vivos = Math.round(n * Math.min(1, atual.poeira))
    ctx.fillStyle = cs.poeira
    for (let i = 0; i < vivos; i++) {
      const f = fase[i] ?? 0
      let x = (px[i] ?? 0) + ((vx[i] ?? 0) * atual.ritmo + Math.sin(t * 0.3 + f) * 3) * dt
      let y = (py[i] ?? 0) + ((vy[i] ?? 0) * atual.ritmo + Math.cos(t * 0.23 + f) * 2) * dt
      if (x < -10) x = w * 0.7
      else if (x > w * 0.75) x = -5
      if (y < -10) y = h * 0.85
      else if (y > h * 0.9) y = -5
      px[i] = x
      py[i] = y
      const a = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / alcance)
      if (a <= 0.02) continue
      ctx.globalAlpha = a * 0.34 * (0.7 + 0.3 * Math.sin(t * 0.8 + f))
      const s = tam[i] ?? 1
      ctx.fillRect(x, y, s, s)
    }
  }

  monta()
  espalha()
  document.fonts.ready
    .then(() => {
      if (vivo) monta()
    })
    .catch(() => undefined)

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      monta()
      espalha()
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (c.densidade <= 0) return
      aproxima(atual, ALVO[c.clima()], Math.min(1, dt * 1.2))
      ctx.drawImage(base, 0, 0, w, h)
      const freq = 0.45 + (atual.balanco - 1) * 0.25
      const lx = w * 0.3 + Math.sin(t * freq) * w * 0.006 * atual.balanco
      const ly = h * 0.32 + Math.cos(t * freq * 0.7) * h * 0.004 * atual.balanco
      const raio = Math.max(w, h) * 1.05
      if (atual.morno > 0.01 && !shader) {
        ctx.globalAlpha = Math.min(1, atual.morno)
        const rm = raio * 0.75
        ctx.drawImage(morno, lx - rm, ly - rm, rm * 2, rm * 2)
      }
      if (!shader) {
        ctx.globalAlpha = Math.min(1, atual.sombra * 0.8)
        ctx.drawImage(sombra, lx - raio, ly - raio, raio * 2, raio * 2)
      }
      if (atual.alerta > 0.01 && !shader) {
        ctx.globalAlpha = atual.alerta
        ctx.drawImage(alerta, -w * 0.2, -h * 0.2, w * 1.4, h * 1.4)
      }
      if (c.intensidade !== 'minimo' && w > 480) gira(dt)
      poeira(dt, t, lx, ly, raio * 0.5)
      ctx.globalAlpha = 1
    },
    fim() {
      vivo = false
      base.width = 1
      base.height = 1
    },
  }
}

const ambiente: Ambiente = {
  fundo: comCeu(CEU, comPassagem(pintor, naMesa)),
  frente: quadroDePistas,
  miniatura: comCeu(CEU, pintor),
}

export default ambiente
