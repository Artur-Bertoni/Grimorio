import { audioDoSom, sintetizador } from '@/motion/sounds'
import { ouveAsPassagens } from './kit/passage'
import type { IdTema, Sintetizador } from './types'

/* ---------- TIPOS ---------- */

type Onda = { taxa: number; prof: number; alvo?: 'vol' | 'freq' }
type Ruido = {
  cor: 'branco' | 'rosa' | 'marrom'
  vol: number
  filtro?: BiquadFilterType
  freq?: number
  q?: number
  onda?: Onda
}
type Zumbido = { freqs: readonly number[]; vol: number; tipo?: OscillatorType; corte?: number; onda?: Onda }
type Vez = { cada: readonly [number, number]; vol?: number; faz: (s: Sintetizador, k: number) => void }
export type Estudio = { c: AudioContext; saida: AudioNode; agora: number }
type Cena = { cada: readonly [number, number]; primeira?: number; faz: (e: Estudio, k: number) => number | void }
export type Palco = {
  ruido: (o: Ruido) => void
  zumbido: (o: Zumbido) => void
  vez: (o: Vez) => void
  cena: (o: Cena) => void
  sorte: (de?: number, ate?: number) => number
}
export type Paisagem = (p: Palco) => void

type Modulo = { default: Paisagem }

const PAISAGENS: Record<IdTema, () => Promise<Modulo>> = {
  floresta: () => import('./themes/forest/soundscape'),
  pergaminho: () => import('./themes/parchment/soundscape'),
  taverna: () => import('./themes/tavern/soundscape'),
  sangue: () => import('./themes/blood/soundscape'),
  abismo: () => import('./themes/abyss/soundscape'),
  veu: () => import('./themes/veil/soundscape'),
  luar: () => import('./themes/moonlight/soundscape'),
  noir: () => import('./themes/noir/soundscape'),
  dossie: () => import('./themes/dossier/soundscape'),
  cinza: () => import('./themes/steel/soundscape'),
  neon: () => import('./themes/neon/soundscape'),
  alien: () => import('./themes/alien/soundscape'),
  dragao: () => import('./themes/dragon/soundscape'),
  ouro: () => import('./themes/gold/soundscape'),
  maldicao: () => import('./themes/curse/soundscape'),
  vapor: () => import('./themes/steampunk/soundscape'),
  pirata: () => import('./themes/pirate/soundscape'),
  hacker: () => import('./themes/hacker/soundscape'),
  esqueleto: () => import('./themes/skeleton/soundscape'),
  natal: () => import('./themes/christmas/soundscape'),
  halloween: () => import('./themes/halloween/soundscape'),
  anonovo: () => import('./themes/new-year/soundscape'),
  pascoa: () => import('./themes/easter/soundscape'),
}

const VOLUME_DO_MUNDO = 0.55
const FADE = 1800

function sorte(de = 0, ate = 1): number {
  return de + Math.random() * (ate - de) // NOSONAR
}

/* ---------- RUIDO ---------- */

const buffers = new Map<string, AudioBuffer>()

function branco(d: Float32Array): void {
  for (let i = 0; i < d.length; i++) d[i] = (sorte() * 2 - 1) * 0.5
}

function rosa(d: Float32Array): void {
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  for (let i = 0; i < d.length; i++) {
    const w = sorte() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856
    b4 = 0.55 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.016898
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * 0.5362) * 0.11
  }
}

function marrom(d: Float32Array): void {
  let ult = 0
  for (let i = 0; i < d.length; i++) {
    ult = (ult + 0.02 * (sorte() * 2 - 1)) / 1.02
    d[i] = ult * 3.5
  }
}

function emenda(d: Float32Array, n: number): void {
  const fim = d.length - n
  for (let j = 0; j < n; j++) {
    const k = j / n
    d[fim + j] = (d[fim + j] ?? 0) * (1 - k) + (d[j] ?? 0) * k
  }
}

function bufferDe(c: AudioContext, cor: Ruido['cor']): AudioBuffer {
  const chave = cor + c.sampleRate
  const pronto = buffers.get(chave)
  if (pronto) return pronto
  const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
  const d = b.getChannelData(0)
  if (cor === 'branco') branco(d)
  else if (cor === 'rosa') rosa(d)
  else marrom(d)
  emenda(d, 4096)
  buffers.set(chave, b)
  return b
}

/* ---------- UMA PAISAGEM TOCANDO ---------- */

type Toque = (s: Sintetizador, k: number) => void
type Instancia = { entra: (ms: number) => void; sai: (ms: number) => void; toca: (faz: Toque, vol: number) => void }

function tenta(fn: () => void): boolean {
  try {
    fn()
    return true
  } catch {
    return false
  }
}

