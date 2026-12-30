/* ---------- O ALAUDE, CORDA POR CORDA ---------- */

type Estudio = { c: BaseAudioContext; saida: AudioNode; agora: number }

const cordas = new Map<string, AudioBuffer>()
const acaso = (de = 0, ate = 1): number => de + Math.random() * (ate - de) // NOSONAR

function corda(c: BaseAudioContext, freq: number): AudioBuffer {
  const chave = freq.toFixed(1) + '|' + c.sampleRate
  const pronta = cordas.get(chave)
  if (pronta) return pronta
  const sr = c.sampleRate
  const dura = freq < 200 ? 2.6 : 1.9
  const b = c.createBuffer(1, Math.round(sr * dura), sr)
  const d = b.getChannelData(0)
  const n = sr / freq - 0.5
  const inteiro = Math.floor(n)
  const resto = n - inteiro
  const linha = new Float32Array(inteiro + 1)
  let suave = 0
  for (let i = 0; i < linha.length; i++) {
    suave += (acaso(-1, 1) - suave) * 0.55
    const dedo = i / linha.length
    linha[i] = suave * (1 - Math.abs(dedo - 0.22) * 0.6)
  }
  const perda = Math.pow(0.001, 1 / (freq * (freq < 200 ? 2.4 : 1.6)))
  let antes = 0
  for (let i = 0, k = 0; i < d.length; i++) {
    const a = linha[k] as number
    const seguinte = linha[(k + 1) % linha.length] as number
    const v = a * (1 - resto) + seguinte * resto
    d[i] = a * Math.min(1, i / 40)
    linha[k] = (v * 0.52 + antes * 0.48) * perda
    antes = v
    k = (k + 1) % linha.length
  }
  let teto = 0.001
  for (const v of d) teto = Math.max(teto, Math.abs(v))
  const fim = Math.round(sr * 0.08)
  for (let i = 0; i < d.length; i++) d[i] = ((d[i] as number) / teto) * Math.min(1, (d.length - i) / fim)
  cordas.set(chave, b)
  return b
}

const nota = (n: number): number => 440 * 2 ** ((n - 69) / 12)

type Verso = readonly (readonly [number, number])[]

const VERSOS: readonly { melodia: Verso; baixo: readonly number[] }[] = [
  {
    melodia: [
      [62, 1],
      [65, 0.5],
      [67, 0.5],
      [69, 1],
      [67, 0.5],
      [65, 0.5],
      [64, 1],
      [60, 1],
      [64, 0.5],
      [65, 0.5],
      [67, 1],
      [69, 1],
      [72, 0.5],
      [71, 0.5],
      [69, 1],
      [67, 0.5],
      [65, 0.5],
      [64, 0.5],
      [65, 0.5],
      [64, 0.5],
      [61, 0.5],
      [62, 2],
    ],
    baixo: [50, 57, 50, 57, 48, 55, 48, 55, 50, 57, 53, 57, 45, 52, 50, 50],
  },
  {
    melodia: [
      [74, 1],
      [72, 0.5],
      [71, 0.5],
      [69, 1],
      [65, 1],
      [67, 0.5],
      [69, 0.5],
      [71, 0.5],
      [67, 0.5],
      [69, 2],
      [65, 0.5],
      [67, 0.5],
      [69, 0.5],
      [65, 0.5],
      [67, 1],
      [64, 1],
      [62, 0.5],
      [64, 0.5],
      [65, 0.5],
      [61, 0.5],
      [62, 2],
    ],
    baixo: [50, 57, 53, 57, 55, 59, 50, 57, 53, 57, 48, 55, 45, 52, 50, 50],
  },
  {
    melodia: [
      [69, 0.5],
      [69, 0.5],
      [72, 1],
      [71, 0.5],
      [69, 0.5],
      [67, 1],
      [65, 0.5],
      [67, 0.5],
      [69, 1],
      [62, 2],
      [65, 0.5],
      [65, 0.5],
      [69, 1],
      [67, 0.5],
      [65, 0.5],
      [64, 1],
      [62, 0.5],
      [60, 0.5],
      [61, 1],
      [62, 2],
    ],
    baixo: [53, 57, 48, 55, 50, 57, 50, 57, 53, 57, 48, 55, 45, 52, 50, 50],
  },
]

type Tange = (n: number, em: number, forca: number) => void

