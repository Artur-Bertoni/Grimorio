import type { Direcao } from '../../../app/routes'
import type { Curva, TransicaoAviso, TransicaoJanela, TransicaoTela, Travessia } from '../../types'

const curva = (k: Curva) => 'cubic-bezier(' + k.join(',') + ')'

const ESCURO = 'blur(5px) brightness(.5)'
const CLARO = 'blur(0px) brightness(1)'

/* ---------- TELA: AFUNDA E EMERGE ---------- */

function escalaDe(dir: Direcao): number {
  if (dir.tipo === 'dentro') return 0.955
  if (dir.tipo === 'fora') return 1.03
  return 0.985
}

function ladoDe(dir: Direcao): number {
  return dir.tipo === 'lado' ? dir.sinal * 22 : 0
}

export const tela: TransicaoTela = {
  entra(el, c) {
    const x = ladoDe(c.dir)
    const s = escalaDe(c.dir)
    return el.animate(
      [
        { opacity: 0, transform: `translate(${x}px, 26px) scale(${s}) skewX(1.4deg)`, filter: ESCURO },
        { opacity: 0.85, transform: `translate(${x * 0.3}px, 8px) scale(${(s + 1) / 2}) skewX(-.7deg)`, filter: 'blur(2px) brightness(.8)', offset: 0.45 },
        { opacity: 1, transform: 'translate(0px, 2px) scale(1) skewX(.25deg)', filter: 'blur(.4px) brightness(.96)', offset: 0.75 },
        { opacity: 1, transform: 'translate(0px, 0px) scale(1) skewX(0deg)', filter: CLARO },
      ],
      { duration: c.ms(c.mov.painel), delay: c.atraso, easing: curva(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(el, c) {
    const x = -ladoDe(c.dir) * 0.5
    return el.animate(
      [
        { opacity: 1, transform: 'translate(0px, 0px) scale(1)', filter: CLARO },
        { opacity: 0, transform: `translate(${x}px, 18px) scale(.965)`, filter: 'blur(4px) brightness(.4)' },
      ],
      { duration: c.ms(c.mov.painel * 0.62), easing: curva(c.mov.sai), fill: 'forwards' },
    )
  },
  cortina(veu, c) {
    const ms = Math.min(560, c.ms(c.mov.painel))
    return [
      veu.animate(
        [{ opacity: 0, transform: 'translateY(-4%)' }, { opacity: 0.7, offset: 0.4 }, { opacity: 0, transform: 'translateY(3%)' }],
        { duration: ms, easing: curva(c.mov.entra) },
      ),
    ]
  },
}

/* ---------- JANELA: SOBE DO FUNDO ---------- */

function partida(caixa: HTMLElement, origem: DOMRect | null, documento: boolean): string {
  if (documento || !origem || origem.width <= 0) return documento ? 'translate(0px, 48px) scale(.93)' : 'translate(0px, 22px) scale(.965)'
  const f = caixa.getBoundingClientRect()
  const dx = (origem.left + origem.width / 2 - (f.left + f.width / 2)) * 0.25
  const dy = (origem.top + origem.height / 2 - (f.top + f.height / 2)) * 0.25 + 18
  return `translate(${Math.round(dx)}px, ${Math.round(dy)}px) scale(.94)`
}

export const janela: TransicaoJanela = {
  entra(caixa, c) {
    return caixa.animate(
      [
        { opacity: 0, transform: partida(caixa, c.origem, c.documento) + ' skewX(1deg)', filter: 'blur(4px) brightness(.5)' },
        { opacity: 1, filter: 'blur(1px) brightness(.85)', offset: 0.5 },
        { opacity: 1, transform: 'translate(0px, 0px) scale(1) skewX(0deg)', filter: CLARO },
      ],
      { duration: c.ms(c.documento ? c.mov.painel : c.mov.base), easing: curva(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(caixa, c) {
    return caixa.animate(
      [
        { opacity: 1, transform: 'translateY(0px) scale(1)', filter: CLARO },
        { opacity: 0, transform: 'translateY(28px) scale(.95)', filter: 'blur(3px) brightness(.45)' },
      ],
      { duration: c.ms(c.mov.base * 0.72), easing: curva(c.mov.sai), fill: 'forwards' },
    )
  },
}

/* ---------- AVISO: A BOLHA ---------- */

export const aviso: TransicaoAviso = {
  entra(el, c) {
    return el.animate(
      [
        { opacity: 0, transform: 'translateY(18px) scale(.92)', filter: 'blur(2px)' },
        { opacity: 1, transform: 'translateY(0px) scale(1)', filter: 'blur(0px)' },
      ],
      { duration: c.ms(c.mov.base), easing: curva(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(el, c) {
    return el.animate(
      [
        { opacity: 1, transform: 'translateY(0px) scale(1)', filter: 'blur(0px)' },
        { opacity: 0, transform: 'translateY(-14px) scale(1.04)', filter: 'blur(2px)' },
      ],
      { duration: c.ms(c.mov.base * 0.6), easing: curva(c.mov.sai), fill: 'forwards' },
    )
  },
}

/* ---------- TRAVESSIA ---------- */

export const travessia: Travessia = {
  ms: 1100,
  sai: () => [
    { opacity: 1, transform: 'none', filter: CLARO },
    { opacity: 0, transform: 'translateY(3%) scale(.94)', filter: 'blur(8px) brightness(.3)' },
  ],
  entra: () => [
    { opacity: 0, transform: 'translateY(-2%) scale(1.04) skewX(.8deg)', filter: 'blur(6px) brightness(.4)' },
    { opacity: 1, filter: 'blur(1px) brightness(.9)', offset: 0.6 },
    { opacity: 1, transform: 'none', filter: CLARO },
  ],
}
