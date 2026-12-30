import { t as traduz } from '@/shared/i18n/i18n'
import type { Cinema, DadosEvento, KitEfeitos } from '@/immersion/types'

/* ---------- PALCO ---------- */

const SVG = 'http://www.w3.org/2000/svg'

type Cena = {
  anima: (el: Element, q: Keyframe[], o: KeyframeAnimationOptions) => void
  depois: (ms: number, fn: () => void) => void
  cinema: (total: number) => Cinema
}

function cena(): Cena {
  const anims: Animation[] = []
  const timers: ReturnType<typeof setTimeout>[] = []
  let resolve: () => void = () => undefined
  let acabou = false
  const fim = new Promise<void>((r) => {
    resolve = r
  })
  const encerra = () => {
    if (acabou) return
    acabou = true
    for (const t of timers) clearTimeout(t)
    for (const a of anims) a.cancel()
    resolve()
  }
  return {
    anima(el, q, o) {
      if (!acabou) anims.push(el.animate(q, o))
    },
    depois(ms, fn) {
      timers.push(
        setTimeout(() => {
          if (!acabou) fn()
        }, ms),
      )
    },
    cinema(total) {
      timers.push(setTimeout(encerra, total))
      return { fim, pula: encerra }
    },
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe: string,
  pai: Element,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  e.className = classe
  if (texto) e.textContent = texto
  pai.appendChild(e)
  return e
}

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  at: Record<string, string | number>,
  pai: Element,
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v))
  pai.appendChild(e)
  return e
}

function duracao(kit: KitEfeitos, min: number, max: number): number {
  return Math.round(Math.max(min, Math.min(max, kit.mov.cinema * 1000)))
}

const CONSTELACAO: readonly (readonly [number, number])[] = [
  [18, 64],
  [30, 40],
  [46, 30],
  [62, 22],
  [80, 34],
  [74, 58],
  [56, 74],
  [36, 78],
]

/* ---------- LUA CHEIA (CRITICO) ---------- */

export function cinemaCritico(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const c = cena()
  const total = duracao(kit, 2200, 3000)
  palco.classList.add('lc')
  const veu = el('div', 'lcveu', palco)
  const ceu = svg('svg', { class: 'lcsvg', viewBox: '0 0 100 100', preserveAspectRatio: 'xMidYMid meet' }, palco)
  const lua = el('div', 'lclua', palco)
  const num = el('b', 'lcnum', palco, d.valor === undefined ? '' : String(d.valor))
  const tit = el('span', 'lctit', palco, traduz('Lua cheia'))
  c.anima(veu, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], {
    duration: total,
    fill: 'both',
  })
  const passo = (total * 0.42) / CONSTELACAO.length
  CONSTELACAO.forEach(([x, y], i) => {
    const p = svg('circle', { class: 'lcponto', cx: x, cy: y, r: 0.9 }, ceu)
    c.anima(
      p,
      [
        { opacity: 0, transform: 'scale(0)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 260, delay: i * passo, fill: 'both', easing: 'ease-out' },
    )
    const prox = CONSTELACAO[(i + 1) % CONSTELACAO.length]
    if (!prox) return
    const l = svg('line', { class: 'lclinha', x1: x, y1: y, x2: prox[0], y2: prox[1], pathLength: 1 }, ceu)
    c.anima(l, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: passo * 1.6,
      delay: i * passo + 120,
      fill: 'both',
      easing: `cubic-bezier(${kit.mov.entra.join(',')})`,
    })
  })
  c.anima(ceu, [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: total, fill: 'both' })
  const meio = total * 0.45
  c.anima(
    lua,
    [
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.2)' },
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.2)', offset: 0.4 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 0.6 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1.04)', offset: 0.85 },
      { opacity: 0, transform: 'translate(-50%, -50%) scale(1.1)' },
    ],
    { duration: total, fill: 'both', easing: 'ease-in-out' },
  )
  c.anima(
    num,
    [
      { opacity: 0, filter: 'blur(8px)' },
      { opacity: 0, filter: 'blur(8px)', offset: 0.5 },
      { opacity: 1, filter: 'blur(0px)', offset: 0.64 },
      { opacity: 1, filter: 'blur(0px)', offset: 0.86 },
      { opacity: 0, filter: 'blur(2px)' },
    ],
    { duration: total, fill: 'both' },
  )
  c.anima(
    tit,
    [
      { opacity: 0, transform: 'translate(-50%, .5rem)' },
      { opacity: 0, transform: 'translate(-50%, .5rem)', offset: 0.55 },
      { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.7 },
      { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.86 },
      { opacity: 0, transform: 'translate(-50%, 0)' },
    ],
    { duration: total, fill: 'both' },
  )
  c.depois(meio, () => kit.flash('gold2', 0.3))
  return c.cinema(total)
}

