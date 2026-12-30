import { FOLHA, gestos, vindo } from '@/immersion/kit/gestures'
import type { Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.22, 1.08, 0.36, 1],
  sai: [0.6, 0, 0.8, 0.3],
  enfase: [0.34, 1.5, 0.6, 1],
  micro: 0.18,
  base: 0.4,
  painel: 0.56,
  cinema: 3,
  mola: { stiffness: 150, damping: 15, mass: 1.3 },
}

/* ---------- TUDO BALANCA COM A MARE ---------- */

export const TRANSICOES = gestos(
  {
    tela: (c) => [
      { opacity: 0, transform: vindo(c, 30) + ' rotate(-.5deg)' },
      { offset: 0.5, opacity: 1, transform: 'rotate(.3deg)' },
      { offset: 0.78, transform: 'rotate(-.12deg)' },
      { opacity: 1, transform: 'none' },
    ],
    telaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(10px) rotate(.4deg)' },
    ],
    janela: [
      { opacity: 0, transform: 'translateY(2.5rem) rotate(-2.4deg) scale(.95)' },
      { offset: 0.5, opacity: 1, transform: 'translateY(-.35rem) rotate(1deg)' },
      { offset: 0.76, transform: 'translateY(.12rem) rotate(-.4deg)' },
      { transform: 'none' },
    ],
    janelaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(2rem) rotate(1.6deg)' },
    ],
    livro: FOLHA,
    aviso: [
      { opacity: 0, transformOrigin: '50% 0', transform: 'translateY(-1.25rem) rotate(-3deg)' },
      { offset: 0.5, opacity: 1, transformOrigin: '50% 0', transform: 'rotate(1.6deg)' },
      { offset: 0.78, transformOrigin: '50% 0', transform: 'rotate(-.7deg)' },
      { transformOrigin: '50% 0', transform: 'none' },
    ],
    travessia: {
      sai: () => [{ opacity: 1 }, { opacity: 0, filter: 'brightness(.6)' }],
      entra: () => [
        { clipPath: 'polygon(0 100%, 100% 100%, 100% 100%, 0 100%)' },
        { offset: 0.35, clipPath: 'polygon(0 58%, 100% 74%, 100% 100%, 0 100%)' },
        { offset: 0.7, clipPath: 'polygon(0 26%, 100% 10%, 100% 100%, 0 100%)' },
        { clipPath: 'polygon(0 -5%, 100% -5%, 100% 100%, 0 100%)' },
      ],
      ms: 1200,
    },
  },
  MOVIMENTO,
)
