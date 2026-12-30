import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'sopro',
  tom: 196,
  naipes: [0, 4, 7, 12],
  espalha: 9,
  largura: 0.9,
  registro: 1.05,
  vogais: 'Oaoa',
  silaba: 0.24,
  vibrato: 5,
  sopro: 0.35,
  folga: 0.2,
  consoante: 0.3,
  sala: { dur: 2.2, mistura: 0.5, escura: 0.3 },
  aspereza: 0.05,
  volume: 0.68,
  contornos: {
    critico: { graus: [0, 4, 7, 12] },
    nivel: { graus: [0, 2, 4, 5, 7, 12] },
  },
}

export default voz
