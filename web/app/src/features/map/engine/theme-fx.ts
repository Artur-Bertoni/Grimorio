import { Container, Graphics, Text } from 'pixi.js'
import { numeroDoToken } from '@/immersion/colors'
import { manifestoAgora } from '@/immersion/registry'
import { densidade } from '@/immersion/prefs'
import type { Rajada } from '@/immersion/types'
import { intensidadeAgora } from '@/motion/level'
import { caixaDe, type Elemento } from '@/features/map/map-geometry'
import type { TokenCor } from '@/immersion/types'
import type { Paleta } from './colors'

const EFEITO: Record<string, { cores: TokenCor[]; vy: number; tam: number; taxa: number }> = {
  fogo: { cores: ['warn', 'blood2', 'gold2'], vy: -40, tam: 2.2, taxa: 1.4 },
  gelo: { cores: ['fg', 'fg2'], vy: 6, tam: 1.6, taxa: 0.8 },
  raio: { cores: ['gold2', 'fg'], vy: 0, tam: 1.4, taxa: 0.5 },
  acido: { cores: ['ok', 'gold'], vy: -14, tam: 2, taxa: 0.9 },
  trevas: { cores: ['blood-dim', 'bg4', 'fg3'], vy: -6, tam: 3.2, taxa: 0.9 },
  luz: { cores: ['gold2', 'fg'], vy: -22, tam: 1.6, taxa: 1 },
  veneno: { cores: ['ok', 'blood-dim'], vy: -10, tam: 2.4, taxa: 0.9 },
}

type Grao = { x: number; y: number; vx: number; vy: number; vida: number; total: number; tam: number; cor: number }
type Numero = { t: Text; x: number; y: number; ini: number }
type Rastro = { pts: [number, number, number][]; solto: number }

const VIDA_NUMERO = 1100

function entre(a: [number, number] | undefined, p: [number, number]): number {
  const [x, y] = a ?? p
  return x + Math.random() * (y - x)
}

export class EfeitosDoTema {
  readonly sombras = new Graphics()
  readonly raiz = new Container()
  private readonly rastroG = new Graphics()
  private readonly poeiraG = new Graphics()
  private readonly numeros = new Container()
  private graos: Grao[] = []
  private nums: Numero[] = []
  private readonly rastros = new Map<number, Rastro>()
  private readonly vidas = new Map<number, number>()
  private readonly esmaga = new Map<number, number>()
  private arrastandoAntes: number[] = []
  private readonly areasG = new Graphics()
  private ultimoRaio = 0

  constructor() {
    this.raiz.addChild(this.areasG, this.rastroG, this.poeiraG, this.numeros)
  }

  private ligado(): boolean {
    const i = intensidadeAgora()
    return i === 'epico' || i === 'equilibrado'
  }

  arrastando(ids: number[] | null, pos: (id: number) => [number, number, number] | null): void {
    const agora = ids ?? []
    if (!this.ligado()) {
      this.arrastandoAntes = agora
      return
    }
    for (const id of agora) {
      const p = pos(id)
      if (!p) continue
      const r = this.rastros.get(id) ?? { pts: [], solto: 0 }
      const ult = r.pts.at(-1)
      if (!ult || Math.hypot(ult[0] - p[0], ult[1] - p[1]) > p[2] * 0.15) r.pts.push([p[0], p[1], performance.now()])
      if (r.pts.length > 14) r.pts.shift()
      r.solto = 0
      this.rastros.set(id, r)
    }
    for (const id of this.arrastandoAntes) {
      if (agora.includes(id)) continue
      const p = pos(id)
      const r = this.rastros.get(id)
      if (r) r.solto = performance.now()
      if (p) this.solta(id, p[0], p[1], p[2])
    }
    this.arrastandoAntes = agora
  }

