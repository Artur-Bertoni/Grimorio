import 'pixi.js/unsafe-eval'
import { Application, Container, Graphics, Sprite, Text, Texture } from 'pixi.js'
import { IMG } from '@/shared/lib/media'
import {
  pt,
  caixaDe,
  fmt,
  iniciais,
  limita,
  num,
  ZOOM_MAX,
  ZOOM_MIN,
  type Caixa,
  type Elemento,
  type Mapa,
  type Pt,
  type Xy,
} from '@/features/map/map-geometry'
import { CAMADAS, PING_MS, type Camera } from '@/features/map/map-options'
import {
  alvoRapido,
  caixaDoEl,
  aoDesenhar,
  aoLevar,
  camera,
  camadaDe,
  camadaOculta,
  clima,
  deslizando,
  ehSel,
  fogModo,
  gm,
  grade,
  lado,
  MP,
  oculto,
  ordenados,
  posNaTela,
  raio,
  rotaDoMapa,
  segueVez,
  tiraLevaGuardada,
  trancadoPorSi,
} from '@/features/map/map-state'
import { nivelAgora } from '@/motion/level'
import { paleta, corDoDesenho, type Cor, type Paleta } from './colors'
import { EfeitoTema } from './effects'
import { EfeitosDoTema } from './theme-fx'
import { numeroDoToken } from '@/immersion/colors'
import { manifestoAgora } from '@/immersion/registry'
import { Nevoa } from './fog'
import {
  area,
  cadeado,
  caminho,
  circuloPts,
  desenho,
  formaDeNevoa,
  grade as pintaGrade,
  medida,
  olhoFechado,
  parede,
  rotulo,
  tracejado,
  type OpcoesTexto,
  type Pincel,
} from './paint'
import { Clima } from './weather'

type Camada = { c: Container; g: Graphics; toks: Container; textos: Container }
type VisToken = {
  c: Container
  halo: Sprite
  base: Graphics
  foto: Sprite
  deco: Graphics
  url: string
  usado: boolean
}
type Img = { img: HTMLImageElement; tex: Texture | null; usado: number }
type Tile = {
  v: string
  sprite: Sprite
  tex: Texture | null
  carregando: string
  img: HTMLImageElement | null
  usado: boolean
}
type Alvo = { z: number; x: number; y: number }

function canvasBrilho(): HTMLCanvasElement {
  const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  const c = cv.getContext('2d')
  if (c) {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgb(255 255 255 / 1)')
    g.addColorStop(0.55, 'rgb(255 255 255 / 0.5)')
    g.addColorStop(1, 'rgb(255 255 255 / 0)')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  }
  return cv
}

function canvasVinheta(): HTMLCanvasElement {
  const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 256 })
  const c = cv.getContext('2d')
  if (c) {
    const g = c.createRadialGradient(128, 128, 128 * 0.55 * 1.414, 128, 128, 128 * 1.414)
    g.addColorStop(0, 'rgb(255 255 255 / 0)')
    g.addColorStop(1, 'rgb(255 255 255 / 1)')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  }
  return cv
}

function rotuloDoToken(e: Elemento): string {
  const d = e.dados
  const max = num(d.vidaMax, 0)
  return max > 0 ? String(d.nome || '') + ' · ' + fmt(num(d.vida, 0)) + '/' + fmt(max) : String(d.nome || '')
}

function tamFonte(px: number): number {
  const passo = 2 ** 0.25
  return Math.max(6, Math.min(256, passo ** Math.round(Math.log(px) / Math.log(passo))))
}

function corDoRascunho(p: Paleta): Cor {
  if (MP.ferramenta === 'parede') return p.perigo
  if (MP.ferramenta === 'fog') return MP.fogRevela ? p.ok : p.perigo
  return corDoDesenho(MP.estilo.cor, p)
}

function contornoDoRascunho(forma: string, pts: Pt[]): Pt[] {
  const [a, b] = [pt(pts, 0), pt(pts, 1)]
  if (forma === 'circulo') return circuloPts(a[0], a[1], Math.hypot(b[0] - a[0], b[1] - a[1]), 64)
  if (forma === 'retangulo')
    return [
      [a[0], a[1]],
      [b[0], a[1]],
      [b[0], b[1]],
      [a[0], b[1]],
    ]
  return pts
}

function pontaReta(ponta: string | undefined): boolean {
  return ponta === 'quadrado' || ponta === 'losango'
}

function pontaDoPincel(x: number, y: number, h: number, ponta: string | undefined): Pt[] {
  if (ponta === 'losango')
    return [
      [x + h, y],
      [x, y + h],
      [x - h, y],
      [x, y - h],
    ]
  return [
    [x - h, y - h],
    [x + h, y - h],
    [x + h, y + h],
    [x - h, y + h],
  ]
}

function pinceladas(g: Graphics, pts: readonly Pt[], larg: number, ponta: string | undefined, cor: number): void {
  if (pontaReta(ponta)) {
    for (const [x, y] of pts) caminho(g, pontaDoPincel(x, y, larg / 2, ponta), true).fill({ color: cor, alpha: 0.4 })
    return
  }
  if (!pts.length) return
  const l = pts.length === 1 ? [pt(pts, 0), [pt(pts, 0)[0] + 0.01, pt(pts, 0)[1]] as Pt] : pts
  caminho(g, l, false).stroke({ width: larg, color: cor, alpha: 0.4, cap: 'round', join: 'round' })
}

