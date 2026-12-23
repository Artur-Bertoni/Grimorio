import type { ContextoJanela, ContextoTransicao, Curva, Manifesto, Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.2, 0.9, 0.25, 1],
  sai: [0.6, 0, 0.9, 0.3],
  enfase: [0.3, 1.4, 0.5, 1],
  micro: 0.18,
  base: 0.36,
  painel: 0.5,
  cinema: 3,
  mola: { stiffness: 220, damping: 22, mass: 1.4 },
}

const bezier = (c: Curva) => `cubic-bezier(${c.join(',')})`

/* ---------- TELA: SURGE DO CALOR ---------- */

function desloca(c: ContextoTransicao): string {
  const d = c.dir
  if (d.tipo === 'lado') return `translate(${d.sinal * 24}px, 6px) scale(.99)`
  if (d.tipo === 'dentro') return 'translate(0px, 16px) scale(.97)'
  if (d.tipo === 'fora') return 'translate(0px, -12px) scale(1.02)'
  return 'translate(0px, 14px) scale(.99)'
}

function telaEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { opacity: 0, transform: desloca(c), filter: 'blur(3px) brightness(1.4)' },
      { offset: 0.6, opacity: 1, transform: 'translate(0px, -1px) scale(1)', filter: 'blur(0px) brightness(1.08)' },
      { transform: 'none', filter: 'none' },
    ],
    { duration: c.ms(c.mov.painel), delay: c.atraso, easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

function telaSai(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const d = c.dir
  const para = d.tipo === 'lado' ? `translateX(${-d.sinal * 16}px)` : 'translateY(-10px)'
  return el.animate(
    [
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: para, filter: 'brightness(1.35)' },
    ],
    { duration: c.ms(c.mov.painel * 0.55), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- JANELA: O PESO QUE POUSA ---------- */

function janelaEntra(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [
        { opacity: 0, clipPath: 'inset(0 50% 0 50%)', filter: 'brightness(1.5)' },
        { offset: 0.55, opacity: 1, clipPath: 'inset(0 6% 0 6%)', filter: 'brightness(1.12)' },
        { clipPath: 'inset(0 0% 0 0%)', filter: 'none' },
      ],
      { duration: c.ms(c.mov.painel), easing: bezier(c.mov.entra), fill: 'backwards' },
    )
  }
  let dx = 0
  let dy = 20
  const o = c.origem
  if (o && o.width > 0) {
    const f = caixa.getBoundingClientRect()
    dx = Math.max(-80, Math.min(80, (o.left + o.width / 2 - (f.left + f.width / 2)) * 0.2))
    dy = Math.max(-60, Math.min(60, (o.top + o.height / 2 - (f.top + f.height / 2)) * 0.2))
  }
  return caixa.animate(
    [
      {
        opacity: 0,
        transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(.9)`,
        filter: 'brightness(1.5)',
      },
      { offset: 0.62, opacity: 1, transform: 'translate(0px, 0px) scale(1.015)', filter: 'brightness(1.06)' },
      { offset: 0.82, transform: 'translate(0px, 1px) scale(.997)' },
      { transform: 'none', filter: 'none' },
    ],
    { duration: c.ms(c.mov.painel), easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

function janelaSai(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  return caixa.animate(
    [
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: 'translateY(8px) scale(.96)', filter: 'brightness(1.3)' },
    ],
    { duration: c.ms(c.mov.base * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- AVISO: LABAREDA ---------- */

function avisoEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { opacity: 0, transform: 'translateX(24px) scale(.97)', filter: 'brightness(1.8)' },
      { offset: 0.5, opacity: 1, transform: 'translateX(-2px)', filter: 'brightness(1.2)' },
      { transform: 'none', filter: 'none' },
    ],
    { duration: c.ms(Math.min(0.5, c.mov.painel)), easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

/* ---------- TRAVESSIA: O FOGO SOBE ---------- */

export const TRANSICOES: Manifesto['transicoes'] = {
  tela: { entra: telaEntra, sai: telaSai },
  janela: { entra: janelaEntra, sai: janelaSai },
  aviso: { entra: avisoEntra },
  travessia: {
    sai: () => [
      { opacity: 1, filter: 'none' },
      { opacity: 0, filter: 'brightness(1.6) sepia(.6) saturate(1.4)' },
    ],
    entra: () => [
      { clipPath: 'inset(100% 0 0 0)', filter: 'brightness(1.5) sepia(.4)' },
      { offset: 0.7, filter: 'brightness(1.1) sepia(.1)' },
      { clipPath: 'inset(0% 0 0 0)', filter: 'none' },
    ],
    ms: 1000,
  },
}
