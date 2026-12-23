import { numeroDoToken } from '@/immersion/colors'
import { manifestoAgora } from '@/immersion/registry'
import { Container, Sprite, Texture, TilingSprite } from 'pixi.js'
import { pt, num, poligonosDoTraco, ptsRetangulo, type Elemento, type Mapa, type Pt } from '@/features/map/map-geometry'
import { fogModo, gm, lado, memoriaLigada, MP, visaoAgora } from '@/features/map/map-state'
import { lerLocal, gravarLocal } from '@/shared/state/store'
import type { Nivel } from '@/motion/level'
import type { Paleta } from './colors'

const LADO_MAX = 2048
const LADO_EXP = 1024

type Ctx = CanvasRenderingContext2D

function tela(w: number, h: number): HTMLCanvasElement {
  return Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) })
}

function ctx(cv: HTMLCanvasElement): Ctx {
  return cv.getContext('2d') as Ctx
}

const FILTRO = (() => {
  try {
    const c = ctx(tela(1, 1))
    c.filter = 'blur(2px)'
    return c.filter === 'blur(2px)'
  } catch {
    return false
  }
})()

function borra(c: Ctx, px: number): void {
  if (FILTRO) c.filter = px > 0 ? 'blur(' + px + 'px)' : 'none'
}

function caminho(c: Ctx, pts: readonly Pt[], fecha: boolean): void {
  c.beginPath()
  pts.forEach((q, i) => {
    if (i) c.lineTo(q[0], q[1])
    else c.moveTo(q[0], q[1])
  })
  if (fecha) c.closePath()
}

function formaFog(c: Ctx, forma: string | undefined, p: readonly Pt[]): void {
  if (forma === 'circulo') {
    c.beginPath()
    c.arc(pt(p, 0)[0], pt(p, 0)[1], Math.hypot(pt(p, 1)[0] - pt(p, 0)[0], pt(p, 1)[1] - pt(p, 0)[1]), 0, Math.PI * 2)
    return
  }
  caminho(c, forma === 'retangulo' ? ptsRetangulo(p) : p, true)
}

function preencheTraco(c: Ctx, d: Elemento['dados']): void {
  const p = d.pts ?? []
  if (!p.length) return
  if (d.ponta === 'quadrado' || d.ponta === 'losango') {
    for (const q of poligonosDoTraco(d)) {
      caminho(c, q, true)
      c.fill()
    }
    return
  }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.lineWidth = num(d.larg, 70)
  c.beginPath()
  c.moveTo(pt(p, 0)[0], pt(p, 0)[1])
  if (p.length === 1) c.lineTo(pt(p, 0)[0] + 0.01, pt(p, 0)[1])
  for (let i = 1; i < p.length; i++) c.lineTo(pt(p, i)[0], pt(p, i)[1])
  c.stroke()
}

function texturaFumaca(): HTMLCanvasElement {
  const L = 512
  const cv = tela(L, L)
  const g = ctx(cv)
  let semente = 7
  const alea = () => {
    semente = (semente * 16807) % 2147483647
    return semente / 2147483647
  }
  for (let i = 0; i < 16; i++) {
    const x = alea() * L
    const y = alea() * L
    const r = 70 + alea() * 110
    const a = 0.35 + alea() * 0.4
    for (let dx = -L; dx <= L; dx += L) {
      for (let dy = -L; dy <= L; dy += L) {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
        gr.addColorStop(0, 'rgb(255 255 255 / ' + a.toFixed(2) + ')')
        gr.addColorStop(1, 'rgb(255 255 255 / 0)')
        g.fillStyle = gr
        g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r)
      }
    }
  }
  return cv
}

export function canvasFumaca(): HTMLCanvasElement {
  return texturaFumaca()
}

type Memoria = { chave: string; cv: HTMLCanvasElement; esc: number; sig: string; v: number; t: number }

export class Nevoa {
  readonly raiz = new Container()
  private readonly cv = tela(1, 1)
  private readonly velha = tela(1, 1)
  private readonly luzCv = tela(1, 1)
  private readonly mascaraCv = tela(1, 1)
  private readonly borradaCv = tela(1, 1)
  private readonly tex = Texture.from(this.cv)
  private readonly texVelha = Texture.from(this.velha)
  private readonly texLuz = Texture.from(this.luzCv)
  private readonly sprite = new Sprite(this.tex)
  private readonly spriteVelho = new Sprite(this.texVelha)
  private readonly mascara = new Sprite(this.tex)
  readonly luz = new Sprite(this.texLuz)
  private readonly fumaca = new Container()
  private readonly camadasFumaca: TilingSprite[] = []
  private readonly texFumaca = Texture.from(canvasFumaca())
  private sig = ''
  private sigLuz = ''
  private esc = 1
  private mapaId: number | null = null
  private dissolveT0 = 0
  private dissolveDur = 0
  private exp: Memoria | null = null
  private vistaImg: { src: string; img: HTMLImageElement; ok: boolean } | null = null
  ligada = false

