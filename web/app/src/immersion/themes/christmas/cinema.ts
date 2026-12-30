import { cena, deQuem, doValor, peca, pecas } from '@/immersion/kit/stage'
import type { Rajada } from '@/immersion/types'
import { aqueceEscultura, esculpe } from '@/immersion/kit/sculpt'
import { PINHEIRO, PRESENTE } from './sculpture'

aqueceEscultura(PINHEIRO, PRESENTE)

const CENTELHA: Rajada = {
  n: 46,
  forma: 'estrela',
  cores: ['gold2', 'fg', 'blood2'],
  velocidade: [120, 420],
  vida: [0.9, 1.8],
  tamanho: [2, 5],
  gravidade: 110,
  arrasto: 1.3,
  espalha: 3.14,
  brilho: true,
}

/* ---------- A ARVORE SE ACENDE ---------- */

const ANDARES = [
  'M100 34L128 74Q118 72 112 76Q106 70 100 75Q94 70 88 76Q82 72 72 74Z',
  'M100 58L142 114Q130 110 122 116Q111 108 100 115Q89 108 78 116Q70 110 58 114Z',
  'M100 92L158 160Q142 154 132 161Q116 152 100 160Q84 152 68 161Q58 154 42 160Z',
]
const NEVE = [
  'M100 34L111 50Q104 55 100 51Q95 56 89 50Z',
  'M121 86Q131 97 142 114Q130 110 124 115Q128 103 121 86ZM79 86Q69 97 58 114Q70 110 76 115Q72 103 79 86Z',
  'M131 128Q145 142 158 160Q142 154 134 160Q139 146 131 128ZM69 128Q55 142 42 160Q58 154 66 160Q61 146 69 128Z',
]
const ESTRELA =
  'M100 8L105.300 21.700 120 22.500 108.600 31.800 112.300 46 100 38 87.700 46 91.400 31.800 80 22.500 94.700 21.700Z'
const LUZES: readonly (readonly [number, number])[] = [
  [92, 62],
  [108, 68],
  [84, 90],
  [101, 96],
  [117, 100],
  [70, 122],
  [88, 130],
  [106, 134],
  [124, 128],
  [136, 142],
  [62, 148],
  [82, 150],
  [112, 152],
]

const ARVORE =
  '<svg viewBox="0 0 200 200" fill="none"><defs><linearGradient id="nt-g" x1="0" x2="1"><stop offset="0" stop-color="var(--nt-v1)"/><stop offset=".55" stop-color="var(--nt-v2)"/><stop offset="1" stop-color="var(--nt-v1)"/></linearGradient></defs>' +
  '<path class="nt-tronco" d="M92 158H108V178H92Z"/>' +
  [...ANDARES]
    .reverse()
    .map(
      (d, i) =>
        `<g class="nt-andar" style="--i:${i}"><path d="${d}" fill="url(#nt-g)"/><path class="nt-neve" d="${NEVE[2 - i]}"/></g>`,
    )
    .join('') +
  `<g class="nt-luzes">${LUZES.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3" style="--i:${i}" class="nt-c${i % 3}"/>`).join('')}</g>` +
  `<path class="nt-estrela" d="${ESTRELA}"/></svg>`

export const critico = (rotulo: string) =>
  cena({
    nome: 'arvore',
    rotulo,
    sub: doValor,
    figura(f) {
      if (esculpe(f, PINHEIRO)) return
      peca(f, 'nt-halo')
      peca(f, 'nt-arvore', ARVORE)
    },
    auge: { em: 0.5, som: 'max', cor: 'gold2', rajada: CENTELHA, onde: 'topo', revela: 'nevoa' },
  })

/* ---------- O PRESENTE SE ABRE ---------- */

const CAIXA =
  '<svg viewBox="0 0 200 200" fill="none">' +
  '<path class="nt-cx" d="M40 104H160V176Q160 182 154 182H46Q40 182 40 176Z"/><path class="nt-cxs" d="M40 104H160V114H40Z"/><path class="nt-fita" d="M90 104H110V182H90Z"/>' +
  '<g class="nt-tampa"><path class="nt-cx2" d="M32 82H168V106H32Z"/><path class="nt-fita" d="M88 82H112V106H88Z"/><path class="nt-laco" d="M100 82C82 82 58 74 62 58C66 44 92 58 100 82ZM100 82C118 82 142 74 138 58C134 44 108 58 100 82Z"/><path class="nt-laco2" d="M100 82C92 72 80 62 70 62M100 82C108 72 120 62 130 62"/><circle class="nt-no" cx="100" cy="80" r="7"/></g></svg>'

export const nivel = (rotulo: string) =>
  cena({
    nome: 'presente',
    rotulo,
    sub: deQuem,
    figura(f) {
      if (esculpe(f, PRESENTE)) return
      peca(f, 'nt-raio')
      pecas(peca(f, 'nt-soltas'), 10, (i) => ({ '--x': ((i - 4.5) * 1.1).toFixed(2) + 'rem' }))
      peca(f, 'nt-caixa', CAIXA)
    },
    auge: { em: 0.4, som: 'nivel', cor: 'gold2', rajada: CENTELHA, revela: 'nevoa' },
  })
