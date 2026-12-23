import type {
  ContextoJanela,
  ContextoTransicao,
  TransicaoAviso,
  TransicaoJanela,
  TransicaoTela,
  Travessia,
} from '@/immersion/types'

const bz = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`

const limita = (v: number, m: number) => Math.max(-m, Math.min(m, v))

/* ---------- TELA ---------- */

function iris(el: HTMLElement): { x: number; y: number; r: number } {
  const b = el.getBoundingClientRect()
  return { x: innerWidth / 2 - b.left, y: innerHeight / 2 - b.top, r: Math.hypot(innerWidth, innerHeight) / 2 + 8 }
}

export const tela: TransicaoTela = {
  entra(el, c) {
    const op: KeyframeAnimationOptions = {
      duration: c.ms(c.mov.painel),
      delay: c.atraso,
      easing: bz(c.mov.entra),
      fill: 'backwards',
    }
    if (c.dir.tipo === 'dentro') {
      const { x, y, r } = iris(el)
      return el.animate(
        [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }],
        op,
      )
    }
    if (c.dir.tipo === 'fora' || c.dir.tipo === 'nenhuma') {
      return el.animate(
        [
          { opacity: 0, filter: 'grayscale(1) brightness(.45)' },
          { opacity: 1, filter: 'none' },
        ],
        op,
      )
    }
    return el.animate(
      [
        { opacity: 0, filter: 'contrast(1.3) brightness(.7)' },
        { opacity: 1, filter: 'contrast(1.3) brightness(.7)', offset: 0.02 },
        { opacity: 1, filter: 'none' },
      ],
      { ...op, duration: c.ms(c.mov.base), easing: 'ease-out' },
    )
  },
  sai(el, c) {
    const duracao = c.ms(c.mov.base * 0.7)
    if (c.dir.tipo === 'fora') {
      const { x, y, r } = iris(el)
      return el.animate(
        [{ clipPath: `circle(${r}px at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)` }],
        {
          duration: duracao,
          easing: bz(c.mov.sai),
          fill: 'forwards',
        },
      )
    }
    if (c.dir.tipo === 'lado')
      return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'steps(1, end)', fill: 'forwards' })
    return el.animate(
      [
        { opacity: 1, filter: 'none' },
        { opacity: 0, filter: 'brightness(.4)' },
      ],
      { duration: duracao, easing: bz(c.mov.sai), fill: 'forwards' },
    )
  },
  cortina(veu, c) {
    if (c.dir.tipo !== 'lado') return []
    return [
      veu.animate([{ opacity: 0 }, { opacity: 0.5, offset: 0.2 }, { opacity: 0 }], { duration: 420, easing: 'linear' }),
    ]
  },
}

/* ---------- JANELA ---------- */

function deOnde(caixa: HTMLElement, c: ContextoJanela): [number, number] {
  if (!c.origem) return [-48, 72]
  const b = caixa.getBoundingClientRect()
  const dx = (c.origem.left + c.origem.width / 2 - (b.left + b.width / 2)) * 0.3
  const dy = (c.origem.top + c.origem.height / 2 - (b.top + b.height / 2)) * 0.3
  return [limita(dx, 140), limita(dy, 140)]
}

export const janela: TransicaoJanela = {
  entra(caixa, c) {
    if (c.documento) {
      return caixa.animate(
        [
          { opacity: 0, transform: 'translate(-7%, 2%) rotate(-2.5deg)' },
          { opacity: 1, transform: 'translate(.3%, 0) rotate(.25deg)', offset: 0.75 },
          { opacity: 1, transform: 'none' },
        ],
        { duration: c.ms(c.mov.painel), easing: bz(c.mov.entra), fill: 'backwards' },
      )
    }
    const [dx, dy] = deOnde(caixa, c)
    const giro = dx >= 0 ? 5 : -5
    return caixa.animate(
      [
        { opacity: 0, transform: `translate(${dx}px, ${dy}px) rotate(${giro}deg) scale(1.04)` },
        {
          opacity: 1,
          transform: `translate(${-dx * 0.02}px, ${-dy * 0.02}px) rotate(${-giro * 0.08}deg)`,
          offset: 0.72,
        },
        { opacity: 1, transform: 'none' },
      ],
      { duration: c.ms(c.mov.base * 1.15), easing: bz(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(caixa, c) {
    const fim = c.documento ? 'translate(6%, 1%) rotate(1.5deg)' : 'translate(1.5rem, 2.5rem) rotate(3deg) scale(.98)'
    return caixa.animate(
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: fim },
      ],
      {
        duration: c.ms(c.mov.base * 0.6),
        easing: bz(c.mov.sai),
        fill: 'forwards',
      },
    )
  },
}

/* ---------- AVISO ---------- */

export const aviso: TransicaoAviso = {
  entra(el, c: ContextoTransicao) {
    return el.animate(
      [
        { opacity: 0, transform: 'translate(.75rem, -1.25rem) rotate(-7deg) scale(1.1)' },
        { opacity: 1, transform: 'translate(0, 2px) rotate(-1deg) scale(.98)', offset: 0.65 },
        { opacity: 1, transform: 'none' },
      ],
      { duration: c.ms(c.mov.base * 1.2), easing: bz(c.mov.entra), fill: 'backwards' },
    )
  },
}

/* ---------- TRAVESSIA ---------- */

export const travessia: Travessia = {
  sai: () => [{ clipPath: 'circle(75% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }],
  entra: () => [{ filter: 'grayscale(1) brightness(.55) contrast(1.2)' }, { filter: 'none' }],
  ms: 1000,
}
