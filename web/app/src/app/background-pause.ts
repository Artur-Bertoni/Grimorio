import { audioAtual } from '@/features/soundtrack/player'
import { acordaMotor } from '@/immersion/engine'
import { contextoDoSom } from '@/motion/sounds'
import { pausaEmSegundoPlano } from '@/motion/background'

let pausado = false
let faixaPausada: HTMLAudioElement | null = null

function foraDeVista(): boolean {
  return document.hidden || !document.hasFocus()
}

function pausa(): void {
  document.documentElement.classList.add('pausado')
  contextoDoSom()
    ?.suspend()
    .catch(() => undefined)
  const a = audioAtual()
  if (a && !a.paused) {
    a.pause()
    faixaPausada = a
  }
}

function retoma(): void {
  document.documentElement.classList.remove('pausado')
  contextoDoSom()
    ?.resume()
    .catch(() => undefined)
  if (faixaPausada && faixaPausada === audioAtual()) faixaPausada.play().catch(() => undefined)
  faixaPausada = null
  acordaMotor()
}

function avalia(): void {
  const deve = pausaEmSegundoPlano() && foraDeVista()
  if (deve === pausado) return
  pausado = deve
  if (deve) pausa()
  else retoma()
}

export function ligaPausaEmSegundoPlano(): void {
  document.addEventListener('visibilitychange', avalia)
  addEventListener('blur', avalia)
  addEventListener('focus', avalia)
}
