import { FOLHA, gestos, vindo } from '@/immersion/kit/gestures'
import type { Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.22, 1, 0.36, 1],
  sai: [0.5, 0, 0.75, 0.2],
  enfase: [0.34, 1.35, 0.5, 1],
  micro: 0.18,
  base: 0.42,
  painel: 0.55,
  cinema: 3.2,
  mola: { stiffness: 190, damping: 18, mass: 1 },
}

/* ---------- TUDO POUSA COMO NEVE ---------- */

export const TRANSICOES = gestos(
  {
    tela: (c) => [
      { opacity: 0, transform: `${vindo(c, 20)} translateY(-10px)` },
      { offset: 0.6, opacity: 1 },
      { opacity: 1, transform: 'none' },
    ],
    telaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(8px)' },
    ],
    janela: [
      { opacity: 0, transform: 'translateY(-2rem) rotate(-1.6deg)' },
      { offset: 0.55, opacity: 1, transform: 'translateY(.2rem) rotate(.5deg)' },
      { transform: 'none' },
    ],
    janelaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(1.4rem) rotate(.8deg)' },
    ],
    livro: FOLHA,
    aviso: [
      { opacity: 0, transform: 'translateY(-1.6rem) rotate(-3deg)' },
      { offset: 0.5, opacity: 1, transform: 'translateY(.2rem) rotate(1.6deg)' },
      { offset: 0.76, transform: 'rotate(-.7deg)' },
      { transform: 'none' },
    ],
    travessia: {
      sai: () => [{ opacity: 1 }, { opacity: 0, filter: 'brightness(1.5) blur(6px)' }],
      entra: () => [
        { opacity: 0, clipPath: 'circle(0% at 50% 40%)', filter: 'brightness(1.8) blur(8px)' },
        { offset: 0.5, opacity: 1, clipPath: 'circle(46% at 50% 45%)', filter: 'brightness(1.2) blur(1px)' },
        { opacity: 1, clipPath: 'circle(125% at 50% 50%)', filter: 'none' },
      ],
      ms: 1100,
    },
  },
  MOVIMENTO,
)
