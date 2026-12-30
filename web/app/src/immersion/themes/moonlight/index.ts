import { t as traduz } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, SkinDado, TokenCor } from '@/immersion/types'
import ambiente from './ambient'
import cursor from './cursor'
import { cinemaCritico, cinemaQueda, cinemaSessao } from './cinema'
import { sons } from './sounds'
import { transicoes } from './transitions'
import './theme.css'

/* ---------- RAJADAS ---------- */

const ESTRELAS: Rajada = {
  n: 36,
  forma: 'estrela',
  cores: ['gold2', 'gold', 'blood2'],
  velocidade: [60, 260],
  vida: [0.9, 1.8],
  tamanho: [1.2, 2.6],
  gravidade: -24,
  arrasto: 1.9,
}
const CADENTES: Rajada = {
  n: 16,
  forma: 'traco',
  cores: ['fg3', 'line2', 'blood2'],
  velocidade: [160, 380],
  vida: [0.6, 1.1],
  tamanho: [1.5, 2.5],
  gravidade: 260,
  arrasto: 0.8,
  direcao: Math.PI * 0.62,
  espalha: 1.1,
}
const POEIRA_PRATA: Rajada = {
  n: 22,
  forma: 'ponto',
  cores: ['gold2', 'blood2'],
  velocidade: [20, 90],
  vida: [1.1, 2.2],
  tamanho: [1, 2.2],
  gravidade: -40,
  arrasto: 1.2,
}
const VAGALUMES: Rajada = {
  n: 14,
  forma: 'ponto',
  cores: ['gold2', 'warn'],
  velocidade: [10, 40],
  vida: [1.6, 2.6],
  tamanho: [1.2, 2],
  gravidade: -12,
  arrasto: 0.9,
  direcao: -Math.PI / 2,
  espalha: 1.4,
}

/* ---------- DADO ---------- */

