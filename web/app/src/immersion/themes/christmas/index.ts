import { t } from '@/shared/i18n/i18n'
import { DICAS, mundo } from '@/immersion/kit/manifest'
import type { Rajada, SkinDado } from '@/immersion/types'
import ambiente from './ambient'
import { critico, nivel } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { MOVIMENTO, TRANSICOES } from './transitions'
import './theme.css'

const BRILHOS: Rajada = {
  n: 44,
  forma: 'estrela',
  cores: ['gold2', 'fg', 'blood2'],
  velocidade: [110, 360],
  vida: [0.9, 1.7],
  tamanho: [2, 5],
  gravidade: 90,
  arrasto: 1.4,
  espalha: 3.1,
  brilho: true,
}
const NEVE: Rajada = {
  n: 30,
  forma: 'ponto',
  cores: ['fg', 'fg2'],
  velocidade: [60, 200],
  vida: [1, 2],
  tamanho: [2, 5],
  gravidade: 130,
  arrasto: 1.6,
}
const LUZINHAS: Rajada = {
  n: 24,
  forma: 'ponto',
  cores: ['ok', 'gold2'],
  velocidade: [30, 110],
  vida: [1, 1.9],
  tamanho: [1.5, 3.5],
  gravidade: -80,
  arrasto: 1.3,
  brilho: true,
}
const GELO: Rajada = {
  n: 16,
  forma: 'traco',
  cores: ['fg', 'blood2'],
  velocidade: [140, 330],
  vida: [0.4, 0.8],
  tamanho: [2, 4],
  gravidade: 380,
  arrasto: 1.4,
}

/* ---------- DADO: ENFEITE DE VIDRO VERMELHO ---------- */

const DADO: SkinDado = {
  corpo: 'blood',
  corpo2: 'blood-dim',
  numero: 'gold2',
  borda: 'gold',
  rugosidade: 0.16,
  metal: 0.35,
  brilho: 0.14,
  luz: 'gold2',
  textura(ctx, w, h, cor) {
    ctx.save()
    ctx.strokeStyle = cor('gold2', 0.3)
    ctx.lineWidth = Math.max(1, w / 260)
    for (const y of [0.2, 0.8]) {
      ctx.beginPath()
      for (let x = 0; x <= 16; x++) {
        const py = h * y + (x % 2 ? 1 : -1) * h * 0.018
        if (x) ctx.lineTo((x / 16) * w, py)
        else ctx.moveTo(0, py)
      }
      ctx.stroke()
    }
    ctx.fillStyle = cor('fg', 0.16)
    for (let i = 0; i < 26; i++) {
      ctx.beginPath()
      ctx.arc((((i * 61) % 100) / 100) * w, (((i * 37) % 100) / 100) * h, w / 220, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  },
}

/* ---------- MANIFESTO ---------- */

const rotulos = {
  get critico() {
    return t('Noite feliz')
  },
  get falha() {
    return t('Carvão na meia')
  },
  get combate() {
    return t('A nevasca chegou')
  },
  get vitoria() {
    return t('Paz na vila')
  },
  get nivel() {
    return t('Presente adiantado')
  },
  get queda() {
    return t('A última vela se apaga')
  },
  get descanso() {
    return t('Junto da lareira')
  },
  get mensagem() {
    return t('Um cartão de Natal')
  },
  get carregando() {
    return t('Acendendo as luzes')
  },
  get despertando() {
    return t('Acendendo as luzes')
  },
  get salvou() {
    return t('Embrulhado com laço')
  },
}

export default mundo({
  id: 'natal',
  materia: 'neve',
  revela: 'nevoa',
  movimento: MOVIMENTO,
  ambiente,
  transicoes: TRANSICOES,
  cursor,
  sons,
  rotulos,
  rajadas: { critico: BRILHOS, falha: NEVE, vida: LUZINHAS, golpe: GELO },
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
      t('Uma sessão de fim de ano pede lareira, neve e um vilão que odeia guizos.'),
      t('O melhor presente para a mesa é a data da próxima sessão marcada na Agenda.'),
    ]
  },
  get vazio() {
    return [
      t('A meia ainda está vazia.'),
      t('Nem um pacote embaixo da árvore.'),
      t('Só neve por aqui.'),
      t('O trenó não passou ainda.'),
      t('A lareira espera companhia.'),
    ]
  },
  get prologo() {
    return t('A neve cobriu a estrada, mas há luz em todas as janelas da vila. Entre, a mesa está posta.')
  },
  dado: DADO,
  quique: {
    n: 7,
    forma: 'ponto',
    cores: ['fg', 'fg2'],
    velocidade: [40, 130],
    vida: [0.5, 1],
    tamanho: [1.5, 3.5],
    gravidade: 160,
    espalha: 2.4,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg2', alfa: 0.96, velocidade: 0.8, borda: 1.4 },
    poeira: {
      n: 10,
      forma: 'ponto',
      cores: ['fg', 'fg2'],
      velocidade: [20, 80],
      vida: [0.5, 1],
      tamanho: [1.5, 3],
      gravidade: 90,
      arrasto: 2.2,
    },
    rastro: { cor: 'gold2', largura: 3, ms: 800 },
    ping: { cor: 'gold2', aneis: 3, ms: 1500 },
    aura: { cor: 'blood2', pulso: 1.6 },
  },
})
