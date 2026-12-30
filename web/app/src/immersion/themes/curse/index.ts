import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, Rotulos } from '@/immersion/types'
import ambiente from './ambient'
import { circuloDoFeitico, runasQueSobem } from './cinema'
import cursor from './cursor'
import { DADO } from './drawings'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const ROTULOS: Rotulos = {
  get critico() {
    return t('O feitiço se cumpre')
  },
  get falha() {
    return t('A maldição se volta')
  },
  get combate() {
    return t('Os selos se rompem')
  },
  get vitoria() {
    return t('O selo se fecha')
  },
  get nivel() {
    return t('Um novo poder desperta')
  },
  get queda() {
    return t('Levado pela maldição')
  },
  get descanso() {
    return t('Círculo de proteção')
  },
  get mensagem() {
    return t('Um sussurro')
  },
  get carregando() {
    return t('Desenhando o círculo')
  },
  get despertando() {
    return t('A maldição desperta')
  },
  get salvou() {
    return t('Selado com uma runa')
  },
}

/* ---------- RAJADAS ---------- */

const ARCANO: Rajada = {
  n: 44,
  forma: 'runa',
  cores: ['blood2', 'gold', 'gold2'],
  velocidade: [160, 420],
  vida: [0.8, 1.5],
  tamanho: [3, 5],
  gravidade: -60,
  arrasto: 1.5,
  espalha: 2,
  brilho: true,
}
const REVES: Rajada = {
  n: 24,
  forma: 'fumaca',
  cores: ['blood', 'blood-dim', 'fg3'],
  velocidade: [60, 180],
  vida: [0.9, 1.6],
  tamanho: [6, 11],
  gravidade: -30,
  arrasto: 1.2,
  espalha: 2,
}
const ALMAS: Rajada = {
  n: 22,
  forma: 'bolha',
  cores: ['blood2', 'gold2'],
  velocidade: [40, 130],
  vida: [1, 1.8],
  tamanho: [2, 4],
  gravidade: -110,
  arrasto: 1.3,
  brilho: true,
}
const ESTILHACOS: Rajada = {
  n: 16,
  forma: 'cinza',
  cores: ['gold', 'fg3'],
  velocidade: [100, 260],
  vida: [0.6, 1.1],
  tamanho: [1.5, 3.5],
  gravidade: 380,
  arrasto: 1.3,
}

const comValor = (d: { valor?: number }) => (d.valor === undefined ? '' : String(d.valor))

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'maldicao',
  materia: 'feitico',
  revela: 'embaralha',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'blood2', forca: 0.45 },
      rajada: ARCANO,
      banner: (d) => ({ titulo: ROTULOS.critico, sub: comValor(d), ms: 1500 }),
      cinema: circuloDoFeitico(ROTULOS.critico),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.4 },
      tremor: 5,
      rajada: REVES,
      banner: (d) => ({ titulo: ROTULOS.falha, sub: comValor(d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      rajada: { ...ALMAS, n: 20 },
      onde: 'base',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood2', forca: 0.3 },
      tremor: 5,
      abafa: 2400,
      rajada: ARCANO,
      onde: 'bordas',
      banner: () => ({ titulo: ROTULOS.combate, ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: ALMAS,
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1700 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: (d) => 3 + Math.round(4 * Math.min(1, d.fracao ?? 0.3)),
      rajada: ESTILHACOS,
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: ALMAS },
    buff: { som: 'cura', rajada: { ...ARCANO, n: 16, gravidade: -140, velocidade: [60, 160] } },
    debuff: { som: 'dano', rajada: { ...REVES, n: 12 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: { ...ARCANO, n: 60, gravidade: -90 },
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
      cinema: runasQueSobem(ROTULOS.nivel),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem ?? ROTULOS.queda, sub: d.texto ?? ROTULOS.queda, solene: true, ms: 3600 }),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      rajada: { ...ALMAS, n: 10, cores: ['gold', 'gold2'], velocidade: [20, 60] },
      banner: () => ({ titulo: ROTULOS.descanso, ms: 2600 }),
    },
    mensagem: { som: 'mensagem' },
    revela: { som: 'revela' },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos: ROTULOS,
  get dicas() {
    return [
      t('Procurando um feitiço esquecido? Dentro da campanha, a tecla / ou Ctrl+K abre a busca.'),
      t('O encanto saiu errado? Ctrl+Z desfaz o que acabou de remover.'),
      t('Cada bloco tem o próprio lápis: edita ali mesmo e grava sozinho.'),
      t('Arraste pelas três barrinhas para mudar a ordem das coisas.'),
      t('O ? ao lado do título abre o tour daquela aba.'),
      t('Na Biblioteca, o olho de cada livro decide quem lê.'),
      t('Em Configurações › Imersão a magia fica mais forte ou mais contida.'),
      t('No painel da sessão, o olho do elenco mostra a pessoa à mesa na hora.'),
    ]
  },
  get vazio() {
    return [
      t('O círculo está vazio. Por enquanto.'),
      t('Nenhum nome escrito neste grimório.'),
      t('O selo ainda não foi quebrado.'),
      t('Só cinzas de vela nesta prateleira.'),
      t('Nenhuma alma respondeu ao chamado.'),
      t('O caldeirão espera o primeiro ingrediente.'),
    ]
  },
  get prologo() {
    return t('Pise dentro do círculo e diga as palavras: toda maldição começa com uma promessa.')
  },
  dado: DADO,
  quique: {
    n: 8,
    forma: 'runa',
    cores: ['gold2', 'fg2'],
    velocidade: [40, 110],
    vida: [0.6, 1],
    tamanho: [5, 8],
    gravidade: -60,
    espalha: 2.2,
    brilho: true,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg', alfa: 0.97, velocidade: 0.6, borda: 1.4 },
    poeira: {
      n: 10,
      forma: 'runa',
      cores: ['blood2', 'gold'],
      velocidade: [20, 70],
      vida: [0.4, 0.8],
      tamanho: [1.5, 3],
      gravidade: -40,
      arrasto: 3,
      brilho: true,
    },
    rastro: { cor: 'blood2', largura: 3, ms: 700 },
    ping: { cor: 'gold', aneis: 3, ms: 1600 },
    aura: { cor: 'blood2', pulso: 2.4 },
  },
}

export default manifesto
