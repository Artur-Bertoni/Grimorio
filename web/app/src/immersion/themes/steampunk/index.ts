import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, Rotulos } from '@/immersion/types'
import ambiente from './ambient'
import { caldeira, engrenagens } from './cinema'
import cursor from './cursor'
import { DADO } from './drawings'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const ROTULOS: Rotulos = {
  critico: 'Pressão máxima!',
  falha: 'Engrenagem emperrada',
  combate: 'Caldeiras a todo vapor',
  vitoria: 'Válvulas aliviadas',
  nivel: 'Nova patente registrada',
  queda: 'O relógio parou',
  descanso: 'Chá às cinco',
  mensagem: 'Telegrama',
  carregando: 'Dando corda no mecanismo',
  despertando: 'Pondo as caldeiras para ferver',
  salvou: 'Registrado no livro de bordo',
}

/* ---------- RAJADAS ---------- */

const VAPOR: Rajada = {
  n: 16,
  forma: 'fumaca',
  cores: ['fg3', 'line2'],
  velocidade: [100, 240],
  vida: [0.8, 1.4],
  tamanho: [4, 8],
  gravidade: -60,
  arrasto: 1.6,
  espalha: 1.1,
  direcao: -Math.PI / 2,
}
const FAISCAS: Rajada = {
  n: 40,
  forma: 'faisca',
  cores: ['gold2', 'warn'],
  velocidade: [200, 480],
  vida: [0.4, 0.9],
  tamanho: [1.5, 3],
  gravidade: 720,
  arrasto: 1.2,
  espalha: 1.4,
  brilho: true,
}
const PECAS: Rajada = {
  n: 18,
  forma: 'anel',
  cores: ['gold', 'line2', 'warn'],
  velocidade: [140, 320],
  vida: [0.7, 1.3],
  tamanho: [2.5, 4.5],
  gravidade: 700,
  arrasto: 1.1,
  espalha: 1.8,
}
const ALIVIO: Rajada = {
  n: 16,
  forma: 'bolha',
  cores: ['blood2', 'fg2'],
  velocidade: [40, 120],
  vida: [0.9, 1.6],
  tamanho: [2, 4],
  gravidade: -90,
  arrasto: 1.4,
}

const comValor = (d: { valor?: number }) => (d.valor === undefined ? '' : String(d.valor))

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'vapor',
  materia: 'latao',
  revela: 'maquina',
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
      rajada: VAPOR,
      onde: 'base',
      banner: (d) => ({ titulo: ROTULOS.critico, sub: comValor(d), ms: 1500 }),
      cinema: caldeira(ROTULOS.critico),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.35 },
      tremor: 5,
      rajada: PECAS,
      banner: (d) => ({ titulo: ROTULOS.falha, sub: comValor(d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      rajada: { ...VAPOR, n: 16 },
      onde: 'base',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'warn', forca: 0.35 },
      tremor: 5,
      abafa: 2400,
      rajada: FAISCAS,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.combate, ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: VAPOR,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1700 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: (d) => 2 + Math.round(5 * Math.min(1, d.fracao ?? 0.3)),
      rajada: { ...FAISCAS, n: 14, velocidade: [100, 260] },
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: ALIVIO },
    buff: { som: 'cura', rajada: { ...VAPOR, n: 10, velocidade: [50, 140] } },
    debuff: { som: 'dano', rajada: { ...PECAS, n: 8 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.4 },
      rajada: FAISCAS,
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
      cinema: engrenagens(ROTULOS.nivel),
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
      rajada: { ...VAPOR, n: 10, velocidade: [30, 80] },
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
  dicas: [
    'Procurando uma peça? Dentro da campanha, a tecla / ou Ctrl+K abre a busca.',
    'Apertou a alavanca errada? Ctrl+Z desfaz o que acabou de remover.',
    'Cada bloco tem o próprio lápis: edita ali mesmo e grava sozinho.',
    'Arraste pelas três barrinhas para mudar a ordem das coisas.',
    'O ? ao lado do título abre o guia daquela aba.',
    'Na Biblioteca, o chip Veem ou Não veem decide quem lê cada livro.',
    'Em Configurações › Imersão a caldeira trabalha com mais ou menos pressão.',
    'No painel da sessão, o ✓ do elenco libera a pessoa para a mesa na hora.',
  ],
  vazio: [
    'Nenhuma engrenagem girando por aqui.',
    'A caldeira está fria.',
    'Prancheta limpa, à espera do primeiro projeto.',
    'Nenhum telegrama na fita.',
    'O relógio ainda não ganhou corda.',
    'Só o eco do vapor neste galpão.',
  ],
  prologo: 'Aperte os parafusos e abra a válvula: a máquina do mundo só anda com quem dá corda nela.',
  dado: DADO,
  quique: {
    n: 6,
    forma: 'fumaca',
    cores: ['fg3', 'line2'],
    velocidade: [30, 90],
    vida: [0.6, 1.1],
    tamanho: [10, 20],
    gravidade: -60,
    espalha: 2.4,
  },
  mapa: {
    nevoa: { forma: 'fumaca', tinta: 'bg', alfa: 0.95, velocidade: 0.7, borda: 1.3 },
    poeira: {
      n: 10,
      forma: 'faisca',
      cores: ['gold2', 'warn'],
      velocidade: [40, 120],
      vida: [0.2, 0.5],
      tamanho: [1, 2],
      gravidade: 300,
      arrasto: 2,
      brilho: true,
    },
    rastro: { cor: 'gold', largura: 3, ms: 600 },
    ping: { cor: 'blood2', aneis: 3, ms: 1300 },
    aura: { cor: 'gold', pulso: 1.4 },
  },
}

export default manifesto
