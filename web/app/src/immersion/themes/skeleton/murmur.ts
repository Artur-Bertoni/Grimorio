import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'sopro',
  tom: 87,
  naipes: [0, 1, 12],
  espalha: 18,
  largura: 0.7,
  registro: 0.86,
  vogais: 'OouE',
  silaba: 0.2,
  vibrato: 4,
  sopro: 0.55,
  folga: 0.3,
  consoante: 0.7,
  sala: { dur: 2, mistura: 0.5, escura: 0.5 },
  aspereza: 0.35,
  volume: 0.72,
  contornos: {
    critico: { graus: [0, 3, 7, 12] },
    combate: { graus: [0, 0, 1, 0, 0, 1, -2], tempos: [0.4, 0.4, 0.7, 0.4, 0.4, 0.7, 1.6] },
  },
}

export default voz
