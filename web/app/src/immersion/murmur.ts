import { audioDoSom, somLigado, volumeDoSom } from '@/motion/sounds'
import { VOZ_PADRAO } from './default'
import {
  escalaDosFormantes,
  formantesDe,
  GANHOS,
  hzDe,
  planeja,
  type MomentoDoMurmurio,
  type Plano,
  type PlanoDaVoz,
  type SalaDoMurmurio,
  type Silaba,
  type VozMurmurio,
} from './murmur-plan'
import { nivelAgora } from '@/motion/level'
import { murmurioLigado } from './prefs'
import { ehTema, lojaManifesto } from './registry'
import type { IdTema } from './types'

/* ---------- AS VOZES DE CADA TEMA ---------- */

type Modulo = { default: VozMurmurio }

const VOZES: Record<IdTema, () => Promise<Modulo>> = {
  floresta: () => import('./themes/forest/murmur'),
  pergaminho: () => import('./themes/parchment/murmur'),
  taverna: () => import('./themes/tavern/murmur'),
  sangue: () => import('./themes/blood/murmur'),
  abismo: () => import('./themes/abyss/murmur'),
  veu: () => import('./themes/veil/murmur'),
  luar: () => import('./themes/moonlight/murmur'),
  noir: () => import('./themes/noir/murmur'),
  dossie: () => import('./themes/dossier/murmur'),
  cinza: () => import('./themes/steel/murmur'),
  neon: () => import('./themes/neon/murmur'),
  alien: () => import('./themes/alien/murmur'),
  dragao: () => import('./themes/dragon/murmur'),
  ouro: () => import('./themes/gold/murmur'),
  maldicao: () => import('./themes/curse/murmur'),
  vapor: () => import('./themes/steampunk/murmur'),
  pirata: () => import('./themes/pirate/murmur'),
  hacker: () => import('./themes/hacker/murmur'),
  esqueleto: () => import('./themes/skeleton/murmur'),
  natal: () => import('./themes/christmas/murmur'),
  halloween: () => import('./themes/halloween/murmur'),
  anonovo: () => import('./themes/new-year/murmur'),
  pascoa: () => import('./themes/easter/murmur'),
}

const prontas = new Map<IdTema, VozMurmurio>()
const pedidas = new Map<IdTema, Promise<VozMurmurio>>()

function carregaVoz(id: IdTema): Promise<VozMurmurio> {
  const pronta = prontas.get(id)
  if (pronta) return Promise.resolve(pronta)
  let p = pedidas.get(id)
  if (!p) {
    p = VOZES[id]()
      .then((m) => {
        prontas.set(id, m.default)
        return m.default
      })
      .catch(() => {
        pedidas.delete(id)
        return VOZ_PADRAO
      })
    pedidas.set(id, p)
  }
  return p
}

function temaAgora(): IdTema | null {
  const id = lojaManifesto.get().id || document.documentElement.dataset.tema || ''
  return ehTema(id) ? id : null
}

/* ---------- RUIDO E ECO ---------- */

const ruidos = new Map<number, AudioBuffer>()
const ecos = new Map<string, AudioBuffer>()

function sorte(): number {
  return Math.random() // NOSONAR
}

function ruido(c: AudioContext): AudioBuffer {
  const pronto = ruidos.get(c.sampleRate)
  if (pronto) return pronto
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = sorte() * 2 - 1
  ruidos.set(c.sampleRate, b)
  return b
}

function eco(c: AudioContext, s: SalaDoMurmurio): AudioBuffer {
  const chave = s.dur.toFixed(2) + '|' + s.escura.toFixed(2) + '|' + c.sampleRate
  const pronto = ecos.get(chave)
  if (pronto) return pronto
  const n = Math.max(1, Math.ceil(c.sampleRate * Math.max(0.2, s.dur)))
  const pre = Math.floor(c.sampleRate * 0.012)
  const b = c.createBuffer(2, n, c.sampleRate)
  const a = Math.min(0.95, Math.max(0, s.escura)) * 0.92
  for (let canal = 0; canal < 2; canal++) {
    const d = b.getChannelData(canal)
    let y = 0
    for (let i = pre; i < n; i++) {
      y += (1 - a) * (sorte() * 2 - 1 - y)
      d[i] = y * Math.exp((-6.9 * i) / n)
    }
  }
  ecos.set(chave, b)
  return b
}

