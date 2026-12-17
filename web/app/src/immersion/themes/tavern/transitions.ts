import type { ContextoJanela, ContextoTransicao, Curva, Manifesto, Movimento } from '../../types'

export const MOVIMENTO: Movimento = {
  entra: [0.26, 1.18, 0.42, 1],
  sai: [0.55, 0, 0.8, 0.25],
  enfase: [0.34, 1.5, 0.6, 1],
  micro: 0.18,
  base: 0.38,
  painel: 0.52,
  cinema: 2.8,
  mola: { stiffness: 190, damping: 15, mass: 1.35 },
}

const bezier = (c: Curva) => `cubic-bezier(${c.join(',')})`

/* ---------- PENDULO AMORTECIDO ---------- */

function pendulo(graus: number, passos = 4): number[] {
  const r: number[] = []
  for (let i = 0; i < passos; i++) {
    const sinal = i % 2 ? -1 : 1
    r.push(graus * sinal * Math.pow(0.42, i))
  }
  r.push(0)
  return r
}

function balanco(ini: string, graus: number, fimOpaco: number, passos = 4): Keyframe[] {
  const angs = pendulo(graus, passos)
  const n = angs.length - 1
  return angs.map((a, i) => {
    const offset = i === 0 ? 0 : fimOpaco + ((1 - fimOpaco) * (i - 1)) / Math.max(1, n - 1)
    const quadro: Keyframe = { offset: Math.min(1, offset), transformOrigin: '50% 0', transform: (i === 0 ? ini : 'translate(0px, 0px)') + ` rotate(${a.toFixed(2)}deg)` }
    if (i === 0) quadro.opacity = 0
    if (i === 1) quadro.opacity = 1
    return quadro
  })
}

/* ---------- TELA: CARTAZ PREGADO NO QUADRO ---------- */

function deslocaTela(c: ContextoTransicao, k: number): string {
  const d = c.dir
  if (d.tipo === 'lado') return `translate(${d.sinal * 26 * k}px, 0px) scale(1)`
  if (d.tipo === 'dentro') return `translate(0px, ${-14 * k}px) scale(${1 + 0.025 * k})`
  if (d.tipo === 'fora') return `translate(0px, ${16 * k}px) scale(${1 - 0.015 * k})`
  return `translate(0px, ${-10 * k}px) scale(1)`
}

function telaEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const giro = c.dir.tipo === 'lado' ? -c.dir.sinal * 0.7 : 0.55
  const angs = pendulo(giro, 3)
  const quadros: Keyframe[] = [
    { offset: 0, opacity: 0, transformOrigin: '50% 0', transform: `${deslocaTela(c, 1)} rotate(${angs[0]}deg)` },
    { offset: 0.42, opacity: 1, transformOrigin: '50% 0', transform: `translate(0px, 0px) scale(1) rotate(${angs[1]}deg)` },
    { offset: 0.72, transformOrigin: '50% 0', transform: `translate(0px, 0px) scale(1) rotate(${angs[2]}deg)` },
    { offset: 1, transformOrigin: '50% 0', transform: 'none' },
  ]
  return el.animate(quadros, { duration: c.ms(c.mov.painel), delay: c.atraso, easing: bezier(c.mov.entra), fill: 'backwards' })
}

function telaSai(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const d = c.dir
  const sinal = d.tipo === 'lado' ? -d.sinal : 1
  const para = d.tipo === 'lado' ? `translateX(${sinal * 18}px) rotate(${sinal * 0.6}deg)` : `translateY(10px) rotate(${0.4 * sinal}deg)`
  return el.animate(
    [{ opacity: 1, transformOrigin: '50% 0', transform: 'none' }, { opacity: 0, transformOrigin: '50% 0', transform: para }],
    { duration: c.ms(c.mov.painel * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- JANELA: PLACA QUE DESCE E BALANCA ---------- */

function janelaEntra(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  if (c.documento) {
    return caixa.animate(
      [
        { opacity: 0, transformOrigin: '50% 100%', transform: 'translateY(-26px) scale(1.03)' },
        { offset: 0.55, opacity: 1, transformOrigin: '50% 100%', transform: 'translateY(2px) scale(.995, .99)' },
        { offset: 0.78, transformOrigin: '50% 100%', transform: 'translateY(-1px) scale(1.002)' },
        { opacity: 1, transformOrigin: '50% 100%', transform: 'none' },
      ],
      { duration: c.ms(c.mov.painel), easing: bezier(c.mov.entra), fill: 'backwards' },
    )
  }
  let ini = 'translate(0px, -34px)'
  const o = c.origem
  if (o && o.width > 0) {
    const f = caixa.getBoundingClientRect()
    const dx = o.left + o.width / 2 - (f.left + f.width / 2)
    ini = `translate(${Math.max(-60, Math.min(60, dx * 0.15)).toFixed(1)}px, -34px)`
  }
  const quadros = balanco(ini, 2.6, 0.34)
  return caixa.animate(quadros, { duration: c.ms(Math.min(0.6, c.mov.painel + 0.06)), easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' })
}

function janelaSai(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  const para = c.documento ? 'translateY(14px) scale(.985)' : 'translateY(-22px) rotate(-1.6deg)'
  return caixa.animate(
    [{ opacity: 1, transformOrigin: '50% 0', transform: 'none' }, { opacity: 0, transformOrigin: '50% 0', transform: para }],
    { duration: c.ms(c.mov.base * 0.6), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- AVISO: PLAQUINHA PENDURADA ---------- */

function avisoEntra(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(balanco('translate(0px, -14px)', 7, 0.3), { duration: c.ms(Math.min(0.6, c.mov.painel)), easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' })
}

function avisoSai(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [{ opacity: 1, transformOrigin: '50% 0', transform: 'none' }, { opacity: 0, transformOrigin: '50% 0', transform: 'translateY(12px) rotate(4deg)' }],
    { duration: c.ms(c.mov.base * 0.55), easing: bezier(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- TRAVESSIA: A LAREIRA ACENDE O MUNDO ---------- */

export const TRANSICOES: Manifesto['transicoes'] = {
  tela: { entra: telaEntra, sai: telaSai },
  janela: { entra: janelaEntra, sai: janelaSai },
  aviso: { entra: avisoEntra, sai: avisoSai },
  travessia: {
    sai: () => [
      { opacity: 1, filter: 'none' },
      { opacity: 0, filter: 'sepia(.5) brightness(.55)' },
    ],
    entra: () => [
      { clipPath: 'circle(0% at 50% 100%)', filter: 'brightness(1.25) sepia(.25)' },
      { offset: 0.7, filter: 'brightness(1.05) sepia(.08)' },
      { clipPath: 'circle(150% at 50% 100%)', filter: 'none' },
    ],
    ms: 950,
  },
}