  constructor(private readonly pede: () => void) {
    this.luz.blendMode = 'screen'
    this.spriteVelho.alpha = 0
    for (const [esc, a] of [
      [1, 0.13],
      [1.7, 0.09],
    ] as const) {
      const t = new TilingSprite({ texture: this.texFumaca, width: 1, height: 1 })
      t.tileScale.set(esc)
      t.alpha = a
      this.camadasFumaca.push(t)
      this.fumaca.addChild(t)
    }
    this.fumaca.mask = this.mascara
    this.raiz.addChild(this.sprite, this.spriteVelho, this.mascara, this.fumaca)
  }

  private assinatura(m: Mapa): string {
    const modo = fogModo()
    const partes: unknown[] = [m.id, m.largura, m.altura, modo, lado()]
    if (gm()) {
      partes.push(
        MP.els
          .filter((e) => e.tipo === 'FOG')
          .map((e) => e.id + ':' + JSON.stringify(e.dados))
          .join('|'),
      )
      if (modo === 'visao') partes.push(visaoAgora().sig, this.exp ? this.exp.v : '-')
    } else {
      partes.push(MP.vistaV, this.vistaImg?.ok ? 1 : 0)
    }
    return partes.join('#')
  }

  private medidas(m: Mapa): void {
    this.esc = Math.min(1, LADO_MAX / Math.max(1, m.largura, m.altura))
    const w = Math.max(1, Math.ceil(m.largura * this.esc))
    const h = Math.max(1, Math.ceil(m.altura * this.esc))
    for (const c of [this.cv, this.velha, this.luzCv, this.mascaraCv, this.borradaCv]) {
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
    }
    for (const s of [this.sprite, this.spriteVelho, this.mascara, this.luz]) {
      s.width = m.largura
      s.height = m.altura
    }
    for (const t of this.camadasFumaca) {
      t.width = m.largura
      t.height = m.altura
    }
  }

  private memoria(m: Mapa): Memoria | null {
    if (!gm() || !memoriaLigada()) return null
    const chave =
      'grim_exp_c' + MP.cid + '_m' + m.id + '_' + m.largura + 'x' + m.altura + '_v' + (m.regras?.fogVer ?? 0) + '_m'
    if (this.exp?.chave === chave) return this.exp
    const esc = Math.min(1, LADO_EXP / Math.max(1, m.largura, m.altura))
    const cv = tela(Math.ceil(m.largura * esc), Math.ceil(m.altura * esc))
    const exp: Memoria = { chave, cv, esc, sig: '', v: 0, t: 0 }
    this.exp = exp
    const salvo = lerLocal(chave)
    if (salvo) {
      const im = new Image()
      im.onload = () => {
        if (this.exp !== exp) return
        ctx(cv).drawImage(im, 0, 0)
        exp.v += 1
        this.pede()
      }
      im.src = salvo
    }
    return exp
  }

  private lembra(exp: Memoria, polis: { pts: Pt[] }[], sig: string): void {
    if (exp.sig === sig) return
    exp.sig = sig
    const f = ctx(exp.cv)
    f.setTransform(exp.esc, 0, 0, exp.esc, 0, 0)
    f.fillStyle = 'black'
    for (const p of polis) {
      if (p.pts.length < 3) continue
      caminho(f, p.pts, true)
      f.fill()
    }
    exp.v += 1
    clearTimeout(exp.t)
    exp.t = window.setTimeout(() => {
      try {
        gravarLocal(exp.chave, exp.cv.toDataURL('image/png'))
      } catch {
        exp.t = 0
      }
    }, 1500)
  }

  private imagemDoServidor(): HTMLImageElement | null {
    const v = MP.vista
    if (!v?.png) return null
    if (this.vistaImg?.src !== v.png) {
      const img = new Image()
      const mi = { src: v.png, img, ok: false }
      this.vistaImg = mi
      img.onload = () => {
        if (this.vistaImg !== mi) return
        mi.ok = true
        this.pede()
      }
      img.src = v.png
    }
    return this.vistaImg.ok ? this.vistaImg.img : null
  }

