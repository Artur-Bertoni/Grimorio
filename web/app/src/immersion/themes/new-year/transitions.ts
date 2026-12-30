import { FOLHA, gestos, vindo } from '@/immersion/kit/gestures'
import type { Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.16, 1, 0.3, 1],
  sai: [0.6, 0, 0.8, 0.3],
  enfase: [0.3, 1.5, 0.5, 1],
  micro: 0.15,
  base: 0.36,
  painel: 0.48,
  cinema: 3.3,
  mola: { stiffness: 280, damping: 19, mass: 0.9 },
}

/* ---------- TUDO SOBE E ABRE EM LUZ ---------- */

export const TRANSICOES = gestos(
  {
    tela: (c) => [
      { opacity: 0, transform: `${vindo(c, 22)} translateY(12px)`, filter: 'brightness(1.5)' },
      { offset: 0.5, opacity: 1, filter: 'brightness(1.12)' },
      { opacity: 1, transform: 'none', filter: 'none' },
    ],
    telaSai: [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(-10px)' },
    ],
    janela: [
      { opacity: 0, transform: 'translateY(2.4rem) scale(.92)', filter: 'brightness(1.6)' },
      { offset: 0.55, opacity: 1, transform: 'translateY(-.25rem) scale(1.01)', filter: 'brightness(1.1)' },
      { transform: 'none', filter: 'none' },
    ],
    janelaSai: [
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: 'scale(1.05)', filter: 'brightness(1.5)' },
    ],
    livro: FOLHA,
    aviso: [
      { opacity: 0, transform: 'translateY(1.6rem) scale(.9)', filter: 'brightness(1.8)' },
      { offset: 0.5, opacity: 1, transform: 'translateY(-.25rem) scale(1.02)', filter: 'brightness(1.15)' },
      { transform: 'none', filter: 'none' },
    ],
    travessia: {
      sai: () => [{ opacity: 1 }, { opacity: 0, filter: 'brightness(2)' }],
      entra: () => [
        { clipPath: 'circle(0% at 50% 100%)', filter: 'brightness(2.2)' },
        { offset: 0.24, clipPath: 'circle(3% at 50% 42%)', filter: 'brightness(2.2)' },
        { offset: 0.6, clipPath: 'circle(60% at 50% 44%)', filter: 'brightness(1.3)' },
        { clipPath: 'circle(130% at 50% 50%)', filter: 'none' },
      ],
      ms: 1100,
    },
  },
  MOVIMENTO,
)
