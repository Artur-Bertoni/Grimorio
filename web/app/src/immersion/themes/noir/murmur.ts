import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 98,
  naipes: [0],
  espalha: 0,
  largura: 0,
  registro: 0.95,
  vogais: 'aoeOu',
  silaba: 0.2,
  vibrato: 4,
  sopro: 0.32,
  folga: 0.7,
  consoante: 0.35,
  sala: { dur: 1.1, mistura: 0.25, escura: 0.7 },
  banda: [300, 2800],
  aspereza: 0.2,
  volume: 0.52,
}

export default voz
