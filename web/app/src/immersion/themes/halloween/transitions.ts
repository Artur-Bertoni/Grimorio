import { FOLHA, gestos, vindo } from '@/immersion/kit/gestures'
import type { Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.18, 0.9, 0.3, 1],
  sai: [0.6, 0, 0.9, 0.3],
  enfase: [0.3, 1.5, 0.5, 1],
  micro: 0.17,
  base: 0.4,
  painel: 0.52,
  cinema: 3.2,
  mola: { stiffness: 230, damping: 15, mass: 1 },
}

/* ---------- TUDO VOA, BALANCA E SOME NA BRUMA ---------- */

export const TRANSICOES = gestos(
  {
    tela: (c) => [
      { opacity: 0, transform: `${vindo(c, 24)} skewX(-1.4deg)`, filter: 'blur(4px)' },
      { offset: 0.6, opacity: 1, filter: 'blur(0)' },
      { opacity: 1, transform: 'none', filter: 'none' },
    ],
    telaSai: [
      { opacity: 1, filter: 'none' },
      { opacity: 0, filter: 'blur(5px)', transform: 'translateY(-8px)' },
    ],
    janela: [
      { opacity: 0, transform: 'translateY(-2.6rem) rotate(2.4deg) scaleX(.94)' },
      { offset: 0.5, opacity: 1, transform: 'translateY(.35rem) rotate(-1deg)' },
      { offset: 0.76, transform: 'translateY(-.12rem) rotate(.45deg)' },
      { transform: 'none' },
    ],
    janelaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(-1.8rem) scaleX(.95)', filter: 'blur(4px)' },
    ],
    livro: FOLHA,
    aviso: [
      { opacity: 0, transform: 'translateY(-2.4rem)' },
      { offset: 0.45, opacity: 1, transform: 'translateY(.4rem)' },
      { offset: 0.7, transform: 'translateY(-.16rem)' },
      { transform: 'none' },
    ],
    travessia: {
      sai: () => [{ opacity: 1 }, { opacity: 0, filter: 'brightness(.2) hue-rotate(-30deg)' }],
      entra: () => [
        { clipPath: 'circle(0% at 74% 34%)', filter: 'sepia(1) saturate(2.4) brightness(1.5)' },
        { offset: 0.5, clipPath: 'circle(28% at 70% 38%)', filter: 'sepia(.7) saturate(1.7) brightness(1.15)' },
        { clipPath: 'circle(140% at 50% 50%)', filter: 'none' },
      ],
      ms: 1150,
    },
  },
  MOVIMENTO,
)