  private areas(f: Ctx): void {
    const px = this.esc
    for (const e of MP.els) {
      if (e.tipo !== 'FOG') continue
      const d = e.dados
      if (!d.pts?.length) continue
      f.globalCompositeOperation = d.revela ? 'destination-out' : 'source-over'
      f.fillStyle = 'white'
      f.strokeStyle = 'white'
      if (d.forma === 'traco') {
        borra(f, d.suave === false ? 0 : Math.max(1, Math.min(30, num(d.larg, 70) * px * 0.2)))
        preencheTraco(f, d)
        borra(f, 0)
        continue
      }
      if (d.pts.length < 2) continue
      formaFog(f, d.forma, d.pts)
      f.fill()
    }
    f.globalCompositeOperation = 'source-over'
  }

  private abertura(m: Mapa): HTMLCanvasElement | null {
    const bl = Math.max(1.5, lado() * this.esc * 0.2)
    const mk = this.mascaraCv
    const g = ctx(mk)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    g.clearRect(0, 0, mk.width, mk.height)
    g.setTransform(this.esc, 0, 0, this.esc, 0, 0)
    g.fillStyle = 'white'
    if (gm()) {
      const v = visaoAgora()
      const exp = this.memoria(m)
      if (exp) {
        this.lembra(exp, v.polis, v.sig)
        g.globalAlpha = 0.6
        g.drawImage(exp.cv, 0, 0, m.largura, m.altura)
        g.globalAlpha = 1
      }
      for (const p of v.polis) {
        if (p.pts.length < 3) continue
        caminho(g, p.pts, true)
        g.fill()
      }
    } else {
      const img = this.imagemDoServidor()
      const vi = MP.vista
      if (!img || !vi) return null
      g.imageSmoothingEnabled = true
      g.drawImage(img, 0, 0, vi.cols * vi.cel, vi.lins * vi.cel)
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    const out = this.borradaCv
    const h = ctx(out)
    h.setTransform(1, 0, 0, 1, 0, 0)
    h.clearRect(0, 0, out.width, out.height)
    borra(h, bl)
    h.drawImage(mk, 0, 0)
    borra(h, 0)
    return out
  }

  private desenhaNevoa(m: Mapa): void {
    const f = ctx(this.cv)
    f.setTransform(1, 0, 0, 1, 0, 0)
    f.globalCompositeOperation = 'source-over'
    f.globalAlpha = 1
    borra(f, 0)
    f.clearRect(0, 0, this.cv.width, this.cv.height)
    f.setTransform(this.esc, 0, 0, this.esc, 0, 0)
    f.fillStyle = 'white'
    f.fillRect(0, 0, m.largura, m.altura)
    if (gm()) this.areas(f)
    const usaAbertura = !gm() || fogModo() === 'visao'
    const ab = usaAbertura ? this.abertura(m) : null
    if (ab) {
      f.setTransform(1, 0, 0, 1, 0, 0)
      f.globalCompositeOperation = 'destination-out'
      f.drawImage(ab, 0, 0)
      f.globalCompositeOperation = 'source-over'
    }
  }

  private desenhaLuz(p: Paleta): void {
    const fontes = fogModo() === 'visao' ? this.fontesDeLuz() : []
    const sig =
      fontes.map((s) => s.x + ',' + s.y + ',' + s.r).join(';') + '|' + p.ouro.n + '|' + (gm() ? visaoAgora().sig : '')
    if (sig === this.sigLuz) return
    this.sigLuz = sig
    const c = ctx(this.luzCv)
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, this.luzCv.width, this.luzCv.height)
    c.setTransform(this.esc, 0, 0, this.esc, 0, 0)
    for (const s of fontes) {
      c.save()
      if (s.pts.length > 2) {
        caminho(c, s.pts, true)
        c.clip()
      }
      const gr = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r)
      gr.addColorStop(0, p.ouro.css.replace(')', ' / 0.26)'))
      gr.addColorStop(0.55, p.ouro.css.replace(')', ' / 0.09)'))
      gr.addColorStop(1, p.ouro.css.replace(')', ' / 0)'))
      c.fillStyle = gr
      c.fillRect(s.x - s.r, s.y - s.r, 2 * s.r, 2 * s.r)
      c.restore()
    }
    this.texLuz.source.update()
    this.luz.visible = fontes.length > 0
  }

  private fontesDeLuz(): { x: number; y: number; r: number; pts: Pt[] }[] {
    return gm() ? visaoAgora().polis : this.fontesDoJogador()
  }

  private fontesDoJogador(): { x: number; y: number; r: number; pts: Pt[] }[] {
    const T = lado()
    const padrao = num(MP.mapa?.regras?.visaoPadrao, 6)
    return MP.els
      .filter((e) => e.tipo === 'TOKEN' && e.meu)
      .map((e) => {
        const v = e.dados.visao ?? e.dados.visaoFicha
        return { x: num(e.dados.x, 0), y: num(e.dados.y, 0), r: num(v, padrao) * T, pts: [] as Pt[] }
      })
      .filter((s) => s.r > 0)
  }

  atualiza(m: Mapa | null, p: Paleta, nivel: Nivel): boolean {
    const modo = fogModo()
    this.ligada = !!m && modo !== 'nenhum'
    this.raiz.visible = this.ligada
    if (!m) {
      this.luz.visible = false
      return false
    }
    if (m.id !== this.mapaId) {
      this.mapaId = m.id
      this.sig = ''
      this.sigLuz = ''
      this.exp = null
      this.vistaImg = null
    }
    this.medidas(m)
    this.desenhaLuz(p)
    if (!this.ligada) return false
    this.sprite.tint = p.fundo.n
    this.spriteVelho.tint = p.fundo.n
    const opaco = !gm() || MP.comoJogador
    this.sprite.alpha = opaco ? 1 : 0.5
    const est = manifestoAgora().mapa.nevoa
    this.camadasFumaca.forEach((t, i) => {
      t.tint = est.tinta ? numeroDoToken(est.tinta) : p.texto2.n
      t.alpha = (i ? 0.09 : 0.13) * est.alfa
      const esc = i ? 1.7 : 1
      t.tileScale.set(esc, est.forma === 'persiana' ? esc * 0.12 : esc)
    })
    const sig = this.assinatura(m)
    if (sig === this.sig) return this.dissolvendo()
    const primeira = !this.sig
    if (!primeira && nivel !== 'desligado') {
      const v = ctx(this.velha)
      v.setTransform(1, 0, 0, 1, 0, 0)
      v.clearRect(0, 0, this.velha.width, this.velha.height)
      v.drawImage(this.cv, 0, 0)
    }
    this.desenhaNevoa(m)
    if (!primeira && nivel !== 'desligado') {
      const vv = ctx(this.velha)
      vv.setTransform(1, 0, 0, 1, 0, 0)
      vv.globalCompositeOperation = 'destination-out'
      vv.drawImage(this.cv, 0, 0)
      vv.globalCompositeOperation = 'source-over'
      this.texVelha.source.update()
      this.dissolveT0 = performance.now()
      this.dissolveDur = (nivel === 'suave' ? 260 : 520) * Math.max(0.3, manifestoAgora().mapa.nevoa.borda)
    }
    this.sig = this.assinatura(m)
    this.tex.source.update()
    return this.dissolvendo()
  }

  private dissolvendo(): boolean {
    if (!this.dissolveDur) {
      this.spriteVelho.alpha = 0
      return false
    }
    const k = (performance.now() - this.dissolveT0) / this.dissolveDur
    if (k >= 1) {
      this.dissolveDur = 0
      this.spriteVelho.alpha = 0
      return false
    }
    this.spriteVelho.alpha = (1 - k) * (1 - k) * this.sprite.alpha
    return true
  }

  anima(t: number, nivel: Nivel): boolean {
    const viva = this.ligada && nivel !== 'desligado' && !document.hidden
    this.fumaca.visible = viva
    if (!viva) return false
    const est = manifestoAgora().mapa.nevoa
    const fator = (nivel === 'suave' ? 0.4 : 1) * est.velocidade
    const vel = [
      [14, 4],
      [-9, 6],
    ] as const
    const salto = est.forma === 'estatica' && nivel !== 'suave' ? Math.floor(t / 350) : -1
    this.camadasFumaca.forEach((c, i) => {
      const [vx, vy] = vel[i] ?? vel[0]
      if (salto >= 0) c.tilePosition.set((salto * 7919 + i * 131) % 977, (salto * 104729 + i * 37) % 613)
      else if (est.forma === 'persiana') c.tilePosition.set((t / 1000) * vx * fator * 2, 0)
      else c.tilePosition.set((t / 1000) * vx * fator, (t / 1000) * vy * fator)
    })
    return true
  }

  esquece(): void {
    this.sig = ''
  }

  destroi(): void {
    for (const t of [this.tex, this.texVelha, this.texLuz, this.texFumaca]) t.destroy(true)
    this.raiz.destroy({ children: true })
    this.luz.destroy()
  }
}
