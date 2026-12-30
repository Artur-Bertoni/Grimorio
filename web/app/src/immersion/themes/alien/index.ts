import { t as traduz } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, SkinDado, TokenCor } from '@/immersion/types'
import ambiente from './ambient'
import { cenaCombate, cenaNivel, cenaSessao } from './cinema'
import cursor from './cursor'
import sons from './sounds'
import { transicoes } from './transitions'
import './theme.css'

/* ---------- RAJADAS ---------- */

const ESPOROS: Rajada = {
  n: 48,
  forma: 'ponto',
  cores: ['gold2', 'gold', 'blood2'],
  velocidade: [90, 320],
  vida: [0.9, 1.8],
  tamanho: [1.5, 3.5],
  gravidade: -70,
  arrasto: 2.4,
  brilho: true,
}
const MURCHA: Rajada = {
  n: 26,
  forma: 'bolha',
  cores: ['blood2', 'fg3'],
  velocidade: [40, 160],
  vida: [0.8, 1.5],
  tamanho: [2, 5],
  gravidade: 140,
  arrasto: 1.8,
}
const SEIVA: Rajada = {
  n: 28,
  forma: 'ponto',
  cores: ['ok', 'gold2'],
  velocidade: [60, 200],
  vida: [0.8, 1.5],
  tamanho: [1.5, 3],
  gravidade: -120,
  arrasto: 1.4,
  espalha: 1.4,
  brilho: true,
}
const FLORADA: Rajada = {
  n: 64,
  forma: 'anel',
  cores: ['gold2', 'blood2', 'ok'],
  velocidade: [100, 360],
  vida: [0.9, 1.7],
  tamanho: [2, 5],
  gravidade: -60,
  arrasto: 1.8,
}

/* ---------- DADO ---------- */

type Gerador = () => number