export class MotorMapa {
  private readonly app = new Application()
  private pronto = false
  private destruido = false
  private quadro = 0
  private ambienteT = 0
  private ultimo = 0
  private sujo = true
  private w = 1
  private h = 1
  private readonly mundo = new Container()
  private readonly fundo = new Graphics()
  private readonly imagem = new Sprite()
  private readonly tiles = new Container()
  private readonly vinheta: Sprite
  private readonly texVinheta = Texture.from(canvasVinheta())
  private readonly texBrilho = Texture.from(canvasBrilho())
  private readonly linhasGrade = new Graphics()
  private readonly borda = new Graphics()
  private readonly camadas = new Map<string, Camada>()
  private readonly padrao: Camada
  private readonly nevoa: Nevoa
  private readonly topo = new Graphics()
  private readonly topoTextos = new Container()
  private readonly pingsG = new Graphics()
  private readonly pingsTextos = new Container()
  private readonly tela = new Container()
  private readonly setas = new Graphics()
  private readonly setasTextos = new Container()
  private readonly clima = new Clima()
  private readonly efeito = new EfeitoTema()
  private readonly fxTema = new EfeitosDoTema()
  private readonly toks = new Map<number, VisToken>()
  private readonly imgs = new Map<string, Img>()
  private readonly tilesVis = new Map<string, Tile>()
  private readonly textos = new Map<
    string,
    { t: Text; s: string; f: number; peso: string; cor: number; fonte: string; usado: boolean }
  >()
  private urlImagem = ''
  private texImagem: Texture | null = null
  private zoomAlvo: { z: number; mx: number; my: number; cx: number; cy: number } | null = null
  private vistaAlvo: Alvo | null = null
  private inerciaV: { vx: number; vy: number } | null = null
  private readonly solta: (() => void)[] = []
  private readonly obs: ResizeObserver
  private tinhaPings = false
  private mapaId: number | null = null

  constructor(
    private readonly wrap: HTMLElement,
    private readonly cv: HTMLCanvasElement,
  ) {
    this.vinheta = new Sprite(this.texVinheta)
    this.nevoa = new Nevoa(() => {
      this.sujo = true
      this.pede()
    })
    for (const id of CAMADAS) {
      const c = new Container()
      const g = new Graphics()
      const toks = new Container()
      const textos = new Container()
      c.addChild(g, toks, textos)
      this.camadas.set(id, { c, g, toks, textos })
    }
    this.mundo.addChild(
      this.fundo,
      this.imagem,
      this.tiles,
      this.nevoa.luz,
      this.vinheta,
      this.linhasGrade,
      this.borda,
      this.fxTema.sombras,
    )
    this.padrao = this.camada('personagens')
    for (const c of this.camadas.values()) this.mundo.addChild(c.c)
    this.mundo.addChild(this.fxTema.raiz, this.nevoa.raiz, this.topo, this.topoTextos, this.pingsG, this.pingsTextos)
    this.tela.addChild(this.efeito.raiz, this.clima.raiz, this.setas, this.setasTextos)
    this.solta.push(
      aoDesenhar(() => {
        this.sujo = true
        this.pede()
      }),
      aoLevar((c) => this.levaPara(c)),
    )
    this.obs = new ResizeObserver(() => this.mede())
  }

  async inicia(): Promise<void> {
    this.w = Math.max(1, this.wrap.clientWidth)
    this.h = Math.max(1, this.wrap.clientHeight)
    try {
      await this.app.init({
        canvas: this.cv,
        width: this.w,
        height: this.h,
        antialias: true,
        backgroundAlpha: 0,
        autoDensity: true,
        resolution: Math.min(2, globalThis.devicePixelRatio || 1),
        preference: ['webgl', 'canvas'],
        autoStart: false,
        sharedTicker: false,
        eventFeatures: { move: false, globalMove: false, click: false, wheel: false },
      })
    } catch {
      return
    }
    if (this.destruido) {
      this.app.destroy({ removeView: false }, { children: true })
      return
    }
    this.app.stage.eventMode = 'none'
    this.app.stage.addChild(this.mundo, this.tela)
    this.pronto = true
    this.obs.observe(this.wrap)
    this.mede()
  }

  private mede(): void {
    if (!this.pronto) return
    const w = Math.max(1, this.wrap.clientWidth)
    const h = Math.max(1, this.wrap.clientHeight)
    if (w !== this.w || h !== this.h) {
      this.w = w
      this.h = h
      this.app.renderer.resize(w, h)
    }
    this.sujo = true
    this.pede()
  }

  get largura(): number {
    return this.w
  }

  get altura(): number {
    return this.h
  }

  pede(): void {
    if (this.quadro || this.destruido) return
    clearTimeout(this.ambienteT)
    this.ambienteT = 0
    this.quadro = requestAnimationFrame((t) => this.frame(t))
  }

  private camada(id: string): Camada {
    const c = this.camadas.get(id) ?? this.padrao
    if (c) return c
    const nova = { c: new Container(), g: new Graphics(), toks: new Container(), textos: new Container() }
    this.camadas.set(id, nova)
    return nova
  }

  /* ---------- CAMERA ---------- */

  mundoDe(clientX: number, clientY: number): Xy {
    const r = this.cv.getBoundingClientRect()
    const v = camera()
    return { x: (clientX - r.left - v.x) / v.z, y: (clientY - r.top - v.y) / v.z }
  }

  telaDe(x: number, y: number): Xy {
    const r = this.cv.getBoundingClientRect()
    const v = camera()
    return { x: r.left + v.x + x * v.z, y: r.top + v.y + y * v.z }
  }

  para(): void {
    this.zoomAlvo = null
    this.vistaAlvo = null
    this.inerciaV = null
  }

