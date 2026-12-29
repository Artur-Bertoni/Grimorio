import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 247,
  naipes: [0, 0, 7, 12],
  espalha: 12,
  largura: 0.7,
  registro: 1.15,
  vogais: 'aeiu',
  silaba: 0.22,
  vibrato: 14,
  sopro: 0.3,
  folga: 0.2,
  consoante: 0.08,
  sala: { dur: 2.6, mistura: 0.55, escura: 0.35 },
  banda: [180, 5200],
  volume: 0.68,
}

export default voz
