import { t as traduz } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type { Manifesto, Rajada, Rotulos, SkinDado, TokenCor } from '@/immersion/types'
import ambiente from './ambient'
import cursor from './cursor'
import { marteloNaBigorna, portasDaFornalha } from './cinema'
import sons from './sounds'
import { transicoes } from './transitions'
import './theme.css'

/* ---------- PALAVRAS ---------- */

const rotulos: Rotulos = {
  get critico() {
    return traduz('Golpe perfeito')
  },
  get falha() {
    return traduz('A lâmina trincou')
  },
  get combate() {
    return traduz('Às armas!')
  },
  get vitoria() {
    return traduz('O aço esfria')
  },
  get nivel() {
    return traduz('Têmpera mais forte')
  },
  get queda() {
    return traduz('O martelo se cala')
  },
  get descanso() {
    return traduz('Fogo baixo')
  },
  get mensagem() {
    return traduz('Recado da oficina')
  },
  get carregando() {
    return traduz('Aquecendo o metal')
  },
  get despertando() {
    return traduz('Acendendo a forja')
  },
  get salvou() {
    return traduz('Forjado')
  },
}

/* ---------- PARTICULAS ---------- */

const FAISCAS: Rajada = {
  n: 40,
  forma: 'faisca',
  cores: ['gold2', 'blood2'],
  velocidade: [220, 560],
  vida: [0.4, 0.9],
  tamanho: [1.5, 3],
  gravidade: 520,
  arrasto: 2.2,
  brilho: true,
}
const ESTILHACOS: Rajada = {
  n: 22,
  forma: 'cinza',
  cores: ['fg3', 'line2', 'warn'],
  velocidade: [90, 280],
  vida: [0.7, 1.3],
  tamanho: [1.5, 4],
  gravidade: 620,
  arrasto: 1.4,
}
const BRASAS: Rajada = {
  n: 26,
  forma: 'brasa',
  cores: ['blood2', 'gold2'],
  velocidade: [30, 120],
  vida: [0.8, 1.6],
  tamanho: [2, 4],
  gravidade: -90,
  arrasto: 1.8,
}
const SUBIDA: Rajada = {
  n: 60,
  forma: 'faisca',
  cores: ['blood2', 'gold2', 'fg'],
  velocidade: [160, 420],
  vida: [0.9, 1.8],
  tamanho: [2, 4],
  gravidade: -60,
  arrasto: 1.6,
  direcao: -Math.PI / 2,
  espalha: 0.7,
}
const FUMO: Rajada = {
  n: 24,
  forma: 'cinza',
  cores: ['fg3', 'fg2'],
  velocidade: [40, 130],
  vida: [1, 2],
  tamanho: [1.5, 3],
  gravidade: -50,
  arrasto: 1.4,
}

/* ---------- DADO ---------- */

function texturaAco(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cor: (t: TokenCor, a?: number) => string,
): void {
  ctx.fillStyle = cor('bg4')
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 2) {
    const k = Math.sin(y * 0.37) * 0.5 + Math.sin(y * 0.11) * 0.5
    ctx.fillStyle = k > 0 ? cor('fg', 0.03 + k * 0.05) : cor('bg', 0.06 - k * 0.08)
    ctx.fillRect(0, y, w, 1)
  }
  const m = w * 0.07
  ctx.strokeStyle = cor('line2', 0.9)
  ctx.lineWidth = Math.max(1, w / 128)
  ctx.strokeRect(m, m, w - m * 2, h - m * 2)
  const r = Math.max(2, w / 40)
  for (const [x, y] of [
    [m * 1.8, m * 1.8],
    [w - m * 1.8, m * 1.8],
    [m * 1.8, h - m * 1.8],
    [w - m * 1.8, h - m * 1.8],
  ] as const) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r)
    g.addColorStop(0, cor('gold2'))
    g.addColorStop(0.6, cor('gold'))
    g.addColorStop(1, cor('bg3'))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

