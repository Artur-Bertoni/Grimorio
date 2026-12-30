import { t } from '@/shared/i18n/i18n'
import { DICAS, mundo } from '@/immersion/kit/manifest'
import type { Rajada, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { critico, nivel } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

const VELA: Rajada = {
  n: 42,
  forma: 'brasa',
  cores: ['gold2', 'gold', 'warn'],
  velocidade: [140, 410],
  vida: [0.7, 1.5],
  tamanho: [2, 5],
  gravidade: -50,
  arrasto: 1.5,
  espalha: 2.5,
  brilho: true,
}
const BRUMA: Rajada = {
  n: 20,
  forma: 'fumaca',
  cores: ['blood', 'blood2'],
  velocidade: [40, 150],
  vida: [0.9, 1.7],
  tamanho: [8, 18],
  gravidade: -30,
  arrasto: 1.5,
}
const FOGO_FATUO: Rajada = {
  n: 22,
  forma: 'ponto',
  cores: ['ok', 'gold2'],
  velocidade: [30, 110],
  vida: [1, 1.9],
  tamanho: [1.5, 3.5],
  gravidade: -80,
  arrasto: 1.3,
  brilho: true,
}
const FOLHAS: Rajada = {
  n: 14,
  forma: 'folha',
  cores: ['gold', 'warn'],
  velocidade: [130, 310],
  vida: [0.5, 1],
  tamanho: [3, 6],
  gravidade: 260,
  arrasto: 1.6,
}

/* ---------- DADO: CASCA DE ABOBORA ---------- */

const DADO: SkinDado = {
  corpo: 'gold',
  corpo2: 'warn',
  numero: 'bg',
  borda: 'blood',
  rugosidade: 0.42,
  metal: 0.05,
  brilho: 0.2,
  luz: 'gold2',
  textura(ctx, w, h, cor) {
    ctx.save()
    for (let i = 0; i < 9; i++) {
      const x = ((i + 0.5) / 9) * w
      const g = ctx.createLinearGradient(x - w / 18, 0, x + w / 18, 0)
      g.addColorStop(0, cor('blood-dim', 0.42))
      g.addColorStop(0.3, cor('blood-dim', 0))
      g.addColorStop(0.7, cor('blood-dim', 0))
      g.addColorStop(1, cor('blood-dim', 0.42))
      ctx.fillStyle = g
      ctx.fillRect(x - w / 18, 0, w / 9, h)
    }
    ctx.restore()
  },
}

/* ---------- MANIFESTO ---------- */

const rotulos = {
  get critico() {
    return t('Doces!')
  },
  get falha() {
    return t('Travessura')
  },
  get combate() {
    return t('A noite ganha dentes')
  },
  get vitoria() {
    return t('O sol espantou tudo')
  },
  get nivel() {
    return t('Hora das bruxas')
  },
  get queda() {
    return t('A vela se apagou')
  },
  get descanso() {
    return t('Contando os doces')
  },
  get mensagem() {
    return t('Um sussurro na janela')
  },
  get carregando() {
    return t('Acendendo as abóboras')
  },
  get despertando() {
    return t('Acendendo as abóboras')
  },
  get salvou() {
    return t('Guardado no saco de doces')
  },
}

export default mundo({
  id: 'halloween',
  materia: 'abobora',
  revela: 'emerge',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  rotulos,
  rajadas: { critico: VELA, falha: BRUMA, vida: FOGO_FATUO, golpe: FOLHAS },
  luzes: { critico: 'gold', falha: 'blood', combate: 'blood2' },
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
      t('Uma casa assustadora funciona melhor quando ninguém vê o que mora nela.'),
      t('Guarde a trilha para a hora certa: o silêncio de antes assusta mais que a música.'),
    ]
  },
  get vazio() {
    return [
      t('O saco de doces está vazio.'),
      t('Só uma teia por aqui.'),
      t('Ninguém bateu à porta ainda.'),
      t('A casa parece abandonada. Parece.'),
      t('Alguém já passou e levou tudo.'),
    ]
  },
  get prologo() {
    return t('As abóboras se acenderam sozinhas na varanda. Alguém, lá dentro, está esperando você bater.')
  },
  dado: DADO,
  quique: {
    n: 6,
    forma: 'folha',
    cores: ['gold', 'warn'],
    velocidade: [50, 140],
    vida: [0.5, 1],
    tamanho: [2.5, 5],
    gravidade: 180,
    espalha: 2.4,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg', alfa: 0.97, velocidade: 1, borda: 1.5 },
    poeira: {
      n: 8,
      forma: 'fumaca',
      cores: ['blood', 'fg3'],
      velocidade: [20, 70],
      vida: [0.5, 1],
      tamanho: [4, 9],
      gravidade: -20,
      arrasto: 2.4,
    },
    rastro: { cor: 'gold', largura: 3, ms: 800 },
    ping: { cor: 'gold', aneis: 3, ms: 1500 },
    aura: { cor: 'blood2', pulso: 1.9 },
  },
})
