import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 175,
  naipes: [0, 0, 12],
  espalha: 22,
  largura: 0.9,
  registro: 1.08,
  vogais: 'aEiou',
  silaba: 0.16,
  vibrato: 0,
  sopro: 0.05,
  folga: 0.15,
  consoante: 0.2,
  degrau: true,
  anel: { freq: 52, mistura: 0.35 },
  sala: { dur: 1.2, mistura: 0.35, escura: 0.25 },
  banda: [160, 5600],
  volume: 0.94,
}

export default voz
