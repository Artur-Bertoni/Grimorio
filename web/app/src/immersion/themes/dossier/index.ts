import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type {
  ContextoJanela,
  ContextoTransicao,
  Curva,
  Manifesto,
  Movimento,
  Particula,
  Rajada,
  Rotulos,
} from '@/immersion/types'
import ambiente from './ambient'
import { cenaCarimbo, cenaPasta } from './cinema'
import sons from './sounds'
import './theme.css'
import cursor from './cursor'

/* ---------- MOVIMENTO ---------- */

const movimento: Movimento = {
  entra: [0.25, 0.9, 0.3, 1],
  sai: [0.5, 0, 0.9, 0.55],
  enfase: [0.3, 1.35, 0.5, 1],
  micro: 0.14,
  base: 0.3,
  painel: 0.42,
  cinema: 2.4,
  mola: { stiffness: 420, damping: 38, mass: 0.9 },
}

const bz = (c: Curva) => `cubic-bezier(${c.join(',')})`
const torto = () => ((Math.random() - 0.5) * 0.8).toFixed(2) + 'deg'

/* ---------- TRANSICOES ---------- */

function entraTela(el: HTMLElement, c: ContextoTransicao): Animation {
  const d = c.dir
  let de = 'translateY(8px)'
  if (d.tipo === 'lado') de = `translateX(${d.sinal * 28}px) rotate(${d.sinal * 0.6}deg)`
  else if (d.tipo === 'dentro') de = 'translateY(22px) rotate(-.7deg) scale(.99)'
  else if (d.tipo === 'fora') de = 'translateY(-12px) rotate(.5deg)'
  const dentro = d.tipo === 'dentro'
  return el.animate(
    [
      { transform: de, opacity: 0, clipPath: dentro ? 'inset(-3rem -3rem 30% -3rem)' : 'inset(-3rem)' },
      { transform: `rotate(${torto()})`, opacity: 1, offset: 0.72 },
      { transform: 'none', opacity: 1, clipPath: 'inset(-3rem)' },
    ],
    { duration: c.ms(c.mov.painel), delay: c.atraso, easing: bz(c.mov.entra), fill: 'backwards' },
  )
}

function saiTela(el: HTMLElement, c: ContextoTransicao): Animation {
  const d = c.dir
  let para = 'translateY(14px) rotate(.4deg)'
  if (d.tipo === 'lado') para = `translateX(${-d.sinal * 18}px) rotate(${-d.sinal * 0.4}deg)`
  else if (d.tipo === 'dentro') para = 'translateY(-6px) scale(.995)'
  return el.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: para },
    ],
    { duration: c.ms(c.mov.painel * 0.6), easing: bz(c.mov.sai), fill: 'forwards' },
  )
}

function cortina(veu: HTMLElement, c: ContextoTransicao): Animation[] {
  if (c.intensidade !== 'epico' || c.dir.tipo !== 'dentro') return []
  return [
    veu.animate(
      [
        { opacity: 0, transform: 'perspective(1800px) rotateY(0deg)' },
        { opacity: 0.94, transform: 'perspective(1800px) rotateY(0deg)', offset: 0.22 },
        { opacity: 0.85, transform: 'perspective(1800px) rotateY(-60deg)', offset: 0.65 },
        { opacity: 0, transform: 'perspective(1800px) rotateY(-88deg)' },
      ],
      { duration: Math.min(560, c.ms(c.mov.painel * 1.3)), easing: 'cubic-bezier(.45,0,.55,1)', fill: 'none' },
    ),
  ]
}

