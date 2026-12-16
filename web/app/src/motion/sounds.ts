import { lerLocal } from '../core/store'

type Mesa = {
  nota: (freq: number, ini: number, dur: number, vol: number, tipo?: OscillatorType | null, ate?: number) => void
  chiado: (ini: number, dur: number, vol: number, freq: number, filtro?: BiquadFilterType) => void
}

const TIMBRE: Record<string, { o: OscillatorType; f: number }> = {
  fantasia: { o: 'triangle', f: 1 },
  terror: { o: 'sawtooth', f: 0.5 },
  misterio: { o: 'sine', f: 0.75 },
  investigacao: { o: 'square', f: 0.6 },
  ficcao: { o: 'square', f: 1.5 },
}

const RECEITAS = {
  dado(s: Mesa) { for (let k = 0; k < 7; k++) s.chiado(k * 0.075 + Math.random() * 0.02, 0.045, 1.2, 1800 + Math.random() * 1500) },
  cai(s: Mesa) { s.chiado(0, 0.09, 1.4, 700, 'lowpass'); s.nota(220, 0, 0.12, 0.6, 'sine', 110) },
  max(s: Mesa) { [523, 659, 784, 1047].forEach((f, i) => s.nota(f, i * 0.09, 0.5, 0.8)) },
  min(s: Mesa) { s.nota(196, 0, 0.5, 0.9, null, 82); s.nota(147, 0.12, 0.6, 0.7, null, 61) },
  pagina(s: Mesa) { s.chiado(0, 0.28, 0.9, 2600, 'highpass') },
  abre(s: Mesa) { s.nota(440, 0, 0.14, 0.3, null, 660) },
  fecha(s: Mesa) { s.nota(520, 0, 0.12, 0.25, null, 330) },
  revela(s: Mesa) { s.chiado(0, 0.35, 0.6, 1200); [392, 523, 784].forEach((f, i) => s.nota(f, 0.1 + i * 0.12, 0.6, 0.7)) },
  capitulo(s: Mesa) { s.nota(98, 0, 1.4, 0.9, null, 98); s.nota(196, 0.05, 1.2, 0.5); s.nota(294, 0.3, 1, 0.4) },
  pedido(s: Mesa) { s.nota(660, 0, 0.15, 0.6); s.nota(880, 0.16, 0.25, 0.6) },
  vez(s: Mesa) { s.nota(330, 0, 0.1, 0.5); s.nota(495, 0.1, 0.18, 0.5) },
  solta(s: Mesa) { s.chiado(0, 0.05, 0.9, 500, 'lowpass'); s.nota(180, 0, 0.09, 0.45, 'sine', 120) },
  ping(s: Mesa) { s.nota(880, 0, 0.12, 0.4, 'sine'); s.nota(1320, 0.08, 0.22, 0.3, 'sine') },
  porta(s: Mesa) { s.nota(140, 0, 0.38, 0.25, 'sawtooth', 95); s.chiado(0.02, 0.3, 0.5, 900, 'bandpass'); s.nota(70, 0.34, 0.12, 0.5, 'sine', 50) },
  tique(s: Mesa) { s.nota(1200, 0, 0.03, 0.18, 'sine') },
}

export type Som = keyof typeof RECEITAS

let contexto: AudioContext | null = null

export function somLigado(): boolean {
  return lerLocal('grim_som') !== '0'
}

function volume(): number {
  const v = Number.parseFloat(lerLocal('grim_somvol'))
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5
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

export function som(nome: Som): void {
  if (!somLigado()) return
  try {
    contexto ??= new AudioContext()
    const c = contexto
    if (c.state === 'suspended') c.resume().catch(() => undefined)
    const t0 = c.currentTime
    const vol = volume() * 0.35
    const tb = TIMBRE[document.documentElement.dataset.estilo ?? ''] ?? (TIMBRE.terror as { o: OscillatorType; f: number })
    const mesa: Mesa = {
      nota(fr, ini, dur, v, tipo, ate) {
        const o = c.createOscillator()
        const g = c.createGain()
        o.type = tipo ?? tb.o
        o.frequency.setValueAtTime(fr * tb.f, t0 + ini)
        if (ate) o.frequency.exponentialRampToValueAtTime(ate * tb.f, t0 + ini + dur)
        g.gain.setValueAtTime(0.0001, t0 + ini)
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * v), t0 + ini + 0.012)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + dur)
        o.connect(g)
        g.connect(c.destination)
        o.start(t0 + ini)
        o.stop(t0 + ini + dur + 0.03)
      },
      chiado(ini, dur, v, fq, filtro) {
        const q = Math.floor(c.sampleRate * dur)
        const b = c.createBuffer(1, q, c.sampleRate)
        const d = b.getChannelData(0)
        for (let i = 0; i < q; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / q)
        const s = c.createBufferSource()
        const fl = c.createBiquadFilter()
        const g = c.createGain()
        s.buffer = b
        fl.type = filtro ?? 'bandpass'
        fl.frequency.value = fq * tb.f
        g.gain.value = vol * v
        s.connect(fl)
        fl.connect(g)
        g.connect(c.destination)
        s.start(t0 + ini)
      },
    }
    RECEITAS[nome](mesa)
  } catch {
    return
  }
}
