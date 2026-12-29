import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 294,
  naipes: [0, 0, -12],
  espalha: 7,
  largura: 0.8,
  registro: 1.18,
  vogais: 'auoE',
  silaba: 0.25,
  vibrato: 18,
  sopro: 0.28,
  folga: 0.35,
  consoante: 0.05,
  sala: { dur: 3.4, mistura: 0.66, escura: 0.4 },
  banda: [300, 4800],
  volume: 0.78,
  contornos: {
    critico: { graus: [0, 5, 7, 14], cor: 0 },
  },
}

export default voz
