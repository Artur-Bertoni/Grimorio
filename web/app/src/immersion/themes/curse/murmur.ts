import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 110,
  naipes: [0, 6, 0, 12],
  espalha: 14,
  largura: 0.6,
  registro: 0.92,
  vogais: 'aoOu',
  silaba: 0.2,
  vibrato: 5,
  sopro: 0.4,
  folga: 0.25,
  consoante: 0.3,
  sala: { dur: 2, mistura: 0.45, escura: 0.65 },
  aspereza: 0.1,
  volume: 0.68,
  contornos: {
    critico: { graus: [0, 6, 7, 12] },
    combate: { graus: [0, 1, 0, 6, 1, 6, 0] },
  },
}

export default voz
