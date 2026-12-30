import { t } from '@/shared/i18n/i18n'
import { DICAS, mundo } from '@/immersion/kit/manifest'
import type { Rajada, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { critico, nivel } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

const FOGOS: Rajada = {
  n: 54,
  forma: 'faisca',
  cores: ['gold2', 'gold', 'blood2'],
  velocidade: [180, 520],
  vida: [0.8, 1.6],
  tamanho: [2, 4.5],
  gravidade: 220,
  arrasto: 1.6,
  espalha: 3.14,
  brilho: true,
}
const CONFETE: Rajada = {
  n: 26,
  forma: 'papel',
  cores: ['gold', 'blood2', 'fg3'],
  velocidade: [70, 230],
  vida: [1, 2],
  tamanho: [3, 6],
  gravidade: 170,
  arrasto: 1.8,
}
const BOLHAS: Rajada = {
  n: 22,
  forma: 'bolha',
  cores: ['gold2', 'gold'],
  velocidade: [30, 110],
  vida: [1, 1.9],
  tamanho: [2, 5],
  gravidade: -100,
  arrasto: 1.3,
  brilho: true,
}
const LASCAS: Rajada = {
  n: 16,
  forma: 'traco',
  cores: ['gold2', 'fg'],
  velocidade: [150, 340],
  vida: [0.35, 0.8],
  tamanho: [2, 4],
  gravidade: 320,
  arrasto: 1.4,
}

/* ---------- DADO: CRISTAL AZUL COM FOLHA DE OURO ---------- */

const DADO: SkinDado = {
  corpo: 'blood',
  corpo2: 'bg3',
  numero: 'gold2',
  borda: 'gold2',
  rugosidade: 0.12,
  metal: 0.5,
  brilho: 0.18,
  luz: 'gold2',
  textura(ctx, w, h, cor) {
    ctx.save()
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = cor(i % 3 ? 'gold2' : 'fg', 0.18 + ((i * 7) % 10) / 40)
      const x = (((i * 67) % 101) / 101) * w
      const y = (((i * 43) % 97) / 97) * h
      const r = w * (0.002 + ((i * 13) % 7) / 1800)
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  },
}

/* ---------- MANIFESTO ---------- */

const rotulos = {
  get critico() {
    return t('Meia-noite em ponto')
  },
  get falha() {
    return t('O rojão falhou')
  },
  get combate() {
    return t('Contagem regressiva')
  },
  get vitoria() {
    return t('Brinde aos vivos')
  },
  get nivel() {
    return t('Feliz nível novo')
  },
  get queda() {
    return t('A última badalada')
  },
  get descanso() {
    return t('Primeira manhã do ano')
  },
  get mensagem() {
    return t('Um voto de Ano Novo')
  },
  get carregando() {
    return t('Contando os segundos')
  },
  get despertando() {
    return t('Contando os segundos')
  },
  get salvou() {
    return t('Na lista de resoluções')
  },
}

export default mundo({
  id: 'anonovo',
  materia: 'festa',
  revela: 'emerge',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  rotulos,
  rajadas: { critico: FOGOS, falha: CONFETE, vida: BOLHAS, golpe: LASCAS },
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
      t('Resolução para o ano: marcar a próxima sessão antes de levantar da mesa.'),
      t('Um salto de um ano na história deixa todo mundo com algo novo para contar.'),
    ]
  },
  get vazio() {
    return [
      t('O ano mal começou por aqui.'),
      t('A taça ainda está vazia.'),
      t('Só confete no chão.'),
      t('A lista de resoluções está em branco.'),
      t('Falta alguém puxar a contagem.'),
    ]
  },
  get prologo() {
    return t('Dez, nove, oito... A cidade inteira olha para o céu. O que você quer contar no ano que vem?')
  },
  dado: DADO,
  quique: {
    n: 7,
    forma: 'faisca',
    cores: ['gold2', 'gold'],
    velocidade: [60, 170],
    vida: [0.4, 0.8],
    tamanho: [1.5, 3],
    gravidade: 220,
    espalha: 2.4,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg', alfa: 0.97, velocidade: 0.8, borda: 1.3 },
    poeira: {
      n: 10,
      forma: 'faisca',
      cores: ['gold2', 'gold'],
      velocidade: [20, 90],
      vida: [0.4, 0.8],
      tamanho: [1.5, 3],
      gravidade: 60,
      arrasto: 2.2,
    },
    rastro: { cor: 'gold2', largura: 3, ms: 700 },
    ping: { cor: 'gold2', aneis: 3, ms: 1400 },
    aura: { cor: 'gold2', pulso: 1.5 },
  },
})
