import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, ReacaoEvento, Rotulos, TokenCor } from '@/immersion/types'
import { doValor } from './stage'

/* ---------- O QUE CADA TEMA DIZ ---------- */

export type Rajadas = { critico: Rajada; falha: Rajada; vida: Rajada; golpe: Rajada }
export type Luzes = { critico: TokenCor; falha: TokenCor; combate: TokenCor }

export type Mundo = Omit<Manifesto, 'eventos' | 'rotulos'> & {
  rotulos: Rotulos
  rajadas: Rajadas
  luzes: Luzes
  cenas: { critico: ReacaoEvento['cinema']; nivel: ReacaoEvento['cinema'] }
  muda?: Manifesto['eventos']
}

/* ---------- O MANIFESTO ---------- */

export function mundo(m: Mundo): Manifesto {
  const { rajadas: r, luzes, cenas, muda, ...resto } = m
  const { rotulos } = m
  const eventos: Manifesto['eventos'] = {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: luzes.critico, forca: 0.45 },
      rajada: r.critico,
      banner: (d) => ({ titulo: rotulos.critico, sub: doValor(d), ms: 1500 }),
      get cinema() {
        return cenas.critico
      },
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: luzes.falha, forca: 0.4 },
      tremor: 5,
      rajada: r.falha,
      banner: (d) => ({ titulo: rotulos.falha, sub: doValor(d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      rajada: { ...r.vida, n: 20 },
      onde: 'base',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: luzes.combate, forca: 0.3 },
      tremor: 5,
      abafa: 2400,
      rajada: r.critico,
      onde: 'bordas',
      banner: () => ({ titulo: rotulos.combate, ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: r.vida,
      banner: () => ({ titulo: rotulos.vitoria, ms: 1700 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: luzes.falha, forca: 0.3 },
      tremor: (d) => 3 + Math.round(4 * Math.min(1, d.fracao ?? 0.3)),
      rajada: r.golpe,
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: r.vida },
    buff: { som: 'cura', rajada: { ...r.vida, n: 14 } },
    debuff: { som: 'dano', rajada: { ...r.falha, n: 12 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: { ...r.critico, n: 56, gravidade: -60 },
      banner: (d) => ({ titulo: rotulos.nivel, sub: d.quem ?? '', ms: 2600 }),
      get cinema() {
        return cenas.nivel
      },
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem ?? rotulos.queda, sub: d.texto ?? rotulos.queda, solene: true, ms: 3600 }),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      rajada: { ...r.vida, n: 10, velocidade: [20, 60] },
      banner: () => ({ titulo: rotulos.descanso, ms: 2600 }),
    },
    ...muda,
  }
  return { ...MANIFESTO_PADRAO, ...resto, eventos }
}

/* ---------- DICAS QUE VALEM EM TODO MUNDO ---------- */

export const DICAS = (): string[] => [
  t('A tecla / ou Ctrl+K busca em tudo e também faz: rola dados, abre telas, mostra aos jogadores.'),
  t('Ctrl+Z desfaz o que você acabou de remover.'),
  t('Cada bloco tem o próprio lápis: edita ali mesmo e grava sozinho.'),
  t('O ? ao lado do título abre o tour daquela aba.'),
]