const dado: SkinDado = {
  corpo: 'bg4',
  corpo2: 'bg3',
  numero: 'gold2',
  borda: 'blood2',
  luz: 'blood2',
  rugosidade: 0.32,
  metal: 0.85,
  brilho: 0.3,
  textura: texturaAco,
}

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'cinza',
  materia: 'aco',
  revela: 'entalhe',
  ambiente,
  cursor,
  movimento: {
    entra: [0.16, 0.84, 0.3, 1.06],
    sai: [0.55, 0, 0.85, 0.35],
    enfase: [0.2, 1.35, 0.4, 1],
    micro: 0.14,
    base: 0.3,
    painel: 0.42,
    cinema: 2.2,
    mola: { stiffness: 520, damping: 34, mass: 0.8 },
  },
  transicoes,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'blood2', forca: 0.4 },
      rajada: FAISCAS,
      banner: (d) => ({
        titulo: rotulos.critico,
        sub: d.valor === undefined ? '' : String(d.valor),
        classe: 'acogolpe',
        ms: 1400,
      }),
      cinema: (palco, d, kit) => marteloNaBigorna(palco, d, kit, rotulos.critico),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.35 },
      tremor: 5,
      rajada: ESTILHACOS,
      banner: (d) => ({ titulo: rotulos.falha, sub: d.valor === undefined ? '' : String(d.valor), ms: 1400 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 3,
      abafa: 2400,
      banner: () => ({ titulo: rotulos.combate, ms: 1800 }),
      cinema: (palco, d, kit) => portasDaFornalha(palco, d, kit, rotulos.combate),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: FUMO,
      banner: () => ({ titulo: rotulos.vitoria, ms: 1600 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      rajada: { ...FAISCAS, n: 14, gravidade: 700 },
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: { ...BRASAS, cores: ['ok', 'blood2'] } },
    buff: { som: 'cura', rajada: { ...BRASAS, n: 16 } },
    debuff: { som: 'dano', rajada: { ...ESTILHACOS, n: 12, gravidade: 160, cores: ['blood2', 'fg3'] } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'blood2', forca: 0.35 },
      rajada: SUBIDA,
      onde: 'base',
      banner: (d) => ({ titulo: rotulos.nivel, sub: d.quem ?? '', ms: 2600 }),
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
      banner: (d) => (d.texto ? { titulo: d.texto, sub: rotulos.mensagem, classe: 'mensagem', ms: 6000 } : null),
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
      traduz('Precisa de uma ferramenta? Ctrl+K ou / abre a busca dentro da campanha.'),
      traduz('Removeu algo sem querer? Ctrl+Z desfaz enquanto o aviso estiver na tela.'),
      traduz('No mapa, R mede distâncias, V volta a mover e I marca um ponto para a mesa.'),
      traduz('Na ficha, Shift no + ou no − de uma barra anda de 5 em 5.'),
      traduz('No leitor de PDF, as setas do teclado viram as páginas.'),
      traduz('Para reordenar, arraste pelas três barrinhas; com o foco nelas, as setas também movem.'),
      traduz('O mestre dispara combate, descanso e mensagens pelo menu Momentos.'),
      traduz('Em Configurações › Imersão você escolhe o nível e desliga partículas, tremor ou clarões.'),
    ]
  },
  get vazio() {
    return [
      traduz('A bigorna está livre.'),
      traduz('Nada na bancada.'),
      traduz('O fogo espera pelo metal.'),
      traduz('Nenhuma peça pendurada na oficina.'),
      traduz('Só limalha no chão.'),
      traduz('O molde ainda está vazio.'),
    ]
  },
  get prologo() {
    return traduz('O fole sopra, o metal clareia: a forja espera pela primeira martelada.')
  },
  dado,
  quique: {
    n: 14,
    forma: 'faisca',
    cores: ['warn', 'gold2'],
    velocidade: [140, 320],
    vida: [0.25, 0.5],
    tamanho: [1, 3],
    gravidade: 600,
    espalha: 2.2,
    brilho: true,
  },
  mapa: {
    nevoa: { forma: 'fumaca', tinta: 'bg', alfa: 1, velocidade: 0.5, borda: 0.7 },
    poeira: {
      n: 10,
      forma: 'faisca',
      cores: ['fg3', 'blood2'],
      velocidade: [20, 80],
      vida: [0.3, 0.6],
      tamanho: [1.5, 2.5],
      gravidade: 40,
      arrasto: 3.2,
    },
    rastro: { cor: 'blood2', largura: 2, ms: 450 },
    ping: { cor: 'blood2', aneis: 3, ms: 1200 },
    aura: { cor: 'blood2', pulso: 1.2 },
  },
}

export default manifesto
