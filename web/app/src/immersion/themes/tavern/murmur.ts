import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 123,
  naipes: [0, 4, -3, 7, -5],
  espalha: 25,
  largura: 0.8,
  registro: 1,
  vogais: 'aEeoOu',
  silaba: 0.17,
  vibrato: 0,
  sopro: 0.18,
  folga: 0.9,
  consoante: 0.45,
  sala: { dur: 0.7, mistura: 0.22, escura: 0.6 },
  banda: [120, 4800],
  volume: 0.9,
  contornos: {
    critico: { graus: [0, 2, 5, 9, 12], tempos: [0.6, 0.6, 0.7, 0.9, 2.6] },
  },
}

export default voz