function monta(c: AudioContext, destino: AudioNode, paisagem: Paisagem): Instancia {
  const bus = c.createGain()
  bus.gain.value = 0
  bus.connect(destino)
  const fontes: AudioScheduledSourceNode[] = []
  const relogios = new Set<number>()
  let vivo = true

  function ondula(p: AudioParam, prof: number, taxa: number): void {
    const lfo = c.createOscillator()
    const g = c.createGain()
    lfo.frequency.value = taxa
    g.gain.value = prof
    lfo.connect(g)
    g.connect(p)
    lfo.start()
    fontes.push(lfo)
  }

  function filtro(tipo: BiquadFilterType, freq: number, q?: number): BiquadFilterNode {
    const f = c.createBiquadFilter()
    f.type = tipo
    f.frequency.value = freq
    if (q) f.Q.value = q
    return f
  }

  function repete([de, ate]: readonly [number, number], faz: () => number | void, primeira?: number): void {
    const agenda = (espera: number): void => {
      const id = globalThis.setTimeout(() => {
        relogios.delete(id)
        if (!vivo) return
        let dura = 0
        tenta(() => {
          dura = faz() || 0
        })
        agenda(dura + sorte(de, ate))
      }, espera * 1000)
      relogios.add(id)
    }
    agenda(primeira ?? sorte(de, ate))
  }

  const palco: Palco = {
    ruido(o) {
      const src = c.createBufferSource()
      src.buffer = bufferDe(c, o.cor)
      src.loop = true
      const g = c.createGain()
      g.gain.value = o.vol
      if (o.filtro) {
        const f = filtro(o.filtro, o.freq ?? 1000, o.q)
        src.connect(f)
        f.connect(g)
        if (o.onda?.alvo === 'freq') ondula(f.frequency, (o.freq ?? 1000) * o.onda.prof, o.onda.taxa)
      } else src.connect(g)
      if (o.onda && o.onda.alvo !== 'freq') ondula(g.gain, o.vol * o.onda.prof, o.onda.taxa)
      g.connect(bus)
      src.start(0, sorte(0, 3.5))
      fontes.push(src)
    },
    zumbido(o) {
      const g = c.createGain()
      g.gain.value = o.vol / Math.sqrt(o.freqs.length)
      const f = filtro('lowpass', o.corte ?? 2400)
      f.connect(g)
      g.connect(bus)
      for (const fr of o.freqs) {
        const osc = c.createOscillator()
        osc.type = o.tipo ?? 'sine'
        osc.frequency.value = fr
        osc.connect(f)
        if (o.onda?.alvo === 'freq') ondula(osc.detune, o.onda.prof * 100, o.onda.taxa)
        osc.start()
        fontes.push(osc)
      }
      if (o.onda && o.onda.alvo !== 'freq')
        ondula(g.gain, (o.vol / Math.sqrt(o.freqs.length)) * o.onda.prof, o.onda.taxa)
    },
    vez(o) {
      repete(o.cada, () => o.faz(sintetizador(c, bus, o.vol ?? 0.5, { o: 'sine', f: 1 }), sorte()))
    },
    cena(o) {
      repete(o.cada, () => o.faz({ c, saida: bus, agora: c.currentTime + 0.05 }, sorte()), o.primeira)
    },
    sorte,
  }

  tenta(() => paisagem(palco))

  return {
    toca(faz, vol) {
      tenta(() => faz(sintetizador(c, bus, vol, { o: 'sine', f: 1 }), sorte()))
    },
    entra(ms) {
      const t = c.currentTime
      bus.gain.cancelScheduledValues(t)
      bus.gain.setValueAtTime(bus.gain.value, t)
      bus.gain.linearRampToValueAtTime(1, t + ms / 1000)
    },
    sai(ms) {
      const t = c.currentTime
      bus.gain.cancelScheduledValues(t)
      bus.gain.setValueAtTime(bus.gain.value, t)
      bus.gain.linearRampToValueAtTime(0, t + ms / 1000)
      vivo = false
      for (const id of relogios) globalThis.clearTimeout(id)
      relogios.clear()
      globalThis.setTimeout(() => {
        for (const f of fontes) tenta(() => f.stop())
        tenta(() => bus.disconnect())
      }, ms + 80)
    },
  }
}

/* ---------- O QUE TOCA AGORA ---------- */

let saida: GainNode | null = null
let atual: Instancia | null = null
let pedido = 0
let abafo = 0

ouveAsPassagens((faz, vol) => {
  if (!document.hidden) atual?.toca(faz, vol)
})

function saidaDe(c: AudioContext): GainNode {
  if (!saida) {
    saida = c.createGain()
    saida.connect(c.destination)
  }
  return saida
}

export function volumeDaPaisagem(vol: number): void {
  const c = audioDoSom()
  if (!c || !saida) return
  const t = c.currentTime
  saida.gain.cancelScheduledValues(t)
  saida.gain.setValueAtTime(saida.gain.value, t)
  saida.gain.linearRampToValueAtTime(Math.max(0, Math.min(1, vol)) * VOLUME_DO_MUNDO, t + 0.15)
}

export async function tocaPaisagem(tema: IdTema, vol: number): Promise<boolean> {
  const c = audioDoSom()
  if (!c) return false
  const meu = ++pedido
  if (c.state === 'suspended') await c.resume().catch(() => undefined)
  let m: Modulo
  try {
    m = await PAISAGENS[tema]()
  } catch {
    return false
  }
  if (meu !== pedido) return false
  const destino = saidaDe(c)
  destino.gain.value = Math.max(0, Math.min(1, vol)) * VOLUME_DO_MUNDO
  atual?.sai(FADE)
  atual = monta(c, destino, m.default)
  atual.entra(FADE)
  return true
}

export function paraPaisagem(ms = 1200): void {
  pedido++
  atual?.sai(ms)
  atual = null
}

export function abafaPaisagem(ms: number, cheio: number): void {
  const c = audioDoSom()
  if (!c || !saida || !atual || ms <= 0) return
  const id = ++abafo
  const s = saida
  const t = c.currentTime
  s.gain.cancelScheduledValues(t)
  s.gain.setValueAtTime(s.gain.value, t)
  s.gain.linearRampToValueAtTime(cheio * VOLUME_DO_MUNDO * 0.35, t + 0.26)
  globalThis.setTimeout(() => {
    if (id === abafo) volumeDaPaisagem(cheio)
  }, ms + 260)
}
