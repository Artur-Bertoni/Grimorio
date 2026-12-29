import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 196,
  naipes: [0, 4, 7, 12, 0],
  espalha: 9,
  largura: 0.7,
  registro: 1.1,
  vogais: 'aEeo',
  silaba: 0.21,
  vibrato: 13,
  sopro: 0.12,
  folga: 0.12,
  consoante: 0.06,
  sala: { dur: 2.4, mistura: 0.48, escura: 0.3 },
  volume: 1,
  contornos: {
    falha: { graus: [3, 2, 0, -1, -4] },
  },
}

export default voz
