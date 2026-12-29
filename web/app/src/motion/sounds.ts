import { lerLocal } from '@/shared/state/store'
import type { Receita, Sintetizador } from '@/immersion/types'

const TIMBRE: Record<string, { o: OscillatorType; f: number }> = {
  fantasia: { o: 'triangle', f: 1 },
  terror: { o: 'sawtooth', f: 0.5 },
  misterio: { o: 'sine', f: 0.75 },
  investigacao: { o: 'square', f: 0.6 },
  ficcao: { o: 'square', f: 1.5 },
  steampunk: { o: 'sawtooth', f: 0.8 },
}

const RECEITAS = {
  dado(s: Sintetizador) {
    for (let k = 0; k < 7; k++) s.chiado(k * 0.075 + Math.random() * 0.02, 0.045, 1.2, 1800 + Math.random() * 1500)
  },
  cai(s: Sintetizador) {
    s.chiado(0, 0.09, 1.4, 700, 'lowpass')
    s.nota(220, 0, 0.12, 0.6, 'sine', 110)
  },
  max(s: Sintetizador) {
    ;[523, 659, 784, 1047].forEach((f, i) => s.nota(f, i * 0.09, 0.5, 0.8))
  },
  min(s: Sintetizador) {
    s.nota(196, 0, 0.5, 0.9, null, 82)
    s.nota(147, 0.12, 0.6, 0.7, null, 61)
  },
  pagina(s: Sintetizador) {
    s.chiado(0, 0.28, 0.9, 2600, 'highpass')
  },
  abre(s: Sintetizador) {
    s.nota(440, 0, 0.14, 0.3, null, 660)
  },
  fecha(s: Sintetizador) {
    s.nota(520, 0, 0.12, 0.25, null, 330)
  },
  revela(s: Sintetizador) {
    s.chiado(0, 0.35, 0.6, 1200)
    ;[392, 523, 784].forEach((f, i) => s.nota(f, 0.1 + i * 0.12, 0.6, 0.7))
  },
  capitulo(s: Sintetizador) {
    s.nota(98, 0, 1.4, 0.9, null, 98)
    s.nota(196, 0.05, 1.2, 0.5)
    s.nota(294, 0.3, 1, 0.4)
  },
  pedido(s: Sintetizador) {
    s.nota(660, 0, 0.15, 0.6)
    s.nota(880, 0.16, 0.25, 0.6)
  },
  vez(s: Sintetizador) {
    s.nota(330, 0, 0.1, 0.5)
    s.nota(495, 0.1, 0.18, 0.5)
  },
  solta(s: Sintetizador) {
    s.chiado(0, 0.05, 0.9, 500, 'lowpass')
    s.nota(180, 0, 0.09, 0.45, 'sine', 120)
  },
  ping(s: Sintetizador) {
    s.nota(880, 0, 0.12, 0.4, 'sine')
    s.nota(1320, 0.08, 0.22, 0.3, 'sine')
  },
  porta(s: Sintetizador) {
    s.nota(140, 0, 0.38, 0.25, 'sawtooth', 95)
    s.chiado(0.02, 0.3, 0.5, 900, 'bandpass')
    s.nota(70, 0.34, 0.12, 0.5, 'sine', 50)
  },
  tique(s: Sintetizador) {
    s.nota(1200, 0, 0.03, 0.18, 'sine')
  },
  toque(s: Sintetizador) {
    s.nota(900, 0, 0.04, 0.16, 'sine', 700)
  },
  combate(s: Sintetizador) {
    s.nota(73, 0, 0.9, 0.9, 'sawtooth', 55)
    s.chiado(0, 0.5, 0.7, 300, 'lowpass')
    s.acorde([147, 220, 294], 0.15, 0.7, 0.5, null, 0.08)
  },
  vitoria(s: Sintetizador) {
    s.acorde([392, 494, 587, 784], 0, 0.9, 0.6, null, 0.1)
  },
  dano(s: Sintetizador) {
    s.chiado(0, 0.12, 1.2, 400, 'lowpass')
    s.nota(110, 0, 0.25, 0.8, 'sine', 55)
  },
  cura(s: Sintetizador) {
    s.acorde([523, 659, 784], 0, 0.6, 0.45, 'sine', 0.06)
  },
  nivel(s: Sintetizador) {
    s.acorde([392, 523, 659, 784, 1047], 0, 1.1, 0.6, null, 0.08)
  },
  queda(s: Sintetizador) {
    s.nota(110, 0, 2.2, 0.6, 'sine', 82)
    s.nota(131, 0.4, 2, 0.4, 'sine', 98)
    s.nota(165, 0.8, 1.8, 0.3, 'sine', 123)
  },
  descanso(s: Sintetizador) {
    s.acorde([262, 330, 392], 0, 1.6, 0.35, 'sine', 0.25)
  },
  mensagem(s: Sintetizador) {
    s.nota(784, 0, 0.18, 0.4, 'sine')
    s.nota(988, 0.12, 0.3, 0.35, 'sine')
  },
  salvou(s: Sintetizador) {
    s.chiado(0, 0.06, 0.8, 900, 'lowpass')
    s.nota(240, 0, 0.08, 0.4, 'sine', 160)
  },
}

