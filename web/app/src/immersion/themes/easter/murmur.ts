import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'sopro',
  tom: 220,
  naipes: [0, 4, 7],
  espalha: 7,
  largura: 0.8,
  registro: 1.12,
  vogais: 'aaoE',
  silaba: 0.17,
  vibrato: 5.5,
  sopro: 0.4,
  folga: 0.18,
  consoante: 0.35,
  sala: { dur: 1.5, mistura: 0.35, escura: 0.2 },
  aspereza: 0.02,
  volume: 0.66,
  contornos: {
    critico: { graus: [0, 4, 7, 9, 12] },
    nivel: { graus: [0, 2, 4, 7, 9, 12] },
  },
}

export default voz
