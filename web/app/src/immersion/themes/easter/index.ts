import { t } from '@/shared/i18n/i18n'
import { DICAS, mundo } from '@/immersion/kit/manifest'
import type { Rajada, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { critico, nivel } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

const FLORADA: Rajada = {
  n: 40,
  forma: 'folha',
  cores: ['blood2', 'gold2', 'ok'],
  velocidade: [120, 380],
  vida: [0.9, 1.8],
  tamanho: [3, 7],
  gravidade: 120,
  arrasto: 1.6,
  espalha: 3,
}
const CASCAS: Rajada = {
  n: 22,
  forma: 'papel',
  cores: ['bg4', 'blood2', 'gold'],
  velocidade: [80, 250],
  vida: [0.7, 1.4],
  tamanho: [3, 6],
  gravidade: 420,
  arrasto: 1.2,
}
const POLEN: Rajada = {
  n: 24,
  forma: 'ponto',
  cores: ['gold', 'ok'],
  velocidade: [30, 110],
  vida: [1, 1.9],
  tamanho: [1.5, 3.5],
  gravidade: -80,
  arrasto: 1.3,
}
const LASCAS: Rajada = {
  n: 14,
  forma: 'papel',
  cores: ['blood2', 'gold'],
  velocidade: [130, 300],
  vida: [0.4, 0.9],
  tamanho: [2, 5],
  gravidade: 420,
  arrasto: 1.4,
}

/* ---------- DADO: OVO PINTADO ---------- */

const DADO: SkinDado = {
  corpo: 'blood2',
  corpo2: 'gold2',
  numero: 'bg',
  borda: 'bg',
  rugosidade: 0.35,
  metal: 0,
  brilho: 0.04,
  luz: 'gold2',
  textura(ctx, w, h, cor) {
    ctx.save()
    ctx.fillStyle = cor('bg', 0.24)
    ctx.fillRect(0, h * 0.08, w, h * 0.05)
    ctx.fillRect(0, h * 0.87, w, h * 0.05)
    ctx.strokeStyle = cor('bg', 0.4)
    ctx.lineWidth = Math.max(1.5, w / 190)
    for (const y of [0.2, 0.8]) {
      ctx.beginPath()
      for (let x = 0; x <= 24; x++) {
        const py = h * y + (x % 2 ? 1 : -1) * h * 0.018
        if (x) ctx.lineTo((x / 24) * w, py)
        else ctx.moveTo(0, py)
      }
      ctx.stroke()
    }
    ctx.restore()
  },
}

/* ---------- MANIFESTO ---------- */

const rotulos = {
  get critico() {
    return t('Ovo de ouro')
  },
  get falha() {
    return t('Ovo choco')
  },
  get combate() {
    return t('O coelho mostrou os dentes')
  },
  get vitoria() {
    return t('A horta está salva')
  },
  get nivel() {
    return t('Florescer')
  },
  get queda() {
    return t('A flor se fechou')
  },
  get descanso() {
    return t('À sombra da cerejeira')
  },
  get mensagem() {
    return t('Um bilhete no ninho')
  },
  get carregando() {
    return t('Escondendo os ovos')
  },
  get despertando() {
    return t('Escondendo os ovos')
  },
  get salvou() {
    return t('Guardado na cesta')
  },
}

export default mundo({
  id: 'pascoa',
  materia: 'ninho',
  revela: 'tinta',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  rotulos,
  rajadas: { critico: FLORADA, falha: CASCAS, vida: POLEN, golpe: LASCAS },
  luzes: { critico: 'gold2', falha: 'blood', combate: 'blood2' },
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
      t('Esconda uma evidência em cada local do mapa e deixe a mesa caçar.'),
      t('Um coelho inofensivo no caminho deixa qualquer grupo desconfiado.'),
    ]
  },
  get vazio() {
    return [
      t('O ninho está vazio.'),
      t('Nenhum ovo escondido aqui.'),
      t('O coelho ainda não passou.'),
      t('Só grama e sol.'),
      t('Falta plantar a primeira semente.'),
    ]
  },
  get prologo() {
    return t('O orvalho ainda está na grama e alguém escondeu algo entre as flores. Vá procurar antes que o sol suba.')
  },
  dado: DADO,
  quique: {
    n: 6,
    forma: 'folha',
    cores: ['ok', 'blood2'],
    velocidade: [50, 140],
    vida: [0.5, 0.9],
    tamanho: [2.5, 5],
    gravidade: 200,
    espalha: 2.4,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg3', alfa: 0.97, velocidade: 0.7, borda: 1.4 },
    poeira: {
      n: 10,
      forma: 'folha',
      cores: ['ok', 'gold'],
      velocidade: [20, 80],
      vida: [0.5, 1],
      tamanho: [2, 4],
      gravidade: 80,
      arrasto: 2.2,
    },
    rastro: { cor: 'ok', largura: 3, ms: 800 },
    ping: { cor: 'blood2', aneis: 3, ms: 1400 },
    aura: { cor: 'gold', pulso: 1.6 },
  },
})
