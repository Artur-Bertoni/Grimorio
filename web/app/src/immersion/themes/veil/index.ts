import { t } from '@/shared/i18n/i18n'
import type { Direcao } from '@/shared/navigation/routes'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type {
  ContextoTransicao,
  Curva,
  DadosEvento,
  Manifesto,
  Movimento,
  Particula,
  Rajada,
  SkinDado,
} from '@/immersion/types'
import ambiente from './ambient'
import cursor from './cursor'
import { cartaVirada, cortinaDoCapitulo } from './cinema'
import sons from './sounds'
import './theme.css'

/* ---------- MOVIMENTO ---------- */

const movimento: Movimento = {
  entra: [0.25, 0.8, 0.25, 1],
  sai: [0.5, 0, 0.75, 0.25],
  enfase: [0.3, 1.22, 0.45, 1],
  micro: 0.18,
  base: 0.38,
  painel: 0.52,
  cinema: 3,
  mola: { stiffness: 150, damping: 20, mass: 1.15 },
}

const bz = (c: Curva) => `cubic-bezier(${c.join(',')})`
const ms = (s: number) => Math.round(s * 1000)

/* ---------- TRANSICOES ---------- */

function deslocamento(dir: Direcao, k: number): string {
  switch (dir.tipo) {
    case 'lado':
      return `translateX(${dir.sinal * 28 * k}px)`
    case 'dentro':
      return `translateY(${10 * k}px) scale(${1 - 0.025 * k})`
    case 'fora':
      return `scale(${1 + 0.02 * k})`
    default:
      return `translateY(${12 * k}px)`
  }
}

function saida(dir: Direcao): string {
  switch (dir.tipo) {
    case 'lado':
      return `translateX(${dir.sinal * -18}px)`
    case 'dentro':
      return 'scale(1.015)'
    case 'fora':
      return 'translateY(8px) scale(.98)'
    default:
      return 'none'
  }
}

function abertura(dir: Direcao): string {
  if (dir.tipo !== 'lado') return 'inset(0 50% 0 50%)'
  return dir.sinal > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'
}

function cortina(veu: HTMLElement, c: ContextoTransicao): Animation[] {
  if (c.dir.tipo === 'nenhuma') return []
  const total = Math.min(600, c.atraso + ms(c.mov.base))
  const pico = Math.max(0.15, Math.min(0.5, c.atraso / total))
  return [
    veu.animate(
      [
        { opacity: 0, clipPath: 'inset(0 0 0 0)' },
        { opacity: 0.5, clipPath: 'inset(0 0 0 0)', offset: pico },
        { opacity: 0, clipPath: abertura(c.dir) },
      ],
      { duration: total, easing: bz(c.mov.entra) },
    ),
  ]
}

function pontoDeOrigem(caixa: HTMLElement, o: DOMRect | null): string {
  if (!o || o.width <= 0) return 'translate(0px, 0px) '
  const f = caixa.getBoundingClientRect()
  const dx = (o.left + o.width / 2 - (f.left + f.width / 2)) * 0.3
  const dy = (o.top + o.height / 2 - (f.top + f.height / 2)) * 0.3
  return `translate(${Math.round(dx)}px, ${Math.round(dy)}px) `
}

const transicoes: Manifesto['transicoes'] = {
  tela: {
    entra: (el, c) =>
      el.animate(
        [
          { opacity: 0, transform: deslocamento(c.dir, 1), filter: c.intensidade === 'epico' ? 'blur(5px)' : 'none' },
          { opacity: 1, transform: 'none', filter: 'none' },
        ],
        { duration: ms(c.mov.painel), delay: c.atraso, easing: bz(c.mov.entra), fill: 'backwards' },
      ),
    sai: (el, c) =>
      el.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: saida(c.dir) },
        ],
        { duration: ms(c.mov.painel * 0.6), easing: bz(c.mov.sai), fill: 'forwards' },
      ),
    cortina,
  },
  janela: {
    entra: (caixa, c) => {
      const doc = c.documento
      const p = doc ? 'perspective(2200px) ' : 'perspective(1400px) '
      const origem = doc ? 'left center' : 'center'
      return caixa.animate(
        [
          {
            opacity: 0,
            transformOrigin: origem,
            transform: p + pontoDeOrigem(caixa, c.origem) + `rotateY(${doc ? -70 : 80}deg) scale(.92)`,
            filter: c.intensidade === 'epico' ? 'blur(3px)' : 'none',
          },
          { opacity: 1, offset: 0.35 },
          {
            opacity: 1,
            transformOrigin: origem,
            transform: p + 'translate(0px, 0px) rotateY(0deg) scale(1)',
            filter: 'none',
          },
        ],
        { duration: ms(doc ? c.mov.painel : c.mov.base), easing: bz(c.mov.enfase), fill: 'backwards' },
      )
    },
    sai: (caixa, c) => {
      const doc = c.documento
      const p = doc ? 'perspective(2200px) ' : 'perspective(1400px) '
      const origem = doc ? 'left center' : 'center'
      return caixa.animate(
        [
          { opacity: 1, transformOrigin: origem, transform: p + 'rotateY(0deg) scale(1)' },
          { opacity: 0, transformOrigin: origem, transform: p + `rotateY(${doc ? -60 : -75}deg) scale(.94)` },
        ],
        { duration: ms(c.mov.base * 0.7), easing: bz(c.mov.sai), fill: 'forwards' },
      )
    },
  },
  aviso: {
    entra: (el, c) =>
      el.animate(
        [
          { opacity: 0, transform: 'perspective(800px) translateY(1.5rem) rotateY(75deg) rotate(-4deg)' },
          { opacity: 1, offset: 0.4 },
          { opacity: 1, transform: 'perspective(800px) translateY(0) rotateY(0deg) rotate(0deg)' },
        ],
        { duration: ms(c.mov.base), easing: bz(c.mov.enfase), fill: 'backwards' },
      ),
  },
  travessia: {
    sai: () => [
      { opacity: 1, filter: 'blur(0)', transform: 'none' },
      { opacity: 0, filter: 'blur(10px)', transform: 'scale(1.04)' },
    ],
    entra: () => [
      { opacity: 0.6, clipPath: 'inset(0 50% 0 50%)' },
      { opacity: 1, clipPath: 'inset(0 0% 0 0%)' },
    ],
    ms: 1000,
  },
}