function textura(ctx: CanvasRenderingContext2D, w: number, h: number, cor: (t: TokenCor, a?: number) => string): void {
  let s = 7
  const aleat = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = cor('gold2', 0.12 + aleat() * 0.3)
    ctx.beginPath()
    ctx.arc(aleat() * w, aleat() * h, 0.4 + aleat() * 1.1, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = cor('gold2', 0.12)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(w * 0.15, h * 0.7)
  ctx.lineTo(w * 0.32, h * 0.52)
  ctx.lineTo(w * 0.5, h * 0.6)
  ctx.lineTo(w * 0.72, h * 0.34)
  ctx.stroke()
}

const dado: SkinDado = {
  corpo: 'bg4',
  corpo2: 'blood-dim',
  numero: 'gold2',
  borda: 'gold',
  rugosidade: 0.12,
  metal: 0.55,
  brilho: 0.6,
  transparencia: 0.25,
  luz: 'gold2',
  textura,
}

/* ---------- MANIFESTO ---------- */

const ROTULOS = {
  get critico() {
    return traduz('Lua cheia')
  },
  get falha() {
    return traduz('Eclipse')
  },
  get combate() {
    return traduz('Combate')
  },
  get vitoria() {
    return traduz('O céu se abre')
  },
  get nivel() {
    return traduz('Nova constelação')
  },
  get queda() {
    return traduz('Uma estrela se apaga')
  },
  get descanso() {
    return traduz('Sob o luar')
  },
  get mensagem() {
    return traduz('Recado ao luar')
  },
  get carregando() {
    return traduz('Contando as fases da lua')
  },
  get despertando() {
    return traduz('A lua se levanta')
  },
  get salvou() {
    return traduz('Guardado sob a lua')
  },
}

const valor = (v: number | undefined) => (v === undefined ? '' : String(v))

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'luar',
  materia: 'noite',
  revela: 'nevoa',
  ambiente,
  cursor,
  movimento: {
    entra: [0.22, 0.61, 0.24, 1],
    sai: [0.5, 0, 0.75, 0.2],
    enfase: [0.37, 0, 0.18, 1],
    micro: 0.18,
    base: 0.38,
    painel: 0.52,
    cinema: 3,
    mola: { stiffness: 150, damping: 26, mass: 1.1 },
  },
  transicoes,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: ESTRELAS,
      cinema: cinemaCritico,
      banner: (d) => ({ titulo: ROTULOS.critico, sub: valor(d.valor), ms: 1800 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 3,
      rajada: CADENTES,
      onde: 'topo',
      banner: (d) => ({ titulo: ROTULOS.falha, sub: valor(d.valor), ms: 1800 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      cinema: cinemaSessao,
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 3,
      abafa: 2400,
      banner: () => ({ titulo: ROTULOS.combate, sub: traduz('As nuvens cobrem a lua'), ms: 2000 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: POEIRA_PRATA,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.vitoria, sub: traduz('Fim do combate'), ms: 2000 }),
    },
    dano: { som: 'dano', flash: { cor: 'blood', forca: 0.25 }, tremor: 3 },
    cura: {
      som: 'cura',
      flash: { cor: 'gold2', forca: 0.18 },
      rajada: { ...POEIRA_PRATA, n: 18, cores: ['ok', 'gold2'] },
    },
    buff: { som: 'cura', rajada: { ...ESTRELAS, n: 14, velocidade: [30, 120] } },
    debuff: { som: 'dano', rajada: { ...CADENTES, n: 8, gravidade: 140 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold2', forca: 0.35 },
      rajada: { ...ESTRELAS, n: 64, velocidade: [80, 340] },
      banner: (d) => ({ titulo: ROTULOS.nivel, sub: d.quem ?? '', ms: 2800 }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      cinema: cinemaQueda,
      banner: (d) => ({ titulo: d.quem ?? '', sub: d.texto ?? ROTULOS.queda, solene: true, ms: 3600 }),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      rajada: VAGALUMES,
      onde: 'base',
      banner: () => ({ titulo: ROTULOS.descanso, sub: traduz('A lua segue suas fases'), ms: 2800 }),
    },
    mensagem: {
      som: 'mensagem',
      banner: (d) =>
        d.texto
          ? {
              titulo: d.texto,
              sub: d.privado ? traduz('{{mensagem}} · só para você', { mensagem: ROTULOS.mensagem }) : ROTULOS.mensagem,
              classe: 'mensagem',
              ms: 8000,
            }
          : null,
    },
    revela: { som: 'revela', rajada: { ...POEIRA_PRATA, n: 12 } },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min' },
  },
  rotulos: ROTULOS,
  get dicas() {
    return [
      traduz('Aperte / ou Ctrl+K para procurar, como quem segue uma estrela no escuro.'),
      traduz('Ctrl+Z desfaz a última ação enquanto o aviso ainda brilha.'),
      traduz('Remover não pergunta: você tem sete segundos para desfazer.'),
      traduz('No mapa, R abre a régua e I deixa um sinal de luz para a mesa.'),
      traduz('Na ficha, Shift com + ou − move a barra de cinco em cinco.'),
      traduz('O ? ao lado do título de cada aba acende o caminho com um tour.'),
      traduz('Na sessão, Momentos chama um descanso para toda a mesa, e a lua corre suas fases.'),
      traduz('Configurações › Imersão escolhe entre Épico, Equilibrado, Mínimo e Desligado.'),
      traduz('Arraste pelas três barrinhas para mudar a ordem das coisas.'),
    ]
  },
  get vazio() {
    return [
      traduz('Nenhuma estrela neste canto do céu.'),
      traduz('Só o luar, por enquanto.'),
      traduz('O céu aqui ainda está limpo.'),
      traduz('Nada além de nuvens passando.'),
      traduz('Esta constelação ainda não tem estrelas.'),
      traduz('A noite guarda espaço para mais.'),
    ]
  },
  get prologo() {
    return traduz('A lua acompanha cada passo: siga a luz prateada e veja o que a noite revela.')
  },
  dado,
  quique: {
    n: 10,
    forma: 'estrela',
    cores: ['fg', 'gold2'],
    velocidade: [50, 140],
    vida: [0.5, 0.9],
    tamanho: [2, 4],
    gravidade: -40,
    espalha: 2.6,
    brilho: true,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg', alfa: 0.96, velocidade: 0.55, borda: 1.4 },
    poeira: {
      n: 10,
      forma: 'ponto',
      cores: ['gold2', 'fg3'],
      velocidade: [15, 60],
      vida: [0.5, 0.9],
      tamanho: [1, 2.2],
      gravidade: -20,
      arrasto: 2.6,
    },
    rastro: { cor: 'gold2', largura: 2, ms: 800 },
    ping: { cor: 'gold2', aneis: 3, ms: 1800 },
    aura: { cor: 'gold2', pulso: 2.6 },
  },
}

export default manifesto
