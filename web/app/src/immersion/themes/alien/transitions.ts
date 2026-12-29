import type { Direcao } from '@/shared/navigation/routes'
import type { ContextoJanela, ContextoTransicao, Curva, Manifesto } from '@/immersion/types'

/* ---------- AJUDAS ---------- */

const bez = (c: Curva) => `cubic-bezier(${c.join(',')})`

function semFlashes(): boolean {
  return document.documentElement.classList.contains('imx-sem-flashes')
}

function desvio(dir: Direcao): number {
  return dir.tipo === 'lado' ? dir.sinal * 18 : 0
}

function escala(dir: Direcao): number {
  if (dir.tipo === 'dentro') return 0.985
  if (dir.tipo === 'fora') return 1.015
  return 1
}

function pontoDeOrigem(caixa: HTMLElement, o: DOMRect | null): string {
  const f = caixa.getBoundingClientRect()
  if (!o || o.width <= 0) return '50% 50%'
  const x = Math.min(f.width, Math.max(0, o.left + o.width / 2 - f.left))
  const y = Math.min(f.height, Math.max(0, o.top + o.height / 2 - f.top))
  return `${x.toFixed(1)}px ${y.toFixed(1)}px`
}

/* ---------- TELA ---------- */

function entraTela(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const dx = desvio(c.dir)
  const s = escala(c.dir)
  const nevoa = c.intensidade === 'epico' && !semFlashes() ? 'blur(3px) saturate(1.3)' : 'blur(1.5px)'
  return el.animate(
    [
      { opacity: 0, transform: `translateX(${dx}px) scale(${s})`, filter: nevoa },
      { offset: 0.6, opacity: 1, filter: 'blur(0)' },
      { opacity: 1, transform: 'none', filter: 'none' },
    ],
    { duration: Math.min(c.ms(c.mov.painel), 600), delay: c.atraso, easing: bez(c.mov.entra), fill: 'backwards' },
  )
}

function saiTela(el: HTMLElement, c: ContextoTransicao): Animation | null {
  const dur = Math.round(Math.min(c.ms(c.mov.painel), 600) * 0.55)
  const dx = desvio(c.dir)
  return el.animate(
    [
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: `translateX(${-dx * 0.5}px) scale(.99)`, filter: 'blur(2px)' },
    ],
    { duration: dur, easing: bez(c.mov.sai), fill: 'forwards' },
  )
}

function cortina(veu: HTMLElement, c: ContextoTransicao): Animation[] {
  if (c.dir.tipo === 'nenhuma') return []
  let x = '50%'
  if (c.dir.tipo === 'lado') x = c.dir.sinal > 0 ? '85%' : '15%'
  return [
    veu.animate(
      [
        { opacity: 0.85, clipPath: `circle(0% at ${x} 60%)` },
        { offset: 0.5, opacity: 0.55, clipPath: `circle(70% at ${x} 60%)` },
        { opacity: 0, clipPath: `circle(140% at ${x} 60%)` },
      ],
      { duration: Math.min(c.ms(c.mov.painel), 520), delay: c.atraso, easing: bez(c.mov.entra) },
    ),
  ]
}

/* ---------- JANELA ---------- */

function entraJanela(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  const transformOrigin = pontoDeOrigem(caixa, c.origem)
  if (c.documento) {
    return caixa.animate(
      [
        { transformOrigin, clipPath: 'ellipse(0% 0% at 50% 50%)', opacity: 0.4 },
        { transformOrigin, clipPath: 'ellipse(90% 90% at 50% 50%)', opacity: 1 },
      ],
      { duration: c.ms(c.mov.painel), easing: bez(c.mov.entra), fill: 'backwards' },
    )
  }
  return caixa.animate(
    [
      { transformOrigin, transform: 'scale(.82)', opacity: 0, filter: 'blur(4px)' },
      { offset: 0.65, transformOrigin, transform: 'scale(1.015)', opacity: 1, filter: 'blur(0)' },
      { transformOrigin, transform: 'none', opacity: 1, filter: 'none' },
    ],
    { duration: c.ms(c.mov.base), easing: bez(c.mov.entra), fill: 'backwards' },
  )
}

function saiJanela(caixa: HTMLElement, c: ContextoJanela): Animation | null {
  return caixa.animate(
    [
      { transform: 'none', opacity: 1, filter: 'none' },
      { transform: 'scale(.9)', opacity: 0, filter: 'blur(4px)' },
    ],
    { duration: Math.round(c.ms(c.mov.base) * 0.7), easing: bez(c.mov.sai), fill: 'forwards' },
  )
}

/* ---------- AVISO ---------- */

function entraAviso(el: HTMLElement, c: ContextoTransicao): Animation | null {
  return el.animate(
    [
      { transform: 'translateX(12px) scale(.94)', opacity: 0, filter: 'blur(3px)' },
      { offset: 0.7, transform: 'translateX(-2px) scale(1.01)', opacity: 1, filter: 'blur(0)' },
      { transform: 'none', opacity: 1, filter: 'none' },
    ],
    { duration: c.ms(c.mov.base), easing: bez(c.mov.entra), fill: 'backwards' },
  )
}

/* ---------- MANIFESTO ---------- */

export const transicoes: Manifesto['transicoes'] = {
  tela: { entra: entraTela, sai: saiTela, cortina },
  janela: { entra: entraJanela, sai: saiJanela },
  aviso: { entra: entraAviso },
  travessia: {
    sai: () => [
      { opacity: 1, clipPath: 'circle(150% at 50% 60%)', filter: 'none' },
      { opacity: 0, clipPath: 'circle(0% at 50% 60%)', filter: 'blur(6px) saturate(1.4)' },
    ],
    entra: () => [
      { clipPath: 'circle(0% at 50% 60%)', filter: 'blur(6px)' },
      { offset: 0.7, clipPath: 'circle(90% at 50% 60%)', filter: 'blur(0)' },
      { clipPath: 'circle(150% at 50% 60%)', filter: 'none' },
    ],
    ms: 1000,
  },
}