/* ---------- RAJADAS ---------- */

function brilhoIris(ctx: CanvasRenderingContext2D, p: Particula, f: number): void {
  const s = p.tam * 2.2
  ctx.globalAlpha = Math.min(1, f * 1.5)
  ctx.fillStyle = p.cor
  ctx.translate(p.x, p.y)
  ctx.rotate(p.ang * 0.25)
  ctx.beginPath()
  ctx.moveTo(0, -s)
  ctx.quadraticCurveTo(0, 0, s, 0)
  ctx.quadraticCurveTo(0, 0, 0, s)
  ctx.quadraticCurveTo(0, 0, -s, 0)
  ctx.quadraticCurveTo(0, 0, 0, -s)
  ctx.fill()
}

const IRIS: Rajada = {
  n: 44,
  forma: 'estrela',
  cores: ['blood2', 'ok', 'fg', 'gold2'],
  velocidade: [60, 240],
  vida: [1, 2],
  tamanho: [1.4, 3.2],
  gravidade: -50,
  arrasto: 1.8,
  desenha: brilhoIris,
}
const CURA: Rajada = {
  ...IRIS,
  n: 24,
  cores: ['ok', 'fg', 'blood2'],
  velocidade: [30, 110],
  vida: [1, 1.8],
  tamanho: [1.2, 2.6],
  gravidade: -90,
  arrasto: 1.4,
}
const BRUMA: Rajada = {
  n: 20,
  forma: 'fumaca',
  cores: ['blood-dim', 'blood', 'fg3'],
  velocidade: [20, 90],
  vida: [1.2, 2.2],
  tamanho: [6, 14],
  gravidade: 25,
  arrasto: 1.5,
}
const RUNAS: Rajada = {
  n: 16,
  forma: 'runa',
  cores: ['blood2', 'blood'],
  velocidade: [15, 60],
  vida: [1.4, 2.2],
  tamanho: [3, 5],
  gravidade: 0,
  arrasto: 1,
}

const comValor = (rot: string, d: DadosEvento) => (d.valor === undefined ? rot : rot + ' · ' + d.valor)

/* ---------- DADO ---------- */

