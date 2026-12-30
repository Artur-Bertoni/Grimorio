import { t } from '@/shared/i18n/i18n'
import type { VozMurmurio } from './murmur-plan'
import type { Manifesto, Movimento, Rajada } from './types'

const MOVIMENTO_PADRAO: Movimento = {
  entra: [0.2, 0.7, 0.2, 1],
  sai: [0.4, 0, 1, 1],
  enfase: [0.32, 0.72, 0, 1],
  micro: 0.16,
  base: 0.32,
  painel: 0.48,
  cinema: 2.4,
  mola: { stiffness: 260, damping: 30, mass: 1 },
}

const FAISCAS: Rajada = {
  n: 48,
  forma: 'faisca',
  cores: ['gold2', 'gold'],
  velocidade: [180, 520],
  vida: [0.6, 1.3],
  tamanho: [2, 4],
  gravidade: 380,
  arrasto: 1.6,
  brilho: true,
}
const CACOS: Rajada = {
  n: 26,
  forma: 'cinza',
  cores: ['fg3', 'line2'],
  velocidade: [80, 260],
  vida: [0.8, 1.6],
  tamanho: [2, 5],
  gravidade: 520,
  arrasto: 1.2,
}
const CURA: Rajada = {
  n: 30,
  forma: 'estrela',
  cores: ['ok', 'gold2'],
  velocidade: [40, 140],
  vida: [0.9, 1.8],
  tamanho: [2, 4],
  gravidade: -120,
  arrasto: 1.4,
  brilho: true,
}

export const MANIFESTO_PADRAO: Manifesto = {
  id: 'sangue',
  materia: 'carne',
  revela: 'emerge',
  movimento: MOVIMENTO_PADRAO,
  ambiente: { fundo: () => ({ quadro: () => undefined }) },
  transicoes: {},
  eventos: {
    'dado:critico': {
      som: 'max',
      flash: { cor: 'gold2', forca: 0.5 },
      rajada: FAISCAS,
      banner: (d) => ({ titulo: t('Crítico'), sub: d.valor === undefined ? '' : String(d.valor), ms: 1400 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.45 },
      tremor: 6,
      rajada: CACOS,
      banner: (d) => ({ titulo: t('Falha'), sub: d.valor === undefined ? '' : String(d.valor), ms: 1400 }),
    },
    'dado:rolou': { som: 'cai' },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.35 },
      tremor: 4,
      abafa: 2400,
      banner: () => ({ titulo: t('Combate'), ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: CURA,
      banner: () => ({ titulo: t('Fim do combate'), ms: 1600 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.4 },
      tremor: (d) => 3 + Math.round(5 * Math.min(1, d.fracao ?? 0.3)),
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.25 }, rajada: CURA },
    buff: { som: 'cura', rajada: { ...CURA, n: 18, cores: ['gold2', 'ok'] } },
    debuff: { som: 'dano', rajada: { ...CACOS, n: 14, gravidade: 140, cores: ['blood2', 'fg3'] } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.4 },
      rajada: { ...FAISCAS, n: 80, forma: 'estrela', gravidade: -60 },
      banner: (d) => ({ titulo: t('Subiu de nível'), sub: d.quem ?? '', ms: 2600 }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem ?? '', sub: d.texto ?? '', solene: true, ms: 3600 }),
    },
    descanso: { som: 'descanso', clima: 'descanso', banner: () => ({ titulo: t('Descanso'), ms: 2600 }) },
    mensagem: {
      som: 'mensagem',
      banner: (d) => ({
        titulo: d.texto ?? '',
        sub: d.privado ? t('Só para você') : t('Mensagem'),
        classe: 'mensagem',
        ms: 7000,
      }),
    },
    revela: { som: 'revela' },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos: {
    get critico() {
      return t('Crítico')
    },
    get falha() {
      return t('Falha')
    },
    get combate() {
      return t('Combate')
    },
    get vitoria() {
      return t('Fim do combate')
    },
    get nivel() {
      return t('Subiu de nível')
    },
    get queda() {
      return t('Caiu')
    },
    get descanso() {
      return t('Descanso')
    },
    get mensagem() {
      return t('Mensagem')
    },
    get carregando() {
      return t('Carregando')
    },
    get despertando() {
      return t('Despertando o Grimório')
    },
    get salvou() {
      return t('Salvo')
    },
  },
  get dicas() {
    return [t('Dica: o mapa revela a névoa aos poucos, conforme a visão dos tokens.')]
  },
  get vazio() {
    return [t('Nada por aqui ainda.')]
  },
  prologo: '',
  dado: { corpo: 'bg4', numero: 'fg', borda: 'line2', rugosidade: 0.5, metal: 0.1 },
  quique: {
    n: 7,
    forma: 'ponto',
    cores: ['fg3', 'line2'],
    velocidade: [40, 120],
    vida: [0.4, 0.7],
    tamanho: [1, 3],
    gravidade: 220,
    espalha: 2.6,
  },
  mapa: {
    nevoa: { forma: 'fumaca', alfa: 1, velocidade: 1, borda: 1 },
    poeira: {
      n: 10,
      forma: 'ponto',
      cores: ['fg3'],
      velocidade: [20, 70],
      vida: [0.3, 0.6],
      tamanho: [1.5, 3],
      gravidade: 60,
      arrasto: 3,
    },
    rastro: { cor: 'gold', largura: 3, ms: 500 },
    ping: { cor: 'gold2', aneis: 3, ms: 1400 },
    aura: { cor: 'gold2', pulso: 1.6 },
  },
}

export const VOZ_PADRAO: VozMurmurio = {
  fonte: 'voz',
  tom: 147,
  naipes: [0, 0, 7],
  espalha: 9,
  largura: 0.5,
  registro: 1,
  vogais: 'aoEu',
  silaba: 0.22,
  vibrato: 12,
  sopro: 0.15,
  folga: 0.15,
  consoante: 0.2,
  sala: { dur: 1.8, mistura: 0.4, escura: 0.5 },
  volume: 0.7,
}
