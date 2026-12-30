import { t } from '@/shared/i18n/i18n'
import { DICAS, mundo } from '@/immersion/kit/manifest'
import type { Rajada, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { critico, nivel } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

const MOEDAS: Rajada = {
  n: 40,
  forma: 'moeda',
  cores: ['gold', 'gold2'],
  velocidade: [160, 440],
  vida: [0.8, 1.5],
  tamanho: [3, 5],
  gravidade: 440,
  arrasto: 1.2,
  espalha: 2.2,
  brilho: true,
}
const ESPUMA: Rajada = {
  n: 26,
  forma: 'gota',
  cores: ['line2', 'fg3', 'fg2'],
  velocidade: [80, 260],
  vida: [0.7, 1.3],
  tamanho: [2, 4],
  gravidade: 420,
  arrasto: 1.1,
}
const VAGALUMES: Rajada = {
  n: 22,
  forma: 'ponto',
  cores: ['gold2', 'gold'],
  velocidade: [40, 130],
  vida: [1, 1.9],
  tamanho: [1.5, 3],
  gravidade: -70,
  arrasto: 1.3,
  brilho: true,
}
const LASCAS: Rajada = {
  n: 16,
  forma: 'traco',
  cores: ['gold', 'fg3'],
  velocidade: [120, 320],
  vida: [0.5, 1],
  tamanho: [2, 4],
  gravidade: 420,
  arrasto: 1.4,
}

/* ---------- DADO: OSSO DE BALEIA GRAVADO ---------- */

const DADO: SkinDado = {
  corpo: 'bg4',
  corpo2: 'blood-dim',
  numero: 'gold2',
  borda: 'gold',
  rugosidade: 0.45,
  metal: 0.35,
  brilho: 0.15,
  luz: 'gold',
  textura(ctx, w, h, cor) {
    ctx.save()
    ctx.lineWidth = Math.max(1, w / 220)
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = cor(i % 3 ? 'line2' : 'gold', i % 3 ? 0.35 : 0.16)
      ctx.beginPath()
      const y = (h * (i + 0.5)) / 9
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(w * 0.3, y - h * 0.03, w * 0.6, y + h * 0.04, w, y)
      ctx.stroke()
    }
    ctx.restore()
  },
}

/* ---------- MANIFESTO ---------- */

const rotulos = {
  get critico() {
    return t('O X marca o lugar')
  },
  get falha() {
    return t('Homem ao mar')
  },
  get combate() {
    return t('Preparar para abordagem')
  },
  get vitoria() {
    return t('O convés é nosso')
  },
  get nivel() {
    return t('Novo capitão a bordo')
  },
  get queda() {
    return t('O mar o levou')
  },
  get descanso() {
    return t('Âncora baixada')
  },
  get mensagem() {
    return t('Uma garrafa na maré')
  },
  get carregando() {
    return t('Içando as velas')
  },
  get despertando() {
    return t('Içando as velas')
  },
  get salvou() {
    return t('No diário de bordo')
  },
}

export default mundo({
  id: 'pirata',
  materia: 'conves',
  revela: 'tinta',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  rotulos,
  rajadas: { critico: MOEDAS, falha: ESPUMA, vida: VAGALUMES, golpe: LASCAS },
  luzes: { critico: 'gold2', falha: 'blood', combate: 'gold' },
  cenas: {
    get critico() {
      return critico(rotulos.critico)
    },
    get nivel() {
      return nivel(rotulos.nivel)
    },
  },
  get dicas() {
    return [
      ...DICAS(),
      t('Todo mapa esconde alguma coisa: a névoa só se abre para quem chega perto.'),
      t('Divida o butim: o olho ao lado de cada evidência mostra o achado aos jogadores.'),
    ]
  },
  get vazio() {
    return [
      t('Só o mar, para todo lado.'),
      t('O porão está vazio.'),
      t('Nenhuma vela no horizonte.'),
      t('O baú ainda não foi enterrado.'),
      t('A garrafa chegou sem mensagem.'),
    ]
  },
  get prologo() {
    return t('O vento virou, a tripulação espera e o mapa só mostra metade do caminho.')
  },
  dado: DADO,
  quique: {
    n: 6,
    forma: 'moeda',
    cores: ['gold', 'gold2'],
    velocidade: [60, 150],
    vida: [0.5, 0.9],
    tamanho: [2, 4],
    gravidade: 420,
    espalha: 2.2,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'line2', alfa: 0.97, velocidade: 0.7, borda: 1.3 },
    poeira: {
      n: 10,
      forma: 'gota',
      cores: ['fg3', 'line2'],
      velocidade: [30, 90],
      vida: [0.3, 0.6],
      tamanho: [1.5, 3],
      gravidade: 160,
      arrasto: 2,
    },
    rastro: { cor: 'gold', largura: 3, ms: 700 },
    ping: { cor: 'gold2', aneis: 3, ms: 1500 },
    aura: { cor: 'gold', pulso: 2.2 },
  },
})
