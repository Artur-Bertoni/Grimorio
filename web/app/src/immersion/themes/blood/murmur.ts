import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'sopro',
  tom: 110,
  naipes: [0, 0],
  espalha: 0,
  largura: 0.6,
  registro: 1,
  vogais: 'aouiE',
  silaba: 0.19,
  vibrato: 0,
  sopro: 1,
  folga: 0.45,
  consoante: 0.6,
  sala: { dur: 0.9, mistura: 0.3, escura: 0.55 },
  banda: [250, 5600],
  volume: 0.55,
  contornos: {
    critico: { graus: [0, 3, 7, 10], tempos: [0.8, 0.8, 1, 2.4] },
  },
}

export default voz
