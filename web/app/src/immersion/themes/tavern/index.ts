import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, Rotulos } from '@/immersion/types'
import ambiente from './ambient'
import { brinde, placaDeNivel } from './cinema'
import cursor from './cursor'
import { DADO } from './drawings'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const ROTULOS: Rotulos = {
  get critico() {
    return t('Rodada da casa')
  },
  get falha() {
    return t('Caneca no chão')
  },
  get combate() {
    return t('Às armas')
  },
  get vitoria() {
    return t('A poeira assentou')
  },
  get nivel() {
    return t('Nova marca na viga')
  },
  get queda() {
    return t('Uma cadeira vazia')
  },
  get descanso() {
    return t('Junto à lareira')
  },
  get mensagem() {
    return t('Recado no balcão')
  },
  get carregando() {
    return t('Enchendo as canecas')
  },
  get despertando() {
    return t('Abrindo as portas da taverna')
  },
  get salvou() {
    return t('Anotado na lousa')
  },
}

/* ---------- RAJADAS ---------- */

const MOEDAS: Rajada = {
  n: 40,
  forma: 'moeda',
  cores: ['gold2', 'gold', 'warn'],
  velocidade: [200, 480],
  vida: [0.9, 1.6],
  tamanho: [3, 5],
  gravidade: 620,
  arrasto: 1.1,
  espalha: 1.4,
}
const PINGOS: Rajada = {
  n: 24,
  forma: 'gota',
  cores: ['warn', 'blood2', 'fg2'],
  velocidade: [120, 320],
  vida: [0.6, 1.1],
  tamanho: [2, 4],
  gravidade: 900,
  arrasto: 1.2,
  espalha: 2.2,
}
const BRASAS: Rajada = {
  n: 36,
  forma: 'brasa',
  cores: ['gold2', 'blood2', 'warn'],
  velocidade: [90, 260],
  vida: [0.9, 1.8],
  tamanho: [1.5, 3],
  gravidade: -60,
  arrasto: 1.3,
  espalha: 0.8,
  brilho: true,
}
const ESPUMA: Rajada = {
  n: 22,
  forma: 'bolha',
  cores: ['ok', 'fg2', 'gold2'],
  velocidade: [40, 130],
  vida: [0.8, 1.6],
  tamanho: [2, 4],
  gravidade: -110,
  arrasto: 1.5,
}
const LASCAS: Rajada = {
  n: 16,
  forma: 'cinza',
  cores: ['line2', 'fg3', 'blood'],
  velocidade: [90, 240],
  vida: [0.6, 1.2],
  tamanho: [1.5, 3.5],
  gravidade: 520,
  arrasto: 1.4,
}
const FUMO: Rajada = {
  n: 12,
  forma: 'fumaca',
  cores: ['fg3', 'line2'],
  velocidade: [20, 60],
  vida: [1, 1.8],
  tamanho: [5, 9],
  gravidade: -40,
  arrasto: 1,
}

const comValor = (d: { valor?: number }) => (d.valor === undefined ? '' : String(d.valor))

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'taverna',
  materia: 'madeira',
  revela: 'entalhe',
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
      flash: { cor: 'gold2', forca: 0.45 },
      rajada: MOEDAS,
      banner: (d) => ({ titulo: ROTULOS.critico, sub: comValor(d), ms: 1500 }),
      cinema: brinde(ROTULOS.critico),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.35 },
      tremor: 5,
      rajada: PINGOS,
      banner: (d) => ({ titulo: ROTULOS.falha, sub: comValor(d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      rajada: { ...BRASAS, n: 24 },
      onde: 'base',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 5,
      abafa: 2400,
      rajada: BRASAS,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.combate, ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: { ...MOEDAS, n: 18 },
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1700 }),
    },
    dano: { som: 'dano', flash: { cor: 'blood', forca: 0.3 }, tremor: 4, rajada: LASCAS },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: ESPUMA },
    buff: { som: 'cura', rajada: { ...BRASAS, n: 16, gravidade: -140 } },
    debuff: { som: 'dano', rajada: FUMO },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: { ...MOEDAS, n: 56 },
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
      cinema: placaDeNivel(ROTULOS.nivel),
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
      rajada: { ...BRASAS, n: 14, velocidade: [30, 90] },
      onde: 'base',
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
      t('Perdeu algo na estalagem? Dentro da campanha, a tecla / ou Ctrl+K abre a busca.'),
      t('Derrubou a caneca? Ctrl+Z desfaz o que acabou de remover.'),
      t('Cada bloco tem o próprio lápis: edita ali mesmo e grava sozinho.'),
      t('Arraste pelas três barrinhas para mudar a ordem das coisas.'),
      t('O ? ao lado do título abre o tour daquela aba.'),
      t('Na Biblioteca, o olho de cada livro decide quem lê.'),
      t('Em Configurações › Imersão a lareira arde mais forte ou mais calma.'),
      t('No painel da sessão, o olho do elenco mostra a pessoa à mesa na hora.'),
    ]
  },
  get vazio() {
    return [
      t('Esta mesa ainda não recebeu ninguém.'),
      t('Nem uma moeda no balcão.'),
      t('O barril está seco por aqui.'),
      t('Só poeira e serragem nesta prateleira.'),
      t('Nenhum recado preso no quadro.'),
      t('As canecas esperam alguém.'),
    ]
  },
  get prologo() {
    return t('Puxe um banco perto da lareira: a próxima história começa com um brinde.')
  },
  dado: DADO,
  quique: {
    n: 9,
    forma: 'bolha',
    cores: ['fg', 'gold2'],
    velocidade: [60, 160],
    vida: [0.4, 0.8],
    tamanho: [2, 5],
    gravidade: 380,
    espalha: 2.2,
  },
  mapa: {
    nevoa: { forma: 'fumaca', tinta: 'bg', alfa: 0.96, velocidade: 0.7, borda: 1.2 },
    poeira: {
      n: 12,
      forma: 'cinza',
      cores: ['fg3', 'line2'],
      velocidade: [20, 80],
      vida: [0.3, 0.7],
      tamanho: [1, 2.5],
      gravidade: 90,
      arrasto: 3,
    },
    rastro: { cor: 'blood2', largura: 3, ms: 600 },
    ping: { cor: 'gold2', aneis: 2, ms: 1500 },
    aura: { cor: 'blood2', pulso: 2.2 },
  },
}

export default manifesto
