import { cena, deQuem, doValor, peca, pecas } from '@/immersion/kit/stage'
import type { Rajada } from '@/immersion/types'
import { aqueceEscultura, esculpe } from '@/immersion/kit/sculpt'
import { ABOBORA as ABOBORA_3D, LUA } from './sculpture'

aqueceEscultura(ABOBORA_3D, LUA)

const FAGULHA: Rajada = {
  n: 40,
  forma: 'brasa',
  cores: ['gold2', 'gold', 'blood2'],
  velocidade: [130, 420],
  vida: [0.8, 1.6],
  tamanho: [2, 5],
  gravidade: -60,
  arrasto: 1.4,
  espalha: 2.6,
  brilho: true,
}

/* ---------- A ABOBORA SE ACENDE ---------- */

const GOMOS = [
  ['M100 62C66 46 20 66 20 118C20 164 62 186 100 180Z', 'ha-g3'],
  ['M100 62C134 46 180 66 180 118C180 164 138 186 100 180Z', 'ha-g3'],
  ['M100 60C76 48 44 66 44 118C44 164 72 188 100 183Z', 'ha-g2'],
  ['M100 60C124 48 156 66 156 118C156 164 128 188 100 183Z', 'ha-g2'],
  ['M100 58C84 54 70 74 70 120C70 162 84 188 100 186C116 188 130 162 130 120C130 74 116 54 100 58Z', 'ha-g1'],
] as const
const ROSTO =
  'M50 108L72 82L86 112Q68 118 50 108ZM150 108L128 82L114 112Q132 118 150 108ZM100 112L91 130H109Z' +
  'M42 132Q56 142 66 140L70 150L82 144Q100 148 118 144L130 150L134 140Q144 142 158 132Q152 164 126 172L122 161L108 165L105 176H94L91 165L78 161L74 172Q48 164 42 132Z'

const ABOBORA =
  '<svg viewBox="0 0 200 200" fill="none"><defs>' +
  '<radialGradient id="ha-r" cx=".4" cy=".28" r=".85"><stop offset="0" stop-color="var(--ha-claro)"/><stop offset=".5" stop-color="var(--ha-meio)"/><stop offset="1" stop-color="var(--ha-fundo)"/></radialGradient>' +
  '<radialGradient id="ha-f" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="var(--ha-chama)"/><stop offset=".6" stop-color="var(--gold2)"/><stop offset="1" stop-color="var(--gold)"/></radialGradient></defs>' +
  '<path class="ha-cabo" d="M92 62C92 46 86 34 74 26L88 20C100 28 108 42 110 62Z"/>' +
  GOMOS.map(([d, c]) => `<path class="${c}" fill="url(#ha-r)" d="${d}"/>`).join('') +
  `<path class="ha-corte" d="${ROSTO}"/><path class="ha-luz" fill="url(#ha-f)" d="${ROSTO}"/></svg>`

export const critico = (rotulo: string) =>
  cena({
    nome: 'abobora',
    rotulo,
    sub: doValor,
    figura(f) {
      if (esculpe(f, ABOBORA_3D)) return
      peca(f, 'ha-clarao')
      peca(f, 'ha-abobora', ABOBORA)
    },
    entrada: 'porta',
    auge: { em: 0.4, som: 'max', cor: 'gold', rajada: FAGULHA, revela: 'emerge' },
  })

/* ---------- OS MORCEGOS SAEM DA LUA ---------- */

export const nivel = (rotulo: string) =>
  cena({
    nome: 'revoada',
    rotulo,
    sub: deQuem,
    figura(f) {
      if (!esculpe(f, LUA)) peca(f, 'ha-lua')
      pecas(peca(f, 'ha-bando'), 14, (i) => {
        const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.3
        const d = 7 + (i % 4) * 2.2
        return {
          '--x': (Math.cos(a) * d * 1.5).toFixed(2) + 'rem',
          '--y': (Math.sin(a) * d * 0.8 - 2).toFixed(2) + 'rem',
          '--k': (0.7 + (i % 5) * 0.22).toFixed(2),
        }
      })
    },
    auge: { em: 0.42, som: 'nivel', cor: 'gold2', rajada: FAGULHA, revela: 'emerge' },
  })
