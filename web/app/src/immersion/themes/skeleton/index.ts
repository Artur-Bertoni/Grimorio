import { t } from '@/shared/i18n/i18n'
import { DICAS, mundo } from '@/immersion/kit/manifest'
import type { Rajada, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { critico, nivel } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

const FAGULHAS: Rajada = {
  n: 42,
  forma: 'brasa',
  cores: ['gold2', 'blood2', 'gold'],
  velocidade: [150, 420],
  vida: [0.7, 1.4],
  tamanho: [2, 5],
  gravidade: -40,
  arrasto: 1.5,
  espalha: 2.2,
  brilho: true,
}
const PO: Rajada = {
  n: 26,
  forma: 'cinza',
  cores: ['fg3', 'gold', 'line2'],
  velocidade: [70, 240],
  vida: [0.8, 1.5],
  tamanho: [2, 5],
  gravidade: 420,
  arrasto: 1.2,
}
const VELAS: Rajada = {
  n: 22,
  forma: 'ponto',
  cores: ['gold2', 'gold'],
  velocidade: [30, 110],
  vida: [1, 1.9],
  tamanho: [1.5, 3],
  gravidade: -90,
  arrasto: 1.3,
  brilho: true,
}
const LASCAS: Rajada = {
  n: 16,
  forma: 'traco',
  cores: ['gold', 'fg2'],
  velocidade: [130, 320],
  vida: [0.4, 0.9],
  tamanho: [2, 4],
  gravidade: 460,
  arrasto: 1.4,
}

/* ---------- DADO: OSSO POLIDO ---------- */

const DADO: SkinDado = {
  corpo: 'gold',
  corpo2: 'fg3',
  numero: 'bg',
  borda: 'blood-dim',
  rugosidade: 0.55,
  metal: 0,
  brilho: 0.08,
  luz: 'blood2',
  textura(ctx, w, h, cor) {
    ctx.save()
    ctx.strokeStyle = cor('blood-dim', 0.34)
    ctx.lineWidth = Math.max(1, w / 320)
    let x = w * 0.7
    let y = 0
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 0; i < 7; i++) {
      x += w * (i % 2 ? 0.05 : -0.08)
      y += h * 0.09
      ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.fillStyle = cor('blood-dim', 0.16)
    for (let i = 0; i < 40; i++)
      ctx.fillRect(((i * 83) % 100) * (w / 100), ((i * 47) % 100) * (h / 100), w / 160, w / 160)
    ctx.restore()
  },
}

/* ---------- MANIFESTO ---------- */

const rotulos = {
  get critico() {
    return t('Até os ossos')
  },
  get falha() {
    return t('Virou pó')
  },
  get combate() {
    return t('Os mortos se levantam')
  },
  get vitoria() {
    return t('De volta à cova')
  },
  get nivel() {
    return t('O rei da cripta')
  },
  get queda() {
    return t('Só restaram os ossos')
  },
  get descanso() {
    return t('Descanse em paz')
  },
  get mensagem() {
    return t('Um recado da cripta')
  },
  get carregando() {
    return t('Juntando os ossos')
  },
  get despertando() {
    return t('Juntando os ossos')
  },
  get salvou() {
    return t('Gravado na lápide')
  },
}

export default mundo({
  id: 'esqueleto',
  materia: 'osso',
  revela: 'entalhe',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  rotulos,
  rajadas: { critico: FAGULHAS, falha: PO, vida: VELAS, golpe: LASCAS },
  luzes: { critico: 'blood2', falha: 'blood', combate: 'blood2' },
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
      t('Todo esqueleto já teve uma história. A parte História de cada pessoa do Elenco guarda a dela.'),
      t('Perdeu um osso pelo caminho? As condições da ficha servem para isso.'),
    ]
  },
  get vazio() {
    return [
      t('Aqui jaz... ninguém, por enquanto.'),
      t('Só poeira e silêncio.'),
      t('O nicho espera o próximo morador.'),
      t('Nem uma costela sobrou.'),
      t('A vela acendeu para nada.'),
    ]
  },
  get prologo() {
    return t('Desça os degraus com cuidado. Eles estão sorrindo desde muito antes de você chegar.')
  },
  dado: DADO,
  quique: {
    n: 7,
    forma: 'cinza',
    cores: ['gold', 'fg3'],
    velocidade: [50, 140],
    vida: [0.4, 0.8],
    tamanho: [1.5, 3.5],
    gravidade: 380,
    espalha: 2.4,
  },
  mapa: {
    nevoa: { forma: 'escuridao', tinta: 'bg', alfa: 0.98, velocidade: 0.5, borda: 1.2 },
    poeira: {
      n: 10,
      forma: 'cinza',
      cores: ['fg3', 'gold'],
      velocidade: [20, 80],
      vida: [0.4, 0.8],
      tamanho: [1.5, 3],
      gravidade: 120,
      arrasto: 2.4,
    },
    rastro: { cor: 'gold', largura: 3, ms: 700 },
    ping: { cor: 'blood2', aneis: 3, ms: 1500 },
    aura: { cor: 'blood2', pulso: 2 },
  },
})
