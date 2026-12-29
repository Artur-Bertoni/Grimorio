import { AnimatePresence, usePresence, usePresenceData } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { entraTela, saiTela } from '@/immersion'
import { movimentoAgora } from '@/immersion/registry'
import { nivelAgora, type Nivel } from '@/motion/level'
import { CURVA, DIST, DUR, PASSO, PASSOS_MAX } from '@/motion/tokens'
import type { Direcao } from '@/shared/navigation/routes'

type Modo = 'tela' | 'parte'

const CURVA_CSS = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`

function deslocamento(dir: Direcao, distancia: number): { x: number; y: number; s: number } {
  if (dir.tipo === 'lado') return { x: dir.sinal * distancia, y: 0, s: 1 }
  if (dir.tipo === 'dentro') return { x: 0, y: distancia * 0.6, s: 0.985 }
  if (dir.tipo === 'fora') return { x: 0, y: -distancia * 0.4, s: 1.01 }
  return { x: 0, y: distancia * 0.4, s: 1 }
}

function transformacao(d: { x: number; y: number; s: number }): string {
  return `translate(${d.x}px, ${d.y}px) scale(${d.s})`
}

function emOrdem(blocos: HTMLElement[], dir: Direcao): HTMLElement[] {
  const pos = blocos.map((b) => ({ b, r: b.getBoundingClientRect() }))
  const contra = dir.tipo === 'lado' && dir.sinal < 0
  return pos
    .sort((a, z) => {
      const linha = Math.round(a.r.top / 24) - Math.round(z.r.top / 24)
      if (linha) return linha
      return contra ? z.r.left - a.r.left : a.r.left - z.r.left
    })
    .map((p) => p.b)
}

function visivelNaJanela(b: HTMLElement): boolean {
  const r = b.getBoundingClientRect()
  return r.bottom > 0 && r.top < innerHeight
}

const ESPERA_SAIDA = DUR.curta * 0.6

export function montar(
  raiz: HTMLElement,
  dir: Direcao,
  nivel: Nivel = nivelAgora(),
  espera = 0,
  inteira = false,
): void {
  if (nivel === 'desligado') return
  const atraso = espera * 1000
  if (nivel === 'suave') {
    raiz.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: DUR.curta * 1000,
      delay: atraso,
      easing: 'ease-out',
      fill: 'backwards',
    })
    return
  }
  const tematica = inteira && entraTela(raiz, dir, atraso)
  const mov = movimentoAgora()
  const blocos = [...raiz.querySelectorAll<HTMLElement>('[data-monta]')].filter(visivelNaJanela)
  if (!blocos.length) {
    if (tematica) return
    raiz.animate(
      [
        { opacity: 0, transform: transformacao(deslocamento(dir, DIST.longa)) },
        { opacity: 1, transform: 'none' },
      ],
      { duration: DUR.tela * 1000, delay: atraso, easing: CURVA_CSS(CURVA.entra), fill: 'backwards' },
    )
    return
  }
  if (!tematica)
    raiz.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: DUR.media * 1000,
      delay: atraso,
      easing: 'ease-out',
      fill: 'backwards',
    })
  const d = deslocamento(dir, DIST.longa)
  emOrdem(blocos, dir).forEach((b, i) => {
    b.animate(
      [
        { opacity: 0, transform: transformacao(d) },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: mov.base * 1000,
        delay: atraso + Math.min(i, PASSOS_MAX) * PASSO * 1000,
        easing: CURVA_CSS(mov.entra),
        fill: 'backwards',
      },
    )
  })
}

function congela(el: HTMLElement, modo: Modo): () => void {
  const estilo = el.getAttribute('style')
  const ids = [...el.querySelectorAll('[id]')].map((x) => [x, x.id] as const)
  if (modo === 'tela') {
    const r = el.getBoundingClientRect()
    Object.assign(el.style, { position: 'fixed', top: r.top + 'px', left: r.left + 'px', width: r.width + 'px' })
  } else {
    Object.assign(el.style, {
      position: 'absolute',
      top: el.offsetTop + 'px',
      left: el.offsetLeft + 'px',
      width: el.offsetWidth + 'px',
    })
  }
  el.style.margin = '0'
  el.style.pointerEvents = 'none'
  el.style.zIndex = '-1'
  el.inert = true
  el.setAttribute('aria-hidden', 'true')
  ids.forEach(([x]) => x.removeAttribute('id'))
  return () => {
    el.getAnimations().forEach((a) => a.cancel())
    if (estilo === null) el.removeAttribute('style')
    else el.setAttribute('style', estilo)
    el.inert = false
    el.removeAttribute('aria-hidden')
    ids.forEach(([x, id]) => {
      if (!x.id) x.id = id
    })
  }
}

function destinoDaSaida(dir: Direcao): { x: number; y: number; s: number } {
  if (dir.tipo === 'dentro') return { x: 0, y: -DIST.curta, s: 0.97 }
  if (dir.tipo === 'fora') return { x: 0, y: DIST.media, s: 1 }
  return deslocamento(dir, -DIST.media)
}

function sair(el: HTMLElement, dir: Direcao, nivel: Nivel, inteira: boolean): Promise<unknown> {
  if (nivel === 'desligado') return Promise.resolve()
  if (nivel === 'suave') {
    return el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: DUR.curta * 1000,
      easing: 'ease-in',
      fill: 'forwards',
    }).finished
  }
  const tematica = inteira ? saiTela(el, dir) : null
  if (tematica) return tematica
  const fim = destinoDaSaida(dir)
  return el.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: transformacao(fim) },
    ],
    { duration: DUR.curta * 1000, easing: CURVA_CSS(CURVA.sai), fill: 'forwards' },
  ).finished
}

type PropsTela = { dir: Direcao; modo: Modo; pula: boolean; espera: number; className?: string; children: ReactNode }

function Tela({ dir, modo, pula, espera, className, children }: Readonly<PropsTela>) {
  const ref = useRef<HTMLDivElement>(null)
  const [presente, solta] = usePresence()
  const dirNaSaida = usePresenceData() as Direcao | undefined
  const entrou = useRef(false)
  const descongela = useRef<(() => void) | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || entrou.current) return
    entrou.current = true
    if (!pula) queueMicrotask(() => montar(el, dir, nivelAgora(), espera, modo === 'tela'))
  }, [dir, pula, espera, modo])

  useLayoutEffect(() => {
    if (presente) {
      descongela.current?.()
      descongela.current = null
      return
    }
    const el = ref.current
    if (!el) {
      solta?.()
      return
    }
    descongela.current ??= congela(el, modo)
    let feito = false
    const fim = () => {
      if (!feito) {
        feito = true
        solta?.()
      }
    }
    sair(el, dirNaSaida ?? dir, nivelAgora(), modo === 'tela').then(fim, fim)
    const limite = setTimeout(fim, 600)
    return () => {
      feito = true
      clearTimeout(limite)
    }
  }, [presente, solta, modo, dir, dirNaSaida])

  return (
    <div ref={ref} className={(modo === 'tela' ? 'tela' : 'parte') + (className ? ' ' + className : '')}>
      {children}
    </div>
  )
}

type PropsTroca = { chave: string; dir: Direcao; modo?: Modo; className?: string; children: ReactNode }

export function Troca({ chave, dir, modo = 'tela', className, children }: Readonly<PropsTroca>) {
  const montou = useRef(false)
  useEffect(() => {
    montou.current = true
  }, [])
  const telas = (
    <AnimatePresence initial={false} custom={dir}>
      <Tela
        key={chave}
        dir={dir}
        modo={modo}
        pula={modo === 'parte' && !montou.current}
        espera={montou.current ? ESPERA_SAIDA : 0}
        className={className}
      >
        {children}
      </Tela>
    </AnimatePresence>
  )
  return modo === 'parte' ? <div className="troca">{telas}</div> : telas
}
