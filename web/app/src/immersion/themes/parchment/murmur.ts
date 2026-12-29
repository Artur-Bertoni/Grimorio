import type { VozMurmurio } from '@/immersion/murmur-plan'

const voz: VozMurmurio = {
  fonte: 'voz',
  tom: 131,
  naipes: [0, 0],
  espalha: 5,
  largura: 0.25,
  registro: 0.95,
  vogais: 'aoOe',
  silaba: 0.24,
  vibrato: 6,
  sopro: 0.12,
  folga: 0.08,
  consoante: 0.12,
  sala: { dur: 2.2, mistura: 0.42, escura: 0.45 },
  volume: 1.1,
  contornos: {
    combate: { graus: [0, 0, 1, 0, 3, 1, 0] },
  },
}

export default voz
