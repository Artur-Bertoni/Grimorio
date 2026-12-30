import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 92,
  naipes: [0, -5, 0],
  espalha: 9,
  largura: 0.35,
  registro: 0.9,
  vogais: 'oOua',
  silaba: 0.3,
  vibrato: 6,
  sopro: 0.12,
  folga: 0.12,
  consoante: 0.3,
  sala: { dur: 1.6, mistura: 0.35, escura: 0.45 },
  banda: [90, 2200],
  aspereza: 0.45,
  volume: 0.5,
}

export default voz
