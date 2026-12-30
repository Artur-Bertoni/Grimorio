import { t } from '@/shared/i18n/i18n'
import { MANIFESTO_PADRAO } from '@/immersion/default'
import type {
  ContextoJanela,
  ContextoTransicao,
  Curva,
  Manifesto,
  Movimento,
  SkinDado,
  EstiloMapa,
} from '@/immersion/types'
import ambiente from './ambient'
import { CERA, OURO, POEIRA, TINTA } from './bursts'
import { cenaDoCapitulo, cenaDoNivel } from './cinema'
import sons from './sounds'
import './theme.css'
import cursor from './cursor'

/* ---------- MOVIMENTO ---------- */

const movimento: Movimento = {
  entra: [0.33, 0.9, 0.36, 1],
  sai: [0.55, 0, 0.75, 0.3],
  enfase: [0.5, 0, 0.2, 1.25],
  micro: 0.18,
  base: 0.34,
  painel: 0.5,
  cinema: 2.8,
  mola: { stiffness: 190, damping: 26, mass: 1.1 },
}

const bz = (c: Curva) => `cubic-bezier(${c.join(',')})`

/* ---------- PAGINA QUE VIRA ---------- */

function dobra(k: number, ex: boolean, ey: boolean): string {
  const p = (x: number, y: number) => `${ex ? 100 - x : x}% ${ey ? 100 - y : y}%`
  if (k >= 100) {
    const a = p(100, k - 100)
    const d = p(k - 100, 100)
    return `polygon(${a}, ${a}, ${p(100, 100)}, ${d}, ${d})`
  }
  return `polygon(${p(k, 0)}, ${p(100, 0)}, ${p(100, 100)}, ${p(0, 100)}, ${p(0, k)})`
}

function lados(c: ContextoTransicao): { ex: boolean; ey: boolean } {
  if (c.dir.tipo === 'lado') return { ex: c.dir.sinal < 0, ey: false }
  if (c.dir.tipo === 'fora') return { ex: true, ey: true }
  return { ex: false, ey: false }
}

const duracaoDaTela = (c: ContextoTransicao) => Math.min(480, c.ms(c.mov.painel))

function entraTela(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const opcoes: KeyframeAnimationOptions = {
    duration: duracaoDaTela(c),
    delay: c.atraso,
    easing: bz(c.mov.entra),
    fill: 'backwards',
  }
  if (c.dir.tipo === 'nenhuma') {
    return el.animate(
      [
        { opacity: 0, filter: 'blur(1.5px) sepia(.3)' },
        { opacity: 1, filter: 'none' },
      ],
      opcoes,
    )
  }
  if (c.dir.tipo === 'dentro') {
    return el.animate(
      [
        { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-.5rem)' },
        { clipPath: 'inset(0 0 0 0)', transform: 'none' },
      ],
      opcoes,
    )
  }
  const { ex, ey } = lados(c)
  return el.animate(
    [{ clipPath: dobra(200, ex, ey) }, { clipPath: dobra(100, ex, ey) }, { clipPath: dobra(0, ex, ey) }],
    opcoes,
  )
}

function saiTela(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const sinal = c.dir.tipo === 'lado' ? c.dir.sinal : 0
  const fim = c.dir.tipo === 'dentro' ? 'translateY(-.375rem) scale(.99)' : `translateX(${-sinal * 0.75}rem) scale(.99)`
  return el.animate(
    [
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: fim, filter: 'sepia(.35)' },
    ],
    {
      duration: Math.round(duracaoDaTela(c) * 0.6),
      easing: bz(c.mov.sai),
      fill: 'forwards',
    },
  )
}