/* ---------- ESTRELA QUE SE APAGA (QUEDA) ---------- */

export function cinemaQueda(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const c = cena()
  const total = duracao(kit, 3200, 4000)
  palco.classList.add('lc', 'lcsolene')
  const veu = el('div', 'lcveu', palco)
  const estrela = el('i', 'lcestrela', palco)
  const nome = el('b', 'lcnome', palco, d.quem ?? '')
  const texto = d.texto ? el('span', 'lctexto', palco, d.texto) : null
  c.anima(veu, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], {
    duration: total,
    fill: 'both',
  })
  c.anima(
    estrela,
    [
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.6)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 0.2 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 0.4 },
      { opacity: 0, transform: 'translate(-50%, 40%) scale(.3)', offset: 0.8 },
      { opacity: 0, transform: 'translate(-50%, 40%) scale(.3)' },
    ],
    { duration: total, fill: 'both', easing: 'ease-in-out' },
  )
  const letras: Keyframe[] = [
    { opacity: 0, filter: 'blur(6px)' },
    { opacity: 0, filter: 'blur(6px)', offset: 0.3 },
    { opacity: 1, filter: 'blur(0px)', offset: 0.5 },
    { opacity: 1, filter: 'blur(0px)', offset: 0.88 },
    { opacity: 0, filter: 'blur(0px)' },
  ]
  c.anima(nome, letras, { duration: total, fill: 'both' })
  if (texto) c.anima(texto, letras, { duration: total, delay: 200, fill: 'both' })
  return c.cinema(total)
}

/* ---------- A LUA NASCE (SESSAO) ---------- */

export function cinemaSessao(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const c = cena()
  const total = duracao(kit, 2600, 3600)
  palco.classList.add('lc')
  const veu = el('div', 'lcveu lcnoite', palco)
  const horizonte = el('i', 'lchorizonte', palco)
  const lua = el('div', 'lclua lcnasce', palco)
  const corpo = el('div', 'lccorpo', palco)
  const sub = d.numero ? el('span', 'lcsub', corpo, d.numero) : null
  const tit = el('b', 'lctitulo', corpo, d.titulo ?? '')
  c.anima(veu, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], {
    duration: total,
    fill: 'both',
  })
  c.anima(
    horizonte,
    [
      { transform: 'scaleX(0)', opacity: 0 },
      { transform: 'scaleX(1)', opacity: 1, offset: 0.3 },
      { opacity: 1, offset: 0.85 },
      { transform: 'scaleX(1)', opacity: 0 },
    ],
    { duration: total, fill: 'both', easing: 'ease-out' },
  )
  c.anima(
    lua,
    [
      { opacity: 0, transform: 'translate(-50%, 60%) scale(.9)' },
      { opacity: 1, transform: 'translate(-50%, -40%) scale(1)', offset: 0.55 },
      { opacity: 1, transform: 'translate(-50%, -55%) scale(1)', offset: 0.85 },
      { opacity: 0, transform: 'translate(-50%, -60%) scale(1)' },
    ],
    { duration: total, fill: 'both', easing: 'cubic-bezier(.22,.61,.24,1)' },
  )
  c.anima(
    corpo,
    [
      { opacity: 0 },
      { opacity: 0, offset: 0.25 },
      { opacity: 1, offset: 0.35 },
      { opacity: 1, offset: 0.86 },
      { opacity: 0 },
    ],
    { duration: total, fill: 'both' },
  )
  c.depois(total * 0.25, () => {
    if (sub) void kit.revela(sub, 'nevoa')
    void kit.revela(tit, 'nevoa')
  })
  return c.cinema(total)
}
