import { useEffect, useRef } from 'react'
import { emCampoDeTexto } from '@/shared/layers/focus'
import { camadaDoTopo, lojaCamadas } from '@/shared/layers/layers'
import { tourAberto } from '@/tour/state'
import { lerLocal } from '@/shared/state/store'

type Atalho = {
  tecla: string
  ctrl?: boolean
  naCamada?: boolean
  quando?: (e: KeyboardEvent) => boolean
  faz: (e: KeyboardEvent) => void
}

const ATALHOS: Atalho[] = []

function atalhosLigados(): boolean {
  return lerLocal('grim_atalhos') !== '0'
}

function vale(a: Atalho, e: KeyboardEvent): boolean {
  if (e.key.toLowerCase() !== a.tecla.toLowerCase()) return false
  if (!!a.ctrl !== (e.ctrlKey || e.metaKey)) return false
  if (!a.ctrl && (e.altKey || !atalhosLigados() || emCampoDeTexto(e.target))) return false
  if (lojaCamadas.get().lista.length && !a.naCamada) return false
  return !a.quando || a.quando(e)
}

function aoTeclar(e: KeyboardEvent): void {
  if (typeof e.key !== 'string' || !e.key || tourAberto() || e.defaultPrevented || e.isComposing) return
  const a = ATALHOS.findLast((x) => vale(x, e))
  if (!a) return
  e.preventDefault()
  e.stopPropagation()
  a.faz(e)
}

let ligado = false

export function atalho(a: Atalho): () => void {
  if (!ligado) {
    ligado = true
    document.addEventListener('keydown', aoTeclar, true)
  }
  ATALHOS.push(a)
  return () => {
    const i = ATALHOS.indexOf(a)
    if (i >= 0) ATALHOS.splice(i, 1)
  }
}

export function useAtalho(a: Atalho | null): void {
  const atual = useRef(a)
  atual.current = a
  const tecla = a?.tecla ?? ''
  const ctrl = !!a?.ctrl
  const naCamada = !!a?.naCamada
  useEffect(() => {
    if (!tecla) return
    return atalho({
      tecla,
      ctrl,
      naCamada,
      quando: (e) => !!atual.current && (!atual.current.quando || atual.current.quando(e)),
      faz: (e) => atual.current?.faz(e),
    })
  }, [tecla, ctrl, naCamada])
}

export function teclaDaCamada(e: { target: EventTarget | null; defaultPrevented: boolean }, id: number): boolean {
  return !tourAberto() && camadaDoTopo()?.id === id && !emCampoDeTexto(e.target) && !e.defaultPrevented
}
