import { cena, deQuem, doValor, peca, pecas } from '@/immersion/kit/stage'
import type { Rajada } from '@/immersion/types'

const FOGOS: Rajada = {
  n: 60,
  forma: 'faisca',
  cores: ['gold2', 'gold', 'blood2', 'fg'],
  velocidade: [200, 620],
  vida: [0.9, 1.9],
  tamanho: [2, 5],
  gravidade: 240,
  arrasto: 1.6,
  espalha: 3.14,
  brilho: true,
}

/* ---------- O RELOGIO DA MEIA-NOITE ---------- */

const ROMANOS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const polar = (a: number, r: number) => [100 + Math.sin(a) * r, 100 - Math.cos(a) * r] as const

const MARCAS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2
  const [x1, y1] = polar(a, i % 5 ? 82 : 79)
  const [x2, y2] = polar(a, 85)
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`
}).join('')

const NUMEROS = ROMANOS.map((n, i) => {
  const a = (i / 12) * Math.PI * 2
  const [x, y] = polar(a, 66)
  return `<text transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${i * 30})" dy="4.500">${n}</text>`
}).join('')

const RELOGIO =
  '<svg viewBox="0 0 200 200" fill="none"><defs><radialGradient id="an-r"><stop offset="0" stop-color="var(--bg3)"/><stop offset="1" stop-color="var(--bg)"/></radialGradient>' +
  '<linearGradient id="an-o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--gold2)"/><stop offset=".5" stop-color="var(--gold)"/><stop offset="1" stop-color="var(--gold2)"/></linearGradient></defs>' +
  `<circle cx="100" cy="100" r="92" fill="url(#an-r)" stroke="url(#an-o)" stroke-width="5"/><circle class="an-fio" cx="100" cy="100" r="86"/><circle class="an-fio" cx="100" cy="100" r="50"/><path class="an-fio" d="${MARCAS}"/><g class="an-num">${NUMEROS}</g>` +
  '<g class="an-hora"><path d="M100 108L95 96 100 52 105 96Z"/></g><g class="an-min"><path d="M100 112L96.500 96 100 24 103.500 96Z"/></g><circle cx="100" cy="100" r="5" fill="url(#an-o)"/></svg>'

export const critico = (rotulo: string) =>
  cena({
    nome: 'relogio',
    rotulo,
    sub: doValor,
    figura(f) {
      peca(f, 'an-halo')
      peca(f, 'an-relogio', RELOGIO)
    },
    entrada: 'tique',
    auge: { em: 0.46, som: 'max', cor: 'gold2', rajada: FOGOS, revela: 'emerge' },
  })

/* ---------- O FOGO QUE ABRE NO CEU ---------- */

export const nivel = (rotulo: string) =>
  cena({
    nome: 'estouro',
    rotulo,
    sub: deQuem,
    figura(f) {
      peca(f, 'an-rastro')
      const flor = peca(f, 'an-flor')
      pecas(flor, 40, (i) => ({
        '--a': (i < 24 ? i * 15 : i * 22.5 + 7) + 'deg',
        '--r': i < 24 ? '1' : '.56',
        '--c': i < 24 ? 'var(--gold2)' : 'var(--blood2)',
      }))
    },
    auge: { em: 0.36, som: 'nivel', cor: 'gold2', rajada: FOGOS, revela: 'emerge' },
  })
