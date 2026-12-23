import { corDoToken } from '@/immersion/colors'
import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'
import { desenhaSigilo } from './sigils'

/* ---------- AJUDAS ---------- */

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe: string,
  pai: HTMLElement,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  e.className = classe
  if (texto !== undefined) e.textContent = texto
  pai.appendChild(e)
  return e
}

function calmo(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

function sigiloEm(pai: HTMLElement, classe: string, i: number): void {
  const cv = el('canvas', classe, pai)
  const tam = 160
  cv.width = tam
  cv.height = tam
  const g = cv.getContext('2d')
  if (!g) return
  g.strokeStyle = corDoToken('blood2', 0.95)
  g.fillStyle = corDoToken('blood2', 0.95)
  g.lineWidth = 2.2
  g.lineCap = 'round'
  g.lineJoin = 'round'
  desenhaSigilo(g, i, tam / 2, tam / 2, tam * 0.4)
}

function roteiro(palco: HTMLElement): {
  anima: (alvo: Element, q: Keyframe[], o: KeyframeAnimationOptions) => Animation
  depois: (ms: number, fn: () => void) => void
  cena: (total: number) => Cinema
} {
  const anims: Animation[] = []
  const timers: ReturnType<typeof setTimeout>[] = []
  let acabou: (() => void) | null = null
  const fim = new Promise<void>((r) => {
    acabou = r
  })
  const encerra = () => {
    timers.forEach(clearTimeout)
    timers.length = 0
    anims.forEach((a) => a.cancel())
    anims.length = 0
    palco.replaceChildren()
    const r = acabou
    acabou = null
    r?.()
  }
  return {
    anima(alvo, q, o) {
      const a = alvo.animate(q, o)
      anims.push(a)
      return a
    },
    depois(ms, fn) {
      timers.push(setTimeout(fn, ms))
    },
    cena(total) {
      timers.push(setTimeout(encerra, total))
      return { fim, pula: encerra }
    },
  }
}

/* ---------- A CARTA VIRADA ---------- */

const CENTELHAS: Rajada = {
  n: 40,
  forma: 'estrela',
  cores: ['blood2', 'ok', 'fg', 'gold2'],
  velocidade: [80, 280],
  vida: [1, 1.8],
  tamanho: [1.4, 3],
  gravidade: -40,
  arrasto: 1.8,
}

export function cartaVirada(rotulo: string, nota: string, sigilo: number, rajada: Rajada = CENTELHAS) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const r = roteiro(palco)
    palco.classList.add('veu-cena')
    const quieto = calmo()
    const fundo = el('div', 'veu-fundo', palco)
    const mesa = el('div', 'veu-mesa', palco)
    const giro = el('div', 'veu-giro', mesa)
    const verso = el('div', 'veu-verso', giro)
    sigiloEm(verso, 'veu-sig', 1)
    const face = el('div', 'veu-face', giro)
    sigiloEm(face, 'veu-sig', sigilo)
    el('b', 'veu-valor', face, d.valor === undefined ? '' : String(d.valor))
    const tit = el('span', 'veu-rot', face, rotulo)
    if (nota) el('span', 'veu-nota', face, nota)

    const total = quieto ? 1800 : 2600
    r.anima(fundo, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], {
      duration: total,
      fill: 'forwards',
    })
    if (quieto) {
      giro.style.transform = 'none'
      r.anima(mesa, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], {
        duration: total,
        fill: 'forwards',
      })
      return r.cena(total)
    }
    r.anima(
      mesa,
      [
        { opacity: 0, transform: 'translateY(3rem) scale(.9)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0)', offset: 0.22 },
        { opacity: 1, transform: 'translateY(-.5rem) scale(1.02)', filter: 'blur(0)', offset: 0.8 },
        { opacity: 0, transform: 'translateY(-2.5rem) scale(1.04)', filter: 'blur(8px)' },
      ],
      { duration: total, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'forwards' },
    )
    r.anima(
      giro,
      [
        { transform: 'rotateY(180deg)' },
        { transform: 'rotateY(180deg)', offset: 0.22 },
        { transform: 'rotateY(0deg)', offset: 0.5 },
        { transform: 'rotateY(0deg)' },
      ],
      {
        duration: total,
        easing: 'cubic-bezier(.45,.05,.25,1)',
        fill: 'forwards',
      },
    )
    r.depois(total * 0.4, () => {
      kit.rajada(rajada, 'centro')
      void kit.revela(tit, 'nevoa')
    })
    return r.cena(total)
  }
}

/* ---------- A CORTINA DO CAPITULO ---------- */

export function cortinaDoCapitulo(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const r = roteiro(palco)
  palco.classList.add('veu-cena')
  const quieto = calmo()
  const esq = el('div', 'veu-pano esq', palco)
  const dir = el('div', 'veu-pano dir', palco)
  const corpo = el('div', 'veu-capitulo', palco)
  if (d.numero) el('span', 'veu-num', corpo, d.numero)
  const tit = el('b', 'veu-tit', corpo, d.titulo ?? '')
  el('i', 'veu-orn', corpo)

  const total = quieto ? 2000 : 3400
  const abre = quieto ? [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }] : null
  for (const [pano, sinal] of [
    [esq, -1],
    [dir, 1],
  ] as const) {
    r.anima(
      pano,
      abre ?? [
        { transform: 'translateX(0) skewX(0deg)', opacity: 1 },
        { transform: 'translateX(0) skewX(0deg)', opacity: 1, offset: 0.38 },
        { transform: `translateX(${sinal * 45}%) skewX(${sinal * -4}deg)`, opacity: 0.9, offset: 0.62 },
        { transform: `translateX(${sinal * 102}%) skewX(0deg)`, opacity: 0 },
      ],
      { duration: total, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' },
    )
  }
  const parado = { transform: 'none', filter: 'none' }
  r.anima(
    corpo,
    [
      { opacity: 0, ...parado },
      { opacity: 1, offset: 0.08, ...parado },
      { opacity: 1, offset: 0.78, ...parado },
      { opacity: 0, ...(quieto ? parado : { transform: 'translateY(-1.5rem)', filter: 'blur(6px)' }) },
    ],
    { duration: total, fill: 'forwards' },
  )
  r.depois(120, () => {
    void kit.revela(tit, 'nevoa')
  })
  return r.cena(total)
}
