import { Container, Graphics, Sprite, Texture, TilingSprite } from 'pixi.js'
import type { Nivel } from '@/motion/level'
import type { Paleta } from './colors'
import { canvasFumaca } from './fog'

type Particula = { s: Sprite; vx: number; vy: number; fase: number; vida: number }

type Receita = {
  n: number
  tex: 'gota' | 'floco' | 'brasa'
  vx: [number, number]
  vy: [number, number]
  esc: [number, number]
  alfa: [number, number]
  sobe?: boolean
  balanca?: number
}

const RECEITAS: Record<string, Receita> = {
  chuva: { n: 260, tex: 'gota', vx: [-90, -60], vy: [900, 1200], esc: [0.6, 1.1], alfa: [0.25, 0.45] },
  tempestade: { n: 420, tex: 'gota', vx: [-320, -220], vy: [1200, 1600], esc: [0.8, 1.4], alfa: [0.3, 0.55] },
  neve: { n: 220, tex: 'floco', vx: [-25, 25], vy: [40, 90], esc: [0.35, 1], alfa: [0.55, 0.9], balanca: 30 },
  cinzas: {
    n: 140,
    tex: 'brasa',
    vx: [-20, 30],
    vy: [-60, -25],
    esc: [0.3, 0.8],
    alfa: [0.45, 0.85],
    sobe: true,
    balanca: 22,
  },
}

function entre([a, b]: readonly [number, number]): number {
  return a + Math.random() * (b - a)
}

function canvas(w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const c = cv.getContext('2d')
  if (c) pinta(c)
  return cv
}

function texturas(): Record<Receita['tex'], Texture> {
  const gota = canvas(3, 26, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 26)
    g.addColorStop(0, 'rgb(255 255 255 / 0)')
    g.addColorStop(1, 'rgb(255 255 255 / 1)')
    c.fillStyle = g
    c.fillRect(1, 0, 1, 26)
  })
  const ponto = (r: number, miolo: number) =>
    canvas(r * 2, r * 2, (c) => {
      const g = c.createRadialGradient(r, r, 0, r, r, r)
      g.addColorStop(0, 'rgb(255 255 255 / 1)')
      g.addColorStop(miolo, 'rgb(255 255 255 / 0.8)')
      g.addColorStop(1, 'rgb(255 255 255 / 0)')
      c.fillStyle = g
      c.fillRect(0, 0, r * 2, r * 2)
    })
  return { gota: Texture.from(gota), floco: Texture.from(ponto(8, 0.35)), brasa: Texture.from(ponto(6, 0.2)) }
}

export class Clima {
  readonly raiz = new Container()
  private readonly tex = texturas()
  private readonly nevoaTex = Texture.from(canvasFumaca())
  private readonly particulas: Particula[] = []
  private readonly nevoa: TilingSprite[] = []
  private readonly clarao = new Graphics()
  private tipo = 'nenhum'
  private nivel: Nivel = 'completo'
  private w = 1
  private h = 1
  private proximoClarao = 0
  private claraoT0 = 0

  constructor() {
    for (const [esc, a] of [
      [2.2, 0.22],
      [3.4, 0.16],
    ] as const) {
      const t = new TilingSprite({ texture: this.nevoaTex, width: 1, height: 1 })
      t.tileScale.set(esc)
      t.alpha = a
      t.visible = false
      this.nevoa.push(t)
      this.raiz.addChild(t)
    }
    this.raiz.addChild(this.clarao)
    this.raiz.eventMode = 'none'
  }

  private cor(p: Paleta, r: Receita): number {
    if (r.tex === 'brasa') return p.aviso.n
    if (r.tex === 'floco') return p.claro ? p.fundo.n : p.texto.n
    return p.claro ? p.texto3.n : p.texto2.n
  }

  private nasce(r: Receita, p: Paleta, espalha: boolean): Particula {
    const s = new Sprite(this.tex[r.tex])
    s.anchor.set(0.5)
    s.tint = this.cor(p, r)
    const fator = this.nivel === 'suave' ? 0.55 : 1
    const q: Particula = {
      s,
      vx: entre(r.vx) * fator,
      vy: entre(r.vy) * fator,
      fase: Math.random() * Math.PI * 2,
      vida: 0,
    }
    this.reposiciona(q, r, espalha)
    s.scale.set(entre(r.esc))
    s.alpha = entre(r.alfa)
    if (r.tex === 'gota') s.rotation = Math.atan2(q.vx, q.vy) * -1
    return q
  }