  private solta(id: number, x: number, y: number, raio: number): void {
    this.esmaga.set(id, performance.now())
    const r: Rajada = manifestoAgora().mapa.poeira
    const n = Math.round(r.n * Math.min(1.6, densidade()))
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const v = entre(r.velocidade, [20, 70]) * (raio / 35)
      const vida = entre(r.vida, [0.3, 0.6])
      const cor = r.cores[i % r.cores.length] ?? 'fg3'
      this.graos.push({
        x: x + Math.cos(a) * raio * 0.8,
        y: y + Math.sin(a) * raio * 0.8,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vida,
        total: vida,
        tam: entre(r.tamanho, [1.5, 3]) * (raio / 35),
        cor: numeroDoToken(cor),
      })
    }
  }

  esmagando(): boolean {
    return this.esmaga.size > 0
  }

  escala(id: number): number {
    const t0 = this.esmaga.get(id)
    if (!t0) return 1
    const k = (performance.now() - t0) / 220
    if (k >= 1) {
      this.esmaga.delete(id)
      return 1
    }
    return 1 - 0.08 * Math.sin(k * Math.PI)
  }

  vida(id: number, vida: number, max: number, x: number, y: number, raio: number, fonte: string, p: Paleta): void {
    if (!(max > 0)) return
    const antes = this.vidas.get(id)
    this.vidas.set(id, vida)
    if (antes === undefined || antes === vida || intensidadeAgora() === 'desligado') return
    const delta = vida - antes
    const t = new Text({
      text: (delta > 0 ? '+' : '−') + Math.abs(delta),
      style: {
        fontFamily: fonte,
        fontSize: 22,
        fontWeight: '800',
        fill: delta > 0 ? p.ok.n : p.perigo.n,
        stroke: { color: p.fundo.n, width: 4 },
      },
    })
    t.anchor.set(0.5)
    t.position.set(x, y - raio)
    this.numeros.addChild(t)
    this.nums.push({ t, x, y: y - raio, ini: performance.now() })
  }

  sombra(x: number, y: number, raio: number, erguido: boolean, z: number): void {
    const dx = erguido ? 8 / z : 2 / z
    const dy = erguido ? 12 / z : 3 / z
    this.sombras
      .ellipse(x + dx, y + dy, raio * (erguido ? 1.08 : 0.98), raio * (erguido ? 1.02 : 0.95))
      .fill({ color: 0x000000, alpha: erguido ? 0.32 : 0.16 })
  }

  limpaSombras(): void {
    this.sombras.clear()
  }

  anima(dt: number, z: number): boolean {
    const agora = performance.now()
    const m = manifestoAgora().mapa
    const g = this.rastroG
    g.clear()
    let vivo = false
    const corRastro = numeroDoToken(m.rastro.cor)
    for (const [id, r] of this.rastros) {
      const idadeSolto = r.solto ? agora - r.solto : 0
      if (r.solto && idadeSolto > m.rastro.ms) {
        this.rastros.delete(id)
        continue
      }
      const pts = r.pts.filter((p) => agora - p[2] < m.rastro.ms * 1.5)
      r.pts = pts
      const fim = r.solto ? 1 - idadeSolto / m.rastro.ms : 1
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]
        const b = pts[i]
        if (!a || !b) continue
        g.moveTo(a[0], a[1])
          .lineTo(b[0], b[1])
          .stroke({
            width: (m.rastro.largura * i) / pts.length / z,
            color: corRastro,
            alpha: (0.5 * fim * i) / pts.length,
          })
      }
      vivo = true
    }
    const pg = this.poeiraG
    pg.clear()
    const s = dt / 1000
    this.graos = this.graos.filter((q) => {
      q.vida -= s
      if (q.vida <= 0) return false
      q.vx *= Math.exp(-3 * s)
      q.vy *= Math.exp(-3 * s)
      q.x += q.vx * s
      q.y += q.vy * s
      pg.circle(q.x, q.y, q.tam).fill({ color: q.cor, alpha: q.vida / q.total })
      return true
    })
    this.nums = this.nums.filter((n) => {
      const k = (agora - n.ini) / VIDA_NUMERO
      if (k >= 1) {
        n.t.destroy()
        return false
      }
      n.t.position.set(n.x, n.y - (40 / z) * k)
      n.t.alpha = 1 - k * k
      n.t.scale.set((1 / z) * (1 + 0.25 * Math.sin(Math.min(1, k * 4) * Math.PI)))
      return true
    })
    return vivo || this.graos.length > 0 || this.nums.length > 0 || this.esmaga.size > 0
  }

  areas(els: Elemento[], T: number, z: number, dt: number): boolean {
    const g = this.areasG
    g.clear()
    if (!this.ligado()) return false
    const s = Math.min(0.05, dt / 1000)
    let tem = false
    const agora = performance.now()
    const raio = agora - this.ultimoRaio > 420
    for (const e of els) {
      const ef = e.tipo === 'DESENHO' ? EFEITO[String(e.dados.efeito ?? '')] : undefined
      if (!ef) continue
      tem = true
      const b = caixaDe(e, T)
      const w = b.x1 - b.x0
      const h = b.y1 - b.y0
      const n = Math.min(6, ((w * h) / (T * T)) * ef.taxa * s * 6 * Math.max(0.5, densidade()))
      for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
        const vida = 0.6 + Math.random() * 0.9
        this.graos.push({
          x: b.x0 + Math.random() * w,
          y: b.y0 + Math.random() * h,
          vx: (Math.random() - 0.5) * 12,
          vy: ef.vy * (0.6 + Math.random() * 0.8),
          vida,
          total: vida,
          tam: ef.tam * (T / 70),
          cor: numeroDoToken(ef.cores[i % ef.cores.length] ?? 'fg'),
        })
      }
      if (String(e.dados.efeito) === 'raio' && raio && Math.random() < 0.6) {
        let x = b.x0 + Math.random() * w
        let y = b.y0
        g.moveTo(x, y)
        while (y < b.y1) {
          x += (Math.random() - 0.5) * T * 0.6
          y += T * (0.2 + Math.random() * 0.3)
          g.lineTo(Math.max(b.x0, Math.min(b.x1, x)), Math.min(b.y1, y))
        }
        g.stroke({ width: 2 / z, color: numeroDoToken('gold2'), alpha: 0.8 })
        this.ultimoRaio = agora
      }
    }
    return tem
  }

  destroi(): void {
    this.raiz.destroy({ children: true })
    this.sombras.destroy()
  }
}
