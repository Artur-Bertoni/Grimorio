import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, Rotulos } from '@/immersion/types'
import ambiente from './ambient'
import { asasAbertas, olhoDoDragao } from './cinema'
import cursor from './cursor'
import { DADO } from './drawings'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const ROTULOS: Rotulos = {
  get critico() {
    return t('Sopro de fogo')
  },
  get falha() {
    return t('Escama partida')
  },
  get combate() {
    return t('O dragão desperta')
  },
  get vitoria() {
    return t('As chamas baixam')
  },
  get nivel() {
    return t('A lenda cresce')
  },
  get queda() {
    return t('Cinzas ao vento')
  },
  get descanso() {
    return t('Brasas que dormem')
  },
  get mensagem() {
    return t('Recado no vento')
  },
  get carregando() {
    return t('Atiçando as brasas')
  },
  get despertando() {
    return t('O dragão abre um olho')
  },
  get salvou() {
    return t('Gravado na escama')
  },
}

/* ---------- RAJADAS ---------- */

const LABAREDA: Rajada = {
  n: 48,
  forma: 'brasa',
  cores: ['gold2', 'warn', 'blood2'],
  velocidade: [200, 520],
  vida: [0.6, 1.3],
  tamanho: [2, 4],
  gravidade: -160,
  arrasto: 1.5,
  espalha: 1,
  brilho: true,
}
const ESCAMAS: Rajada = {
  n: 22,
  forma: 'cinza',
  cores: ['blood', 'line2', 'fg3'],
  velocidade: [100, 280],
  vida: [0.7, 1.3],
  tamanho: [2.5, 5],
  gravidade: 640,
  arrasto: 1.2,
  espalha: 1.8,
}
const CINZAS: Rajada = {
  n: 18,
  forma: 'cinza',
  cores: ['fg3', 'line2'],
  velocidade: [30, 90],
  vida: [1.2, 2.2],
  tamanho: [1.5, 3],
  gravidade: 60,
  arrasto: 1.2,
}
const OURO: Rajada = {
  n: 30,
  forma: 'moeda',
  cores: ['gold2', 'gold', 'warn'],
  velocidade: [180, 420],
  vida: [0.9, 1.6],
  tamanho: [3, 5],
  gravidade: 640,
  arrasto: 1.1,
  espalha: 1.3,
}
const CALOR: Rajada = {
  n: 20,
  forma: 'estrela',
  cores: ['ok', 'gold2'],
  velocidade: [40, 130],
  vida: [0.9, 1.6],
  tamanho: [2, 4],
  gravidade: -110,
  arrasto: 1.4,
  brilho: true,
}

const comValor = (d: { valor?: number }) => (d.valor === undefined ? '' : String(d.valor))

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'dragao',
  materia: 'escama',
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
      flash: { cor: 'gold2', forca: 0.5 },
      rajada: LABAREDA,
      onde: 'base',
      banner: (d) => ({ titulo: ROTULOS.critico, sub: comValor(d), ms: 1500 }),
      cinema: olhoDoDragao(ROTULOS.critico),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.4 },
      tremor: 6,
      rajada: ESCAMAS,
      banner: (d) => ({ titulo: ROTULOS.falha, sub: comValor(d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      rajada: { ...LABAREDA, n: 26, velocidade: [80, 220] },
      onde: 'base',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood2', forca: 0.4 },
      tremor: 6,
      abafa: 2600,
      rajada: LABAREDA,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.combate, ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: CINZAS,
      onde: 'topo',
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1700 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood2', forca: 0.35 },
      tremor: (d) => 3 + Math.round(5 * Math.min(1, d.fracao ?? 0.3)),
      rajada: { ...LABAREDA, n: 14, velocidade: [80, 200] },
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: CALOR },
    buff: { som: 'cura', rajada: { ...LABAREDA, n: 16, gravidade: -200, velocidade: [60, 160] } },
    debuff: { som: 'dano', rajada: CINZAS },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.4 },
      rajada: OURO,
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
      cinema: asasAbertas(ROTULOS.nivel),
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
      rajada: { ...LABAREDA, n: 12, velocidade: [20, 70] },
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
      t('Procurando algo no covil? Dentro da campanha, a tecla / ou Ctrl+K abre a busca.'),
      t('Queimou o que não devia? Ctrl+Z desfaz o que acabou de remover.'),
      t('Cada bloco tem o próprio lápis: edita ali mesmo e grava sozinho.'),
      t('Arraste pelas três barrinhas para mudar a ordem das coisas.'),
      t('O ? ao lado do título abre o tour daquela aba.'),
      t('Na Biblioteca, o olho de cada livro decide quem lê.'),
      t('Em Configurações › Imersão o fogo arde mais forte ou mais calmo.'),
      t('No painel da sessão, o olho do elenco mostra a pessoa à mesa na hora.'),
    ]
  },
  get vazio() {
    return [
      t('O ninho está frio por aqui.'),
      t('Nem uma moeda no tesouro.'),
      t('Só cinza e silêncio neste canto do covil.'),
      t('Nenhuma pegada na pedra quente.'),
      t('As brasas esperam lenha.'),
      t('Este salão ainda não tem lenda.'),
    ]
  },
  get prologo() {
    return t('Suba ao covil com cuidado: o tesouro é grande e o dono está só cochilando.')
  },
  dado: DADO,
  quique: {
    n: 14,
    forma: 'brasa',
    cores: ['warn', 'gold2', 'blood2'],
    velocidade: [80, 220],
    vida: [0.5, 1],
    tamanho: [2, 4],
    gravidade: -80,
    espalha: 2.4,
    brilho: true,
  },
  mapa: {
    nevoa: { forma: 'fumaca', tinta: 'bg', alfa: 0.96, velocidade: 0.8, borda: 1.2 },
    poeira: {
      n: 12,
      forma: 'brasa',
      cores: ['gold2', 'blood2'],
      velocidade: [20, 80],
      vida: [0.3, 0.7],
      tamanho: [1, 2.5],
      gravidade: -60,
      arrasto: 3,
      brilho: true,
    },
    rastro: { cor: 'blood2', largura: 3, ms: 600 },
    ping: { cor: 'gold2', aneis: 3, ms: 1400 },
    aura: { cor: 'blood2', pulso: 1.8 },
  },
}

export default manifesto
