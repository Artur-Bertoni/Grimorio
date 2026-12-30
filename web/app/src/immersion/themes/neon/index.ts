import { t as traduz } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, SkinDado, TokenCor } from '@/immersion/types'
import ambiente from './ambient'
import { cenaCombate, cenaNivel, cenaSessao } from './cinema'
import sons from './sounds'
import { transicoes } from './transitions'
import './theme.css'
import cursor from './cursor'

/* ---------- RAJADAS ---------- */

const PIXELS: Rajada = {
  n: 54,
  forma: 'pixel',
  cores: ['gold2', 'blood2', 'fg'],
  velocidade: [220, 600],
  vida: [0.5, 1.1],
  tamanho: [2, 4],
  gravidade: 260,
  arrasto: 2.2,
}
const PANE: Rajada = {
  n: 30,
  forma: 'pixel',
  cores: ['blood2', 'fg3'],
  velocidade: [60, 220],
  vida: [0.6, 1.3],
  tamanho: [2, 5],
  gravidade: 520,
  arrasto: 1.4,
}
const SUBIDA: Rajada = {
  n: 30,
  forma: 'traco',
  cores: ['gold2', 'ok'],
  velocidade: [90, 240],
  vida: [0.7, 1.4],
  tamanho: [1.5, 2.5],
  gravidade: -160,
  arrasto: 1.2,
  espalha: 1.2,
}
const DADOS: Rajada = {
  n: 70,
  forma: 'pixel',
  cores: ['gold2', 'gold', 'blood2'],
  velocidade: [120, 420],
  vida: [0.8, 1.6],
  tamanho: [2, 3.5],
  gravidade: -90,
  arrasto: 1.6,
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

const sinal = (r: Gerador) => (r() < 0.5 ? -1 : 1)

function trilha(
  ctx: CanvasRenderingContext2D,
  r: Gerador,
  u: number,
  x0: number,
  y0: number,
): { x: number; y: number } {
  let x = x0
  let y = y0
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (let k = 0; k < 3; k++) {
    const passo = (10 + r() * 30) * u
    x += passo * sinal(r)
    if (k % 2) y += passo * sinal(r)
    ctx.lineTo(x, y)
  }
  ctx.stroke()
  return { x, y }
}

function circuito(ctx: CanvasRenderingContext2D, w: number, h: number, cor: (t: TokenCor, a?: number) => string): void {
  const r = semeado(7331)
  const u = Math.max(1, w / 256)
  ctx.lineWidth = u * 1.2
  ctx.lineCap = 'square'
  for (let i = 0; i < 16; i++) {
    const x0 = r() * w
    const y0 = r() * h
    ctx.strokeStyle = cor(i % 4 ? 'gold' : 'blood2', 0.45)
    const { x, y } = trilha(ctx, r, u, x0, y0)
    ctx.fillStyle = cor('gold2', 0.6)
    ctx.fillRect(x - 2 * u, y - 2 * u, 4 * u, 4 * u)
  }
  ctx.fillStyle = cor('bg', 0.22)
  for (let y = 0; y < h; y += 4 * u) ctx.fillRect(0, y, w, u)
}

const dado: SkinDado = {
  corpo: 'bg3',
  corpo2: 'bg4',
  numero: 'gold2',
  borda: 'blood2',
  rugosidade: 0.25,
  metal: 0.4,
  brilho: 0.8,
  transparencia: 0.25,
  luz: 'gold2',
  textura: circuito,
}

/* ---------- MANIFESTO ---------- */

const rotulos: Manifesto['rotulos'] = {
  get critico() {
    return traduz('Sobrecarga')
  },
  get falha() {
    return traduz('Pane')
  },
  get combate() {
    return traduz('Alerta de combate')
  },
  get vitoria() {
    return traduz('Ameaça neutralizada')
  },
  get nivel() {
    return traduz('Atualização instalada')
  },
  get queda() {
    return traduz('Sinal perdido')
  },
  get descanso() {
    return traduz('Modo de espera')
  },
  get mensagem() {
    return traduz('Transmissão')
  },
  get carregando() {
    return traduz('Sincronizando')
  },
  get despertando() {
    return traduz('Religando a rede')
  },
  get salvou() {
    return traduz('Gravado')
  },
}

const valor = (v: number | undefined) => (v === undefined ? '' : String(v))

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'neon',
  materia: 'holograma',
  revela: 'embaralha',
  ambiente,
  movimento: {
    entra: [0.05, 0.85, 0.15, 1],
    sai: [0.6, 0, 1, 0.6],
    enfase: [0.9, 0, 0.1, 1],
    micro: 0.14,
    base: 0.28,
    painel: 0.38,
    cinema: 2.4,
    mola: { stiffness: 520, damping: 34, mass: 0.6 },
  },
  transicoes,
  cursor,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'gold2', forca: 0.4 },
      rajada: PIXELS,
      banner: (d) => ({ titulo: rotulos.critico, sub: valor(d.valor), classe: 'nx-glitch', ms: 1400 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood2', forca: 0.4 },
      tremor: 5,
      rajada: PANE,
      banner: (d) => ({ titulo: rotulos.falha, sub: valor(d.valor), classe: 'nx-glitch nx-pane', ms: 1400 }),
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
      banner: () => ({ titulo: rotulos.combate, classe: 'nx-glitch nx-alerta', ms: 1800 }),
      cinema: cenaCombate,
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: SUBIDA,
      banner: () => ({ titulo: rotulos.vitoria, ms: 1600 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.35 },
      tremor: 4,
      rajada: { ...PANE, n: 12, velocidade: [60, 180] },
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: SUBIDA },
    buff: { som: 'cura', rajada: { ...SUBIDA, n: 18, cores: ['gold2', 'fg'] } },
    debuff: { som: 'dano', rajada: { ...PANE, n: 14, gravidade: 160 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: DADOS,
      banner: (d) => ({ titulo: rotulos.nivel, sub: d.quem ?? '', ms: 2600 }),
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
              sub: d.privado ? traduz('Transmissão privada') : rotulos.mensagem,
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
      traduz('Atalho de rede: Ctrl+K ou / abre a busca dentro da campanha.'),
      traduz('Apagou sem querer? Ctrl+Z desfaz a remoção por alguns segundos.'),
      traduz('No mapa, R mede a distância, V volta a mover e I escolhe o ping.'),
      traduz('Esc fecha a janela de cima; o Voltar do navegador também.'),
      traduz('Sinal pesado demais? Mais ações › Imersão troca a intensidade na hora.'),
      traduz('Clarões, tremor e cursor do tema desligam um a um em Configurações › Imersão.'),
      traduz('Arraste pelas três barrinhas para reordenar qualquer lista.'),
      traduz('Cada aba tem um tour: o botão ? ao lado do título o abre.'),
    ]
  },
  get vazio() {
    return [
      traduz('Nenhum sinal neste setor.'),
      traduz('Diretório vazio.'),
      traduz('Só estática por aqui.'),
      traduz('Nada no buffer ainda.'),
      traduz('Canal aberto, nenhum dado.'),
      traduz('A varredura não achou nada.'),
    ]
  },
  get prologo() {
    return traduz('A chuva de dados não para: conecte-se e grave seu nome na rede.')
  },
  dado,
  quique: {
    n: 12,
    forma: 'pixel',
    cores: ['gold', 'blood2'],
    velocidade: [80, 200],
    vida: [0.3, 0.6],
    tamanho: [2, 4],
    gravidade: 200,
    espalha: 2.8,
    brilho: true,
  },
  mapa: {
    nevoa: { forma: 'estatica', tinta: 'bg', alfa: 1, velocidade: 1, borda: 0.6 },
    poeira: {
      n: 10,
      forma: 'pixel',
      cores: ['gold2', 'blood2'],
      velocidade: [30, 90],
      vida: [0.25, 0.5],
      tamanho: [1.5, 2.5],
      gravidade: 0,
      arrasto: 4,
    },
    rastro: { cor: 'gold2', largura: 2, ms: 450 },
    ping: { cor: 'blood2', aneis: 3, ms: 1200 },
    aura: { cor: 'gold2', pulso: 1.2 },
  },
}

export default manifesto
