import type { ContextoJanela, ContextoTransicao, Curva, TransicaoAviso, TransicaoJanela, TransicaoTela, Travessia } from '../../types'

/* ---------- BORDA QUE ESCORRE ---------- */

const ESCORRIDOS: readonly (readonly [number, number, number])[] = [
  [6, 3, 46], [17, 2, 22], [28, 4, 70], [41, 2, 30], [52, 3, 54], [63, 2, 18], [74, 4, 82], [86, 2, 36], [95, 3, 58],
]

const bezier = (c: Curva) => `cubic-bezier(${c.join(',')})`

function semTremor(): boolean {
  return document.documentElement.classList.contains('imx-sem-tremor')
}

function revela(y: number, k: number): string {
  const p: string[] = ['0 0', '100% 0', `100% ${y}px`]
  for (let i = ESCORRIDOS.length - 1; i >= 0; i--) {
    const [x, l, c] = ESCORRIDOS[i] ?? [0, 0, 0]
    const fundo = y + c * k
    p.push(`${x + l / 2}% ${y}px`, `${x + l * 0.18}% ${fundo}px`, `${x - l * 0.18}% ${fundo}px`, `${x - l / 2}% ${y}px`)
  }
  p.push(`0 ${y}px`)
  return `polygon(${p.join(',')})`
}

function deslocamento(c: ContextoTransicao): string {
  const d = c.dir
  if (d.tipo === 'lado') return `translateX(${d.sinal * 12}px)`
  if (d.tipo === 'dentro') return 'scale(.985)'
  if (d.tipo === 'fora') return 'translateY(-10px)'
  return 'none'
}

/* ---------- TELA ---------- */

export const tela: TransicaoTela = {
  entra(el, c) {
    const r = el.getBoundingClientRect()
    const dur = c.ms(c.dir.tipo === 'dentro' ? c.mov.painel : c.mov.base)
    const ini = -r.top - 90
    const meio = innerHeight - r.top
    const fim = Math.max(r.height, meio) + 120
    const de = deslocamento(c)
    return el.animate([
      { clipPath: revela(ini, 0.25), transform: de, filter: 'brightness(.45)' },
      { clipPath: revela(meio, 1), transform: 'none', filter: 'brightness(.92)', offset: 0.85 },
      { clipPath: revela(fim, 1), transform: 'none', filter: 'none' },
    ], { duration: dur, delay: c.atraso, easing: bezier(c.mov.entra), fill: 'backwards' })
  },
  sai(el, c) {
    return el.animate([
      { opacity: 1, filter: 'none', transform: 'none' },
      { opacity: 0, filter: 'brightness(.3)', transform: 'translateY(8px)' },
    ], { duration: Math.round(c.ms(c.mov.base) * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' })
  },
  cortina(veu, c) {
    const dur = Math.min(560, c.ms(c.dir.tipo === 'dentro' ? c.mov.painel : c.mov.base))
    return [veu.animate([
      { opacity: 1, transform: 'translateY(-100%)' },
      { opacity: 0.9, transform: 'translateY(0)', offset: 0.85 },
      { opacity: 0, transform: 'translateY(6%)' },
    ], { duration: dur, delay: c.atraso, easing: bezier(c.mov.entra) })]
  },
}

/* ---------- JANELA ---------- */

function puxaDaOrigem(caixa: HTMLElement, c: ContextoJanela): string {
  const o = c.origem
  if (!o || o.width <= 0) return 'translateY(10px)'
  const f = caixa.getBoundingClientRect()
  const dx = (o.left + o.width / 2 - (f.left + f.width / 2)) * 0.12
  const dy = (o.top + o.height / 2 - (f.top + f.height / 2)) * 0.12
  return `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`
}

export const janela: TransicaoJanela = {
  entra(caixa, c) {
    const de = puxaDaOrigem(caixa, c)
    const t = semTremor() ? 0 : 1
    const escala = c.documento ? 0.96 : 0.975
    const quadros: Keyframe[] = [
      { opacity: 0, transform: `${de} scale(${escala})`, filter: c.documento ? 'brightness(0) blur(3px)' : 'brightness(0)' },
      { opacity: 1, transform: 'none', filter: 'brightness(.55)', offset: 0.55 },
      { transform: `translateX(${-1.5 * t}px)`, offset: 0.68 },
      { transform: `translateX(${1.5 * t}px)`, offset: 0.8 },
      { transform: `translateX(${-0.75 * t}px)`, offset: 0.9 },
      { opacity: 1, transform: 'none', filter: 'none' },
    ]
    return caixa.animate(quadros, { duration: c.ms(c.documento ? c.mov.painel : c.mov.base), easing: 'linear', fill: 'backwards' })
  },
  sai(caixa, c) {
    return caixa.animate([
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: 'translateY(6px) scale(.985)', filter: 'brightness(0)' },
    ], { duration: Math.round(c.ms(c.mov.base) * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' })
  },
}

/* ---------- AVISO ---------- */

export const aviso: TransicaoAviso = {
  entra(el, c) {
    return el.animate([
      { opacity: 0, transform: 'translateY(-14px) scaleY(1.12)', transformOrigin: '50% 0' },
      { opacity: 1, transform: 'translateY(2px) scaleY(.96)', transformOrigin: '50% 0', offset: 0.7 },
      { opacity: 1, transform: 'none', transformOrigin: '50% 0' },
    ], { duration: c.ms(c.mov.base), easing: bezier(c.mov.entra), fill: 'backwards' })
  },
  sai(el, c) {
    return el.animate([
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: 'translateY(10px) scaleY(.9)', filter: 'brightness(.4)' },
    ], { duration: Math.round(c.ms(c.mov.base) * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' })
  },
}

/* ---------- TRAVESSIA ---------- */

export const travessia: Travessia = {
  ms: 1050,
  sai: () => [
    { filter: 'none', transform: 'none' },
    { filter: 'brightness(.6) saturate(1.4)', transform: 'translateY(.5%)', offset: 0.4 },
    { filter: 'brightness(.25) saturate(1.8) sepia(.35)', transform: 'translateY(2%)' },
  ],
  entra: () => [
    { filter: 'brightness(.35) saturate(1.6)' },
    { filter: 'brightness(.85) saturate(1.2)', offset: 0.6 },
    { filter: 'none' },
  ],
}