function entraJanela(caixa: HTMLElement, c: ContextoJanela): Animation {
  if (c.documento) {
    return caixa.animate(
      [
        { transform: 'translateY(2.5rem) rotate(-1.4deg)', clipPath: 'inset(-3rem -3rem 100% -3rem)', opacity: 0.6 },
        { transform: 'translateY(-3px) rotate(.5deg)', clipPath: 'inset(-3rem)', opacity: 1, offset: 0.68 },
        { transform: 'none', clipPath: 'inset(-3rem)', opacity: 1 },
      ],
      { duration: c.ms(c.mov.painel), easing: bz(c.mov.entra), fill: 'backwards' },
    )
  }
  let dx = 0
  let dy = 16
  if (c.origem) {
    const f = caixa.getBoundingClientRect()
    dx = (c.origem.left + c.origem.width / 2 - (f.left + f.width / 2)) * 0.22
    dy = (c.origem.top + c.origem.height / 2 - (f.top + f.height / 2)) * 0.22
  }
  return caixa.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) rotate(-2.2deg) scale(.96)`, opacity: 0 },
      { transform: `rotate(${torto()})`, opacity: 1, offset: 0.7 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: c.ms(c.mov.base * 1.15), easing: bz(c.mov.entra), fill: 'backwards' },
  )
}

function saiJanela(caixa: HTMLElement, c: ContextoJanela): Animation {
  const para = c.documento ? 'translateY(1.5rem) rotate(.8deg)' : 'translateY(10px) rotate(-1deg) scale(.98)'
  return caixa.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: para },
    ],
    { duration: c.ms(c.mov.base * 0.7), easing: bz(c.mov.sai), fill: 'forwards' },
  )
}

function entraAviso(el: HTMLElement, c: ContextoTransicao): Animation {
  return el.animate(
    [
      { transform: 'translateY(1rem) rotate(-1.2deg)', clipPath: 'inset(-2rem -2rem 100% -2rem)' },
      { transform: 'rotate(.6deg)', clipPath: 'inset(-2rem)', offset: 0.75 },
      { transform: 'none', clipPath: 'inset(-2rem)' },
    ],
    { duration: c.ms(c.mov.base), easing: bz(c.mov.entra), fill: 'backwards' },
  )
}

/* ---------- PARTICULAS ---------- */

let tracoDoPapel = ''

function papelSolto(ctx: CanvasRenderingContext2D, p: Particula, f: number): void {
  tracoDoPapel ||= getComputedStyle(document.documentElement).getPropertyValue('--line2').trim()
  const s = p.tam
  ctx.globalAlpha = Math.min(1, f * 1.6)
  ctx.translate(p.x, p.y)
  ctx.rotate(p.ang)
  ctx.scale(1, Math.abs(Math.cos(p.ang * 1.3)) * 0.8 + 0.2)
  ctx.fillStyle = p.cor
  ctx.fillRect(-s, -s * 1.3, s * 2, s * 2.6)
  ctx.strokeStyle = tracoDoPapel
  ctx.lineWidth = 0.8
  ctx.strokeRect(-s, -s * 1.3, s * 2, s * 2.6)
}

function visto(ctx: CanvasRenderingContext2D, p: Particula, f: number): void {
  const s = p.tam
  ctx.globalAlpha = Math.min(1, f * 1.5)
  ctx.translate(p.x, p.y)
  ctx.rotate(p.ang * 0.15)
  ctx.strokeStyle = p.cor
  ctx.lineWidth = Math.max(1.4, s * 0.45)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-s, 0)
  ctx.lineTo(-s * 0.3, s * 0.8)
  ctx.lineTo(s * 1.2, -s * 1.1)
  ctx.stroke()
}

const TINTA_AZUL: Rajada = {
  n: 16,
  forma: 'ponto',
  cores: ['gold', 'gold2'],
  velocidade: [80, 260],
  vida: [0.35, 0.8],
  tamanho: [1, 2.6],
  gravidade: 340,
  arrasto: 2.6,
}
const TINTA: Rajada = { ...TINTA_AZUL, cores: ['blood', 'blood2'] }
const PAPEIS: Rajada = {
  n: 22,
  forma: 'papel',
  cores: ['bg2', 'bg3', 'bg2'],
  velocidade: [140, 340],
  vida: [1.3, 2.2],
  tamanho: [4, 7],
  gravidade: 170,
  arrasto: 1.9,
  desenha: papelSolto,
}
const VISTOS: Rajada = {
  n: 10,
  forma: 'traco',
  cores: ['ok'],
  velocidade: [40, 120],
  vida: [0.8, 1.4],
  tamanho: [3, 5],
  gravidade: -60,
  arrasto: 1.6,
  desenha: visto,
}

/* ---------- PALAVRAS ---------- */

const rotulos: Rotulos = {
  get critico() {
    return t('Confirmado')
  },
  get falha() {
    return t('Indeferido')
  },
  get combate() {
    return t('Alerta geral')
  },
  get vitoria() {
    return t('Ocorrência encerrada')
  },
  get nivel() {
    return t('Promovido')
  },
  get queda() {
    return t('Fora de ação')
  },
  get descanso() {
    return t('Expediente encerrado')
  },
  get mensagem() {
    return t('Telegrama')
  },
  get carregando() {
    return t('Consultando os arquivos')
  },
  get despertando() {
    return t('Destrancando os arquivos')
  },
  get salvou() {
    return t('Arquivado')
  },
}

const comValor = (rot: string, v?: number) => (v === undefined ? rot : rot + ' · ' + v)

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'dossie',
  materia: 'papel',
  revela: 'maquina',
  movimento,
  ambiente,
  sons,
  transicoes: {
    tela: { entra: entraTela, sai: saiTela, cortina },
    janela: { entra: entraJanela, sai: saiJanela },
    aviso: { entra: entraAviso },
    travessia: {
      sai: () => [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateX(-5%) rotate(-2.5deg)' },
      ],
      entra: () => [
        { opacity: 0, filter: 'sepia(.5) contrast(.85)' },
        { opacity: 1, filter: 'none' },
      ],
      ms: 900,
    },
  },
  cursor,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:rolou': { som: 'cai' },
    'dado:critico': {
      som: 'max',
      flash: { cor: 'fg', forca: 0.16 },
      rajada: TINTA_AZUL,
      banner: (d) => ({ titulo: rotulos.critico, sub: comValor(t('Crítico'), d.valor), ms: 1500 }),
      get cinema() {
        return cenaCarimbo('critico', rotulos.critico, t('Crítico'), TINTA_AZUL)
      },
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'blood', forca: 0.28 },
      tremor: 4,
      rajada: TINTA,
      banner: (d) => ({ titulo: rotulos.falha, sub: comValor(t('Falha'), d.valor), ms: 1500 }),
      get cinema() {
        return cenaCarimbo('falha', rotulos.falha, t('Falha'), TINTA)
      },
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
      get cinema() {
        return cenaPasta(t('Confidencial'))
      },
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      abafa: 2400,
      banner: () => ({ titulo: rotulos.combate, sub: t('Combate'), ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: PAPEIS,
      onde: 'topo',
      banner: () => ({ titulo: rotulos.vitoria, sub: t('Fim do combate'), ms: 1700 }),
    },
    dano: { som: 'dano', flash: { cor: 'blood', forca: 0.28 }, tremor: 4 },
    cura: { som: 'cura', rajada: VISTOS },
    buff: { som: 'cura', rajada: { ...VISTOS, n: 7, cores: ['gold', 'ok'] } },
    debuff: { som: 'dano', rajada: { ...TINTA, n: 10, gravidade: 200, cores: ['blood2', 'fg3'] } },
    nivel: {
      som: 'nivel',
      rajada: { ...PAPEIS, n: 34, direcao: -Math.PI / 2, espalha: 1.3, gravidade: 260 },
      onde: 'base',
      banner: (d) => ({ titulo: rotulos.nivel, sub: d.quem ?? t('Subiu de nível'), ms: 2600 }),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem || rotulos.queda, sub: d.texto || t('Caso encerrado'), solene: true, ms: 3600 }),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      banner: () => ({ titulo: rotulos.descanso, sub: t('Descanso'), ms: 2600 }),
    },
    mensagem: {
      som: 'mensagem',
      banner: (d) =>
        d.texto
          ? {
              titulo: d.texto,
              sub: d.quem ? rotulos.mensagem + ' · ' + d.quem : rotulos.mensagem,
              classe: 'mensagem',
              ms: 8000,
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
      t('Nota do arquivo: Ctrl+K ou / abre a busca dentro da campanha.'),
      t('Removeu uma folha por engano? Ctrl+Z desfaz por alguns segundos.'),
      t('No mapa, R puxa a régua, I marca um ponto para a mesa e V volta a mover.'),
      t('Na ficha, clique num número para rolá-lo; Shift no + ou − anda de 5 em 5.'),
      t('Cada bloco tem o próprio lápis: edite no lugar, e Esc fecha.'),
      t('Arraste pelas três barrinhas para mudar a ordem de uma lista.'),
      t('F5 reabre a mesma tela em que você estava.'),
      t('Configurações › Tours refaz o tour de cada aba.'),
    ]
  },
  get vazio() {
    return [
      t('Esta pasta está vazia.'),
      t('Nenhum registro no arquivo.'),
      t('A gaveta ainda não tem fichas.'),
      t('Nada carimbado por aqui.'),
      t('Nenhuma pista anotada até agora.'),
      t('O quadro de cortiça espera o primeiro alfinete.'),
    ]
  },
  get prologo() {
    return t('Abra a pasta. Cada folha esconde uma pista, e cada pista, um nome.')
  },
  dado: {
    corpo: 'bg2',
    corpo2: 'bg3',
    numero: 'fg',
    borda: 'line2',
    rugosidade: 0.9,
    metal: 0,
    brilho: 0.04,
    fonte: '"Special Elite", "Courier New", monospace',
    textura: (ctx, w, h, cor) => {
      ctx.fillStyle = cor('gold', 0.08)
      for (let y = h / 8; y < h; y += h / 8) ctx.fillRect(0, y, w, Math.max(1, h / 160))
      ctx.fillStyle = cor('blood', 0.14)
      ctx.fillRect(w * 0.14, 0, Math.max(1, w / 140), h)
      ctx.strokeStyle = cor('fg', 0.05)
      ctx.lineWidth = 1
      let s = 7
      for (let i = 0; i < 70; i++) {
        s = (s * 16807) % 2147483647
        const x = ((s % 1000) / 1000) * w
        s = (s * 16807) % 2147483647
        const y = ((s % 1000) / 1000) * h
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + 6 + (i % 5), y + (i % 3) - 1)
        ctx.stroke()
      }
      ctx.strokeStyle = cor('warn', 0.09)
      ctx.lineWidth = Math.max(2, w / 90)
      ctx.beginPath()
      ctx.arc(w * 0.72, h * 0.68, Math.min(w, h) * 0.12, 0.4, 5.2)
      ctx.stroke()
    },
  },
  quique: {
    n: 8,
    forma: 'papel',
    cores: ['fg3', 'line2'],
    velocidade: [60, 150],
    vida: [0.5, 0.9],
    tamanho: [3, 5],
    gravidade: 260,
    arrasto: 1.4,
    espalha: 2.6,
  },
  mapa: {
    nevoa: { forma: 'nevoa', tinta: 'bg4', alfa: 0.97, velocidade: 0.6, borda: 0.6 },
    poeira: {
      n: 8,
      forma: 'papel',
      cores: ['bg2', 'line'],
      velocidade: [30, 90],
      vida: [0.4, 0.8],
      tamanho: [1.5, 3],
      gravidade: 90,
      arrasto: 3,
    },
    rastro: { cor: 'blood2', largura: 2, ms: 700 },
    ping: { cor: 'blood2', aneis: 2, ms: 1200 },
    aura: { cor: 'blood2', pulso: 1.2 },
  },
}

export default manifesto