export type Som = keyof typeof RECEITAS

export const SONS = Object.keys(RECEITAS) as Som[]

let contexto: AudioContext | null = null
let mestre: GainNode | null = null
let receitasDoTema: Partial<Record<Som, Receita>> = {}

export function usaReceitasDoTema(r: Partial<Record<Som, Receita>> | undefined): void {
  receitasDoTema = r ?? {}
}

export function somLigado(): boolean {
  return lerLocal('grim_som') !== '0'
}

function volume(): number {
  const v = Number.parseFloat(lerLocal('grim_somvol'))
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5
}

export function contextoDoSom(): AudioContext | null {
  return contexto
}

export function audioDoSom(): AudioContext | null {
  try {
    contexto ??= new AudioContext()
    return contexto
  } catch {
    return null
  }
}

export function volumeDoSom(): number {
  return volume()
}

function saida(c: AudioContext): GainNode {
  if (!mestre) {
    mestre = c.createGain()
    const comp = c.createDynamicsCompressor()
    mestre.connect(comp)
    comp.connect(c.destination)
  }
  return mestre
}

const varia = (x: number) => x * (0.95 + Math.random() * 0.1)

export function sintetizador(
  c: AudioContext,
  destino: AudioNode,
  vol: number,
  tb = { o: 'triangle' as OscillatorType, f: 1 },
): Sintetizador {
  const t0 = c.currentTime
  const tom = varia(1)
  const s: Sintetizador = {
    nota(fr, ini, dur, v, tipo, ate) {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = tipo ?? tb.o
      o.frequency.setValueAtTime(fr * tb.f * tom, t0 + ini)
      if (ate) o.frequency.exponentialRampToValueAtTime(ate * tb.f * tom, t0 + ini + dur)
      g.gain.setValueAtTime(0.0001, t0 + ini)
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * varia(v)), t0 + ini + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + dur)
      o.connect(g)
      g.connect(destino)
      o.start(t0 + ini)
      o.stop(t0 + ini + dur + 0.03)
    },
    chiado(ini, dur, v, fq, filtro, q) {
      const n = Math.max(1, Math.floor(c.sampleRate * dur))
      const b = c.createBuffer(1, n, c.sampleRate)
      const d = b.getChannelData(0)
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n)
      const fonte = c.createBufferSource()
      const fl = c.createBiquadFilter()
      const g = c.createGain()
      fonte.buffer = b
      fl.type = filtro ?? 'bandpass'
      fl.frequency.value = fq * tb.f * tom
      if (q) fl.Q.value = q
      g.gain.value = vol * varia(v)
      fonte.connect(fl)
      fl.connect(g)
      g.connect(destino)
      fonte.start(t0 + ini)
    },
    acorde(freqs, ini, dur, v, tipo, passo = 0) {
      freqs.forEach((f, i) => s.nota(f, ini + i * passo, dur, v / Math.sqrt(freqs.length), tipo))
    },
  }
  return s
}

export function som(nome: Som): void {
  if (!somLigado()) return
  try {
    contexto ??= new AudioContext()
    const c = contexto
    if (c.state === 'suspended') c.resume().catch(() => undefined)
    const tb =
      TIMBRE[document.documentElement.dataset.estilo ?? ''] ?? (TIMBRE.terror as { o: OscillatorType; f: number })
    const receita = receitasDoTema[nome] ?? RECEITAS[nome]
    receita(sintetizador(c, saida(c), volume() * 0.35, receitasDoTema[nome] ? { o: tb.o, f: 1 } : tb))
  } catch {
    return
  }
}
