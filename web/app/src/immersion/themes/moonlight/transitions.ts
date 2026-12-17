import type { ContextoJanela, ContextoTransicao, TransicaoAviso, TransicaoJanela, TransicaoTela, Travessia } from '../../types'

const bz = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`

const LIMPO = 'brightness(1) blur(0px)'

function deslize(c: ContextoTransicao): { x: number; y: number; s: number } {
  const d = c.dir
  if (d.tipo === 'lado') return { x: d.sinal * 22, y: 0, s: 1 }
  if (d.tipo === 'dentro') return { x: 0, y: 12, s: 0.985 }
  if (d.tipo === 'fora') return { x: 0, y: -8, s: 1.015 }
  return { x: 0, y: 8, s: 1 }
}

const pos = (x: number, y: number, s = 1) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s})`

/* ---------- TELA ---------- */

const tela: TransicaoTela = {
  entra(el, c) {
    const { x, y, s } = deslize(c)
    return el.animate(
      [
        { opacity: 0, transform: pos(x, y, s), filter: 'brightness(1.45) blur(3px)' },
        { opacity: 1, transform: 'none', filter: LIMPO, offset: 0.7 },
        { opacity: 1, transform: 'none', filter: LIMPO },
      ],
      { duration: c.ms(c.mov.painel * 0.9), delay: c.atraso, easing: bz(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(el, c) {
    const { x, y } = deslize(c)
    return el.animate(
      [
        { opacity: 1, transform: 'none', filter: LIMPO },
        { opacity: 0, transform: pos(-x * 0.5, -y * 0.5), filter: 'brightness(1.35) blur(2px)' },
      ],
      { duration: c.ms(c.mov.painel * 0.55), easing: bz(c.mov.sai), fill: 'forwards' },
    )
  },
  cortina(veu, c) {
    const d = c.dir
    if (d.tipo === 'nenhuma') return []
    const sinal = d.tipo === 'lado' ? d.sinal : 1
    const a = veu.animate(
      [
        { opacity: 0, transform: `translateX(${-45 * sinal}%)` },
        { opacity: 1, offset: 0.4 },
        { opacity: 0, transform: `translateX(${45 * sinal}%)` },
      ],
      { duration: Math.min(560, c.ms(c.mov.painel)), easing: bz(c.mov.entra), delay: Math.min(120, c.atraso) },
    )
    return [a]
  },
}

/* ---------- JANELA ---------- */

function rumo(caixa: HTMLElement, o: DOMRect | null): { dx: number; dy: number; ox: number; oy: number; w: number; h: number } {
  const f = caixa.getBoundingClientRect()
  if (!o || o.width <= 0) return { dx: 0, dy: 14, ox: f.width / 2, oy: 0, w: f.width, h: f.height }
  const cx = o.left + o.width / 2
  const cy = o.top + o.height / 2
  return {
    dx: (cx - (f.left + f.width / 2)) * 0.18,
    dy: (cy - (f.top + f.height / 2)) * 0.18,
    ox: Math.max(0, Math.min(f.width, cx - f.left)),
    oy: Math.max(0, Math.min(f.height, cy - f.top)),
    w: f.width,
    h: f.height,
  }
}

const janela: TransicaoJanela = {
  entra(caixa, c: ContextoJanela) {
    const r = rumo(caixa, c.origem)
    if (c.documento) {
      const raio = Math.hypot(Math.max(r.ox, r.w - r.ox), Math.max(r.oy, r.h - r.oy)) + 4
      return caixa.animate(
        [
          { clipPath: `circle(0px at ${r.ox}px ${r.oy}px)`, filter: 'brightness(1.5)', opacity: 0.4 },
          { clipPath: `circle(${raio}px at ${r.ox}px ${r.oy}px)`, filter: 'brightness(1)', opacity: 1 },
        ],
        { duration: c.ms(c.mov.painel), easing: bz(c.mov.entra), fill: 'backwards' },
      )
    }
    return caixa.animate(
      [
        { opacity: 0, transform: pos(r.dx, r.dy, 0.95), filter: 'brightness(1.5) blur(4px)' },
        { opacity: 1, transform: 'none', filter: LIMPO },
      ],
      { duration: c.ms(c.mov.base), easing: bz(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(caixa, c: ContextoJanela) {
    const r = rumo(caixa, c.origem)
    return caixa.animate(
      [
        { opacity: 1, transform: 'none', filter: LIMPO },
        { opacity: 0, transform: pos(r.dx * 1.6, r.dy * 1.6, 0.96), filter: 'brightness(1.4) blur(3px)' },
      ],
      { duration: c.ms(c.mov.base * (c.documento ? 0.85 : 0.7)), easing: bz(c.mov.sai), fill: 'forwards' },
    )
  },
}

/* ---------- AVISO ---------- */

const aviso: TransicaoAviso = {
  entra(el, c) {
    return el.animate(
      [
        { opacity: 0, transform: 'translateX(1.5rem)', filter: 'brightness(1.7) blur(2px)' },
        { opacity: 1, transform: 'none', filter: LIMPO },
      ],
      { duration: c.ms(c.mov.base), easing: bz(c.mov.entra), fill: 'backwards' },
    )
  },
  sai(el, c) {
    return el.animate(
      [
        { opacity: 1, transform: 'none', filter: LIMPO },
        { opacity: 0, transform: 'translateY(-.5rem)', filter: 'brightness(1.3) blur(2px)' },
      ],
      { duration: c.ms(c.mov.base * 0.7), easing: bz(c.mov.sai), fill: 'forwards' },
    )
  },
}

/* ---------- TRAVESSIA ---------- */

const travessia: Travessia = {
  ms: 1100,
  sai: () => [
    { opacity: 1, filter: LIMPO },
    { opacity: 0, filter: 'brightness(1.8) blur(6px)' },
  ],
  entra: () => [
    { clipPath: 'circle(0% at 84% 16%)', filter: 'brightness(1.6)' },
    { clipPath: 'circle(150% at 84% 16%)', filter: 'brightness(1)' },
  ],
}

export const transicoes = { tela, janela, aviso, travessia }