function curvaAspera(k: number): Float32Array<ArrayBuffer> {
  const n = 1024
  const l = new Float32Array(n)
  const forca = 1 + k * 6
  const norma = Math.tanh(forca)
  for (let i = 0; i < n; i++) l[i] = Math.tanh(forca * ((i / (n - 1)) * 2 - 1)) / norma
  return l
}

/* ---------- UMA FALA ---------- */

type Fala = { para: (s: number) => void }

type Montagem = {
  c: AudioContext
  voz: VozMurmurio
  p: Plano
  t0: number
  fim: number
  mistura: GainNode
  fontes: AudioScheduledSourceNode[]
  nos: AudioNode[]
}

const GANHO_DA_FONTE = { voz: 3.2, bipe: 1.6, sopro: 9 } as const
const LARGURA_VOZ = [80, 100, 140] as const
const LARGURA_SOPRO = [170, 210, 280] as const

function no<T extends AudioNode>(m: Montagem, n: T): T {
  m.nos.push(n)
  return n
}

function filtro(m: Montagem, tipo: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
  const f = no(m, m.c.createBiquadFilter())
  f.type = tipo
  f.frequency.value = freq
  f.Q.value = q
  return f
}

function fonteDeRuido(m: Montagem, ini: number, fim: number): AudioBufferSourceNode {
  const r = m.c.createBufferSource()
  r.buffer = ruido(m.c)
  r.loop = true
  r.start(ini, sorte() * 1.8)
  r.stop(fim)
  m.fontes.push(r)
  return r
}

function bancoDeFormantes(m: Montagem, v: PlanoDaVoz, entra: AudioNode, sai: AudioNode, ini: number): void {
  const larg = m.voz.fonte === 'sopro' ? LARGURA_SOPRO : LARGURA_VOZ
  for (let k = 0; k < 3; k++) {
    const f = filtro(m, 'bandpass', 500)
    const g = no(m, m.c.createGain())
    v.silabas.forEach((s, j) => {
      const semi = v.naipe + s.semitom
      const alvo = formantesDe(s.vogal, escalaDosFormantes(m.voz, semi))[k] ?? 500
      const q = alvo / ((larg[k] ?? 120) * Math.max(0.6, m.voz.registro))
      const t = ini + s.ini
      if (j === 0) {
        f.frequency.setValueAtTime(alvo, t)
        f.Q.setValueAtTime(q, t)
        g.gain.setValueAtTime(GANHOS[s.vogal][k] ?? 0.2, t)
      } else {
        const tc = Math.max(0.015, s.dur * 0.18)
        f.frequency.setTargetAtTime(alvo, t, tc)
        f.Q.setTargetAtTime(q, t, tc)
        g.gain.setTargetAtTime(GANHOS[s.vogal][k] ?? 0.2, t, tc)
      }
    })
    entra.connect(f)
    f.connect(g)
    g.connect(sai)
  }
}

function alturas(m: Montagem, v: PlanoDaVoz, freq: AudioParam, ini: number): void {
  const { voz, p } = m
  let antes = 0
  v.silabas.forEach((s, j) => {
    const alvo = hzDe(voz.tom, v.naipe + s.semitom)
    const t = ini + s.ini
    if (j === 0 || voz.degrau) freq.setValueAtTime(alvo, t)
    else {
      freq.setValueAtTime(antes, t)
      freq.exponentialRampToValueAtTime(alvo, t + Math.min(0.08, s.dur * 0.35))
    }
    if (voz.degrau && j < v.silabas.length - 1 && s.dur > 0.1) {
      const salto = (sorte() < 0.5 ? -1 : 1) * (1 + Math.floor(sorte() * 3))
      freq.setValueAtTime(hzDe(voz.tom, v.naipe + s.semitom + salto), t + s.dur * 0.5)
    }
    antes = alvo
  })
  const ultima = v.silabas.at(-1)
  if (ultima && p.contorno.cai > 0) {
    const t = ini + ultima.ini
    freq.setValueAtTime(antes, t + ultima.dur * 0.45)
    freq.exponentialRampToValueAtTime(hzDe(voz.tom, v.naipe + ultima.semitom - p.contorno.cai), t + ultima.dur * 0.95)
  }
}

function vibrato(m: Montagem, alvo: AudioParam, ini: number, fim: number): void {
  if (m.voz.vibrato <= 0) return
  const lfo = m.c.createOscillator()
  const g = no(m, m.c.createGain())
  lfo.frequency.value = (m.voz.vibratoHz ?? 5.2) * (0.92 + sorte() * 0.16)
  g.gain.setValueAtTime(0, ini)
  g.gain.linearRampToValueAtTime(m.voz.vibrato, ini + 0.35)
  lfo.connect(g)
  g.connect(alvo)
  lfo.start(ini)
  lfo.stop(fim)
  m.fontes.push(lfo)
}

