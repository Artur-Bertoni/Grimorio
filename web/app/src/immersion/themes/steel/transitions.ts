import type { Direcao } from '../../../app/routes'
import type { Curva, Manifesto, TransicaoAviso, TransicaoJanela, TransicaoTela, Travessia } from '../../types'

/* ---------- CURVAS ---------- */

const css = (c: Curva) => `cubic-bezier(${c.join(',')})`
const ARRANQUE = 'cubic-bezier(.55,0,.15,1)'
const ASSENTA = 'cubic-bezier(.3,0,.3,1)'

/* ---------- TELA ---------- */

function partidaDaTela(dir: Direcao): [string, string] {
  if (dir.tipo === 'lado') return [`translateX(${dir.sinal * 56}px)`, `translateX(${-dir.sinal * 3}px)`]
  if (dir.tipo === 'dentro') return ['translateY(28px) scale(.985)', 'translateY(-2px)']
  if (dir.tipo === 'fora') return ['translateY(-20px)', 'translateY(2px)']
  return ['translateY(10px)', 'translateY(-1px)']
}

const FECHADA = '0% 0, 0% 0, 0% 0, 100% 0, 100% 0, 100% 0'
const ABERTA = '-100% 0, -100% 0, -100% 0, 200% 0, 200% 0, 200% 0'

export const tela: TransicaoTela = {
  entra(el, c) {
    const [de, passa] = partidaDaTela(c.dir)
    return el.animate(
      [
        { opacity: 0, transform: de, easing: css(c.mov.entra) },
        { opacity: 1, offset: 0.3 },
        { transform: passa, offset: 0.74, easing: ASSENTA },
        { opacity: 1, transform: 'none' },
      ],
      { duration: c.ms(c.mov.painel), delay: c.atraso, fill: 'backwards' },
    )
  },
  sai(el, c) {
    const fim = c.dir.tipo === 'lado' ? `translateX(${-c.dir.sinal * 28}px)` : 'translateY(-10px)'
    return el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: fim }], {
      duration: c.ms(c.mov.base * 0.6), easing: css(c.mov.sai), fill: 'forwards',
    })
  },
  cortina(veu, c) {
    if (c.dir.tipo === 'nenhuma') return []
    if (c.intensidade !== 'epico' && c.dir.tipo !== 'dentro') return []
    const dur = Math.min(560, c.ms(c.mov.painel) + 120)
    return [
      veu.animate(
        [
          { opacity: 0, backgroundPosition: FECHADA },
          { opacity: 1, backgroundPosition: FECHADA, offset: 0.14 },
          { opacity: 1, backgroundPosition: FECHADA, offset: 0.3, easing: ARRANQUE },
          { opacity: 1, backgroundPosition: ABERTA, offset: 0.92 },
          { opacity: 0, backgroundPosition: ABERTA },
        ],
        { duration: dur, easing: 'linear' },
      ),
    ]
  },
}

/* ---------- JANELA ---------- */

export const janela: TransicaoJanela = {
  entra(caixa, c) {
    const ms = c.ms(c.mov.painel)
    if (c.documento) {
      return caixa.animate(
        [
          { opacity: 0, clipPath: 'inset(0 49.5% 0 49.5%)' },
          { opacity: 1, clipPath: 'inset(0 49.5% 0 49.5%)', offset: 0.12, easing: ARRANQUE },
          { opacity: 1, clipPath: 'inset(0 0% 0 0%)', offset: 0.86 },
          { opacity: 1, clipPath: 'inset(0 0% 0 0%)' },
        ],
        { duration: ms + 60, fill: 'backwards' },
      )
    }
    let dx = 0
    let dy = 24
    const o = c.origem
    if (o && o.width > 0) {
      const f = caixa.getBoundingClientRect()
      dx = (o.left + o.width / 2 - (f.left + f.width / 2)) * 0.12
      dy = (o.top + o.height / 2 - (f.top + f.height / 2)) * 0.12
    }
    return caixa.animate(
      [
        { opacity: 0, transform: `translate(${dx}px, ${dy}px)`, clipPath: 'inset(49% 0 49% 0)', easing: css(c.mov.entra) },
        { opacity: 1, offset: 0.15 },
        { clipPath: 'inset(0% 0 0% 0)', offset: 0.55 },
        { transform: 'translate(0px, -2px)', offset: 0.8, easing: ASSENTA },
        { opacity: 1, transform: 'none', clipPath: 'inset(0% 0 0% 0)' },
      ],
      { duration: ms, fill: 'backwards' },
    )
  },
  sai(caixa, c) {
    const fim = c.documento ? 'inset(0 49.5% 0 49.5%)' : 'inset(49% 0 49% 0)'
    return caixa.animate([{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }, { opacity: 0, clipPath: fim }], {
      duration: c.ms(c.mov.base * 0.65), easing: css(c.mov.sai), fill: 'forwards',
    })
  },
}

/* ---------- AVISO ---------- */

export const aviso: TransicaoAviso = {
  entra(el, c) {
    return el.animate(
      [
        { opacity: 0, transform: 'translateX(-6px)', clipPath: 'inset(50% 0 50% 0)', filter: 'brightness(1.35)' },
        { opacity: 0.7, clipPath: 'inset(0% 0 0% 0)', offset: 0.4 },
        { opacity: 0.85, offset: 0.6 },
        { opacity: 1, transform: 'none', clipPath: 'inset(0% 0 0% 0)', filter: 'brightness(1)' },
      ],
      { duration: c.ms(c.mov.base), easing: css(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(el, c) {
    return el.animate([{ opacity: 1, clipPath: 'inset(0% 0 0% 0)' }, { opacity: 0, clipPath: 'inset(50% 0 50% 0)' }], {
      duration: c.ms(c.mov.base * 0.6), easing: css(c.mov.sai), fill: 'forwards',
    })
  },
}

/* ---------- TRAVESSIA ---------- */

const portas = (l: number, r: number) =>
  `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${l}% 0%, ${l}% 100%, ${r}% 100%, ${r}% 0%, ${l}% 0%)`

export const travessia: Travessia = {
  sai: () => [
    { clipPath: portas(50, 50) },
    { clipPath: portas(50, 50), offset: 0.15, easing: ARRANQUE },
    { clipPath: portas(0, 100) },
  ],
  entra: () => [
    { filter: 'brightness(.7) saturate(.6)' },
    { filter: 'brightness(1.05) saturate(1)', offset: 0.75 },
    { filter: 'none' },
  ],
  ms: 900,
}

export const transicoes: Manifesto['transicoes'] = { tela, janela, aviso, travessia }
