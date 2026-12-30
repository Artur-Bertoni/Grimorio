import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'sopro',
  tom: 146,
  naipes: [0, 1, 6, 13],
  espalha: 26,
  largura: 0.95,
  registro: 1,
  vogais: 'uOou',
  silaba: 0.26,
  vibrato: 6.5,
  sopro: 0.6,
  folga: 0.15,
  consoante: 0.35,
  sala: { dur: 2.6, mistura: 0.55, escura: 0.45 },
  aspereza: 0.2,
  volume: 0.7,
  contornos: {
    critico: { graus: [0, 3, 6, 11] },
    combate: { graus: [0, 6, 5, 0, -1], tempos: [0.6, 1, 0.7, 0.7, 1.6] },
  },
}

export default voz