function envelope(m: Montagem, silabas: Silaba[], g: AudioParam, ini: number, pico: number): void {
  const vale = m.voz.degrau ? 0.12 : Math.max(0.15, 0.6 - m.voz.folga * 0.4)
  g.setValueAtTime(0.0001, ini)
  silabas.forEach((s, j) => {
    const t = ini + s.ini
    const alto = pico * s.vol
    g.setTargetAtTime(alto, t, 0.022)
    if (j === silabas.length - 1) g.setTargetAtTime(0.0001, t + s.dur * 0.55, s.dur * 0.22)
    else g.setTargetAtTime(alto * vale, t + s.dur * 0.78, 0.028)
  })
}

function consoantes(m: Montagem, v: PlanoDaVoz, ini: number, vol: number): void {
  for (const s of v.silabas) {
    if (!s.consoante) continue
    const t = Math.max(m.t0, ini + s.ini - 0.02)
    const dur = 0.035 + sorte() * 0.035
    const r = fonteDeRuido(m, t, t + dur + 0.02)
    const f = filtro(m, 'highpass', 3200 + sorte() * 2000, 0.9)
    const g = no(m, m.c.createGain())
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.22 * vol, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    r.connect(f)
    f.connect(g)
    g.connect(m.mistura)
  }
}

function montaVoz(m: Montagem, v: PlanoDaVoz, n: number): void {
  const { c, voz, p } = m
  const ini = m.t0 + v.atraso
  const fim = m.fim + v.atraso + 0.2
  const entra = no(m, c.createGain())
  const soma = no(m, c.createGain())
  const env = no(m, c.createGain())
  const pan = no(m, c.createStereoPanner())
  pan.pan.value = v.pan
  bancoDeFormantes(m, v, entra, soma, ini)
  soma.connect(env)
  env.connect(pan)
  pan.connect(m.mistura)
  envelope(m, v.silabas, env.gain, ini, GANHO_DA_FONTE[voz.fonte] / Math.sqrt(n))
  if (voz.fonte !== 'sopro') {
    const o = c.createOscillator()
    o.type = voz.fonte === 'bipe' ? 'square' : 'sawtooth'
    o.detune.value = v.desafina
    alturas(m, v, o.frequency, ini)
    vibrato(m, o.detune, ini, fim)
    const glote = filtro(m, 'lowpass', voz.fonte === 'bipe' ? 3800 : Math.min(4200, 2300 * voz.registro), 0.5)
    o.connect(glote)
    glote.connect(entra)
    o.start(ini)
    o.stop(fim)
    m.fontes.push(o)
  }
  const ar = voz.fonte === 'sopro' ? 1 : Math.min(0.8, voz.sopro + p.contorno.sopro)
  if (ar > 0.01) {
    const g = no(m, c.createGain())
    g.gain.value = voz.fonte === 'sopro' ? 1 : ar * 2.4
    fonteDeRuido(m, ini, fim).connect(g)
    g.connect(entra)
  }
  consoantes(m, v, ini, voz.fonte === 'sopro' ? 1.3 : 0.8)
}

function cadeia(m: Montagem, saida: AudioNode): void {
  const { c, voz } = m
  let ponta: AudioNode = m.mistura
  if (voz.anel && voz.anel.mistura > 0) {
    const junta = no(m, c.createGain())
    const limpo = no(m, c.createGain())
    const anel = no(m, c.createGain())
    const quanto = no(m, c.createGain())
    limpo.gain.value = 1 - voz.anel.mistura
    anel.gain.value = 0
    quanto.gain.value = voz.anel.mistura * 1.6
    const lfo = c.createOscillator()
    lfo.frequency.value = voz.anel.freq
    lfo.connect(anel.gain)
    lfo.start(m.t0)
    lfo.stop(m.fim + 0.5)
    m.fontes.push(lfo)
    ponta.connect(limpo)
    ponta.connect(anel)
    anel.connect(quanto)
    limpo.connect(junta)
    quanto.connect(junta)
    ponta = junta
  }
  if (voz.banda) {
    const [baixo, alto] = voz.banda
    const hp = filtro(m, 'highpass', baixo)
    const lp = filtro(m, 'lowpass', alto)
    ponta.connect(hp)
    hp.connect(lp)
    ponta = lp
  }
  if (voz.aspereza && voz.aspereza > 0) {
    const w = no(m, c.createWaveShaper())
    w.curve = curvaAspera(voz.aspereza)
    w.oversample = '2x'
    ponta.connect(w)
    ponta = w
  }
  const seco = no(m, c.createGain())
  const molhado = no(m, c.createGain())
  const sala = no(m, c.createConvolver())
  seco.gain.value = 1 - voz.sala.mistura * 0.6
  molhado.gain.value = voz.sala.mistura * 1.4
  sala.buffer = eco(c, voz.sala)
  ponta.connect(seco)
  ponta.connect(sala)
  sala.connect(molhado)
  seco.connect(saida)
  molhado.connect(saida)
}

