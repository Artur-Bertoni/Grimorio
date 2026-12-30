import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Particula, Rajada } from '@/immersion/types'
import ambiente from './ambient'
import { cinemaCombate, cinemaSessao } from './cinema'
import sons from './sounds'
import { aviso, janela, tela, travessia } from './transitions'
import './theme.css'
import cursor from './cursor'
import { ligaEscorrido } from './drip'

ligaEscorrido()

/* ---------- GOTAS ---------- */

function desenhaGota(ctx: CanvasRenderingContext2D, p: Particula, f: number): void {
  const v = Math.hypot(p.vx, p.vy)
  const estica = 1 + Math.min(2.2, v / 260)
  ctx.globalAlpha = Math.min(1, f * 1.6) * 0.92
  ctx.fillStyle = p.cor
  ctx.translate(p.x, p.y)
  ctx.rotate(Math.atan2(p.vy, p.vx))
  ctx.beginPath()
  ctx.ellipse(0, 0, p.tam * estica, p.tam, 0, 0, Math.PI * 2)
  ctx.fill()
}

const RESPINGO: Rajada = {
  n: 22,
  forma: 'gota',
  cores: ['blood', 'blood2', 'blood-dim'],
  velocidade: [120, 420],
  vida: [0.7, 1.4],
  tamanho: [1.5, 4],
  gravidade: 900,
  arrasto: 1.8,
  desenha: desenhaGota,
}
const JORRO: Rajada = {
  ...RESPINGO,
  n: 40,
  velocidade: [260, 620],
  direcao: -Math.PI / 2,
  espalha: Math.PI * 0.9,
  gravidade: 760,
  vida: [0.9, 1.7],
}
const CHUVA: Rajada = {
  n: 30,
  forma: 'gota',
  cores: ['blood-dim', 'blood', 'fg3'],
  velocidade: [40, 140],
  direcao: Math.PI / 2,
  espalha: 0.3,
  vida: [1.2, 2.2],
  tamanho: [1.5, 3.5],
  gravidade: 420,
  arrasto: 0.6,
  desenha: desenhaGota,
}
const NEVOA: Rajada = {
  n: 14,
  forma: 'fumaca',
  cores: ['blood-dim', 'line2'],
  velocidade: [10, 50],
  vida: [1.5, 2.6],
  tamanho: [6, 12],
  gravidade: -30,
  arrasto: 1,
}
const VIDA: Rajada = {
  n: 26,
  forma: 'ponto',
  cores: ['ok', 'fg2'],
  velocidade: [30, 110],
  vida: [0.9, 1.8],
  tamanho: [1.5, 3],
  gravidade: -70,
  arrasto: 1.3,
}
const SUBIDA: Rajada = {
  n: 46,
  forma: 'ponto',
  cores: ['blood2', 'fg2', 'blood'],
  velocidade: [60, 220],
  vida: [1, 2],
  tamanho: [1.5, 3.5],
  gravidade: -90,
  arrasto: 1.2,
}

const valor = (n?: number) => (n === undefined ? '' : String(n))

/* ---------- O TEMA ---------- */

