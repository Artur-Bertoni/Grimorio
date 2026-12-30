import { gestos, vindo } from '@/immersion/kit/gestures'
import type { Movimento } from '@/immersion/types'

export const MOVIMENTO: Movimento = {
  entra: [0.1, 0.9, 0.2, 1],
  sai: [0.8, 0, 1, 0.4],
  enfase: [0.2, 1.3, 0.4, 1],
  micro: 0.1,
  base: 0.26,
  painel: 0.38,
  cinema: 2.7,
  mola: { stiffness: 420, damping: 34, mass: 0.8 },
}

/* ---------- O TUBO LIGA, A LINHA ABRE ---------- */

export const TRANSICOES = gestos(
  {
    tela: (c) => [
      { opacity: 0, transform: vindo(c, 14), clipPath: 'inset(0 0 100% 0)' },
      { offset: 0.3, opacity: 0.8, transform: 'translateX(-4px)' },
      { offset: 0.38, transform: 'translateX(3px)' },
      { offset: 0.46, opacity: 1, transform: 'none' },
      { opacity: 1, transform: 'none', clipPath: 'inset(0 0 -20% 0)' },
    ],
    telaSai: [
      { opacity: 1, transform: 'none' },
      { offset: 0.4, opacity: 0.7, transform: 'translateX(5px)' },
      { opacity: 0, transform: 'translateX(-3px)' },
    ],
    janela: [
      { opacity: 0, transform: 'scaleX(.02) scaleY(.006)', filter: 'brightness(4)' },
      { offset: 0.38, opacity: 1, transform: 'scaleX(1) scaleY(.012)', filter: 'brightness(3)' },
      { offset: 0.8, transform: 'scaleX(1) scaleY(1.015)', filter: 'brightness(1.2)' },
      { transform: 'none', filter: 'none' },
    ],
    janelaSai: [
      { opacity: 1, transform: 'none', filter: 'none' },
      { offset: 0.6, opacity: 1, transform: 'scaleX(1) scaleY(.012)', filter: 'brightness(3)' },
      { opacity: 0, transform: 'scaleX(.02) scaleY(.006)', filter: 'brightness(4)' },
    ],
    aviso: [
      { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
      { offset: 0.2, opacity: 1 },
      { opacity: 1, clipPath: 'inset(-20% -5% -20% -5%)' },
    ],
    travessia: {
      sai: () => [
        { opacity: 1, transform: 'none', filter: 'none' },
        { offset: 0.7, opacity: 1, transform: 'scaleY(.01)', filter: 'brightness(2.4)' },
        { opacity: 0, transform: 'scaleX(0) scaleY(.004)', filter: 'brightness(3)' },
      ],
      entra: () => [
        { clipPath: 'inset(50% 0 50% 0)', filter: 'brightness(2.2)' },
        { offset: 0.6, filter: 'brightness(1.2)' },
        { clipPath: 'inset(0 0 0 0)', filter: 'none' },
      ],
      ms: 850,
    },
  },
  MOVIMENTO,
)