  move(dx: number, dy: number): void {
    const v = camera()
    this.para()
    v.x += dx
    v.y += dy
    this.sujo = true
    this.pede()
  }

  posiciona(x: number, y: number): void {
    const v = camera()
    v.x = x
    v.y = y
    this.sujo = true
    this.pede()
  }

  zoomEm(mx: number, my: number, fator: number): void {
    const v = camera()
    const base = this.zoomAlvo?.z ?? v.z
    const z = limita(base * fator, ZOOM_MIN, ZOOM_MAX)
    this.vistaAlvo = null
    this.inerciaV = null
    if (nivelAgora() === 'desligado') {
      v.x = mx - (mx - v.x) * (z / v.z)
      v.y = my - (my - v.y) * (z / v.z)
      v.z = z
      this.sujo = true
      this.pede()
      return
    }
    this.zoomAlvo = { z, mx, my, cx: (mx - v.x) / v.z, cy: (my - v.y) / v.z }
    this.pede()
  }

  zoomDireto(z0: number, cx: number, cy: number, base: { z: number; x: number; y: number }): void {
    const v = camera()
    const z = limita(z0, ZOOM_MIN, ZOOM_MAX)
    this.para()
    v.x = cx - (cx - base.x) * (z / base.z)
    v.y = cy - (cy - base.y) * (z / base.z)
    v.z = z
    this.sujo = true
    this.pede()
  }

  inercia(vx: number, vy: number): void {
    if (nivelAgora() === 'desligado' || Math.hypot(vx, vy) < 0.15) return
    this.inerciaV = { vx, vy }
    this.pede()
  }

  leva(alvo: Alvo): void {
    this.para()
    if (nivelAgora() === 'desligado') {
      Object.assign(camera(), alvo)
      this.sujo = true
      this.pede()
      return
    }
    this.vistaAlvo = alvo
    this.pede()
  }

  private passoCamera(): boolean {
    const v = camera()
    let mexeu = false
    const za = this.zoomAlvo
    if (za) {
      const nz = v.z + (za.z - v.z) * 0.28
      const fim = Math.abs(za.z - nz) < 0.002
      v.z = fim ? za.z : nz
      v.x = za.mx - za.cx * v.z
      v.y = za.my - za.cy * v.z
      if (fim) this.zoomAlvo = null
      mexeu = true
    }
    const va = this.vistaAlvo
    if (va) {
      const k = nivelAgora() === 'suave' ? 0.3 : 0.18
      v.z += (va.z - v.z) * k
      v.x += (va.x - v.x) * k
      v.y += (va.y - v.y) * k
      if (Math.abs(va.z - v.z) < 0.001 && Math.abs(va.x - v.x) < 0.5 && Math.abs(va.y - v.y) < 0.5) {
        Object.assign(v, va)
        this.vistaAlvo = null
      }
      mexeu = true
    }
    const ine = this.inerciaV
    if (ine) {
      v.x += ine.vx * 16
      v.y += ine.vy * 16
      ine.vx *= 0.92
      ine.vy *= 0.92
      if (Math.hypot(ine.vx, ine.vy) < 0.02) this.inerciaV = null
      mexeu = true
    }
    return mexeu
  }

  private larguraDasFerramentas(): number {
    const f = this.wrap.querySelector<HTMLElement>('.cvtools:not(.mpdesenho)')
    if (!f?.offsetWidth) return 0
    const r = f.getBoundingClientRect()
    const w = this.wrap.getBoundingClientRect()
    return r.left - w.left < w.width / 2 ? Math.round(r.right - w.left) + 8 : 0
  }

  private larguraDoPainel(): number {
    const p = this.wrap.querySelector<HTMLElement>('#mpPainel')
    if (!p || p.hidden || innerWidth <= 900) return 0
    return p.offsetWidth + 16
  }

  private centroLivre(): { x: number; w: number } {
    const esq = this.larguraDasFerramentas()
    return { x: esq, w: this.w - this.larguraDoPainel() - esq }
  }

  alvoDoCentro(x: number, y: number, z = camera().z): Alvo {
    const c = this.centroLivre()
    return { z, x: c.x + c.w / 2 - x * z, y: this.h / 2 - y * z }
  }

  centroDoMundo(): Xy {
    const v = camera()
    const c = this.centroLivre()
    return { x: (c.x + c.w / 2 - v.x) / v.z, y: (this.h / 2 - v.y) / v.z }
  }

  enquadra(suave = false): void {
    const m = MP.mapa
    if (!m || this.w < 2) return
    const v = camera()
    const inteiro = v.modo === 'inteiro'
    const pad = inteiro ? 24 : 0
    const c = this.centroLivre()
    const kx = (c.w - pad * 2) / m.largura
    const ky = (this.h - pad * 2) / m.altura
    const z = limita(inteiro ? Math.min(kx, ky) : Math.max(kx, ky), ZOOM_MIN, ZOOM_MAX)
    const alvo = { z, x: c.x + (c.w - m.largura * z) / 2, y: (this.h - m.altura * z) / 2 }
    if (suave) this.leva(alvo)
    else {
      this.para()
      Object.assign(v, alvo)
      this.sujo = true
      this.pede()
    }
  }

  alternaEnquadre(): void {
    const v = camera()
    v.modo = v.modo === 'inteiro' ? 'preenche' : 'inteiro'
    this.enquadra(true)
  }

