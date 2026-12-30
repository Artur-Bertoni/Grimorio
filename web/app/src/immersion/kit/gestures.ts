import type { ContextoTransicao, Curva, Manifesto, Movimento, Travessia } from '@/immersion/types'

const bezier = (c: Curva) => `cubic-bezier(${c.join(',')})`

/* ---------- PARA ONDE A TELA VEM ---------- */

export function vindo(c: ContextoTransicao, px: number): string {
  const d = c.dir
  if (d.tipo === 'lado') return `translate(${d.sinal * px}px, 0px)`
  if (d.tipo === 'dentro') return 'scale(.965)'
  if (d.tipo === 'fora') return 'scale(1.03)'
  return `translateY(${Math.round(px / 2)}px)`
}

/* ---------- OS GESTOS DO TEMA ---------- */

export type Gestos = {
  tela: (c: ContextoTransicao) => Keyframe[]
  telaSai: Keyframe[]
  janela: Keyframe[]
  janelaSai: Keyframe[]
  livro?: Keyframe[]
  aviso: Keyframe[]
  travessia: Travessia
}

export function gestos(g: Gestos, mov: Movimento): Manifesto['transicoes'] {
  const entra = (el: HTMLElement, quadros: Keyframe[], ms: number, atraso = 0) =>
    el.animate(quadros, { duration: ms, delay: atraso, easing: bezier(mov.entra), fill: 'backwards' })
  const sai = (el: HTMLElement, quadros: Keyframe[], ms: number) =>
    el.animate(quadros, { duration: ms, easing: bezier(mov.sai), fill: 'forwards' })
  return {
    tela: {
      entra: (el, c) => entra(el, g.tela(c), c.ms(c.mov.painel), c.atraso),
      sai: (el, c) => sai(el, g.telaSai, c.ms(c.mov.painel * 0.55)),
    },
    janela: {
      entra: (el, c) => entra(el, c.documento && g.livro ? g.livro : g.janela, c.ms(c.mov.painel)),
      sai: (el, c) => sai(el, g.janelaSai, c.ms(c.mov.base * 0.6)),
    },
    aviso: { entra: (el, c) => entra(el, g.aviso, c.ms(Math.min(0.55, c.mov.painel))) },
    travessia: g.travessia,
  }
}

/* ---------- A FOLHA QUE ABRE ---------- */

export const FOLHA: Keyframe[] = [
  { opacity: 0, transformOrigin: '0 50%', transform: 'perspective(70rem) rotateY(-26deg)' },
  { offset: 0.6, opacity: 1, transformOrigin: '0 50%', transform: 'perspective(70rem) rotateY(3deg)' },
  { transformOrigin: '0 50%', transform: 'none' },
]
