import type { ContextoJanela, ContextoTransicao, Curva, Manifesto, Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.22, 0.8, 0.24, 1],
  sai: [0.5, 0, 0.75, 0],
  enfase: [0.3, 1.25, 0.5, 1],
  micro: 0.16,
  base: 0.34,
  painel: 0.5,
  cinema: 2.6,
  mola: { stiffness: 240, damping: 26, mass: 1 },
}

const bezier = (c: Curva) => `cubic-bezier(${c.join(',')})`

/* ---------- TELA: O LUSTRO QUE PASSA ---------- */

function telaEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const d = c.dir
  let ini = 'translate(0px, 10px)'
  let corte = 'inset(0 0 0 0)'
  if (d.tipo === 'lado') {
    ini = `translate(${d.sinal * 20}px, 0px)`
    corte = d.sinal > 0 ? 'inset(0 0 0 12%)' : 'inset(0 12% 0 0)'
  } else if (d.tipo === 'dentro') {
    ini = 'scale(.975)'
    corte = 'inset(4% 4% 4% 4%)'
  } else if (d.tipo === 'fora') {
    ini = 'scale(1.02)'
  }
  return el.animate(
    [
      { opacity: 0, transform: ini, clipPath: corte, filter: 'brightness(1.08) saturate(1.2)' },
      { offset: 0.6, opacity: 1, filter: 'brightness(1.03)' },
      { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)', filter: 'none' },
    ],
    { duration: c.ms(c.mov.painel), delay: c.atraso, easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

function telaSai(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const d = c.dir
  const para = d.tipo === 'lado' ? `translateX(${-d.sinal * 14}px)` : 'translateY(-8px)'
  return el.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: para },
    ],
    { duration: c.ms(c.mov.painel * 0.55), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- JANELA: A TAMPA DO BAU ---------- */

function janelaEntra(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [
        { opacity: 0, clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-10px)' },
        { offset: 0.65, opacity: 1, clipPath: 'inset(0 0 4% 0)', transform: 'translateY(1px)' },
        { clipPath: 'inset(0 0 0% 0)', transform: 'none' },
      ],
      { duration: c.ms(c.mov.painel), easing: bezier(c.mov.entra), fill: 'backwards' },
    )
  }
  return caixa.animate(
    [
      { opacity: 0, transformOrigin: '50% 0', transform: 'perspective(60rem) rotateX(-34deg) translateY(-12px)' },
      { offset: 0.6, opacity: 1, transformOrigin: '50% 0', transform: 'perspective(60rem) rotateX(4deg)' },
      { offset: 0.82, transformOrigin: '50% 0', transform: 'perspective(60rem) rotateX(-1deg)' },
      { transformOrigin: '50% 0', transform: 'none' },
    ],
    { duration: c.ms(c.mov.painel), easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

function janelaSai(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  return caixa.animate(
    [
      { opacity: 1, transformOrigin: '50% 0', transform: 'none' },
      { opacity: 0, transformOrigin: '50% 0', transform: 'perspective(60rem) rotateX(-18deg) translateY(-6px)' },
    ],
    { duration: c.ms(c.mov.base * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- AVISO: A MOEDA QUE VIRA ---------- */

function avisoEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { opacity: 0, transform: 'perspective(40rem) rotateY(80deg)' },
      { offset: 0.55, opacity: 1, transform: 'perspective(40rem) rotateY(-10deg)' },
      { offset: 0.8, transform: 'perspective(40rem) rotateY(4deg)' },
      { transform: 'none' },
    ],
    { duration: c.ms(Math.min(0.55, c.mov.painel)), easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

/* ---------- TRAVESSIA: O SALAO SE ILUMINA ---------- */

export const TRANSICOES: Manifesto['transicoes'] = {
  tela: { entra: telaEntra, sai: telaSai },
  janela: { entra: janelaEntra, sai: janelaSai },
  aviso: { entra: avisoEntra },
  travessia: {
    sai: () => [
      { opacity: 1, filter: 'none' },
      { opacity: 0, filter: 'brightness(1.3) sepia(.5)' },
    ],
    entra: () => [
      { clipPath: 'circle(0% at 50% 40%)', filter: 'brightness(1.2) sepia(.3)' },
      { offset: 0.7, filter: 'brightness(1.05) sepia(.08)' },
      { clipPath: 'circle(150% at 50% 40%)', filter: 'none' },
    ],
    ms: 950,
  },
}
