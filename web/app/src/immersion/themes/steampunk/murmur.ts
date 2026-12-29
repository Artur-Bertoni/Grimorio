import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 165,
  naipes: [0, 0],
  espalha: 7,
  largura: 0.2,
  registro: 1,
  vogais: 'aoEe',
  silaba: 0.21,
  vibrato: 14,
  vibratoHz: 0.9,
  sopro: 0.14,
  folga: 0.2,
  consoante: 0.2,
  sala: { dur: 1, mistura: 0.25, escura: 0.5 },
  banda: [450, 3200],
  aspereza: 0.25,
  volume: 0.46,
}

export default voz