function cortina(veu: HTMLElement, c: ContextoTransicao): Animation[] {
  if (c.dir.tipo === 'nenhuma') return []
  let tipo = 'dir'
  let de = '0% 0%'
  let ate = '100% 100%'
  if (c.dir.tipo === 'dentro') {
    tipo = 'dentro'
    de = '0% 100%'
    ate = '0% 0%'
  } else if (c.dir.tipo === 'fora') {
    de = '100% 100%'
    ate = '0% 0%'
  } else if (c.dir.sinal < 0) {
    tipo = 'esq'
    de = '100% 0%'
    ate = '0% 100%'
  }
  veu.dataset.dobra = tipo
  const a = veu.animate(
    [
      { opacity: 0, backgroundPosition: de },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.8 },
      { opacity: 0, backgroundPosition: ate },
    ],
    { duration: duracaoDaTela(c), delay: Math.min(c.atraso, 100), easing: bz(c.mov.entra), fill: 'none' },
  )
  return [a]
}

/* ---------- PERGAMINHO QUE DESENROLA ---------- */

function faixaDaOrigem(caixa: HTMLElement, origem: DOMRect | null): number {
  if (!origem) return 50
  const r = caixa.getBoundingClientRect()
  if (r.height <= 0) return 50
  const f = ((origem.top + origem.height / 2 - r.top) / r.height) * 100
  return Math.max(8, Math.min(92, f))
}

function entraJanela(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [
        { clipPath: 'inset(0 0 calc(100% - 2.75rem) 0)', transform: 'translateY(-.75rem)', opacity: 0 },
        { opacity: 1, offset: 0.18 },
        { clipPath: 'inset(0 0 0 0)', transform: 'none', opacity: 1 },
      ],
      { duration: c.ms(c.mov.painel), easing: bz(c.mov.entra), fill: 'backwards' },
    )
  }
  const f = faixaDaOrigem(caixa, c.origem)
  return caixa.animate(
    [
      { clipPath: `inset(${f}% 0 ${100 - f}% 0)`, transform: 'scaleX(.97)', opacity: 0 },
      { opacity: 1, offset: 0.2 },
      { clipPath: 'inset(0 0 0 0)', transform: 'none', opacity: 1 },
    ],
    { duration: c.ms(c.mov.base), easing: bz(c.mov.entra), fill: 'backwards' },
  )
}