function tocaVerso(tange: Tange, verso: (typeof VERSOS)[number], t: number, batida: number, forca: number): void {
  let q = 0
  for (const [n, d] of verso.melodia) {
    tange(n, t + q * batida, 0.95 * forca)
    if (d >= 1 && acaso() < 0.4) tange(n - 12, t + q * batida + 0.012, 0.35 * forca)
    q += d
  }
  for (const [k, n] of verso.baixo.entries()) tange(n - (k % 4 ? 0 : 12), t + k * batida, (k % 4 ? 0.42 : 0.62) * forca)
}

export function danca(e: Estudio, vol: number): number {
  const { c } = e
  const corpo = c.createBiquadFilter()
  corpo.type = 'peaking'
  corpo.frequency.value = 230
  corpo.Q.value = 0.9
  corpo.gain.value = 5
  const longe = c.createBiquadFilter()
  longe.type = 'lowpass'
  longe.frequency.value = 3400
  const eco = c.createDelay(0.3)
  eco.delayTime.value = 0.093
  const volta = c.createGain()
  volta.gain.value = 0.24
  corpo.connect(longe)
  longe.connect(e.saida)
  longe.connect(eco)
  eco.connect(volta)
  volta.connect(e.saida)
  const tange: Tange = (n, em, forca) => {
    const s = c.createBufferSource()
    s.buffer = corda(c, nota(n))
    s.detune.value = acaso(-4, 4)
    const g = c.createGain()
    g.gain.value = vol * forca * acaso(0.82, 1.08)
    s.connect(g)
    g.connect(corpo)
    s.start(e.agora + Math.max(0, em + acaso(-0.008, 0.01)))
  }
  const batida = acaso(0.34, 0.4)
  let t = 0.05
  const ordem = [0, 0, 1, 2, 1, 0]
  for (const [i, v] of ordem.entries()) {
    const verso = VERSOS[v] as (typeof VERSOS)[number]
    const forca = i === ordem.length - 1 ? 0.8 : 1
    tocaVerso(tange, verso, t, batida, forca)
    t += 16 * batida
  }
  for (const [k, n] of [38, 50, 57, 62, 65].entries()) tange(n, t + k * 0.045, 0.75)
  return t + 2.5
}

/* ---------- VOZES DE LONGE, SEM PALAVRAS ---------- */

type Vogal = readonly [number, number, number]
const VOGAIS: Record<'a' | 'e' | 'o' | 'u' | 'i', Vogal> = {
  a: [730, 1190, 2500],
  e: [520, 1750, 2450],
  i: [330, 2150, 2800],
  o: [540, 880, 2400],
  u: [360, 780, 2200],
}
const TODAS = Object.values(VOGAIS)

type Garganta = { solta: (em: number, dura: number, forca: number, vogal: Vogal, tom: number, vira?: number) => void }

function garganta(e: Estudio, tom: number, ate: number, vol: number, corte: number, lado: number): Garganta {
  const { c } = e
  const fonte = c.createOscillator()
  fonte.type = 'sawtooth'
  fonte.frequency.setValueAtTime(tom, e.agora)
  const ar = c.createBiquadFilter()
  ar.type = 'lowpass'
  ar.frequency.value = corte
  const sai = c.createGain()
  sai.gain.setValueAtTime(0, e.agora)
  const bocas = [1, 0.62, 0.22].map((forca, i) => {
    const f = c.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 7 + i * 2
    const g = c.createGain()
    g.gain.value = forca
    fonte.connect(f)
    f.connect(g)
    g.connect(sai)
    return f
  })
  const onde = c.createStereoPanner()
  onde.pan.value = lado
  sai.connect(ar)
  ar.connect(onde)
  onde.connect(e.saida)
  fonte.start(e.agora)
  fonte.stop(e.agora + ate + 0.3)
  return {
    solta(em, dura, forca, vogal, f, vira = 1) {
      const t = e.agora + em
      for (const [i, b] of bocas.entries()) b.frequency.setTargetAtTime(vogal[i] as number, t, 0.025)
      fonte.frequency.setTargetAtTime(f, t, 0.018)
      fonte.frequency.setTargetAtTime(f * vira, t + dura * 0.35, dura * 0.35)
      sai.gain.setTargetAtTime(vol * forca, t, Math.min(0.02, dura * 0.18))
      sai.gain.setTargetAtTime(0, t + dura * 0.62, dura * 0.16)
    },
  }
}

