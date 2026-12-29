import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 147,
  naipes: [-12, -12, 0, 0, 7, 12],
  espalha: 10,
  largura: 0.65,
  registro: 0.88,
  vogais: 'oaOu',
  silaba: 0.24,
  vibrato: 16,
  sopro: 0.12,
  folga: 0.12,
  consoante: 0.06,
  sala: { dur: 3.2, mistura: 0.5, escura: 0.6 },
  aspereza: 0.15,
  volume: 0.62,
}

export default voz
