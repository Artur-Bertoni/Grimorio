import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 82,
  naipes: [0, 0, 7],
  espalha: 18,
  largura: 0.5,
  registro: 0.76,
  vogais: 'ouOm',
  silaba: 0.27,
  vibrato: 35,
  vibratoHz: 2.2,
  sopro: 0.2,
  folga: 0.15,
  consoante: 0.04,
  sala: { dur: 3.5, mistura: 0.62, escura: 0.8 },
  banda: [45, 1900],
  aspereza: 0.25,
  volume: 0.45,
  contornos: {
    critico: { graus: [0, 3, 7, 12], cor: 0 },
  },
}

export default voz
