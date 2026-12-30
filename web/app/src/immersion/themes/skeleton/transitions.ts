import { FOLHA, gestos, vindo } from '@/immersion/kit/gestures'
import type { Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.3, 1.2, 0.5, 1],
  sai: [0.6, -0.1, 0.9, 0.4],
  enfase: [0.4, 1.7, 0.5, 1],
  micro: 0.15,
  base: 0.36,
  painel: 0.5,
  cinema: 3,
  mola: { stiffness: 280, damping: 13, mass: 1 },
}

/* ---------- TUDO CAI, BATE E SE ENCAIXA ---------- */

export const TRANSICOES = gestos(
  {
    tela: (c) => [
      { opacity: 0, transform: vindo(c, 26) },
      { offset: 0.45, opacity: 1, transform: 'translate(-3px, 2px)' },
      { offset: 0.62, transform: 'translate(2px, -1px)' },
      { offset: 0.8, transform: 'translate(-1px, 0)' },
      { opacity: 1, transform: 'none' },
    ],
    telaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(14px)' },
    ],
    janela: [
      { opacity: 0, transform: 'translateY(-3rem) rotate(-3deg)' },
      { offset: 0.42, opacity: 1, transform: 'translateY(.25rem) rotate(1.2deg)' },
      { offset: 0.62, transform: 'translateY(-.35rem) rotate(-.6deg)' },
      { offset: 0.82, transform: 'translateY(.06rem) rotate(.2deg)' },
      { transform: 'none' },
    ],
    janelaSai: [
      { opacity: 1, transform: 'none' },
      { offset: 0.3, transform: 'translateY(-.25rem) rotate(-.6deg)' },
      { opacity: 0, transform: 'translateY(3rem) rotate(4deg)' },
    ],
    livro: FOLHA,
    aviso: [
      { opacity: 0, transform: 'translateX(2rem) rotate(4deg)' },
      { offset: 0.4, opacity: 1, transform: 'translateX(-.35rem) rotate(-1.4deg)' },
      { offset: 0.6, transform: 'translateX(.2rem) rotate(.8deg)' },
      { offset: 0.8, transform: 'translateX(-.08rem) rotate(-.3deg)' },
      { transform: 'none' },
    ],
    travessia: {
      sai: () => [{ opacity: 1 }, { opacity: 0, filter: 'brightness(.3)' }],
      entra: () => [
        { clipPath: 'ellipse(0% 0% at 50% 55%)', filter: 'brightness(.4) sepia(.6)' },
        { offset: 0.45, clipPath: 'ellipse(24% 32% at 50% 52%)', filter: 'brightness(1.25) sepia(.35)' },
        { clipPath: 'ellipse(110% 120% at 50% 50%)', filter: 'none' },
      ],
      ms: 1100,
    },
  },
  MOVIMENTO,
)
