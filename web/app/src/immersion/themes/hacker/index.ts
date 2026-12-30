import { t } from '@/shared/i18n/i18n'
import { DICAS, mundo } from '@/immersion/kit/manifest'
import type { Rajada, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { critico, nivel } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

const BITS: Rajada = {
  n: 42,
  forma: 'pixel',
  cores: ['gold', 'gold2', 'blood2'],
  velocidade: [180, 460],
  vida: [0.5, 1],
  tamanho: [2, 5],
  gravidade: 0,
  arrasto: 2.4,
  espalha: 2.4,
  brilho: true,
}
const RUIDO: Rajada = {
  n: 26,
  forma: 'traco',
  cores: ['warn', 'blood', 'fg3'],
  velocidade: [120, 360],
  vida: [0.3, 0.8],
  tamanho: [2, 5],
  gravidade: 0,
  arrasto: 2.6,
}
const SOBEM: Rajada = {
  n: 24,
  forma: 'pixel',
  cores: ['gold2', 'ok'],
  velocidade: [40, 130],
  vida: [0.8, 1.5],
  tamanho: [2, 4],
  gravidade: -180,
  arrasto: 1.4,
  brilho: true,
}
const CACOS: Rajada = {
  n: 16,
  forma: 'pixel',
  cores: ['warn', 'fg3'],
  velocidade: [120, 300],
  vida: [0.4, 0.8],
  tamanho: [2, 4],
  gravidade: 320,
  arrasto: 1.6,
}

/* ---------- DADO: VIDRO ESCURO COM CIRCUITO ---------- */

const DADO: SkinDado = {
  corpo: 'bg3',
  corpo2: 'blood-dim',
  numero: 'gold2',
  borda: 'gold',
  rugosidade: 0.12,
  metal: 0.4,
  brilho: 0.5,
  transparencia: 0.15,
  fonte: 'Consolas, "Courier New", monospace',
  luz: 'gold',
  textura(ctx, w, h, cor) {
    ctx.save()
    ctx.strokeStyle = cor('blood2', 0.28)
    ctx.fillStyle = cor('gold', 0.4)
    ctx.lineWidth = Math.max(1, w / 240)
    for (let i = 0; i < 7; i++) {
      const y = (h * (i + 0.7)) / 7.4
      const x = w * (0.2 + ((i * 37) % 60) / 100)
      ctx.beginPath()
      ctx.moveTo(i % 2 ? w : 0, y)
      ctx.lineTo(x, y)
      ctx.lineTo(x + w * 0.05, y - h * 0.05)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x + w * 0.05, y - h * 0.05, w / 90, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  },
}

/* ---------- MANIFESTO ---------- */

const rotulos = {
  get critico() {
    return t('Acesso concedido')
  },
  get falha() {
    return t('Acesso negado')
  },
  get combate() {
    return t('Intrusão detectada')
  },
  get vitoria() {
    return t('Rastro apagado')
  },
  get nivel() {
    return t('Privilégio elevado')
  },
  get queda() {
    return t('Conexão perdida')
  },
  get descanso() {
    return t('Modo de espera')
  },
  get mensagem() {
    return t('Canal cifrado')
  },
  get carregando() {
    return t('Compilando')
  },
  get despertando() {
    return t('Abrindo o terminal')
  },
  get salvou() {
    return t('Gravado no disco')
  },
}

export default mundo({
  id: 'hacker',
  materia: 'codigo',
  revela: 'decodifica',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  rotulos,
  rajadas: { critico: BITS, falha: RUIDO, vida: SOBEM, golpe: CACOS },
  luzes: { critico: 'gold', falha: 'warn', combate: 'warn' },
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
      t('Na busca, uma fórmula como 2d6+3 vira uma rolagem.'),
      t('Toda porta tem uma senha. No mapa, o cadeado é seu.'),
    ]
  },
  get vazio() {
    return [
      t('Nenhum registro encontrado.'),
      t('O diretório está vazio.'),
      t('Aguardando entrada.'),
      t('Nada nesta linha. Ainda.'),
      t('O sinal não trouxe nada.'),
    ]
  },
  get prologo() {
    return t('O cursor pisca, a tela espera. Do outro lado do vidro, alguém já sabe que você entrou.')
  },
  dado: DADO,
  quique: {
    n: 9,
    forma: 'pixel',
    cores: ['gold', 'gold2'],
    velocidade: [60, 170],
    vida: [0.3, 0.6],
    tamanho: [2, 4],
    gravidade: 0,
    espalha: 3,
    brilho: true,
  },
  mapa: {
    nevoa: { forma: 'estatica', tinta: 'bg', alfa: 0.98, velocidade: 0.8, borda: 0.8 },
    poeira: {
      n: 9,
      forma: 'pixel',
      cores: ['gold', 'blood2'],
      velocidade: [30, 90],
      vida: [0.3, 0.5],
      tamanho: [1.5, 3],
      gravidade: 0,
      arrasto: 3,
      brilho: true,
    },
    rastro: { cor: 'gold', largura: 2, ms: 500 },
    ping: { cor: 'gold2', aneis: 4, ms: 1200 },
    aura: { cor: 'gold', pulso: 1.4 },
  },
})
