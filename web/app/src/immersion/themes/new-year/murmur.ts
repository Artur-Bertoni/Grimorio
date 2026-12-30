import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'sopro',
  tom: 174,
  naipes: [0, 4, 7, 11, 12],
  espalha: 14,
  largura: 1,
  registro: 1.02,
  vogais: 'aoea',
  silaba: 0.19,
  vibrato: 5.5,
  sopro: 0.42,
  folga: 0.12,
  consoante: 0.45,
  sala: { dur: 2, mistura: 0.45, escura: 0.2 },
  aspereza: 0.12,
  volume: 0.7,
  contornos: {
    critico: { graus: [0, 5, 7, 12] },
    nivel: { graus: [0, 2, 4, 7, 9, 12] },
  },
}

export default voz
