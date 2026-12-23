import { gravarLocal, lerLocal } from '@/shared/state/store'
import { audioDoSom, somLigado, volumeDoSom } from '@/motion/sounds'

/* ---------- MUSICA DOS GUIAS ---------- */

const COLCHEIA = 0.22
const VOLTA = 96
const MELODIA: [number, number][] = [
  [74, 3],
  [72, 1],
  [69, 2],
  [67, 2],
  [69, 1],
  [65, 2],
  [64, 1],
  [62, 3],
  [65, 2],
  [67, 1],
  [69, 6],
  [69, 2],
  [72, 1],
  [74, 2],
  [76, 1],
  [77, 2],
  [76, 1],
  [74, 2],
  [72, 1],
  [69, 2],
  [67, 1],
  [65, 2],
  [64, 1],
  [62, 6],
  [65, 2],
  [67, 1],
  [69, 2],
  [69, 1],
  [72, 2],
  [69, 1],
  [67, 3],
  [65, 2],
  [64, 1],
  [62, 2],
  [65, 1],
  [64, 6],
  [65, 2],
  [67, 1],
  [69, 2],
  [72, 1],
  [74, 3],
  [72, 2],
  [69, 1],
  [67, 2],
  [64, 1],
  [65, 2],
  [64, 1],
  [62, 6],
]
const BAIXO = [50, 48, 50, 45, 45, 53, 48, 50, 53, 48, 50, 45, 53, 50, 48, 50]

type Evento = { c: number; f: 'alaude' | 'baixo' | 'bumbo' | 'toque'; m: number; d: number }

const EVENTOS: Evento[] = (() => {
  const ev: Evento[] = []
  let c = 0
  for (const [m, d] of MELODIA) {
    ev.push({ c, f: 'alaude', m, d })
    c += d
  }
  BAIXO.forEach((m, i) => {
    ev.push(
      { c: i * 6, f: 'baixo', m, d: 6 },
      { c: i * 6, f: 'bumbo', m: 0, d: 0 },
      { c: i * 6 + 3, f: 'toque', m: 0, d: 0 },
    )
  })
  return ev.sort((a, b) => a.c - b.c)
})()

type Saida = { ctx: AudioContext; mestre: GainNode; corda: BiquadFilterNode }

const M = { no: null as Saida | null, iv: 0, t0: 0, k: 0, bordao: [] as OscillatorNode[] }

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

export function musicaQuer(): boolean {
  return somLigado() && lerLocal('grim_guia_musica') !== '0'
}

export function musicaGrava(ligada: boolean): void {
  gravarLocal('grim_guia_musica', ligada ? '1' : '0')
  if (ligada) musicaToca()
  else musicaPara()
}

function corda(c: AudioContext, saida: AudioNode, f: number, t: number, dur: number, v: number): void {
  for (const [mult, tipo, peso] of [
    [1, 'triangle', 1],
    [2, 'sine', 0.35],
  ] as const) {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = tipo
    o.frequency.setValueAtTime(f * mult, t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(v * peso, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    g.connect(saida)
    o.start(t)
    o.stop(t + dur + 0.05)
  }
}

function bumbo(c: AudioContext, saida: AudioNode, t: number): void {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(120, t)
  o.frequency.exponentialRampToValueAtTime(52, t + 0.2)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.55, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
  o.connect(g)
  g.connect(saida)
  o.start(t)
  o.stop(t + 0.3)
}

function toque(c: AudioContext, saida: AudioNode, t: number): void {
  const q = Math.floor(c.sampleRate * 0.07)
  const b = c.createBuffer(1, q, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < q; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / q)
  const s = c.createBufferSource()
  const fl = c.createBiquadFilter()
  const g = c.createGain()
  s.buffer = b
  fl.type = 'bandpass'
  fl.frequency.value = 380
  g.gain.value = 0.22
  s.connect(fl)
  fl.connect(g)
  g.connect(saida)
  s.start(t)
}

function tocaEvento(s: Saida, e: Evento, t: number): void {
  const dur = e.d * COLCHEIA
  if (e.f === 'alaude') corda(s.ctx, s.corda, hz(e.m), t, Math.min(1.6, dur * 1.5 + 0.25), 0.42)
  else if (e.f === 'baixo') corda(s.ctx, s.corda, hz(e.m), t, dur * 1.1, 0.3)
  else if (e.f === 'bumbo') bumbo(s.ctx, s.mestre, t)
  else toque(s.ctx, s.mestre, t)
}

function agenda(): void {
  const s = M.no
  if (!s) return
  const ate = s.ctx.currentTime + 0.6
  for (;;) {
    const e = EVENTOS[M.k]
    if (!e) break
    const t = M.t0 + e.c * COLCHEIA
    if (t > ate) break
    if (t >= s.ctx.currentTime - 0.05) tocaEvento(s, e, t)
    M.k += 1
    if (M.k >= EVENTOS.length) {
      M.k = 0
      M.t0 += VOLTA * COLCHEIA
    }
  }
}

function acorda(): void {
  const s = M.no
  if (s?.ctx.state === 'suspended') s.ctx.resume().catch(() => undefined)
}

export function musicaToca(): void {
  if (M.no || !musicaQuer()) return
  const c = audioDoSom()
  if (!c) return
  try {
    if (c.state === 'suspended') {
      c.resume().catch(() => undefined)
      document.addEventListener('pointerdown', acorda, { once: true, capture: true })
      document.addEventListener('keydown', acorda, { once: true, capture: true })
    }
    const agora = c.currentTime
    const mestre = c.createGain()
    mestre.gain.setValueAtTime(0.0001, agora)
    mestre.gain.exponentialRampToValueAtTime(Math.max(0.0002, volumeDoSom() * 0.3), agora + 2)
    mestre.connect(c.destination)
    const filtro = c.createBiquadFilter()
    filtro.type = 'lowpass'
    filtro.frequency.value = 2600
    filtro.connect(mestre)
    const ronco = c.createBiquadFilter()
    ronco.type = 'lowpass'
    ronco.frequency.value = 650
    ronco.connect(mestre)
    const bordao: OscillatorNode[] = []
    for (const [m, v] of [
      [50, 0.05],
      [57, 0.035],
    ] as const) {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = 'sawtooth'
      o.frequency.value = hz(m)
      g.gain.value = v
      o.connect(g)
      g.connect(ronco)
      o.start(agora)
      bordao.push(o)
    }
    M.no = { ctx: c, mestre, corda: filtro }
    M.bordao = bordao
    M.t0 = agora + 0.15
    M.k = 0
    agenda()
    M.iv = globalThis.setInterval(agenda, 150)
  } catch {
    musicaPara()
  }
}

export function musicaPara(): void {
  clearInterval(M.iv)
  M.iv = 0
  const s = M.no
  const bordao = M.bordao
  M.no = null
  M.bordao = []
  document.removeEventListener('pointerdown', acorda, { capture: true })
  document.removeEventListener('keydown', acorda, { capture: true })
  if (!s) return
  try {
    const t = s.ctx.currentTime
    s.mestre.gain.cancelScheduledValues(t)
    s.mestre.gain.setValueAtTime(Math.max(0.0002, s.mestre.gain.value), t)
    s.mestre.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
    for (const o of bordao) o.stop(t + 0.75)
    globalThis.setTimeout(() => s.mestre.disconnect(), 900)
  } catch {
    s.mestre.disconnect()
  }
}
