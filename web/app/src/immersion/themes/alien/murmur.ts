import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 165,
  naipes: [0, 7, -5, 12],
  espalha: 28,
  largura: 1.1,
  registro: 1.12,
  vogais: 'uOmie',
  silaba: 0.21,
  vibrato: 22,
  vibratoHz: 5.4,
  sopro: 0.3,
  folga: 0.7,
  consoante: 0.08,
  anel: { freq: 37, mistura: 0.22 },
  sala: { dur: 2.6, mistura: 0.55, escura: 0.45 },
  banda: [140, 4200],
  aspereza: 0.12,
  volume: 0.7,
  contornos: {
    critico: { graus: [0, 7, 10, 14], cor: 1 },
    falha: { graus: [0, -1, -6, -13], cor: -1 },
  },
}

export default voz