function saiJanela(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  const fim = c.documento
    ? 'inset(0 0 100% 0)'
    : `inset(${faixaDaOrigem(caixa, c.origem)}% 0 ${100 - faixaDaOrigem(caixa, c.origem)}% 0)`
  return caixa.animate(
    [
      { clipPath: 'inset(0 0 0 0)', transform: 'none', opacity: 1 },
      { opacity: 1, offset: 0.7 },
      { clipPath: fim, transform: c.documento ? 'translateY(-.5rem)' : 'scaleX(.97)', opacity: 0 },
    ],
    { duration: Math.round(c.ms(c.mov.base) * 0.75), easing: bz(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- BILHETE ---------- */

function entraAviso(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-.375rem) rotate(-1.2deg)', opacity: 0 },
      { opacity: 1, offset: 0.25 },
      { clipPath: 'inset(0 0 0 0)', transform: 'none', opacity: 1 },
    ],
    { duration: c.ms(c.mov.base), easing: bz(c.mov.entra), fill: 'backwards' },
  )
}

/* ---------- DADO E MAPA ---------- */

const dado: SkinDado = {
  corpo: 'bg2',
  corpo2: 'bg4',
  numero: 'blood',
  borda: 'line2',
  rugosidade: 0.85,
  metal: 0,
  brilho: 0.08,
  transparencia: 0,
  luz: 'gold2',
  textura(ctx, w, h, cor) {
    let s = 11
    const sorte = () => {
      s = (s * 16807) % 2147483647
      return s / 2147483647
    }
    ctx.lineCap = 'round'
    ctx.strokeStyle = cor('fg3', 0.1)
    ctx.lineWidth = 0.8
    for (let i = 0; i < 40; i++) {
      const x = sorte() * w
      const y = sorte() * h
      const a = sorte() * Math.PI
      const l = 4 + sorte() * 10
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(
        x + Math.cos(a) * l * 0.5 + 2,
        y + Math.sin(a) * l * 0.5 - 2,
        x + Math.cos(a) * l,
        y + Math.sin(a) * l,
      )
      ctx.stroke()
    }
    for (let i = 0; i < 7; i++) {
      const x = sorte() * w
      const y = sorte() * h
      const r = 3 + sorte() * Math.min(w, h) * 0.08
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, cor('warn', 0.16))
      g.addColorStop(1, cor('warn', 0))
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
  },
}

const mapa: EstiloMapa = {
  nevoa: { forma: 'nevoa', tinta: 'bg4', alfa: 1, velocidade: 0.55, borda: 1.5 },
  poeira: {
    n: 12,
    forma: 'gota',
    cores: ['fg2', 'fg3'],
    velocidade: [30, 90],
    vida: [0.35, 0.7],
    tamanho: [1.2, 2.4],
    gravidade: 140,
    arrasto: 3,
    desenha: TINTA.desenha,
  },
  rastro: { cor: 'blood', largura: 2.5, ms: 700 },
  ping: { cor: 'blood', aneis: 2, ms: 1600 },
  aura: { cor: 'gold', pulso: 2.4 },
}

/* ---------- PALAVRAS ---------- */

const rotulos = {
  get critico() {
    return t('Traço de mestre')
  },
  get falha() {
    return t('Borrão de tinta')
  },
  get combate() {
    return t('Às armas')
  },
  get vitoria() {
    return t('A batalha está escrita')
  },
  get nivel() {
    return t('Um novo capítulo')
  },
  get queda() {
    return t('Fim de um relato')
  },
  get descanso() {
    return t('A pena descansa')
  },
  get mensagem() {
    return t('Um bilhete')
  },
  get carregando() {
    return t('Molhando a pena')
  },
  get despertando() {
    return t('Soprando a poeira das páginas')
  },
  get salvou() {
    return t('Selado')
  },
}

const valor = (n: number | undefined) => (n === undefined ? '' : String(n))

/* ---------- MANIFESTO ---------- */

const manifesto: Manifesto = {
  ...MANIFESTO_PADRAO,
  id: 'pergaminho',
  materia: 'pergaminho',
  revela: 'tinta',
  movimento,
  ambiente,
  transicoes: {
    tela: { entra: entraTela, sai: saiTela, cortina },
    janela: { entra: entraJanela, sai: saiJanela },
    aviso: { entra: entraAviso },
    travessia: {
      sai: () => [
        { opacity: 1, filter: 'none', clipPath: 'inset(0 0 0 0)' },
        { opacity: 1, filter: 'sepia(.45)', offset: 0.35 },
        { opacity: 0.85, filter: 'sepia(.6)', clipPath: 'inset(0 0 100% 0)' },
      ],
      entra: () => [{ filter: 'sepia(.4) contrast(.94)' }, { filter: 'none' }],
      ms: 900,
    },
  },
  cursor,
  sons,
  eventos: {
    ...MANIFESTO_PADRAO.eventos,
    'dado:critico': {
      som: 'max',
      flash: { cor: 'gold', forca: 0.3 },
      rajada: OURO,
      banner: (d) => ({ titulo: rotulos.critico, sub: valor(d.valor), ms: 1600 }),
    },
    'dado:falha': {
      som: 'min',
      flash: { cor: 'fg', forca: 0.25 },
      tremor: 4,
      rajada: TINTA,
      banner: (d) => ({ titulo: rotulos.falha, sub: valor(d.valor), ms: 1600 }),
    },
    'sessao:inicio': {
      som: 'capitulo',
      banner: (d) => ({ titulo: d.titulo ?? '', sub: d.numero ?? '', classe: 'capitulo', ms: 1600 }),
      cinema: (palco, d, kit) => cenaDoCapitulo(palco, d, kit),
    },
    'combate:inicio': {
      som: 'combate',
      clima: 'combate',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      abafa: 2400,
      rajada: { ...TINTA, n: 18, cores: ['blood', 'blood2', 'fg'] },
      onde: 'bordas',
      banner: () => ({ titulo: rotulos.combate, ms: 1800 }),
    },
    'combate:fim': {
      som: 'vitoria',
      clima: 'normal',
      rajada: POEIRA,
      onde: 'base',
      banner: () => ({ titulo: rotulos.vitoria, ms: 1800 }),
    },
    dano: {
      som: 'dano',
      flash: { cor: 'blood', forca: 0.3 },
      tremor: 4,
      rajada: { ...TINTA, n: 14, cores: ['blood', 'blood2'] },
    },
    cura: { som: 'cura', flash: { cor: 'ok', forca: 0.18 }, rajada: POEIRA },
    buff: { som: 'cura', rajada: { ...OURO, n: 20, velocidade: [60, 180], gravidade: -40 } },
    debuff: { som: 'dano', rajada: { ...TINTA, n: 12, velocidade: [40, 160], cores: ['fg2', 'fg3'] } },
    nivel: {
      som: 'nivel',
      flash: { cor: 'gold', forca: 0.25 },
      rajada: OURO,
      banner: (d) => ({ titulo: rotulos.nivel, sub: d.quem ?? '', ms: 2600 }),
      cinema: (palco, d, kit) => cenaDoNivel(palco, d, kit, rotulos.nivel),
    },
    queda: {
      som: 'queda',
      clima: 'luto',
      abafa: 4000,
      banner: (d) => ({ titulo: d.quem ?? rotulos.queda, sub: d.texto ?? rotulos.queda, solene: true, ms: 3600 }),
    },
    descanso: {
      som: 'descanso',
      clima: 'descanso',
      rajada: { ...POEIRA, n: 14, cores: ['gold2', 'warn'], gravidade: -20 },
      onde: 'base',
      banner: () => ({ titulo: rotulos.descanso, ms: 2600 }),
    },
    mensagem: {
      som: 'mensagem',
      banner: (d) => (d.texto ? { titulo: d.texto, sub: rotulos.mensagem, classe: 'mensagem', ms: 7000 } : null),
    },
    revela: { som: 'revela' },
    ping: { som: 'ping' },
    turno: { som: 'vez' },
    salvou: {},
    erro: { som: 'min', rajada: { ...CERA, n: 6 } },
  },
  rotulos,
  get dicas() {
    return [
      t('Pressione / para procurar em todos os livros e anotações da campanha.'),
      t('Cada bloco tem sua própria pena: clique no lápis e escreva no lugar.'),
      t('Apagou algo sem querer? Ctrl+Z desfaz enquanto a tinta não secou.'),
      t('Arraste pelas três barrinhas para reordenar cenas, seções e itens.'),
      t('O botão ? ao lado de cada título abre o tour daquela aba.'),
      t('O mestre escolhe o que a mesa vê: segredos ficam no guia dele.'),
      t('Na aba Mapa, a névoa se desfaz conforme a visão dos tokens.'),
      t('Em Configurações › Imersão você escolhe entre Épico, Equilibrado, Mínimo e Desligado.'),
    ]
  },
  get vazio() {
    return [
      t('Esta página ainda está em branco.'),
      t('Nenhuma linha escrita por aqui.'),
      t('O tinteiro espera a primeira palavra.'),
      t('Só o pó dourado repousa nesta folha.'),
      t('Nada foi selado ainda.'),
      t('O rolo está aberto, mas vazio.'),
    ]
  },
  get prologo() {
    return t('Molhe a pena: toda lenda começa numa folha em branco.')
  },
  dado,
  quique: {
    n: 8,
    forma: 'cinza',
    cores: ['fg3', 'line2'],
    velocidade: [40, 110],
    vida: [0.5, 0.9],
    tamanho: [2, 4],
    gravidade: 120,
    arrasto: 1.4,
    espalha: 2.8,
  },
  mapa,
}

export default manifesto