export function fala(e: Estudio, vol: number): void {
  const mulher = acaso() < 0.4
  const tom = mulher ? acaso(175, 235) : acaso(88, 138)
  const n = 4 + Math.floor(acaso(0, 8))
  const g = garganta(e, tom, n * 0.24 + 0.4, vol * acaso(0.45, 1), acaso(850, 1700), acaso(-0.8, 0.8))
  const pergunta = acaso() < 0.3
  let t = 0
  for (let i = 0; i < n; i++) {
    const dura = acaso(0.1, 0.21) * (i === n - 1 ? 1.4 : 1)
    const u = i / n
    const canta = 1 + Math.sin(u * 5 + tom) * 0.1 - u * 0.14 + (pergunta && i === n - 1 ? 0.34 : 0)
    g.solta(
      t,
      dura,
      i % 3 ? acaso(0.45, 0.8) : 1,
      TODAS[Math.floor(acaso(0, 5))] ?? VOGAIS.a,
      tom * canta * acaso(0.95, 1.05),
      acaso(0.9, 1.06),
    )
    t += dura + acaso(0.01, 0.06)
  }
}

export function riso(e: Estudio, vol: number, pessoas = 3): void {
  for (let p = 0; p < pessoas; p++) {
    const mulher = acaso() < 0.4
    const tom = mulher ? acaso(250, 330) : acaso(135, 195)
    const n = 5 + Math.floor(acaso(0, 6))
    const comeca = p * acaso(0.12, 0.4)
    const passo = acaso(0.15, 0.2)
    const vogal = acaso() < 0.7 ? VOGAIS.a : VOGAIS.e
    const g = garganta(e, tom, comeca + n * passo * 1.3 + 0.5, vol * acaso(0.6, 1), acaso(1500, 2500), acaso(-0.7, 0.7))
    for (let i = 0, t = comeca; i < n; i++) {
      const u = i / n
      g.solta(
        t,
        passo * 0.66,
        (1 - u * 0.75) * (i ? 1 : 1.15),
        vogal,
        tom * (1.18 - u * 0.42) * acaso(0.97, 1.03),
        0.86,
      )
      t += passo * (1 + u * 0.35)
    }
  }
}

/* ---------- O BRINDE ---------- */

function caneca(e: Estudio, em: number, vol: number): void {
  const { c } = e
  const base = acaso(1150, 1700)
  const onde = c.createStereoPanner()
  onde.pan.value = acaso(-0.6, 0.6)
  onde.connect(e.saida)
  for (const [m, a, d] of [
    [1, 1, 0.34],
    [1.52, 0.6, 0.24],
    [2.41, 0.5, 0.17],
    [3.86, 0.28, 0.09],
  ] as const) {
    const o = c.createOscillator()
    const g = c.createGain()
    o.frequency.value = base * m
    const t = e.agora + em
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol * a, t + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0002, t + d)
    o.connect(g)
    g.connect(onde)
    o.start(t)
    o.stop(t + d + 0.05)
  }
}

export function brinde(e: Estudio, vol: number): void {
  const quantas = 2 + Math.floor(acaso(0, 4))
  for (let i = 0; i < quantas; i++) caneca(e, 0.35 + i * acaso(0.05, 0.16), vol * acaso(0.3, 0.5))
  for (let p = 0; p < 5; p++) {
    const tom = p % 2 ? acaso(190, 260) : acaso(115, 165)
    const g = garganta(e, tom, 1.7, vol * acaso(0.5, 0.9), acaso(1300, 2100), -0.8 + p * 0.4)
    const em = acaso(0, 0.12)
    g.solta(em, 0.24, 0.8, VOGAIS.e, tom, 1.1)
    g.solta(em + 0.26, acaso(0.7, 1.1), 1, VOGAIS.a, tom * 1.32, 0.78)
  }
}

/* ---------- PALMAS NO RITMO ---------- */

export function palmas(e: Estudio, vol: number): void {
  const { c } = e
  const b = c.createBuffer(1, Math.round(c.sampleRate * 0.09), c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = acaso(-1, 1) * Math.exp(-i / (c.sampleRate * 0.013))
  const batida = acaso(0.36, 0.42)
  for (let i = 0; i < 12; i++)
    for (let p = 0; p < 4; p++) {
      const s = c.createBufferSource()
      s.buffer = b
      s.playbackRate.value = acaso(0.8, 1.15)
      const f = c.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = acaso(900, 1500)
      f.Q.value = 1.1
      const g = c.createGain()
      g.gain.value = vol * acaso(0.4, 1) * Math.min(1, (12 - i) / 4)
      s.connect(f)
      f.connect(g)
      g.connect(e.saida)
      s.start(e.agora + i * batida + acaso(0, 0.035))
    }
}
