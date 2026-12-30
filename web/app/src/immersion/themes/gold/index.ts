import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, Rotulos } from '@/immersion/types'
import ambiente from './ambient'
import { bauAberto, coroa } from './cinema'
import cursor from './cursor'
import { DADO } from './drawings'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const ROTULOS: Rotulos = {
  get critico() {
    return t('Tesouro!')
  },
  get falha() {
    return t('Ouro de tolo')
  },
  get combate() {
    return t('Defendam o tesouro')
  },
  get vitoria() {
    return t('O cofre está seguro')
  },
  get nivel() {
    return t('Coroado de glória')
  },
  get queda() {
    return t('Um brilho que se apaga')
  },
  get descanso() {
    return t('Contando as moedas')
  },
  get mensagem() {
    return t('Carta com selo')
  },
  get carregando() {
    return t('Polindo as moedas')
  },
  get despertando() {
    return t('Destrancando o cofre')
  },
  get salvou() {
    return t('Selado em ouro')
  },
}

/* ---------- RAJADAS ---------- */

const MOEDAS: Rajada = {
  n: 44,
  forma: 'moeda',
  cores: ['gold2', 'gold', 'warn'],
  velocidade: [200, 480],
  vida: [0.9, 1.6],
  tamanho: [3, 6],
  gravidade: 640,
  arrasto: 1.1,
  espalha: 1.4,
}
const CINTILAS: Rajada = {
  n: 28,
  forma: 'estrela',
  cores: ['gold', 'gold2'],
  velocidade: [60, 200],
  vida: [0.7, 1.4],
  tamanho: [2, 4],
  gravidade: -40,
  arrasto: 1.6,
  espalha: 2,
}
const LATAO: Rajada = {
  n: 20,
  forma: 'moeda',
  cores: ['fg3', 'line2'],
  velocidade: [100, 260],
  vida: [0.6, 1.2],
  tamanho: [2.5, 4.5],
  gravidade: 700,
  arrasto: 1.2,
  espalha: 1.8,
}
const RUBIS: Rajada = {
  n: 14,
  forma: 'estrela',
  cores: ['blood', 'blood2'],
  velocidade: [80, 220],
  vida: [0.6, 1.1],
  tamanho: [2, 3.5],
  gravidade: 420,
  arrasto: 1.3,
}
const ESMERALDAS: Rajada = {
  n: 22,
  forma: 'estrela',
  cores: ['ok', 'gold'],
  velocidade: [40, 130],
  vida: [0.9, 1.6],
  tamanho: [2, 4],
  gravidade: -110,
  arrasto: 1.4,
}

const comValor = (d: { valor?: number }) => (d.valor === undefined ? '' : String(d.valor))

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'ouro',
  materia: 'ouro',
  revela: 'emerge',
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
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: MOEDAS,
      banner: (d) => ({ titulo: ROTULOS.critico, sub: comValor(d), ms: 1500 }),
      cinema: bauAberto(ROTULOS.critico),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      rajada: LATAO,
      banner: (d) => ({ titulo: ROTULOS.falha, sub: comValor(d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      rajada: { ...CINTILAS, n: 22 },
      onde: 'topo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.25 },
      tremor: 4,
      abafa: 2400,
      rajada: RUBIS,
      banner: () => ({ titulo: ROTULOS.combate, ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: { ...MOEDAS, n: 20 },
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1700 }),
    },
    dano: { som: 'dano', flash: { cor: 'blood', forca: 0.25 }, tremor: 3, rajada: RUBIS },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.15 }, rajada: ESMERALDAS },
    buff: { som: 'cura', rajada: { ...CINTILAS, n: 16, gravidade: -120 } },
    debuff: { som: 'dano', rajada: { ...LATAO, n: 12 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.3 },
      rajada: { ...MOEDAS, n: 56 },
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
      cinema: coroa(ROTULOS.nivel),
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
      rajada: { ...CINTILAS, n: 10, velocidade: [20, 70] },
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
      t('Procurando uma joia perdida? Dentro da campanha, a tecla / ou Ctrl+K abre a busca.'),
      t('Gastou o que não devia? Ctrl+Z desfaz o que acabou de remover.'),
      t('Cada bloco tem o próprio lápis: edita ali mesmo e grava sozinho.'),
      t('Arraste pelas três barrinhas para mudar a ordem das coisas.'),
      t('O ? ao lado do título abre o tour daquela aba.'),
      t('Na Biblioteca, o olho de cada livro decide quem lê.'),
      t('Em Configurações › Imersão o cofre brilha mais ou menos.'),
      t('No painel da sessão, o olho do elenco mostra a pessoa à mesa na hora.'),
    ]
  },
  get vazio() {
    return [
      t('O cofre está vazio por enquanto.'),
      t('Nem uma moeda neste baú.'),
      t('A vitrine espera a primeira joia.'),
      t('Só veludo e poeira dourada por aqui.'),
      t('Nenhum selo nesta gaveta.'),
      t('O tesouro ainda não foi contado.'),
    ]
  },
  get prologo() {
    return t('Abra o cofre de veludo: cada moeda guarda uma história, e todas querem ser contadas.')
  },
  dado: DADO,
  quique: {
    n: 9,
    forma: 'moeda',
    cores: ['gold2', 'gold', 'warn'],
    velocidade: [110, 240],
    vida: [0.5, 0.9],
    tamanho: [3, 5],
    gravidade: 720,
    espalha: 1.8,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg', alfa: 0.95, velocidade: 0.7, borda: 1.1 },
    poeira: {
      n: 12,
      forma: 'estrela',
      cores: ['gold', 'gold2'],
      velocidade: [20, 80],
      vida: [0.3, 0.7],
      tamanho: [1, 2.5],
      gravidade: 40,
      arrasto: 3,
    },
    rastro: { cor: 'gold', largura: 3, ms: 600 },
    ping: { cor: 'blood', aneis: 2, ms: 1500 },
    aura: { cor: 'gold', pulso: 2 },
  },
}

export default manifesto
