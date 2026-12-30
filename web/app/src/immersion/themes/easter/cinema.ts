import { cena, deQuem, doValor, peca, pecas } from '@/immersion/kit/stage'
import type { Rajada } from '@/immersion/types'
import { aqueceEscultura, esculpe } from '@/immersion/kit/sculpt'
import { OVO as OVO_3D } from './sculpture'

aqueceEscultura(OVO_3D)

const PETALAS: Rajada = {
  n: 40,
  forma: 'folha',
  cores: ['blood2', 'gold2', 'ok'],
  velocidade: [120, 380],
  vida: [1, 2],
  tamanho: [3, 7],
  gravidade: 130,
  arrasto: 1.6,
  espalha: 3,
}

/* ---------- O OVO SE ABRE EM LUZ ---------- */

const OVO = 'M100 14C64 14 40 68 40 112C40 156 66 184 100 184S160 156 160 112C160 68 136 14 100 14Z'
const RACHA = 'M34 104L52 92L64 110L78 90L92 112L106 90L120 111L134 91L148 108L166 96'
const zigue = (y: number, a: number) => {
  let d = `M36 ${y}`
  for (let i = 0; i < 9; i++) d += `L${36 + (i + 0.5) * 14.2} ${y - a}L${36 + (i + 1) * 14.2} ${y}`
  return d
}
const BOLAS = [52, 68, 84, 100, 116, 132, 148]
const PINTURA =
  '<path class="pa-faixa" d="M34 120H166V142H34Z"/>' +
  `<path class="pa-zigue" d="${zigue(76, 9)}"/><path class="pa-zigue pa-fino" d="${zigue(86, 9)}"/>` +
  BOLAS.map((x) => `<circle class="pa-bola" cx="${x}" cy="131" r="5"/>`).join('') +
  `<path class="pa-zigue" d="${zigue(166, 8)}"/>` +
  BOLAS.map((x) => `<circle class="pa-bola2" cx="${x}" cy="50" r="3.500"/>`).join('')

const meio = (id: string, corte: string) =>
  `<g clip-path="url(#pa-${id})"><g clip-path="url(#pa-ovo)"><path d="${OVO}" fill="url(#pa-c)"/>${PINTURA}<path d="${OVO}" fill="url(#pa-s)"/></g><path class="pa-beira" d="${corte}"/></g>`

const FIGURA =
  '<svg viewBox="0 0 200 200" fill="none"><defs>' +
  '<radialGradient id="pa-c" cx=".38" cy=".28" r=".9"><stop offset="0" stop-color="var(--pa-claro)"/><stop offset=".7" stop-color="var(--pa-casca)"/><stop offset="1" stop-color="var(--pa-sombra)"/></radialGradient>' +
  '<radialGradient id="pa-s" cx=".34" cy=".24" r=".95"><stop offset="0" stop-color="var(--pa-claro)" stop-opacity=".5"/><stop offset=".3" stop-color="var(--pa-claro)" stop-opacity="0"/><stop offset=".62" stop-color="var(--pa-sombra)" stop-opacity="0"/><stop offset="1" stop-color="var(--pa-sombra)" stop-opacity=".75"/></radialGradient>' +
  `<clipPath id="pa-ovo"><path d="${OVO}"/></clipPath><clipPath id="pa-cima"><path d="${RACHA}V-20H34Z"/></clipPath><clipPath id="pa-baixo"><path d="${RACHA}V210H34Z"/></clipPath></defs>` +
  `<ellipse class="pa-nucleo" cx="100" cy="100" rx="46" ry="26"/><g class="pa-de-baixo">${meio('baixo', RACHA)}</g><g class="pa-de-cima">${meio('cima', RACHA)}</g><path class="pa-racha" pathLength="1" d="${RACHA}"/></svg>`

export const critico = (rotulo: string) =>
  cena({
    nome: 'ovo',
    rotulo,
    sub: doValor,
    figura(f) {
      if (esculpe(f, OVO_3D)) return
      peca(f, 'pa-halo')
      peca(f, 'pa-figura', FIGURA)
    },
    auge: { em: 0.44, som: 'max', cor: 'gold2', rajada: PETALAS, revela: 'tinta' },
  })

/* ---------- A FLOR DESABROCHA ---------- */

export const nivel = (rotulo: string) =>
  cena({
    nome: 'flor',
    rotulo,
    sub: deQuem,
    figura(f) {
      peca(f, 'pa-caule')
      pecas(peca(f, 'pa-flor'), 21, (i) => {
        const anel = i < 8 ? 0 : i < 15 ? 1 : 2 // NOSONAR
        const n = [8, 7, 6][anel] ?? 6
        const k = i - ([0, 8, 15][anel] ?? 0)
        return {
          '--a': ((k / n) * 360 + anel * 24).toFixed(1) + 'deg',
          '--k': String(1 - anel * 0.25),
          '--l': String(anel),
        }
      })
      peca(f, 'pa-miolo')
    },
    auge: { em: 0.46, som: 'nivel', cor: 'gold2', rajada: PETALAS, revela: 'tinta' },
  })