function semeado(semente: number): Gerador {
  let s = semente
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

function membrana(ctx: CanvasRenderingContext2D, w: number, h: number, cor: (t: TokenCor, a?: number) => string): void {
  const r = semeado(4271)
  const u = Math.max(1, w / 256)
  const fundo = ctx.createRadialGradient(w * 0.4, h * 0.35, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.7)
  fundo.addColorStop(0, cor('blood-dim', 0.5))
  fundo.addColorStop(1, cor('bg', 0))
  ctx.fillStyle = fundo
  ctx.fillRect(0, 0, w, h)
  ctx.lineWidth = u
  for (let i = 0; i < 26; i++) {
    const x = r() * w
    const y = r() * h
    const raio = (6 + r() * 18) * u
    ctx.strokeStyle = cor(i % 3 ? 'gold' : 'blood2', 0.32)
    ctx.beginPath()
    ctx.ellipse(x, y, raio, raio * (0.7 + r() * 0.3), r() * Math.PI, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = cor('gold2', 0.35)
    ctx.beginPath()
    ctx.arc(x + raio * 0.2, y - raio * 0.1, 1.4 * u, 0, Math.PI * 2)
    ctx.fill()
  }
}

const dado: SkinDado = {
  corpo: 'bg3',
  corpo2: 'blood-dim',
  numero: 'gold2',
  borda: 'blood2',
  rugosidade: 0.18,
  metal: 0.05,
  brilho: 0.9,
  transparencia: 0.3,
  luz: 'gold2',
  textura: membrana,
}

/* ---------- MANIFESTO ---------- */

const rotulos: Manifesto['rotulos'] = {
  get critico() {
    return traduz('Florada')
  },
  get falha() {
    return traduz('Colapso')
  },
  get combate() {
    return traduz('A colmeia desperta')
  },
  get vitoria() {
    return traduz('A ameaça foi absorvida')
  },
  get nivel() {
    return traduz('Mutação')
  },
  get queda() {
    return traduz('O pulso cessou')
  },
  get descanso() {
    return traduz('Casulo')
  },
  get mensagem() {
    return traduz('Sinal da colmeia')
  },
  get carregando() {
    return traduz('Germinando')
  },
  get despertando() {
    return traduz('Os esporos despertam')
  },
  get salvou() {
    return traduz('Absorvido')
  },
}

const valor = (v: number | undefined) => (v === undefined ? '' : String(v))

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'alien',
  materia: 'organico',
  revela: 'emerge',
  ambiente,
  movimento: {
    entra: [0.22, 1, 0.36, 1],
    sai: [0.55, 0, 0.75, 0.4],
    enfase: [0.34, 1.4, 0.64, 1],
    micro: 0.18,
    base: 0.36,
    painel: 0.5,
    cinema: 2.8,
    mola: { stiffness: 260, damping: 22, mass: 0.9 },
  },
  transicoes,
  cursor,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: ESPOROS,
      banner: (d) => ({ titulo: rotulos.critico, sub: valor(d.valor), classe: 'al-florada', ms: 1500 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.35 },
      tremor: 4,
      rajada: MURCHA,
      banner: (d) => ({ titulo: rotulos.falha, sub: valor(d.valor), classe: 'al-colapso', ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
      cinema: cenaSessao,
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood2', forca: 0.3 },
      tremor: 4,
      abafa: 2400,
      banner: () => ({ titulo: rotulos.combate, classe: 'al-colapso', ms: 1800 }),
      cinema: cenaCombate,
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: SEIVA,
      banner: () => ({ titulo: rotulos.vitoria, ms: 1600 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      rajada: { ...MURCHA, n: 12, velocidade: [40, 140] },
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: SEIVA },
    buff: { som: 'cura', rajada: { ...SEIVA, n: 18, cores: ['gold2', 'fg'] } },
    debuff: { som: 'dano', rajada: { ...MURCHA, n: 14, gravidade: 100 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: FLORADA,
      banner: (d) => ({ titulo: rotulos.nivel, sub: d.quem ?? '', classe: 'al-florada', ms: 2600 }),
      cinema: cenaNivel,
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem ?? rotulos.queda, sub: d.texto ?? rotulos.queda, solene: true, ms: 3600 }),
    },
    descanso: { som: 'descanso', clima: 'descanso', banner: () => ({ titulo: rotulos.descanso, ms: 2600 }) },
    mensagem: {
      som: 'mensagem',
      banner: (d) =>
        d.texto
          ? {
              titulo: d.texto,
              sub: d.privado ? traduz('Sinal só para você') : rotulos.mensagem,
              classe: 'mensagem',
              ms: 6000,
            }
          : null,
    },
    revela: { som: 'revela' },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos,
  get dicas() {
    return [
      traduz('Ctrl+K ou / abre a busca dentro da campanha.'),
      traduz('Removeu sem querer? Ctrl+Z desfaz por alguns segundos.'),
      traduz('No mapa, R mede a distância, V volta a mover e I escolhe o ping.'),
      traduz('Esc fecha a janela de cima; o Voltar do navegador também.'),
      traduz('Luz demais? Mais ações › Imersão troca a intensidade na hora.'),
      traduz('Clarões, tremor e cursor do tema desligam um a um em Configurações › Imersão.'),
      traduz('Arraste pelas três barrinhas para reordenar qualquer lista.'),
      traduz('Cada aba tem um tour: o botão ? ao lado do título o abre.'),
    ]
  },
  get vazio() {
    return [
      traduz('Nenhum esporo germinou aqui.'),
      traduz('O casulo está vazio.'),
      traduz('Só silêncio na colmeia.'),
      traduz('Nada cresceu por aqui ainda.'),
      traduz('A membrana não guarda nada.'),
      traduz('Terreno estéril, por enquanto.'),
    ]
  },
  get prologo() {
    return traduz('Sob a luz que pulsa, tudo aqui está vivo: até as paredes respiram.')
  },
  dado,
  quique: {
    n: 12,
    forma: 'ponto',
    cores: ['gold2', 'blood2'],
    velocidade: [60, 180],
    vida: [0.4, 0.8],
    tamanho: [1.5, 3],
    gravidade: -40,
    espalha: 2.6,
    brilho: true,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg', alfa: 1, velocidade: 0.8, borda: 0.7 },
    poeira: {
      n: 10,
      forma: 'ponto',
      cores: ['gold2', 'blood2'],
      velocidade: [20, 70],
      vida: [0.4, 0.8],
      tamanho: [1.5, 2.5],
      gravidade: -30,
      arrasto: 3,
    },
    rastro: { cor: 'gold2', largura: 2, ms: 520 },
    ping: { cor: 'blood2', aneis: 3, ms: 1400 },
    aura: { cor: 'gold2', pulso: 1.6 },
  },
}

export default manifesto