const dado: SkinDado = {
  corpo: 'blood-dim',
  corpo2: 'blood',
  numero: 'gold2',
  borda: 'blood2',
  rugosidade: 0.12,
  metal: 0.05,
  brilho: 0.6,
  transparencia: 0.35,
  luz: 'blood2',
  textura: (ctx, w, h, cor) => {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.6)
    g.addColorStop(0, cor('blood2', 0.35))
    g.addColorStop(0.6, cor('blood', 0.15))
    g.addColorStop(1, cor('blood-dim', 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = Math.max(1, w * 0.006)
    ctx.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      const y = h * (0.15 + i * 0.14)
      ctx.strokeStyle = cor(i % 2 ? 'ok' : 'fg', 0.1)
      ctx.beginPath()
      ctx.moveTo(-w * 0.05, y)
      ctx.bezierCurveTo(w * 0.3, y - h * 0.18, w * 0.6, y + h * 0.2, w * 1.05, y - h * 0.05)
      ctx.stroke()
    }
  },
}

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'veu',
  materia: 'seda',
  revela: 'nevoa',
  movimento,
  ambiente,
  cursor,
  transicoes,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'blood2', forca: 0.35 },
      rajada: IRIS,
      banner: (d) => ({ titulo: t('O destino sorri'), sub: comValor(t('Crítico'), d), ms: 1600 }),
      get cinema() {
        return cartaVirada(t('O destino sorri'), t('Crítico'), 0)
      },
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 3,
      rajada: BRUMA,
      banner: (d) => ({ titulo: t('O véu se fecha'), sub: comValor(t('Falha'), d), ms: 1500 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
      cinema: cortinaDoCapitulo,
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 3,
      abafa: 2400,
      rajada: RUNAS,
      onde: 'bordas',
      banner: () => ({ titulo: t('Confronto'), sub: t('O véu se rasga'), ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: { ...IRIS, n: 30, gravidade: -110 },
      onde: 'base',
      banner: () => ({ titulo: t('A névoa assenta'), sub: t('Fim do combate'), ms: 1600 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.25 },
      tremor: 3,
      rajada: { ...BRUMA, n: 10, tamanho: [4, 9] },
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.2 }, rajada: CURA },
    buff: { som: 'cura', rajada: { ...CURA, n: 16, cores: ['blood2', 'fg', 'ok'] } },
    debuff: { som: 'dano', rajada: { ...BRUMA, n: 12, gravidade: 60 } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'blood2', forca: 0.3 },
      rajada: { ...IRIS, n: 70, gravidade: -70 },
      banner: (d) => ({
        titulo: t('Novo arcano'),
        sub: d.quem ? t('{{quem}} subiu de nível', { quem: d.quem }) : t('Subiu de nível'),
        ms: 2600,
      }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({
        titulo: d.quem ?? t('Atravessou o véu'),
        sub: d.texto ?? (d.quem ? t('Atravessou o véu') : ''),
        solene: true,
        ms: 3600,
      }),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      banner: () => ({ titulo: t('Repouso na névoa'), sub: t('Descanso'), ms: 2600 }),
    },
    mensagem: {
      som: 'mensagem',
      banner: (d) =>
        d.texto
          ? {
              titulo: d.texto,
              sub: d.privado ? t('Um sussurro só para você') : t('Um sussurro'),
              classe: 'mensagem',
              ms: 7000,
            }
          : null,
    },
    revela: { som: 'revela', rajada: { ...IRIS, n: 14, velocidade: [30, 120] } },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'fecha' },
  },
  rotulos: {
    get critico() {
      return t('O destino sorri')
    },
    get falha() {
      return t('O véu se fecha')
    },
    get combate() {
      return t('Confronto')
    },
    get vitoria() {
      return t('A névoa assenta')
    },
    get nivel() {
      return t('Novo arcano')
    },
    get queda() {
      return t('Atravessou o véu')
    },
    get descanso() {
      return t('Repouso na névoa')
    },
    get mensagem() {
      return t('Um sussurro')
    },
    get carregando() {
      return t('Consultando a névoa')
    },
    get despertando() {
      return t('O véu se ergue')
    },
    get salvou() {
      return t('Selado')
    },
  },
  get dicas() {
    return [
      t('A névoa sussurra: dentro de uma campanha, Ctrl+K ou / abre a busca.'),
      t('Algo sumiu sem querer? Ctrl+Z desfaz a remoção enquanto o aviso estiver na tela.'),
      t('Cada bloco tem o próprio lápis: o texto se edita ali mesmo, sem abrir janela.'),
      t('O botão ? ao lado do título abre o tour daquela aba.'),
      t('No mapa, R mede distâncias e I marca um ponto para toda a mesa ver.'),
      t('O mestre pode levar a visão de todos até um ponto do mapa.'),
      t('A névoa do mapa só se abre onde os tokens enxergam.'),
      t('Para reordenar, arraste pela alça de três barrinhas.'),
      t('Em Configurações › Imersão você escolhe quanto o véu se move.'),
    ]
  },
  get vazio() {
    return [
      t('Nenhuma carta foi tirada ainda.'),
      t('A névoa ainda não revelou nada aqui.'),
      t('O baralho espera a primeira carta.'),
      t('Nada se move atrás do véu.'),
      t('A bola de cristal segue turva.'),
      t('Nenhum sinal nas margens, por enquanto.'),
    ]
  },
  get prologo() {
    return t('Afaste o véu: do outro lado, as cartas já sabem o seu nome.')
  },
  dado,
  quique: {
    n: 6,
    forma: 'anel',
    cores: ['fg2', 'gold'],
    velocidade: [10, 40],
    vida: [0.6, 1],
    tamanho: [6, 12],
    gravidade: -30,
    espalha: 3,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'blood-dim', alfa: 0.96, velocidade: 0.6, borda: 1.4 },
    poeira: {
      n: 12,
      forma: 'estrela',
      cores: ['blood2', 'ok', 'fg'],
      velocidade: [20, 60],
      vida: [0.5, 0.9],
      tamanho: [1, 2.2],
      gravidade: -30,
      arrasto: 2.5,
      desenha: brilhoIris,
    },
    rastro: { cor: 'blood2', largura: 3, ms: 700 },
    ping: { cor: 'blood2', aneis: 3, ms: 1600 },
    aura: { cor: 'blood2', pulso: 2.4 },
  },
}

export default manifesto
