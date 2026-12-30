import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 98,
  naipes: [0, 0, 7, 12],
  espalha: 16,
  largura: 0.8,
  registro: 0.9,
  vogais: 'oaOE',
  silaba: 0.21,
  vibrato: 16,
  sopro: 0.12,
  folga: 0.35,
  consoante: 0.45,
  sala: { dur: 1.2, mistura: 0.28, escura: 0.55 },
  aspereza: 0.18,
  volume: 0.7,
  contornos: {
    critico: { graus: [0, 0, 7, 12, 7], tempos: [0.6, 0.6, 0.8, 1, 2.2] },
    combate: { graus: [0, 0, 3, 0, 5, 3], tempos: [0.5, 0.5, 0.8, 0.5, 0.8, 1.6] },
  },
}

export default voz
