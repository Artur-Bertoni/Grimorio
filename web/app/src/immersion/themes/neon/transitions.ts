import type { Direcao } from '../../../app/routes'
import { corDoToken } from '../../colors'
import type { ContextoJanela, ContextoTransicao, Curva, Manifesto } from '../../types'

/* ---------- AJUDAS ---------- */

const SECO = 'steps(1, end)'

const bez = (c: Curva) => `cubic-bezier(${c.join(',')})`

function semFlashes(): boolean {
  return document.documentElement.classList.contains('imx-sem-flashes')
}

function desvio(dir: Direcao): number {
  return dir.tipo === 'lado' ? dir.sinal * 14 : 0
}

function escala(dir: Direcao): string {
  if (dir.tipo === 'dentro') return ' scale(1.015)'
  if (dir.tipo === 'fora') return ' scale(.985)'
  return ''
}

function separacao(c: ContextoTransicao): string {
  if (c.intensidade !== 'epico') return 'none'
  return `drop-shadow(-3px 0 0 ${corDoToken('blood2', 0.5)}) drop-shadow(3px 0 0 ${corDoToken('gold2', 0.5)})`
}

function faixas(el: HTMLElement, metades: number[]): string[] {
  const r = el.getBoundingClientRect()
  const vh = innerHeight
  const centro = Math.min(r.height, Math.max(0, vh * 0.45 - r.top))
  return metades.map((m, i) => {
    const a = vh * m * (i % 2 ? 1.25 : 0.8)
    const b = vh * m * (i % 2 ? 0.8 : 1.25)
    return `inset(${Math.max(0, centro - a).toFixed(1)}px 0 ${Math.max(0, r.height - centro - b).toFixed(1)}px 0)`
  })
}

/* ---------- TELA ---------- */

function entraTela(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const dx = desvio(c.dir)
  if (semFlashes()) {
    return el.animate(
      [{ opacity: 0, transform: `translateX(${dx}px)` }, { opacity: 1, transform: 'none' }],
      { duration: c.ms(c.mov.base), delay: c.atraso, easing: bez(c.mov.entra), fill: 'backwards' },
    )
  }
  const [f0, f1, f2, f3] = faixas(el, [0.02, 0.12, 0.3, 0.55])
  const rgb = separacao(c)
  const esc = escala(c.dir)
  return el.animate(
    [
      { offset: 0, opacity: 0, clipPath: f0, transform: `translateX(${dx}px)${esc}`, filter: rgb, easing: SECO },
      { offset: 0.16, opacity: 1, clipPath: f1, transform: `translateX(${-dx * 0.6 - 6}px) skewX(-3deg)`, filter: rgb, easing: SECO },
      { offset: 0.36, opacity: 1, clipPath: f2, transform: `translateX(${dx * 0.35 + 4}px)`, filter: rgb, easing: SECO },
      { offset: 0.56, opacity: 1, clipPath: f3, transform: 'translateX(-2px)', filter: 'none', easing: SECO },
      { offset: 0.76, opacity: 1, clipPath: 'inset(0 0 0 0)', transform: 'translateX(1px)', filter: 'none', easing: SECO },
      { offset: 1, opacity: 1, clipPath: 'inset(0 0 0 0)', transform: 'none', filter: 'none' },
    ],
    { duration: Math.min(c.ms(c.mov.painel), 600), delay: c.atraso, easing: 'linear', fill: 'backwards' },
  )
}

function saiTela(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const dur = Math.round(Math.min(c.ms(c.mov.painel), 600) * 0.6)
  if (semFlashes()) {
    return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: bez(c.mov.sai), fill: 'forwards' })
  }
  const dx = desvio(c.dir)
  const [f0, f1, f2] = faixas(el, [0.003, 0.08, 0.3])
  return el.animate(
    [
      { offset: 0, opacity: 1, clipPath: 'inset(0 0 0 0)', transform: 'none', easing: SECO },
      { offset: 0.3, opacity: 1, clipPath: f2, transform: `translateX(${-dx * 0.5 + 3}px)`, easing: SECO },
      { offset: 0.6, opacity: 0.8, clipPath: f1, transform: `translateX(${dx * 0.3 - 2}px)`, easing: SECO },
      { offset: 1, opacity: 0, clipPath: f0, transform: 'none' },
    ],
    { duration: dur, easing: 'linear', fill: 'forwards' },
  )
}

