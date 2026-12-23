import type {
  ContextoJanela,
  ContextoTransicao,
  TransicaoAviso,
  TransicaoJanela,
  TransicaoTela,
  Travessia,
} from '@/immersion/types'

/* ---------- FORMAS ---------- */

const RECORTE = [
  0.9, 1.08, 0.86, 1.04, 0.95, 1.1, 0.88, 1.02, 0.92, 1.07, 0.85, 1.05, 0.97, 1.09, 0.87, 1.03, 0.93, 1.06,
]

export function clareira(r: number, cx = 50, cy = 50): string {
  const pontos: string[] = []
  const n = RECORTE.length
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const k = r * (RECORTE[i % n] ?? 1)
    pontos.push(`${(cx + Math.cos(a) * k * 100).toFixed(2)}% ${(cy + Math.sin(a) * k * 100).toFixed(2)}%`)
  }
  return `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${pontos.join(', ')})`
}

/* ---------- MOLA ---------- */

function passoDaMola(t: number, z = 0.62, w = 9.5): number {
  const wd = w * Math.sqrt(1 - z * z)
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))
}

const MOLA = Array.from({ length: 15 }, (_, i) => {
  const t = i / 14
  return { t, x: i === 14 ? 1 : passoDaMola(t) }
})

const css = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`

/* ---------- TELA ---------- */

function deslocaTela(c: ContextoTransicao): string | null {
  const d = c.dir
  if (d.tipo === 'lado') return `translate3d(${d.sinal * 22}px, 0, 0)`
  if (d.tipo === 'dentro') return 'translate3d(0, 14px, 0) scale(.985)'
  if (d.tipo === 'fora') return 'translate3d(0, -10px, 0) scale(1.012)'
  return null
}

export const tela: TransicaoTela = {
  entra(el, c) {
    const de = deslocaTela(c)
    if (!de) return null
    return el.animate(
      [
        { opacity: 0, transform: de },
        { opacity: 1, transform: 'none' },
      ],
      { duration: c.ms(c.mov.painel * 0.85), delay: c.atraso, easing: css(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(el, c) {
    const d = c.dir
    let para = 'translate3d(0, 6px, 0)'
    if (d.tipo === 'lado') para = `translate3d(${-d.sinal * 14}px, 0, 0)`
    else if (d.tipo === 'dentro') para = 'translate3d(0, -8px, 0) scale(.99)'
    return el.animate(
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: para },
      ],
      { duration: c.ms(c.mov.painel * 0.55), easing: css(c.mov.sai), fill: 'forwards' },
    )
  },
  cortina(veu, c) {
    if (c.dir.tipo === 'nenhuma') return []
    const lado = c.dir.tipo === 'lado'
    const cx = c.dir.tipo === 'lado' ? 50 - c.dir.sinal * 6 : 50
    const a = veu.animate(
      [
        { opacity: 0.92, clipPath: clareira(lado ? 0.5 : 0.36, cx) },
        { opacity: 0.85, clipPath: clareira(lado ? 0.62 : 0.5, cx), offset: 0.3 },
        { opacity: 0, clipPath: clareira(0.95, cx) },
      ],
      { duration: lado ? 380 : 520, easing: css(c.mov.entra), fill: 'none' },
    )
    return [a]
  },
}

/* ---------- JANELA ---------- */

function origemNaCaixa(caixa: HTMLElement, origem: DOMRect | null): string {
  if (!origem || origem.width <= 0) return '50% 45%'
  const r = caixa.getBoundingClientRect()
  const x = Math.max(0, Math.min(r.width, origem.left + origem.width / 2 - r.left))
  const y = Math.max(0, Math.min(r.height, origem.top + origem.height / 2 - r.top))
  return `${Math.round(x)}px ${Math.round(y)}px`
}

function brota(caixa: HTMLElement, c: ContextoJanela): Animation {
  const ponto = origemNaCaixa(caixa, c.origem)
  const s0 = c.origem ? 0.72 : 0.86
  const quadros: Keyframe[] = MOLA.map(({ t, x }) => ({
    offset: t,
    opacity: Math.min(1, t * 4),
    transform: `scale(${(s0 + (1 - s0) * x).toFixed(4)}) rotate(${(-1.6 * (1 - x)).toFixed(3)}deg)`,
    transformOrigin: ponto,
  }))
  return caixa.animate(quadros, { duration: c.ms(c.mov.painel * 1.1), easing: 'linear', fill: 'backwards' })
}

function abreFolhagem(caixa: HTMLElement, c: ContextoJanela): Animation {
  return caixa.animate(
    [
      { opacity: 0, clipPath: 'inset(0% 50% 0% 50% round 10px)', transform: 'scale(.985)' },
      { opacity: 1, clipPath: 'inset(0% 18% 0% 18% round 10px)', offset: 0.35 },
      { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 10px)', transform: 'none' },
    ],
    { duration: c.ms(c.mov.painel), easing: css(c.mov.entra), fill: 'backwards' },
  )
}

export const janela: TransicaoJanela = {
  entra(caixa, c) {
    return c.documento ? abreFolhagem(caixa, c) : brota(caixa, c)
  },
  sai(caixa, c) {
    const dur = c.ms(c.mov.base * 0.75)
    if (c.documento) {
      return caixa.animate(
        [
          { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 10px)' },
          { opacity: 0, clipPath: 'inset(0% 40% 0% 40% round 10px)' },
        ],
        { duration: dur, easing: css(c.mov.sai), fill: 'forwards' },
      )
    }
    const ponto = origemNaCaixa(caixa, c.origem)
    return caixa.animate(
      [
        { opacity: 1, transform: 'none', transformOrigin: ponto },
        { opacity: 0, transform: 'scale(.9) rotate(-1deg)', transformOrigin: ponto },
      ],
      { duration: dur, easing: css(c.mov.sai), fill: 'forwards' },
    )
  },
}

/* ---------- AVISO ---------- */

export const aviso: TransicaoAviso = {
  entra(el, c) {
    return el.animate(
      [
        {
          opacity: 0,
          transform: 'scale(.35) rotate(-10deg)',
          clipPath: 'circle(0% at 1.5rem 50%)',
          transformOrigin: '1.5rem 50%',
        },
        {
          opacity: 1,
          transform: 'scale(.9) rotate(3deg)',
          clipPath: 'circle(45% at 1.5rem 50%)',
          transformOrigin: '1.5rem 50%',
          offset: 0.45,
        },
        {
          transform: 'scale(1.03) rotate(-1deg)',
          clipPath: 'circle(110% at 1.5rem 50%)',
          transformOrigin: '1.5rem 50%',
          offset: 0.8,
        },
        { opacity: 1, transform: 'none', clipPath: 'circle(160% at 1.5rem 50%)', transformOrigin: '1.5rem 50%' },
      ],
      { duration: c.ms(c.mov.base * 1.6), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' },
    )
  },
}

/* ---------- TRAVESSIA ---------- */

export const travessia: Travessia = {
  ms: 900,
  sai: () => [
    { opacity: 1, transform: 'none', filter: 'none' },
    { opacity: 0, transform: 'scale(1.04)', filter: 'blur(4px) saturate(.6)' },
  ],
  entra: () => [
    { opacity: 0, filter: 'blur(3px) saturate(1.3)' },
    { opacity: 1, filter: 'none' },
  ],
}