function fala(c: AudioContext, voz: VozMurmurio, p: Plano, vol: number): Fala {
  const agora = c.currentTime
  const t0 = agora + p.contorno.atraso
  const m: Montagem = { c, voz, p, t0, fim: t0 + p.dur, mistura: c.createGain(), fontes: [], nos: [] }
  m.nos.push(m.mistura)
  const saida = no(m, c.createGain())
  const comp = no(m, c.createDynamicsCompressor())
  comp.threshold.value = -20
  comp.knee.value = 12
  comp.ratio.value = 3.5
  comp.attack.value = 0.01
  comp.release.value = 0.25
  saida.gain.setValueAtTime(0, agora)
  saida.gain.linearRampToValueAtTime(vol, t0 + 0.04)
  saida.connect(comp)
  comp.connect(c.destination)
  cadeia(m, saida)
  p.vozes.forEach((v) => montaVoz(m, v, p.vozes.length))
  let solto = false
  const solta = (): void => {
    if (solto) return
    solto = true
    for (const f of m.fontes) {
      try {
        f.stop()
      } catch {
        continue
      }
    }
    for (const n of m.nos) n.disconnect()
  }
  const cauda = (m.fim - agora + voz.sala.dur + 0.6) * 1000
  const relogio = globalThis.setTimeout(solta, cauda)
  return {
    para(s) {
      const t = c.currentTime
      saida.gain.cancelScheduledValues(t)
      saida.gain.setValueAtTime(saida.gain.value, t)
      saida.gain.linearRampToValueAtTime(0, t + s)
      globalThis.clearTimeout(relogio)
      globalThis.setTimeout(solta, s * 1000 + 60)
    },
  }
}

/* ---------- A PORTA ---------- */

const VOLUME_DO_MURMURIO = 0.25

let atual: Fala | null = null
let ultimo = { m: '', em: 0 }

function toca(c: AudioContext, voz: VozMurmurio, m: MomentoDoMurmurio): void {
  try {
    const p = planeja(voz, m, sorte)
    atual?.para(0.12)
    atual = fala(c, voz, p, volumeDoSom() * VOLUME_DO_MURMURIO * voz.volume * p.contorno.vol)
  } catch {
    atual = null
  }
}

function quandoPronto(c: AudioContext, faz: () => void): void {
  if (c.state === 'running') {
    faz()
    return
  }
  const pediu = performance.now()
  c.resume()
    .then(() => {
      if (c.state === 'running' && performance.now() - pediu < 400) faz()
    })
    .catch(() => undefined)
}

export function murmura(m: MomentoDoMurmurio, o: { forca?: boolean } = {}): void {
  if (!somLigado() || (!o.forca && (!murmurioLigado() || nivelAgora() === 'desligado'))) return
  const agora = performance.now()
  if (!o.forca && ultimo.m === m && agora - ultimo.em < 700) return
  ultimo = { m, em: agora }
  const c = audioDoSom()
  if (!c) return
  const id = temaAgora()
  const pronta = id ? prontas.get(id) : VOZ_PADRAO
  if (pronta) {
    quandoPronto(c, () => toca(c, pronta, m))
    return
  }
  if (!id) return
  void carregaVoz(id).then((voz) => {
    if (performance.now() - agora < 1500 && temaAgora() === id) quandoPronto(c, () => toca(c, voz, m))
  })
}

let ligado = false

export function iniciaMurmurio(): void {
  if (ligado) return
  ligado = true
  const prepara = (): void => {
    const id = temaAgora()
    if (id) void carregaVoz(id)
  }
  prepara()
  lojaManifesto.assina(prepara)
}