  private reposiciona(q: Particula, r: Receita, espalha: boolean): void {
    const folga = 40
    q.s.x = Math.random() * (this.w + folga * 2) - folga
    if (espalha) q.s.y = Math.random() * this.h
    else q.s.y = r.sobe ? this.h + folga : -folga
  }

  troca(tipo: string, p: Paleta, nivel: Nivel): void {
    if (tipo === this.tipo && nivel === this.nivel) {
      this.tinge(p)
      return
    }
    this.tipo = tipo
    this.nivel = nivel
    for (const q of this.particulas) q.s.destroy()
    this.particulas.length = 0
    const r = RECEITAS[tipo]
    const anima = nivel !== 'desligado'
    if (r && anima) {
      const n = Math.round(
        r.n * (nivel === 'suave' ? 0.4 : 1) * Math.min(1.4, Math.max(0.5, (this.w * this.h) / (1366 * 768))),
      )
      for (let i = 0; i < n; i++) {
        const q = this.nasce(r, p, true)
        this.particulas.push(q)
        this.raiz.addChildAt(q.s, this.raiz.children.length - 1)
      }
    }
    const neblina = tipo === 'neblina' || tipo === 'tempestade'
    for (const t of this.nevoa) t.visible = neblina
    this.tinge(p)
    this.proximoClarao = performance.now() + 4000 + Math.random() * 6000
  }

  private tinge(p: Paleta): void {
    for (const t of this.nevoa) t.tint = p.claro ? p.texto3.n : p.texto2.n
    const tempestade = this.tipo === 'tempestade'
    this.nevoa.forEach((t, i) => {
      t.alpha = (i ? 0.16 : 0.22) * (tempestade ? 0.55 : 1)
    })
    this.clarao
      .clear()
      .rect(0, 0, this.w, this.h)
      .fill({ color: p.claro ? p.fundo.n : p.texto.n })
  }

  redimensiona(w: number, h: number, p: Paleta): void {
    if (w === this.w && h === this.h) return
    this.w = w
    this.h = h
    for (const t of this.nevoa) {
      t.width = w
      t.height = h
    }
    const tipo = this.tipo
    this.tipo = ''
    this.troca(tipo, p, this.nivel)
  }

  private claraoDaVez(t: number): void {
    this.clarao.alpha = 0
    if (this.tipo !== 'tempestade' || this.nivel !== 'completo') return
    if (t >= this.proximoClarao) {
      this.claraoT0 = t
      this.proximoClarao = t + 7000 + Math.random() * 8000
    }
    const k = t - this.claraoT0
    if (k < 120) this.clarao.alpha = 0.22 * (1 - k / 120)
    else if (k > 180 && k < 420) this.clarao.alpha = 0.3 * (1 - (k - 180) / 240)
  }

  anima(t: number, dt: number): boolean {
    const r = RECEITAS[this.tipo]
    const seg = Math.min(0.05, dt / 1000)
    for (const q of this.particulas) {
      q.vida += seg
      const balanco = r?.balanca ? Math.sin(q.vida * 1.3 + q.fase) * r.balanca : 0
      q.s.x += (q.vx + balanco) * seg
      q.s.y += q.vy * seg
      const saiu = r?.sobe ? q.s.y < -40 : q.s.y > this.h + 40
      if (saiu || q.s.x < -60 || q.s.x > this.w + 60) {
        if (r) this.reposiciona(q, r, false)
      }
    }
    const neblina = this.nevoa.some((x) => x.visible)
    if (neblina && this.nivel !== 'desligado') {
      const f = this.nivel === 'suave' ? 0.4 : 1
      this.nevoa.forEach((x, i) => x.tilePosition.set((t / 1000) * (i ? -11 : 18) * f, (t / 1000) * (i ? 5 : 3) * f))
    }
    this.claraoDaVez(t)
    return this.nivel !== 'desligado' && (this.particulas.length > 0 || neblina)
  }

  destroi(): void {
    for (const t of Object.values(this.tex)) t.destroy(true)
    this.nevoaTex.destroy(true)
    this.raiz.destroy({ children: true })
  }
}
