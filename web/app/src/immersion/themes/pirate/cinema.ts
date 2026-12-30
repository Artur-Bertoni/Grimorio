import { cena, deQuem, doValor, peca } from '@/immersion/kit/stage'
import type { Rajada } from '@/immersion/types'
import { aqueceEscultura, esculpe } from '@/immersion/kit/sculpt'
import { LEME } from './sculpture'

aqueceEscultura(LEME)

/* ---------- FIGURAS ---------- */

function rosaDosVentos(): string {
  let marcas = ''
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2
    const r = i % 4 ? 88 : 83
    marcas += `M${(100 + Math.cos(a) * 93).toFixed(1)} ${(100 + Math.sin(a) * 93).toFixed(1)}L${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`
  }
  const ponta = (g: number, r: number, w: number) =>
    `<g transform="rotate(${g} 100 100)"><path class="pr-clara" d="M100 ${100 - r}L${100 - w} ${100 - w}L100 100Z"/><path class="pr-escura" d="M100 ${100 - r}L${100 + w} ${100 - w}L100 100Z"/></g>`
  return (
    '<svg viewBox="0 0 200 200" fill="none"><circle class="pr-aro" cx="100" cy="100" r="97" pathLength="1"/><circle class="pr-aro" cx="100" cy="100" r="80" pathLength="1"/>' +
    `<path class="pr-marca" d="${marcas}"/><g class="pr-rosa">` +
    [45, 135, 225, 315].map((g) => ponta(g, 50, 9)).join('') +
    [0, 90, 180, 270].map((g) => ponta(g, 74, 12)).join('') +
    '</g><g class="pr-agulha"><path class="pr-norte" d="M100 34L106 100H94Z"/><path class="pr-sul" d="M100 166L106 100H94Z"/><circle class="pr-pino" cx="100" cy="100" r="6"/></g></svg>'
  )
}

function leme(): string {
  let raios = ''
  for (let i = 0; i < 8; i++)
    raios += `<g transform="rotate(${i * 45} 100 100)"><path class="pr-madeira" d="M96 78 97 26H103L104 78Z"/><path class="pr-punho" d="M96 26Q94 12 100 4Q106 12 104 26Z"/><circle class="pr-pino" cx="100" cy="38" r="2.4"/></g>`
  return `<svg viewBox="0 0 200 200" fill="none"><g class="pr-leme"><circle class="pr-roda" cx="100" cy="100" r="58"/><circle class="pr-fio" cx="100" cy="100" r="65"/><circle class="pr-fio" cx="100" cy="100" r="51"/>${raios}<circle class="pr-cubo" cx="100" cy="100" r="22"/><circle class="pr-fio" cx="100" cy="100" r="14"/><circle class="pr-pino" cx="100" cy="100" r="5"/></g></svg>`
}

const TESOURO: Rajada = {
  n: 46,
  forma: 'moeda',
  cores: ['gold', 'gold2'],
  velocidade: [160, 460],
  vida: [0.8, 1.6],
  tamanho: [3, 6],
  gravidade: 460,
  arrasto: 1.1,
  espalha: 2.2,
  brilho: true,
}

/* ---------- CENAS ---------- */

export const critico = (rotulo: string) =>
  cena({
    nome: 'rosa',
    rotulo,
    sub: doValor,
    figura: (f) => peca(f, 'pr-caixa', rosaDosVentos()),
    entrada: 'abre',
    auge: { em: 0.46, som: 'max', cor: 'gold2', rajada: TESOURO, revela: 'tinta' },
  })

export const nivel = (rotulo: string) =>
  cena({
    nome: 'leme',
    rotulo,
    sub: deQuem,
    figura(f) {
      if (!esculpe(f, LEME)) peca(f, 'pr-caixa', leme())
    },
    entrada: 'porta',
    auge: { em: 0.46, som: 'nivel', cor: 'gold2', rajada: { ...TESOURO, n: 34 }, onde: 'base', revela: 'tinta' },
  })