  centraliza(e: Elemento | null, suave = true): void {
    if (!e) return
    const b = caixaDe(e, lado())
    const alvo = this.alvoDoCentro((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2)
    if (suave) this.leva(alvo)
    else {
      Object.assign(camera(), alvo)
      this.sujo = true
      this.pede()
    }
  }

  private levaPara(c: { x: number; y: number; z: number }): void {
    if (!MP.mapa || camera().novo) return
    if (MP.segurando) {
      setTimeout(() => this.levaPara(c), 300)
      return
    }
    tiraLevaGuardada()
    this.leva(this.alvoDoCentro(c.x, c.y, limita(c.z, ZOOM_MIN, ZOOM_MAX)))
  }

  private primeiraVista(v: Camera): void {
    if (!v.novo || this.w < 2) return
    v.novo = false
    this.enquadra()
    if (!gm()) {
      const meu = MP.els.find((e) => e.tipo === 'TOKEN' && e.meu)
      if (meu) this.centraliza(meu, false)
    }
    const guardada = tiraLevaGuardada()
    if (guardada) this.levaPara(guardada)
  }

  private segueAVez(): void {
    if (!segueVez()) return
    const e = MP.els.find((x) => x.daVez && x.tipo === 'TOKEN')
    if (!e || String(e.id) === MP.vezVista) return
    if (MP.segurando) return
    MP.vezVista = String(e.id)
    this.centraliza(e)
  }

  /* ---------- TEXTURAS ---------- */

  private textura(url: string): Texture | null {
    if (!url) return null
    let c = this.imgs.get(url)
    if (!c) {
      const img = new Image()
      img.decoding = 'async'
      const novo: Img = { img, tex: null, usado: 0 }
      img.onload = () => {
        if (this.destruido) return
        novo.tex = Texture.from(img)
        this.sujo = true
        this.pede()
      }
      img.src = url
      this.imgs.set(url, novo)
      c = novo
    }
    c.usado = performance.now()
    return c.tex
  }

  private texto(chave: string, s: string, o: OpcoesTexto, pai: Container, z: number): Text {
    const f = tamFonte(o.px)
    const peso = o.peso ?? '600'
    let r = this.textos.get(chave)
    if (!r) {
      const t = new Text({
        text: s,
        style: { fontFamily: o.fonte, fontSize: f, fontWeight: peso as '600', fill: o.cor.n },
        resolution: Math.min(2, globalThis.devicePixelRatio || 1),
      })
      r = { t, s, f, peso, cor: o.cor.n, fonte: o.fonte, usado: true }
      this.textos.set(chave, r)
    }
    const t = r.t
    if (r.s !== s) {
      t.text = s
      r.s = s
    }
    if (r.f !== f || r.peso !== peso || r.cor !== o.cor.n || r.fonte !== o.fonte) {
      t.style.fontSize = f
      t.style.fontWeight = peso as '600'
      t.style.fill = o.cor.n
      t.style.fontFamily = o.fonte
      Object.assign(r, { f, peso, cor: o.cor.n, fonte: o.fonte })
    }
    if (t.parent !== pai) pai.addChild(t)
    t.visible = true
    t.alpha = o.alfa ?? 1
    t.scale.set(o.px / (f * z))
    r.usado = true
    return t
  }

  private pincel(g: Graphics, z: number, p: Paleta, pai: Container): Pincel {
    return { g, z, p, texto: (chave, s, o) => this.texto(chave, s, o, pai, z) }
  }

  /* ---------- CHAO ---------- */

  private chao(m: Mapa, tela: Caixa, z: number, p: Paleta): void {
    this.fundo.clear().rect(0, 0, m.largura, m.altura).fill({ color: p.area.n })
    if (gm()) {
      this.tiles.visible = false
      const url = m.imagem ? IMG(m.imagem, 'mapa') : ''
      if (url !== this.urlImagem) {
        this.urlImagem = url
        this.texImagem = null
      }
      const tex = this.texImagem ?? this.textura(url)
      this.texImagem = tex
      this.imagem.visible = !!tex
      if (tex) {
        this.imagem.texture = tex
        this.imagem.width = m.largura
        this.imagem.height = m.altura
      }
    } else {
      this.imagem.visible = false
      this.tiles.visible = true
      this.pintaTiles(m, tela, z)
    }
    this.vinheta.width = m.largura
    this.vinheta.height = m.altura
    this.vinheta.tint = p.fundo.n
    this.vinheta.alpha = 0.45
    this.borda
      .clear()
      .rect(0, 0, m.largura, m.altura)
      .stroke({ width: 1 / z, color: p.linha.n, alpha: p.linha.a })
  }

  private pintaTiles(m: Mapa, tela: Caixa, z: number): void {
    const t = MP.vista?.tiles
    for (const x of this.tilesVis.values()) x.usado = false
    if (t) {
      const L = (t.lado * m.largura) / Math.max(1, t.w)
      for (let ty = 0; ty < t.lins; ty++) {
        for (let tx = 0; tx < t.cols; tx++) this.pintaTile(m, t.v[ty * t.cols + tx], tx, ty, L, tela, z)
      }
    }
    for (const [k, x] of this.tilesVis) {
      if (x.usado) continue
      x.sprite.destroy()
      x.tex?.destroy(true)
      this.tilesVis.delete(k)
    }
  }

  private pintaTile(m: Mapa, ver: string | undefined, tx: number, ty: number, L: number, tela: Caixa, z: number): void {
    const x = tx * L
    const y = ty * L
    const w = Math.min(L, m.largura - x)
    const h = Math.min(L, m.altura - y)
    if (!ver || x > tela.x1 || y > tela.y1 || x + w < tela.x0 || y + h < tela.y0) return
    const k = MP.id + ':' + tx + ',' + ty
    let c = this.tilesVis.get(k)
    if (!c) {
      c = { v: '', sprite: new Sprite(), tex: null, carregando: '', img: null, usado: true }
      c.sprite.visible = false
      this.tiles.addChild(c.sprite)
      this.tilesVis.set(k, c)
    }
    c.usado = true
    if (c.v !== ver && c.carregando !== ver) {
      const alvo = c
      const img = new Image()
      img.decoding = 'async'
      alvo.carregando = ver
      img.onload = () => {
        if (this.destruido || alvo.sprite.destroyed || alvo.carregando !== ver) return
        alvo.tex?.destroy(true)
        alvo.tex = Texture.from(img)
        alvo.v = ver
        alvo.carregando = ''
        alvo.sprite.texture = alvo.tex
        alvo.sprite.visible = true
        this.sujo = true
        this.pede()
      }
      img.src = rotaDoMapa('/' + MP.id + '/tile/' + tx + '/' + ty + '?v=' + encodeURIComponent(ver))
    }
    const folga = 0.6 / z
    c.sprite.position.set(x, y)
    c.sprite.width = w + (x + w < m.largura ? folga : 0)
    c.sprite.height = h + (y + h < m.altura ? folga : 0)
  }

  /* ---------- TOKENS ---------- */

  private visToken(e: Elemento, camada: Camada): VisToken {
    let t = this.toks.get(e.id)
    if (!t) {
      const c = new Container()
      const halo = new Sprite(this.texBrilho)
      halo.anchor.set(0.5)
      const base = new Graphics()
      const foto = new Sprite()
      foto.anchor.set(0.5)
      const deco = new Graphics()
      c.addChild(halo, base, foto, deco)
      t = { c, halo, base, foto, deco, url: '', usado: true }
      this.toks.set(e.id, t)
    }
    if (t.c.parent !== camada.toks) camada.toks.addChild(t.c)
    t.usado = true
    return t
  }

  private token(e: Elemento, camada: Camada, tela: Caixa, z: number, p: Paleta): void {
    const d = e.dados
    const R = raio(e)
    const [x, y] = posNaTela(e)
    if (x + R < tela.x0 || x - R > tela.x1 || y + R < tela.y0 || y - R > tela.y1) return
    const t = this.visToken(e, camada)
    const sel = ehSel(e.id)
    t.c.visible = true
    t.c.position.set(x, y)
    t.c.alpha = e.visivel === false ? 0.5 : 1
    const erguido = !!MP.arrastando?.includes(e.id)
    if (erguido) this.fxTema.sombra(x, y, R, true, z)
    t.c.scale.set(erguido ? 1.08 : this.fxTema.escala(e.id))
    this.fxTema.vida(e.id, num(d.vida, 0), num(d.vidaMax, 0), x, y, R, p.titulo, p)
    t.halo.visible = !!e.daVez
    if (e.daVez) {
      t.halo.tint = numeroDoToken(manifestoAgora().mapa.aura.cor)
      t.halo.width = 2 * (R + 16 / z)
      t.halo.height = 2 * (R + 16 / z)
    }
    const rot = (num(d.rot, 0) * Math.PI) / 180
    const url = d.img ? IMG(d.img) : ''
    const tex = this.textura(url)
    t.base.clear()
    t.foto.visible = !!tex
    if (tex) {
      t.foto.texture = tex
      const k = Math.min((2 * R) / tex.width, (2 * R) / tex.height)
      t.foto.scale.set(k)
      t.foto.rotation = rot
    } else {
      const canto = Math.min(p.canto, R * 0.5)
      t.base
        .roundRect(-R, -R, 2 * R, 2 * R, canto)
        .fill({ color: p.ficha2.n })
        .stroke({ width: Math.max(1, R * 0.06), color: p.linha.n, alpha: p.linha.a })
      t.base.rotation = rot
    }
    const g = t.deco
    g.clear()
    const k = this.pincel(g, z, p, camada.textos)
    if (sel) {
      const q: Pt[] = (
        [
          [-R, -R],
          [R, -R],
          [R, R],
          [-R, R],
        ] as Pt[]
      ).map(([a, b]) => [a * Math.cos(rot) - b * Math.sin(rot), a * Math.sin(rot) + b * Math.cos(rot)])
      caminho(g, q, true).stroke({ width: 2 / z, color: p.ouro.n })
    }
    if (e.daVez) {
      const f = R + 3 / z
      tracejado(
        g,
        [
          [-f, -f],
          [f, -f],
          [f, f],
          [-f, f],
        ],
        6 / z,
        4 / z,
        true,
      ).stroke({ width: 2 / z, color: p.ouro.n })
    }
    this.decoraToken(k, e, x, y, R, sel, !tex)
  }

  private decoraToken(k: Pincel, e: Elemento, x: number, y: number, R: number, sel: boolean, semFoto: boolean): void {
    const { g, z, p } = k
    const d = e.dados
    if (semFoto) {
      const tx = k.texto('i' + e.id, iniciais(d.nome), {
        px: Math.max(6, R * 0.8) * z,
        cor: p.texto,
        fonte: p.titulo,
        peso: '700',
      })
      tx.anchor.set(0.5)
      tx.position.set(x, y + R * 0.04)
    }
    const max = num(d.vidaMax, 0)
    if (R * z >= 8 && max > 0) {
      const f = limita(num(d.vida, 0) / max, 0, 1)
      const h = 6 / z
      const yb = -R - h - 2 / z
      let cor = p.perigo
      if (f > 0.5) cor = p.ok
      else if (f > 0.25) cor = p.aviso
      g.rect(-R, yb, 2 * R, h)
        .fill({ color: p.ficha.n })
        .rect(-R, yb, 2 * R * f, h)
        .fill({ color: cor.n })
        .rect(-R, yb, 2 * R, h)
        .stroke({ width: 1 / z, color: p.linha.n })
    }
    if (R * z >= 12 || sel) {
      const kp: Pincel = { ...k, g }
      const nome = rotuloDoToken(e)
      if (nome) {
        const tx = k.texto('r' + e.id, nome, { px: 13, cor: p.texto, fonte: p.titulo, peso: '700' })
        const pad = 4 / z
        const w = tx.width
        const h = tx.height
        g.roundRect(-w / 2 - pad, R + pad, w + pad * 2, h + pad * 2, Math.min(p.canto, 6) / z)
          .fill({ color: p.fundo.n, alpha: 0.88 })
          .stroke({ width: 1 / z, color: p.linha.n })
        tx.anchor.set(0.5, 0)
        tx.position.set(x, y + R + pad * 2)
      }
      this.marcas(kp, e, x, y, R)
    }
    if (gm() && trancadoPorSi(e)) cadeado({ ...k, g }, -R, -R)
    if (gm() && e.visivel === false) olhoFechado({ ...k, g }, R - 14 / z, -R)
  }

  private marcas(k: Pincel, e: Elemento, x: number, y: number, R: number): void {
    const ms = Array.isArray(e.dados.marcas) ? e.dados.marcas : []
    if (!ms.length) return
    const { g, z, p } = k
    const lista = ms.slice(0, 3).map((m) => ({ t: m.t, c: m.c }))
    if (ms.length > 3) lista.push({ t: '+' + (ms.length - 3), c: 'neutro' })
    const pad = 3 / z
    const x0 = R + 4 / z
    lista.forEach((m, i) => {
      const tx = k.texto('m' + e.id + ':' + i, m.t, { px: 12, cor: p.texto, fonte: p.fonte, peso: '600' })
      const alt = tx.height + pad * 2
      const y0 = -R + i * (alt + 2 / z)
      g.rect(x0, y0, tx.width + pad * 2 + 3 / z, alt).fill({ color: p.fundo.n, alpha: 0.92 })
      g.rect(x0, y0, 3 / z, alt).fill({ color: corDoDesenho(m.c, p).n })
      tx.anchor.set(0, 0.5)
      tx.position.set(x + x0 + pad + 3 / z, y + y0 + alt / 2)
    })
  }

  /* ---------- FERRAMENTAS ---------- */

  private rascunho(k: Pincel): void {
    const r = MP.rascunho
    if (!r || r.forma === 'traco') return
    const { g, z, p } = k
    const c = corDoRascunho(p)
    const poli = r.forma === 'poligono' || r.forma === 'parede'
    const pts: Pt[] = [...r.pts]
    if (poli && r.cursor) pts.push([r.cursor.x, r.cursor.y])
    if (pts.length < 2 && !poli) return
    const larg = Math.max(MP.estilo.esp, 1 / z)
    if (poli) {
      tracejado(g, pts, 8 / z, 5 / z).stroke({ width: larg, color: c.n })
      for (const q of r.pts) g.circle(q[0], q[1], 4 / z).fill({ color: c.n })
      return
    }
    const contorno = contornoDoRascunho(r.forma, pts)
    const fecha = r.forma !== 'linha' && r.forma !== 'livre'
    if (MP.estilo.preench > 0 && fecha) caminho(g, contorno, true).fill({ color: c.n, alpha: MP.estilo.preench })
    tracejado(g, contorno, 8 / z, 5 / z, fecha).stroke({ width: larg, color: c.n })
  }

  private pincelDeNevoa(k: Pincel): void {
    if (MP.ferramenta !== 'pincel' || !gm()) return
    const { g, z, p } = k
    const r = MP.rascunho
    const cor = MP.fogRevela ? p.ok : p.perigo
    if (r?.forma === 'traco') pinceladas(g, r.pts, r.larg ?? 70, r.ponta, cor.n)
    const q = MP.pincelCur
    if (!q) return
    const L = Math.max(4, Math.round(MP.pincel.casas * lado()))
    const pts = pontaReta(MP.pincel.ponta)
      ? pontaDoPincel(q.x, q.y, L / 2, MP.pincel.ponta)
      : circuloPts(q.x, q.y, L / 2, 48)
    tracejado(g, pts, 5 / z, 4 / z, true).stroke({ width: 1.5 / z, color: p.ouro.n })
  }

  private caixaSel(k: Pincel): void {
    const c = MP.caixa
    if (!c) return
    const { g, z, p } = k
    const pts: Pt[] = [
      [c.a.x, c.a.y],
      [c.b.x, c.a.y],
      [c.b.x, c.b.y],
      [c.a.x, c.b.y],
    ]
    caminho(g, pts, true).fill({ color: p.ouro.n, alpha: 0.1 })
    tracejado(g, pts, 5 / z, 4 / z, true).stroke({ width: 1.5 / z, color: p.ouro.n })
  }

  private medidas(k: Pincel): void {
    const g0 = grade()
    if (MP.medida) medida(k, MP.medida, g0, 'med')
    const r = MP.regua
    if (r?.pts) {
      const t: Pt[] = r.pts.map((q) => [q.x, q.y])
      if (r.cursor && !r.fim) t.push([r.cursor.x, r.cursor.y])
      if (t.length > 1) {
        const u = t.at(-1) as Pt
        medida(k, { x0: pt(t, 0)[0], y0: pt(t, 0)[1], x1: u[0], y1: u[1], trilha: t }, g0, 'reg')
      }
      return
    }
    if (r && (r.a.x !== r.b.x || r.a.y !== r.b.y))
      medida(k, { x0: r.a.x, y0: r.a.y, x1: r.b.x, y1: r.b.y, visao: true }, g0, 'reg')
  }

  /* ---------- PINGS ---------- */

  private pings(z: number, p: Paleta, v: Camera): boolean {
    const agora = Date.now()
    MP.pings = MP.pings.filter((x) => agora - x.t < PING_MS)
    const g = this.pingsG
    g.clear()
    this.setas.clear()
    if (!MP.pings.length && !this.tinhaPings) return false
    this.tinhaPings = MP.pings.length > 0
    const anima = nivelAgora() === 'completo'
    const estilo = manifestoAgora().mapa.ping
    const corPing = numeroDoToken(estilo.cor)
    const k = this.pincel(g, z, p, this.pingsTextos)
    MP.pings.forEach((x, i) => {
      const idade = agora - x.t
      const f = idade / PING_MS
      const alfa = 1 - f * f
      for (let onda = 0; onda < (anima ? estilo.aneis : 1); onda++) {
        const t = anima ? ((idade - onda * 260) % 1100) / 1100 : 0.6
        if (t < 0) continue
        const r = (14 + t * 46) / z
        g.circle(x.x, x.y, r).stroke({ width: 3 / z, color: corPing, alpha: alfa * (anima ? 1 - t : 1) })
      }
      g.circle(x.x, x.y, 5 / z).fill({ color: corPing, alpha: alfa })
      if (x.quem) rotulo(k, 'p' + i + ':' + x.t, x.quem, x.x, x.y + 64 / z, { topo: true })
      this.seta(x, v, p, alfa, i)
    })
    return MP.pings.length > 0
  }

  private seta(
    x: { x: number; y: number; quem: string; t: number },
    v: Camera,
    p: Paleta,
    alfa: number,
    i: number,
  ): void {
    const sx = v.x + x.x * v.z
    const sy = v.y + x.y * v.z
    const m = 28
    if (sx >= 0 && sy >= 0 && sx <= this.w && sy <= this.h) return
    const cx = this.w / 2
    const cy = this.h / 2
    const ang = Math.atan2(sy - cy, sx - cx)
    const k = Math.min(
      (this.w / 2 - m) / Math.max(1e-6, Math.abs(Math.cos(ang))),
      (this.h / 2 - m) / Math.max(1e-6, Math.abs(Math.sin(ang))),
    )
    const ax = cx + Math.cos(ang) * k
    const ay = cy + Math.sin(ang) * k
    const pts: Pt[] = (
      [
        [14, 0],
        [-8, -9],
        [-8, 9],
      ] as Pt[]
    ).map(([a, b]) => [ax + a * Math.cos(ang) - b * Math.sin(ang), ay + a * Math.sin(ang) + b * Math.cos(ang)])
    caminho(this.setas, pts, true)
      .fill({ color: p.ouro.n, alpha: alfa })
      .stroke({ width: 1.5, color: p.fundo.n, alpha: alfa })
    if (x.quem) {
      const t = this.texto(
        'ps' + i + ':' + x.t,
        x.quem,
        { px: 12, cor: p.texto, fonte: p.fonte, peso: '600', alfa },
        this.setasTextos,
        1,
      )
      t.anchor.set(0.5)
      t.position.set(ax - Math.cos(ang) * 26, ay - Math.sin(ang) * 26)
    }
  }

  /* ---------- ACOES RAPIDAS ---------- */

  private caixaNaTela(e: Elemento, v: Camera): Caixa {
    let b = caixaDoEl(e)
    if (e.tipo === 'TOKEN') {
      const [x, y] = posNaTela(e)
      const r = raio(e)
      b = { x0: x - r, y0: y - r, x1: x + r, y1: y + r }
    }
    return { x0: b.x0 * v.z + v.x, y0: b.y0 * v.z + v.y, x1: b.x1 * v.z + v.x, y1: b.y1 * v.z + v.y }
  }

  private posicionaAcoes(v: Camera): void {
    const box = this.wrap.querySelector<HTMLElement>('#mpRapido')
    if (!box) return
    const e = alvoRapido()
    const b = e && this.caixaNaTela(e, v)
    box.hidden = !b || b.x1 < 0 || b.y1 < 0 || b.x0 > this.w || b.y0 > this.h
    if (!b || box.hidden) return
    const w = box.offsetWidth
    const h = box.offsetHeight
    const folga = 10
    const topo = this.wrap.querySelector<HTMLElement>('.mpdesenho')?.offsetHeight ?? 0
    const minX = this.larguraDasFerramentas()
    const maxX = Math.max(minX, this.w - this.larguraDoPainel() - w - folga)
    const acima = b.y0 - h - folga
    const y = acima < topo + folga * 2 ? b.y1 + folga : acima
    box.style.left = Math.round(Math.min(maxX, Math.max(minX, (b.x0 + b.x1 - w) / 2))) + 'px'
    box.style.top = Math.round(Math.max(folga, Math.min(this.h - h - folga, y))) + 'px'
  }

  /* ---------- QUADRO ---------- */

  private cena(m: Mapa, v: Camera, p: Paleta): void {
    const z = v.z
    const tela: Caixa = { x0: -v.x / z, y0: -v.y / z, x1: (this.w - v.x) / z, y1: (this.h - v.y) / z }
    for (const t of this.textos.values()) t.usado = false
    for (const t of this.toks.values()) t.usado = false
    this.fxTema.limpaSombras()
    this.chao(m, tela, z, p)
    this.linhasGrade.clear()
    pintaGrade(this.pincel(this.linhasGrade, z, p, this.topoTextos), grade(), tela, m.largura, m.altura)
    const T = lado()
    const fogLigada = fogModo() !== 'nenhum'
    for (const id of CAMADAS) {
      const c = this.camada(id)
      c.g.clear()
      c.c.visible = !camadaOculta(id)
    }
    for (const e of ordenados()) {
      if (oculto(e)) continue
      const c = this.camada(camadaDe(e))
      const k = this.pincel(c.g, z, p, c.textos)
      if (e.tipo === 'DESENHO') desenho(k, e, T)
      else if (e.tipo === 'PAREDE') parede(k, e, T)
      else if (e.tipo === 'FOG') formaDeNevoa(k, e, T, fogLigada)
      else this.token(e, c, tela, z, p)
    }
    for (const [id, t] of this.toks) {
      if (t.usado) continue
      t.c.visible = false
      if (!MP.els.some((e) => e.id === id)) {
        t.c.destroy({ children: true })
        this.toks.delete(id)
      }
    }
    this.topo.clear()
    const k = this.pincel(this.topo, z, p, this.topoTextos)
    this.rascunho(k)
    this.pincelDeNevoa(k)
    area(k, grade())
    this.caixaSel(k)
    this.medidas(k)
  }

  private limpaTextos(): void {
    for (const [ch, t] of this.textos) {
      if (t.usado) continue
      if (t.t.visible) t.t.visible = false
      else {
        t.t.destroy()
        this.textos.delete(ch)
      }
    }
  }

  private trocouDeMapa(m: Mapa | null): void {
    const id = m?.id ?? null
    if (id === this.mapaId) return
    this.mapaId = id
    this.para()
    for (const x of this.tilesVis.values()) {
      x.sprite.destroy()
      x.tex?.destroy(true)
    }
    this.tilesVis.clear()
    this.nevoa.esquece()
  }

  private frame(t: number): void {
    this.quadro = 0
    if (!this.pronto || this.destruido) return
    const dt = this.ultimo ? t - this.ultimo : 16
    this.ultimo = t
    const m = MP.mapa
    this.trocouDeMapa(m)
    const nivel = nivelAgora()
    const p = paleta(0)
    this.mundo.visible = !!m
    let vivo = false
    if (m) {
      const v = camera()
      this.primeiraVista(v)
      this.segueAVez()
      const mexeu = this.passoCamera()
      const desliza = deslizando()
      if (mexeu || desliza || this.sujo) {
        this.sujo = false
        this.cena(m, v, p)
      }
      this.mundo.position.set(v.x, v.y)
      this.mundo.scale.set(v.z)
      const dissolve = this.nevoa.atualiza(m, p, nivel)
      const pings = this.pings(v.z, p, v)
      this.fxTema.arrastando(MP.arrastando, (id) => {
        const e = MP.els.find((x) => x.id === id)
        if (!e) return null
        const [px, py] = posNaTela(e)
        return [px, py, raio(e)]
      })
      const areas = this.fxTema.areas(MP.els, grade().tam ?? 70, v.z, dt)
      const fx = this.fxTema.anima(dt, v.z) || areas
      if (this.fxTema.esmagando()) this.sujo = true
      this.limpaTextos()
      this.posicionaAcoes(v)
      vivo = mexeu || desliza || dissolve || pings || fx || !!this.zoomAlvo || !!this.vistaAlvo || !!this.inerciaV
    }
    this.clima.redimensiona(this.w, this.h, p)
    this.clima.troca(m ? clima() : 'nenhum', p, nivel)
    this.efeito.troca(p, nivel, this.w, this.h)
    const ambiente = this.ambiente(t, dt, nivel, !!m)
    this.app.render()
    if (vivo) this.pede()
    else if (ambiente && !document.hidden) this.ambienteT = window.setTimeout(() => this.pede(), 33)
  }

  private ambiente(t: number, dt: number, nivel: ReturnType<typeof nivelAgora>, temMapa: boolean): boolean {
    let vivo = false
    if (temMapa) vivo = this.nevoa.anima(t, nivel) || vivo
    vivo = this.clima.anima(t, dt) || vivo
    vivo = this.efeito.anima(t, dt) || vivo
    const pulsa = nivel !== 'desligado'
    for (const tk of this.toks.values()) {
      if (!tk.halo.visible) continue
      const k = pulsa
        ? (Math.sin((t / 1000) * ((2 * Math.PI) / Math.max(0.4, manifestoAgora().mapa.aura.pulso))) + 1) / 2
        : 0.5
      tk.halo.alpha = 0.35 + 0.25 * k
      vivo = vivo || pulsa
    }
    if (this.nevoa.luz.visible) {
      this.nevoa.luz.alpha = nivel === 'completo' ? 0.9 + 0.1 * Math.sin(t / 310) * Math.sin(t / 770) : 1
      vivo = vivo || nivel === 'completo'
    }
    return vivo
  }

  destroi(): void {
    this.destruido = true
    cancelAnimationFrame(this.quadro)
    clearTimeout(this.ambienteT)
    this.obs.disconnect()
    for (const f of this.solta) f()
    for (const c of this.imgs.values()) c.tex?.destroy(true)
    for (const x of this.tilesVis.values()) x.tex?.destroy(true)
    this.texVinheta.destroy(true)
    this.texBrilho.destroy(true)
    if (this.pronto) {
      this.nevoa.destroi()
      this.clima.destroi()
      this.efeito.destroi()
      this.fxTema.destroi()
      this.app.destroy({ removeView: false }, { children: true })
    }
  }
}
