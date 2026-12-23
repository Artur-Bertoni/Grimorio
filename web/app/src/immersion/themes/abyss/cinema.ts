import type { Cinema, DadosEvento, KitEfeitos } from '@/immersion/types'
import { DESCIDA } from './particles'

/* ---------- ROTEIRO ---------- */

type Roteiro = {
  anima: (el: Element, q: Keyframe[], o: KeyframeAnimationOptions) => void
  depois: (ms: number, fn: () => void) => void
  cinema: Cinema
}

function roteiro(total: number): Roteiro {
  const anims: Animation[] = []
  const relogios: ReturnType<typeof setTimeout>[] = []
  let acabou = false
  let solta: () => void = () => undefined
  const fim = new Promise<void>((r) => {
    solta = r
  })
  const encerra = (pulou: boolean) => {
    if (acabou) return
    acabou = true
    relogios.forEach(clearTimeout)
    if (pulou) anims.forEach((a) => a.cancel())
    solta()
  }
  relogios.push(setTimeout(() => encerra(false), total))
  return {
    anima(el, q, o) {
      if (!acabou) anims.push(el.animate(q, o))
    },
    depois(ms, fn) {
      relogios.push(
        setTimeout(() => {
          if (!acabou) fn()
        }, ms),
      )
    },
    cinema: { fim, pula: () => encerra(true) },
  }
}

function poe<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe: string,
  pai: Element,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  el.className = classe
  el.setAttribute('aria-hidden', 'true')
  if (texto) el.textContent = texto
  pai.appendChild(el)
  return el
}

const SVG = 'http://www.w3.org/2000/svg'

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
  pai: Element,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  pai.appendChild(el)
  return el
}

function sonar(r: Roteiro, pai: Element, quando: number[], dur: number): void {
  const caixa = poe('div', 'abq-sonar', pai)
  quando.forEach((t) => {
    const anel = poe('i', '', caixa)
    r.anima(
      anel,
      [
        { transform: 'scale(.08)', opacity: 0.9 },
        { transform: 'scale(1)', opacity: 0 },
      ],
      { duration: dur, delay: t, easing: 'cubic-bezier(.1,.75,.2,1)', fill: 'both' },
    )
  })
}

/* ---------- A DESCIDA: INICIO DE SESSAO ---------- */

export function descida(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const total = 3400
  const r = roteiro(total)
  const cena = poe('div', 'abq-cena', palco)
  const agua = poe('div', 'abq-agua', cena)
  r.anima(
    agua,
    [
      { opacity: 0, transform: 'translateY(-8%)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 900, easing: 'cubic-bezier(.12,.8,.1,1)', fill: 'both' },
  )
  sonar(r, cena, [250, 1250, 2250], 1600)
  kit.rajada(DESCIDA, 'base')
  const caixa = poe('div', 'abq-titulo', cena)
  if (d.numero) poe('span', 'abq-sub', caixa, d.numero)
  const tit = poe('b', 'abq-tit', caixa, d.titulo || ' ')
  r.anima(caixa, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 700, fill: 'both' })
  r.depois(750, () => {
    void kit.revela(tit, 'emerge')
  })
  r.anima(
    cena,
    [
      { opacity: 1, transform: 'none', filter: 'blur(0px)' },
      { opacity: 0, transform: 'scale(1.03)', filter: 'blur(3px)' },
    ],
    { duration: 700, delay: total - 700, easing: 'cubic-bezier(.5,0,.75,.6)', fill: 'forwards' },
  )
  return r.cinema
}

/* ---------- O OLHO: INICIO DE COMBATE ---------- */

export function olho(palco: HTMLElement, titulo: string, kit: KitEfeitos): Cinema {
  const total = 2800
  const r = roteiro(total)
  const cena = poe('div', 'abq-cena', palco)
  const trevas = poe('div', 'abq-trevas', cena)
  r.anima(
    trevas,
    [
      { opacity: 0, transform: 'scale(1.25)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 700, easing: 'cubic-bezier(.12,.8,.1,1)', fill: 'both' },
  )
  const desenho = svg('svg', { viewBox: '0 0 200 100', class: 'abq-olho', 'aria-hidden': 'true' }, cena)
  const palpebra = svg('g', { class: 'abq-palpebra' }, desenho)
  svg('path', { class: 'abq-esclera', d: 'M6 50Q100-18 194 50Q100 118 6 50Z' }, palpebra)
  svg('circle', { class: 'abq-iris', cx: '100', cy: '50', r: '29' }, palpebra)
  const pupila = svg('ellipse', { class: 'abq-pupila', cx: '100', cy: '50', rx: '9', ry: '25' }, palpebra)
  svg('path', { class: 'abq-borda', d: 'M6 50Q100-18 194 50Q100 118 6 50Z' }, palpebra)
  r.anima(
    palpebra,
    [
      { transform: 'scaleY(.03)', opacity: 0 },
      { transform: 'scaleY(.06)', opacity: 1, offset: 0.3 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 800, delay: 300, easing: 'cubic-bezier(.12,.8,.1,1)', fill: 'backwards' },
  )
  r.anima(pupila, [{ transform: 'none' }, { transform: 'scaleX(.35)' }], {
    duration: 450,
    delay: 1150,
    easing: 'cubic-bezier(.12,.8,.1,1)',
    fill: 'forwards',
  })
  r.depois(1100, () => kit.som('ping'))
  r.anima(palpebra, [{ transform: 'none' }, { transform: 'scaleY(.03)' }], {
    duration: 320,
    delay: 2050,
    easing: 'cubic-bezier(.5,0,.75,.6)',
    fill: 'forwards',
  })
  const caixa = poe('div', 'abq-titulo baixo', cena)
  const tit = poe('b', 'abq-tit', caixa, titulo)
  r.anima(caixa, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 950, fill: 'both' })
  r.depois(1000, () => {
    void kit.revela(tit, 'emerge')
  })
  r.anima(cena, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 500,
    delay: total - 500,
    easing: 'cubic-bezier(.5,0,.75,.6)',
    fill: 'forwards',
  })
  return r.cinema
}
