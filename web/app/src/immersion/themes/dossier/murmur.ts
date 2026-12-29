import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'sopro',
  tom: 150,
  naipes: [0, 3],
  espalha: 0,
  largura: 0.7,
  registro: 1.05,
  vogais: 'aeiouE',
  silaba: 0.15,
  vibrato: 0,
  sopro: 1,
  folga: 0.85,
  consoante: 0.55,
  sala: { dur: 0.5, mistura: 0.15, escura: 0.4 },
  banda: [400, 5600],
  volume: 0.52,
}

export default voz
