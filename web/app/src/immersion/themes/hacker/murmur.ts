import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'bipe',
  tom: 196,
  naipes: [0, 12, 7],
  espalha: 3,
  largura: 0.9,
  registro: 1.05,
  vogais: 'eiuE',
  silaba: 0.13,
  vibrato: 0,
  sopro: 0.05,
  folga: 0.05,
  consoante: 0.65,
  sala: { dur: 0.6, mistura: 0.18, escura: 0.2 },
  banda: [320, 3400],
  aspereza: 0.25,
  degrau: true,
  volume: 0.55,
  contornos: {
    critico: { graus: [0, 12, 0, 12, 7, 12, 19], tempos: [0.5, 0.5, 0.5, 0.5, 0.6, 0.6, 2] },
    falha: { graus: [7, 6, 5, 0, 0], tempos: [0.7, 0.7, 0.7, 0.6, 2.4] },
  },
}

export default voz
