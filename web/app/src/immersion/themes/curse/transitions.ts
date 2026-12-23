import type { ContextoJanela, ContextoTransicao, Curva, Manifesto, Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.16, 1, 0.3, 1],
  sai: [0.7, 0, 0.84, 0],
  enfase: [0.5, -0.4, 0.3, 1.4],
  micro: 0.2,
  base: 0.4,
  painel: 0.55,
  cinema: 3.2,
  mola: { stiffness: 160, damping: 14, mass: 1.2 },
}

const bezier = (c: Curva) => `cubic-bezier(${c.join(',')})`

/* ---------- TELA: SE MATERIALIZA ---------- */

function desloca(c: ContextoTransicao): string {
  const d = c.dir
  if (d.tipo === 'lado') return `translate(${d.sinal * 18}px, 0px) skewX(${-d.sinal * 2}deg)`
  if (d.tipo === 'dentro') return 'scale(.96)'
  if (d.tipo === 'fora') return 'scale(1.03)'
  return 'translateY(8px)'
}

function telaEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { opacity: 0, transform: desloca(c), filter: 'blur(6px) saturate(1.4)' },
      { offset: 0.35, opacity: 0.55, filter: 'blur(2px) saturate(1.2)' },
      { offset: 0.5, opacity: 0.4 },
      { offset: 0.7, opacity: 1, transform: 'none', filter: 'blur(0px)' },
      { opacity: 1, transform: 'none', filter: 'none' },
    ],
    { duration: c.ms(c.mov.painel), delay: c.atraso, easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

function telaSai(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: 'translateY(-6px) scale(.99)', filter: 'blur(5px)' },
    ],
    { duration: c.ms(c.mov.painel * 0.55), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- JANELA: CONJURADA ---------- */

function janelaEntra(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [
        { opacity: 0, transformOrigin: '0 50%', transform: 'perspective(70rem) rotateY(-28deg)', filter: 'blur(2px)' },
        { offset: 0.6, opacity: 1, transformOrigin: '0 50%', transform: 'perspective(70rem) rotateY(3deg)' },
        { transformOrigin: '0 50%', transform: 'none', filter: 'none' },
      ],
      { duration: c.ms(c.mov.painel), easing: bezier(c.mov.entra), fill: 'backwards' },
    )
  }
  return caixa.animate(
    [
      { opacity: 0, transform: 'scale(.72) rotate(-5deg)', filter: 'blur(6px) brightness(1.5)' },
      { offset: 0.55, opacity: 1, transform: 'scale(1.02) rotate(.6deg)', filter: 'blur(0px) brightness(1.1)' },
      { offset: 0.8, transform: 'scale(.995) rotate(-.2deg)' },
      { transform: 'none', filter: 'none' },
    ],
    { duration: c.ms(c.mov.painel), easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

function janelaSai(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  return caixa.animate(
    [
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: 'scale(.9) rotate(3deg)', filter: 'blur(4px)' },
    ],
    { duration: c.ms(c.mov.base * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- AVISO: A RUNA ACENDE ---------- */

function avisoEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { opacity: 0, transform: 'scale(.85)', filter: 'blur(4px) brightness(1.8)' },
      { offset: 0.45, opacity: 1, transform: 'scale(1.02)', filter: 'blur(0px) brightness(1.3)' },
      { transform: 'none', filter: 'none' },
    ],
    { duration: c.ms(Math.min(0.55, c.mov.painel)), easing: bezier(c.mov.entra), fill: 'backwards' },
  )
}

/* ---------- TRAVESSIA: A MALDICAO SE ESPALHA ---------- */

export const TRANSICOES: Manifesto['transicoes'] = {
  tela: { entra: telaEntra, sai: telaSai },
  janela: { entra: janelaEntra, sai: janelaSai },
  aviso: { entra: avisoEntra },
  travessia: {
    sai: () => [
      { opacity: 1, filter: 'none' },
      { opacity: 0, filter: 'blur(4px) hue-rotate(60deg) brightness(.7)' },
    ],
    entra: () => [
      { clipPath: 'circle(0% at 50% 100%)', filter: 'hue-rotate(-40deg) saturate(1.6)' },
      { offset: 0.65, filter: 'hue-rotate(-10deg) saturate(1.15)' },
      { clipPath: 'circle(150% at 50% 100%)', filter: 'none' },
    ],
    ms: 1100,
  },
}
