import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'bipe',
  tom: 165,
  naipes: [0],
  espalha: 0,
  largura: 0,
  registro: 1.05,
  vogais: 'aeiou',
  silaba: 0.15,
  vibrato: 0,
  sopro: 0,
  folga: 0.1,
  consoante: 0.15,
  degrau: true,
  sala: { dur: 0.6, mistura: 0.2, escura: 0.3 },
  banda: [320, 3400],
  aspereza: 0.3,
  volume: 0.55,
}

export default voz
