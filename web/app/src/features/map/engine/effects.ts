import { Container, Sprite, Texture, TilingSprite } from 'pixi.js'
import type { Nivel } from '@/motion/level'
import type { Paleta } from './colors'
import { canvasFumaca } from './fog'

type Brilho = { s: Sprite; vy: number; fase: number }

function canvas(w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const c = cv.getContext('2d')
  if (c) pinta(c)
  return cv
}

function vinheta(): HTMLCanvasElement {
  return canvas(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 70, 128, 128, 182)
    g.addColorStop(0, 'rgb(255 255 255 / 0)')
    g.addColorStop(1, 'rgb(255 255 255 / 1)')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
}

function grao(): HTMLCanvasElement {
  return canvas(128, 128, (c) => {
    const im = c.createImageData(128, 128)
    for (let i = 0; i < im.data.length; i += 4) {
      const v = Math.random() * 255
      im.data[i] = v
      im.data[i + 1] = v
      im.data[i + 2] = v
      im.data[i + 3] = 255
    }
    c.putImageData(im, 0, 0)
  })
}

function linhas(): HTMLCanvasElement {
  return canvas(4, 4, (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, 4, 1)
  })
}

function ponto(): HTMLCanvasElement {
  return canvas(16, 16, (c) => {
    const g = c.createRadialGradient(8, 8, 0, 8, 8, 8)
    g.addColorStop(0, 'rgb(255 255 255 / 1)')
    g.addColorStop(0.3, 'rgb(255 255 255 / 0.6)')
    g.addColorStop(1, 'rgb(255 255 255 / 0)')
    c.fillStyle = g
    c.fillRect(0, 0, 16, 16)
  })
}

export class EfeitoTema {
  readonly raiz = new Container()
  private readonly texVinheta = Texture.from(vinheta())
  private readonly texGrao = Texture.from(grao())
  private readonly texLinhas = Texture.from(linhas())
  private readonly texPonto = Texture.from(ponto())
  private readonly texNevoa = Texture.from(canvasFumaca())
  private readonly borda = new Sprite(this.texVinheta)
  private readonly camada = new TilingSprite({ texture: this.texGrao, width: 1, height: 1 })
  private readonly brilhos: Brilho[] = []
  private estilo = ''
  private nivel: Nivel = 'completo'
  private w = 1
  private h = 1
  private ultimoGrao = 0

  constructor() {
    this.raiz.eventMode = 'none'
    this.raiz.addChild(this.camada, this.borda)
  }

  troca(p: Paleta, nivel: Nivel, w: number, h: number): void {
    const mudou = p.estilo !== this.estilo || nivel !== this.nivel || w !== this.w || h !== this.h
    this.w = w
    this.h = h
    this.borda.width = w
    this.borda.height = h
    this.camada.width = w
    this.camada.height = h
    if (!mudou) {
      this.tinge(p)
      return
    }
    this.estilo = p.estilo
    this.nivel = nivel
    for (const b of this.brilhos) b.s.destroy()
    this.brilhos.length = 0
    this.camada.visible = false
    if (p.estilo === 'investigacao') this.montaCamada(this.texGrao, 1, 0.07)
    else if (p.estilo === 'ficcao') this.montaCamada(this.texLinhas, 1, 0.08)
    else if (p.estilo === 'misterio') this.montaCamada(this.texNevoa, 2.5, 0.08)
    if (p.estilo === 'fantasia' && nivel !== 'desligado') this.montaBrilhos(nivel === 'suave' ? 10 : 22)
    this.tinge(p)
  }

  private montaCamada(tex: Texture, esc: number, alfa: number): void {
    this.camada.texture = tex
    this.camada.tileScale.set(esc)
    this.camada.alpha = alfa
    this.camada.visible = true
  }

  private montaBrilhos(n: number): void {
    for (let i = 0; i < n; i++) {
      const s = new Sprite(this.texPonto)
      s.anchor.set(0.5)
      s.x = Math.random() * this.w
      s.y = Math.random() * this.h
      s.scale.set(0.4 + Math.random() * 0.6)
      this.brilhos.push({ s, vy: 8 + Math.random() * 14, fase: Math.random() * Math.PI * 2 })
      this.raiz.addChild(s)
    }
  }

  private tinge(p: Paleta): void {
    const terror = p.estilo === 'terror'
    this.borda.tint = terror ? p.perigo.n : p.fundo.n
    this.borda.alpha = terror ? 0.28 : 0.3
    this.camada.tint = p.estilo === 'ficcao' ? p.ouro.n : p.texto2.n
    if (p.estilo === 'investigacao') this.camada.blendMode = p.claro ? 'multiply' : 'screen'
    else this.camada.blendMode = 'normal'
    for (const b of this.brilhos) {
      b.s.tint = p.claro ? p.fundo.n : p.ouro.n
      b.s.blendMode = 'screen'
    }
  }

  anima(t: number, dt: number): boolean {
    if (this.nivel === 'desligado') return false
    const f = this.nivel === 'suave' ? 0.4 : 1
    const seg = Math.min(0.05, dt / 1000)
    if (this.estilo === 'terror') this.borda.alpha = 0.22 + (0.1 * f * (Math.sin(t / 1300) + 1)) / 2
    if (this.estilo === 'investigacao' && t - this.ultimoGrao > 70) {
      this.ultimoGrao = t
      this.camada.tilePosition.set(Math.random() * 128, Math.random() * 128)
    }
    if (this.estilo === 'ficcao') this.camada.tilePosition.set(0, (t / 1000) * 12 * f)
    if (this.estilo === 'misterio') this.camada.tilePosition.set((t / 1000) * 6 * f, (t / 1000) * -3 * f)
    for (const b of this.brilhos) {
      b.s.y -= b.vy * seg * f
      b.s.x += Math.sin(t / 900 + b.fase) * 6 * seg
      b.s.alpha = 0.25 + (0.45 * (Math.sin(t / 600 + b.fase) + 1)) / 2
      if (b.s.y < -10) {
        b.s.y = this.h + 10
        b.s.x = Math.random() * this.w
      }
    }
    return this.estilo !== 'fantasia' || this.brilhos.length > 0
  }

  destroi(): void {
    for (const t of [this.texVinheta, this.texGrao, this.texLinhas, this.texPonto, this.texNevoa]) t.destroy(true)
    this.raiz.destroy({ children: true })
  }
}
