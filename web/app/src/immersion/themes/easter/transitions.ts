import { FOLHA, gestos, vindo } from '@/immersion/kit/gestures'
import type { Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.2, 1.1, 0.4, 1],
  sai: [0.5, 0, 0.75, 0.2],
  enfase: [0.34, 1.6, 0.5, 1],
  micro: 0.16,
  base: 0.38,
  painel: 0.5,
  cinema: 3.1,
  mola: { stiffness: 260, damping: 14, mass: 0.9 },
}

/* ---------- TUDO BROTA E SALTITA ---------- */

export const TRANSICOES = gestos(
  {
    tela: (c) => [
      { opacity: 0, transform: `${vindo(c, 22)} translateY(6px)` },
      { offset: 0.4, opacity: 1, transform: 'translateY(-7px)' },
      { offset: 0.72, transform: 'translateY(2px)' },
      { opacity: 1, transform: 'none' },
    ],
    telaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(6px)' },
    ],
    janela: [
      { opacity: 0, transform: 'translateY(2rem) scale(.86, .74)' },
      { offset: 0.5, opacity: 1, transform: 'translateY(-.5rem) scale(.985, 1.03)' },
      { offset: 0.76, transform: 'translateY(.1rem) scale(1.008, .99)' },
      { transform: 'none' },
    ],
    janelaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(1.2rem) scale(.95, .9)' },
    ],
    livro: FOLHA,
    aviso: [
      { opacity: 0, transform: 'translateX(2.4rem)' },
      { offset: 0.35, opacity: 1, transform: 'translate(1rem, -.6rem) rotate(-2deg)' },
      { offset: 0.6, transform: 'translate(.4rem, 0)' },
      { offset: 0.8, transform: 'translate(.1rem, -.25rem) rotate(1deg)' },
      { transform: 'none' },
    ],
    travessia: {
      sai: () => [{ opacity: 1 }, { opacity: 0, filter: 'brightness(1.4) saturate(1.3)' }],
      entra: () => [
        { clipPath: 'ellipse(0% 0% at 50% 60%)', filter: 'brightness(1.6)' },
        { offset: 0.45, clipPath: 'ellipse(22% 34% at 50% 52%)', filter: 'brightness(1.25)' },
        { clipPath: 'ellipse(115% 125% at 50% 50%)', filter: 'none' },
      ],
      ms: 1050,
    },
  },
  MOVIMENTO,
)
