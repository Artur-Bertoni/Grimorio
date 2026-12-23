import { useEffect, useRef } from 'react'
import { intensidadeAgora } from '@/motion/level'
import { paletaDe } from '@/theme/scheme'
import { corDaPaleta } from './colors'
import { carregaAmbiente, ehTema } from './registry'
import type { ContextoAmbiente, PintorAmbiente, TokenCor } from './types'

const PARADO = { x: -1, y: -1, ativo: false }

function contexto(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, tema: string): ContextoAmbiente {
  const { v: paleta, esquema } = paletaDe(tema)
  return {
    ctx,
    w,
    h,
    dpr,
    intensidade: 'equilibrado',
    densidade: 0.5,
    claro: esquema === 'light',
    cor: (k: TokenCor, a = 1) => corDaPaleta(paleta, k, a),
    mouse: PARADO,
    clima: () => 'normal',
  }
}

export function MiniMundo({ tema, vivo }: Readonly<{ tema: string; vivo: boolean }>) {
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = cv.current
    const i = intensidadeAgora()
    if (!vivo || !el || !ehTema(tema) || i === 'minimo' || i === 'desligado') return
    let pintor: PintorAmbiente | null = null
    let raf = 0
    let antes = 0
    let t = 0
    let fora = false
    const laco = (agora: number) => {
      const dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 0
      antes = agora
      t += dt
      pintor?.quadro(dt, t)
      raf = requestAnimationFrame(laco)
    }
    void carregaAmbiente(tema)
      .then((amb) => {
        if (fora) return
        const ctx = el.getContext('2d')
        if (!ctx) return
        const dpr = Math.min(devicePixelRatio || 1, 1.5)
        const w = el.clientWidth || 200
        const h = el.clientHeight || 120
        el.width = Math.round(w * dpr)
        el.height = Math.round(h * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        try {
          pintor = (amb.miniatura ?? amb.fundo)(contexto(ctx, w, h, dpr, tema))
          pintor.redimensiona?.(w, h)
          raf = requestAnimationFrame(laco)
        } catch {
          pintor = null
        }
      })
      .catch(() => undefined)
    return () => {
      fora = true
      cancelAnimationFrame(raf)
      pintor?.fim?.()
      el.getContext('2d')?.clearRect(0, 0, el.width, el.height)
    }
  }, [tema, vivo])

  return (
    <canvas // NOSONAR
      ref={cv}
      className={'minimundo' + (vivo ? ' vivo' : '')}
      aria-hidden="true"
    />
  )
}