function cortina(veu: HTMLElement, c: ContextoTransicao): Animation[] {
  if (semFlashes() || c.dir.tipo === 'nenhuma') return []
  const s = c.dir.tipo === 'lado' ? c.dir.sinal : 1
  return [
    veu.animate(
      [
        { opacity: 0.9, transform: `translate(${-14 * s}px, 2%)`, easing: SECO },
        { offset: 0.25, opacity: 0.7, transform: `translate(${10 * s}px, -5%)`, easing: SECO },
        { offset: 0.5, opacity: 0.45, transform: `translate(${-6 * s}px, 7%)`, easing: SECO },
        { offset: 0.75, opacity: 0.2, transform: `translate(${3 * s}px, -2%)`, easing: SECO },
        { opacity: 0, transform: 'none' },
      ],
      { duration: Math.min(c.ms(c.mov.painel), 360), delay: c.atraso, easing: 'linear' },
    ),
  ]
}

/* ---------- JANELA ---------- */

function pontoDeOrigem(caixa: HTMLElement, o: DOMRect | null): string {
  const f = caixa.getBoundingClientRect()
  if (!o || o.width <= 0) return '50% 50%'
  const x = Math.min(f.width, Math.max(0, o.left + o.width / 2 - f.left))
  const y = Math.min(f.height, Math.max(0, o.top + o.height / 2 - f.top))
  return `${x.toFixed(1)}px ${y.toFixed(1)}px`
}

function entraJanela(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      { duration: c.ms(c.mov.painel), easing: 'steps(8, end)', fill: 'backwards' },
    )
  }
  const transformOrigin = pontoDeOrigem(caixa, c.origem)
  const luz = semFlashes() ? 'none' : 'brightness(1.5)'
  return caixa.animate(
    [
      { transformOrigin, transform: 'scale(.4, .015)', opacity: 0, filter: luz },
      { offset: 0.4, transformOrigin, transform: 'scale(1, .015)', opacity: 1, filter: luz },
      { transformOrigin, transform: 'none', opacity: 1, filter: 'none' },
    ],
    { duration: c.ms(c.mov.base), easing: bez(c.mov.entra), fill: 'backwards' },
  )
}

function saiJanela(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [{ clipPath: 'inset(0 0 0 0)', opacity: 1 }, { clipPath: 'inset(100% 0 0 0)', opacity: 0.6 }],
      { duration: Math.round(c.ms(c.mov.painel) * 0.6), easing: 'steps(6, end)', fill: 'forwards' },
    )
  }
  return caixa.animate(
    [
      { transformOrigin: '50% 50%', transform: 'none', opacity: 1 },
      { offset: 0.55, transformOrigin: '50% 50%', transform: 'scale(1, .015)', opacity: 1 },
      { transformOrigin: '50% 50%', transform: 'scale(0, .015)', opacity: 0 },
    ],
    { duration: Math.round(c.ms(c.mov.base) * 0.75), easing: bez(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- AVISO ---------- */

function entraAviso(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { clipPath: 'inset(0 100% 0 0)', transform: 'translateX(8px)', opacity: 0.5, easing: 'steps(2, end)' },
      { offset: 0.5, clipPath: 'inset(0 35% 0 0)', transform: 'translateX(-3px)', opacity: 1, easing: 'steps(2, end)' },
      { clipPath: 'inset(0 0 0 0)', transform: 'none', opacity: 1 },
    ],
    { duration: c.ms(c.mov.base), easing: 'linear', fill: 'backwards' },
  )
}

function saiAviso(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { transform: 'none', opacity: 1 },
      { offset: 0.5, transform: 'scaleY(.08)', opacity: 1 },
      { transform: 'scale(.2, .08)', opacity: 0 },
    ],
    { duration: Math.round(c.ms(c.mov.base) * 0.7), easing: bez(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- MANIFESTO ---------- */

export const transicoes: Manifesto['transicoes'] = {
  tela: { entra: entraTela, sai: saiTela, cortina },
  janela: { entra: entraJanela, sai: saiJanela },
  aviso: { entra: entraAviso, sai: saiAviso },
  travessia: {
    sai: () => [
      { opacity: 1, clipPath: 'inset(0 0 0 0)', filter: 'none' },
      { offset: 0.45, opacity: 1, clipPath: 'inset(49% 0 49% 0)', filter: 'saturate(1.6)' },
      { opacity: 0, clipPath: 'inset(50% 50% 50% 50%)', filter: 'saturate(1.6)' },
    ],
    entra: () => [
      { clipPath: 'inset(50% 50% 50% 50%)', filter: semFlashes() ? 'none' : 'brightness(1.4)' },
      { offset: 0.4, clipPath: 'inset(49.5% 0 49.5% 0)', filter: semFlashes() ? 'none' : 'brightness(1.4)' },
      { clipPath: 'inset(0 0 0 0)', filter: 'none' },
    ],
    ms: 900,
  },
}
