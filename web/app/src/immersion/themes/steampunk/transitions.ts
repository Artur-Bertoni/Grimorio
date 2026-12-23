import type { ContextoJanela, ContextoTransicao, Curva, Manifesto, Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.3, 1.3, 0.5, 1],
  sai: [0.6, 0, 1, 1],
  enfase: [0.4, 1.8, 0.5, 1],
  micro: 0.14,
  base: 0.3,
  painel: 0.44,
  cinema: 2.6,
  mola: { stiffness: 320, damping: 18, mass: 1 },
}

const bezier = (c: Curva) => `cubic-bezier(${c.join(',')})`

/* ---------- TELA: AS COMPORTAS ---------- */

function telaEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const d = c.dir
  if (d.tipo === 'lado') {
    return el.animate(
      [
        { opacity: 0, transform: `translateX(${d.sinal * 32}px)` },
        { offset: 0.7, opacity: 1, transform: `translateX(${-d.sinal * 3}px)` },
        { offset: 0.86, transform: `translateX(${d.sinal * 1}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: c.ms(c.mov.painel), delay: c.atraso, easing: bezier(c.mov.sai), fill: 'backwards' },
    )
  }
  return el.animate(
    [
      { opacity: 0, clipPath: 'inset(0 50% 0 50%)' },
      { offset: 0.65, opacity: 1, clipPath: 'inset(0 0% 0 0%)', transform: 'translateY(0px)' },
      { offset: 0.82, transform: 'translateY(2px)' },
      { clipPath: 'inset(0 0% 0 0%)', transform: 'none' },
    ],
    { duration: c.ms(c.mov.painel), delay: c.atraso, easing: bezier(c.mov.sai), fill: 'backwards' },
  )
}

function telaSai(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const d = c.dir
  const para = d.tipo === 'lado' ? `translateX(${-d.sinal * 20}px)` : 'translateY(10px)'
  return el.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: para },
    ],
    { duration: c.ms(c.mov.painel * 0.5), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- JANELA: A ESCOTILHA ---------- */

function janelaEntra(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [
        { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
        { offset: 0.7, opacity: 1, clipPath: 'inset(0 0% 0 0)' },
        { offset: 0.85, transform: 'translateX(-2px)' },
        { clipPath: 'inset(0 0% 0 0)', transform: 'none' },
      ],
      { duration: c.ms(c.mov.painel), easing: bezier(c.mov.sai), fill: 'backwards' },
    )
  }
  return caixa.animate(
    [
      { opacity: 0, transformOrigin: '50% 0', transform: 'scaleY(.04)' },
      { offset: 0.55, opacity: 1, transformOrigin: '50% 0', transform: 'scaleY(1.04)' },
      { offset: 0.75, transformOrigin: '50% 0', transform: 'scaleY(.985)' },
      { transformOrigin: '50% 0', transform: 'none' },
    ],
    { duration: c.ms(c.mov.painel), easing: bezier(c.mov.sai), fill: 'backwards' },
  )
}

function janelaSai(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  return caixa.animate(
    [
      { opacity: 1, transformOrigin: '50% 0', transform: 'none' },
      { opacity: 0, transformOrigin: '50% 0', transform: 'scaleY(.1)' },
    ],
    { duration: c.ms(c.mov.base * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- AVISO: O TUBO PNEUMATICO ---------- */

function avisoEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { opacity: 0, transform: 'translateY(-110%)' },
      { offset: 0.5, opacity: 1, transform: 'translateY(6%)' },
      { offset: 0.72, transform: 'translateY(-2%)' },
      { offset: 0.88, transform: 'translateY(1%)' },
      { transform: 'none' },
    ],
    { duration: c.ms(Math.min(0.5, c.mov.painel + 0.06)), easing: 'linear', fill: 'backwards' },
  )
}

/* ---------- TRAVESSIA: O DIAFRAGMA ---------- */

export const TRANSICOES: Manifesto['transicoes'] = {
  tela: { entra: telaEntra, sai: telaSai },
  janela: { entra: janelaEntra, sai: janelaSai },
  aviso: { entra: avisoEntra },
  travessia: {
    sai: () => [
      { opacity: 1, filter: 'none' },
      { opacity: 0, filter: 'sepia(.7) brightness(.6)' },
    ],
    entra: () => [
      { clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%)', filter: 'sepia(.4)' },
      {
        offset: 0.6,
        clipPath: 'polygon(50% -20%, 110% 20%, 110% 80%, 50% 120%, -10% 80%, -10% 20%)',
        filter: 'sepia(.15)',
      },
      { clipPath: 'polygon(50% -60%, 160% 0%, 160% 100%, 50% 160%, -60% 100%, -60% 0%)', filter: 'none' },
    ],
    ms: 900,
  },
}