const ROTULOS = {
  get critico() {
    return t('O sangue ferve')
  },
  get falha() {
    return t('O sangue gela')
  },
  get combate() {
    return t('Que o sangue corra')
  },
  get vitoria() {
    return t('O sangue assenta')
  },
  get nivel() {
    return t('Sangue novo')
  },
  get queda() {
    return t('Tombou')
  },
  get descanso() {
    return t('O coração desacelera')
  },
  get mensagem() {
    return t('Um sussurro')
  },
  get carregando() {
    return t('Carregando, gota a gota')
  },
  get despertando() {
    return t('O coração volta a bater')
  },
  get salvou() {
    return t('Selado')
  },
}

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'sangue',
  materia: 'carne',
  revela: 'escorre',
  ambiente,
  movimento: {
    entra: [0.55, 0, 0.2, 1],
    sai: [0.6, 0, 0.85, 0.4],
    enfase: [0.7, 0, 0.15, 1],
    micro: 0.18,
    base: 0.42,
    painel: 0.56,
    cinema: 3.2,
    mola: { stiffness: 150, damping: 26, mass: 1.6 },
  },
  transicoes: { tela, janela, aviso, travessia },
  cursor,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:critico': {
      som: 'max',
      flash: { cor: 'blood2', forca: 0.35 },
      rajada: JORRO,
      banner: (d) => ({ titulo: ROTULOS.critico, sub: valor(d.valor), ms: 1500 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood-dim', forca: 0.3 },
      tremor: 4,
      rajada: CHUVA,
      onde: 'topo',
      banner: (d) => ({ titulo: ROTULOS.falha, sub: valor(d.valor), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
      cinema: cinemaSessao,
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      abafa: 2600,
      banner: () => ({ titulo: ROTULOS.combate, ms: 1800 }),
      cinema: cinemaCombate(ROTULOS.combate),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: NEVOA,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.vitoria, ms: 1700 }),
    },
    dano: { som: 'dano', flash: { cor: 'blood', forca: 0.35 }, tremor: 4, rajada: { ...RESPINGO, n: 16 } },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: VIDA },
    buff: { som: 'cura', rajada: { ...SUBIDA, n: 16 } },
    debuff: { som: 'dano', rajada: { ...CHUVA, n: 12 }, onde: 'topo' },
    nivel: {
      som: 'nivel',
      flash: { cor: 'blood2', forca: 0.3 },
      rajada: SUBIDA,
      onde: 'base',
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2600 }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4200,
      banner: (d) => ({ titulo: d.quem || ROTULOS.queda, sub: d.texto ?? '', solene: true, ms: 3600 }),
    },
    descanso: { som: 'descanso', clima: 'descanso', banner: () => ({ titulo: ROTULOS.descanso, ms: 2600 }) },
    mensagem: {
      som: 'mensagem',
      banner: (d) => (d.texto ? { titulo: d.texto, sub: ROTULOS.mensagem, classe: 'mensagem', ms: 7000 } : null),
    },
    revela: { som: 'revela' },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos: ROTULOS,
  get dicas() {
    return [
      t('Ctrl+K ou / abre a busca de dentro de uma campanha.'),
      t('Ctrl+Z desfaz o que acabou de sair, enquanto o aviso ainda está na tela.'),
      t('Cada bloco tem o próprio lápis: o texto vira campo ali mesmo.'),
      t('Para mudar a ordem, arraste pelas três barrinhas.'),
      t('No mapa, R mede a distância e I marca um ponto para a mesa.'),
      t('O mestre pode levar a visão de todos até um ponto do mapa.'),
      t('Esc, Espaço ou um clique encerram uma cena de momento.'),
      t('O que não salvou fica guardado no aparelho até voltar a gravar.'),
      t('Configurações › Imersão deixa os efeitos mais leves ou mais intensos.'),
    ]
  },
  get vazio() {
    return [
      t('Nenhuma gota por aqui ainda.'),
      t('O cálice está vazio.'),
      t('Só o eco de um coração.'),
      t('Nada sangrou nesta página ainda.'),
      t('Silêncio e pedra fria.'),
      t('Ainda não há rastro.'),
    ]
  },
  get prologo() {
    return t('Há um coração batendo sob a mesa. Sente-se e escute.')
  },
  dado: {
    corpo: 'blood-dim',
    corpo2: 'blood',
    numero: 'fg',
    borda: 'blood2',
    rugosidade: 0.25,
    metal: 0.05,
    brilho: 0.5,
    transparencia: 0.12,
    luz: 'blood2',
    textura(ctx, w, h, cor) {
      ctx.lineCap = 'round'
      for (let i = 0; i < 9; i++) {
        let x = Math.random() * w
        let y = Math.random() * h
        let ang = Math.random() * Math.PI * 2
        ctx.strokeStyle = cor(i % 3 ? 'bg' : 'blood', 0.45)
        ctx.lineWidth = 0.8 + Math.random() * 1.6
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let k = 0; k < 7; k++) {
          ang += (Math.random() - 0.5) * 1.1
          x += Math.cos(ang) * w * 0.06
          y += Math.sin(ang) * h * 0.06
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    },
  },
  quique: {
    n: 12,
    forma: 'gota',
    cores: ['blood', 'blood2'],
    velocidade: [90, 220],
    vida: [0.4, 0.8],
    tamanho: [2, 4],
    gravidade: 700,
    espalha: 2.4,
  },
  mapa: {
    nevoa: { forma: 'escuridao', tinta: 'blood-dim', alfa: 1, velocidade: 0.6, borda: 1.4 },
    poeira: {
      n: 10,
      forma: 'gota',
      cores: ['blood', 'blood-dim'],
      velocidade: [30, 90],
      vida: [0.4, 0.8],
      tamanho: [1.5, 3],
      gravidade: 260,
      arrasto: 2.4,
      desenha: desenhaGota,
    },
    rastro: { cor: 'blood', largura: 4, ms: 900 },
    ping: { cor: 'blood2', aneis: 2, ms: 1800 },
    aura: { cor: 'blood2', pulso: 1.15 },
  },
}

export default manifesto
