import type { ContextoAmbiente, TokenCor } from '@/immersion/types'
import { tela } from './paint'

/* ---------- A FIGURA CEDE A VEZ AO TEXTO ---------- */

const ESCRITO = 'p,li,a,h1,h2,h3,h4,dt,dd,td,label,button,summary,small,.sm,.muted,.eyebrow,.flb'

function encoberto(el: Element | null): boolean {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const cor = getComputedStyle(n).backgroundColor
    const alfa = /[,/]\s*([\d.]+)\)$/.exec(cor.startsWith('rgb(') ? '' : cor)
    if (cor !== 'transparent' && (alfa ? Number(alfa[1]) > 0.75 : cor !== '')) return true
  }
  return false
}

function temTexto(x: number, y: number, w: number, h: number): boolean {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6; j++) {
      const el = document.elementFromPoint(x + (w * (i + 0.5)) / 4, y + (h * (j + 0.5)) / 6)
      if (el?.closest(ESCRITO) && !el.closest('footer, header.top') && !encoberto(el)) return true
    }
  return false
}

export type Caixa = { x: number; y: number; w: number; h: number }

export function presenca(recuo = 0.13) {
  const forca = new Map<string, { agora: number; alvo: number; olhou: number }>()
  return (id: string, b: Caixa, t: number, dt: number): number => {
    const f = forca.get(id) ?? { agora: 0, alvo: 1, olhou: -1 }
    forca.set(id, f)
    if (f.olhou < 0 || t - f.olhou > 0.7) {
      f.olhou = t
      f.alvo = temTexto(b.x, b.y, b.w, b.h) ? recuo : 1
    }
    f.agora += (f.alvo - f.agora) * Math.min(1, dt * 3.4)
    return f.agora
  }
}

/* ---------- ONDULACAO DO TERRENO ---------- */

export const duna = (x: number, f: number, s = 1): number =>
  Math.sin(x / (210 * s) + f) * 0.6 + Math.sin(x / (97 * s) + f * 2.3) * 0.28 + Math.sin(x / (43 * s) + f * 4.1) * 0.08

/* ---------- PRENDER A FIGURA NO CHAO ---------- */

type Assento = { x: number; y: number; lado: number; alfa: number; espelha?: boolean; vao?: number }
type Luzes = { sombra: TokenCor; ar: TokenCor; chao: TokenCor; ceu?: TokenCor; forca?: number; deita?: number }

export function assenta(c: ContextoAmbiente, l: Luzes) {
  const prontas = new WeakMap<HTMLCanvasElement, { cor: HTMLCanvasElement; sombra: HTMLCanvasElement }>()
  const forca = l.forca ?? 0.5
  const deita = l.deita ?? -0.15

  function prepara(img: HTMLCanvasElement) {
    const px = img.width
    const cor = tela(px, px, (g) => {
      g.drawImage(img, 0, 0)
      g.globalCompositeOperation = 'source-atop'
      g.fillStyle = c.cor(l.ar, 0.13)
      g.fillRect(0, 0, px, px)
      const v = g.createLinearGradient(0, px * 0.55, 0, px)
      v.addColorStop(0, c.cor(l.sombra, 0))
      v.addColorStop(0.7, c.cor(l.sombra, 0.3))
      v.addColorStop(1, c.cor(l.chao, 0.34))
      g.fillStyle = v
      g.fillRect(0, 0, px, px)
      if (l.ceu) {
        const s = g.createLinearGradient(0, 0, px * 0.3, px * 0.6)
        s.addColorStop(0, c.cor(l.ceu, 0.2))
        s.addColorStop(1, c.cor(l.ceu, 0))
        g.fillStyle = s
        g.fillRect(0, 0, px, px)
      }
      g.globalCompositeOperation = 'destination-out'
      const pe = g.createLinearGradient(0, px * 0.9, 0, px)
      pe.addColorStop(0, c.cor('fg', 0))
      pe.addColorStop(1, c.cor('fg', 1))
      g.fillStyle = pe
      g.fillRect(0, px * 0.9, px, px * 0.1)
    })
    const pequeno = tela(56, 56, (g) => g.drawImage(img, 0, 0, 56, 56))
    const sombra = tela(112, 112, (g) => {
      g.globalAlpha = 0.2
      for (const [dx, dy] of [
        [0, 0],
        [-2.5, 0],
        [2.5, 0],
        [0, -2.5],
        [0, 1.5],
        [-1.5, -1.5],
        [1.5, 1],
      ] as const)
        g.drawImage(pequeno, dx, dy, 112, 112)
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-in'
      g.fillStyle = c.cor(l.sombra, 1)
      g.fillRect(0, 0, 112, 112)
      g.globalCompositeOperation = 'destination-in'
      const v = g.createLinearGradient(0, 112, 0, 0)
      v.addColorStop(0, c.cor('fg', 1))
      v.addColorStop(0.5, c.cor('fg', 0.6))
      v.addColorStop(1, c.cor('fg', 0.12))
      g.fillStyle = v
      g.fillRect(0, 0, 112, 112)
    })
    const o = { cor, sombra }
    prontas.set(img, o)
    return o
  }

  const pega = (img: HTMLCanvasElement) => prontas.get(img) ?? prepara(img)

  return {
    sombra(g: CanvasRenderingContext2D, img: HTMLCanvasElement, o: Assento, chao: () => void): void {
      g.save()
      chao()
      g.clip()
      g.globalAlpha = o.alfa * forca
      g.transform(1, 0, -0.85, deita, o.x, o.y - o.lado * (0.035 - (o.vao ?? 0) * 0.5))
      if (o.espelha) g.scale(-1, 1)
      g.drawImage(pega(img).sombra, -o.lado / 2, -o.lado, o.lado, o.lado)
      g.restore()
      g.save()
      g.globalAlpha = o.alfa * forca * 0.9
      g.translate(o.x + o.lado * 0.04, o.y - o.lado * 0.05)
      g.scale(1, 0.15)
      const r = o.lado * 0.44
      const e = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r)
      e.addColorStop(0, c.cor(l.sombra, 0.95))
      e.addColorStop(1, c.cor(l.sombra, 0))
      g.fillStyle = e
      g.fillRect(-r, -r, r * 2, r * 2)
      g.restore()
    },
    figura(g: CanvasRenderingContext2D, img: HTMLCanvasElement, o: Assento): void {
      g.save()
      g.globalAlpha = o.alfa
      g.translate(o.x, o.y + o.lado * (o.vao ?? 0))
      if (o.espelha) g.scale(-1, 1)
      g.drawImage(pega(img).cor, -o.lado / 2, -o.lado, o.lado, o.lado)
      g.restore()
    },
  }
}
