import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function orgao(s: Sintetizador, ini: number, freqs: number[], dur: number, vol: number): void {
  for (const f of freqs) {
    s.nota(f, ini, dur, vol, 'square')
    s.nota(f * 2, ini, dur, vol * 0.4, 'triangle')
  }
}

function teremim(s: Sintetizador, ini: number, de: number, ate: number, dur: number, vol = 0.24): void {
  s.nota(de, ini, dur, vol, 'sine', ate)
  s.nota(de * 1.006, ini, dur, vol * 0.6, 'sine', ate * 1.006)
}

function asas(s: Sintetizador, ini: number, n: number, vol = 0.3): void {
  for (let k = 0; k < n; k++)
    s.chiado(ini + k * 0.055, 0.035, vol * (1 - k / (n * 1.4)), 1500 + (k % 2) * 600, 'bandpass', 2)
}

function oca(s: Sintetizador, ini: number, f = 190, vol = 0.5): void {
  s.nota(f, ini, 0.12, vol, 'sine', f * 0.62)
  s.chiado(ini, 0.04, vol * 0.6, f * 5, 'bandpass', 2)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 7; k++) oca(s, k * 0.08, 210 + ((k * 47) % 90), 0.42 * (1 - k / 11))
  },
  cai(s) {
    oca(s, 0, 160, 0.65)
  },
  max(s) {
    orgao(s, 0, [130.8, 155.6, 196], 0.24, 0.1)
    orgao(s, 0.26, [146.8, 185, 220], 0.24, 0.1)
    orgao(s, 0.52, [196, 233, 293.7, 392], 1.1, 0.11)
    s.chiado(0.5, 0.7, 0.4, 900, 'bandpass', 1)
    asas(s, 0.6, 9, 0.24)
  },
  min(s) {
    teremim(s, 0, 520, 180, 1, 0.3)
    oca(s, 0.9, 90, 0.7)
  },
  pagina(s) {
    s.chiado(0, 0.24, 0.5, 1400, 'bandpass', 1)
  },
  abre(s) {
    s.chiado(0, 0.2, 0.2, 520, 'bandpass', 6)
    s.nota(311, 0.05, 0.2, 0.12, 'triangle', 330)
  },
  fecha(s) {
    s.nota(311, 0, 0.18, 0.13, 'triangle', 277)
  },
  revela(s) {
    teremim(s, 0, 277, 554, 0.7, 0.16)
    s.nota(1108, 0.55, 0.5, 0.12, 'sine')
  },
  capitulo(s) {
    orgao(s, 0, [98, 116.5], 0.9, 0.12)
    orgao(s, 0.9, [92.5, 110, 146.8], 1.2, 0.12)
    teremim(s, 0.6, 392, 370, 1.3, 0.14)
    asas(s, 1.5, 8, 0.18)
  },
  pedido(s) {
    oca(s, 0, 240, 0.5)
    oca(s, 0.16, 240, 0.5)
    oca(s, 0.32, 240, 0.5)
  },
  vez(s) {
    s.nota(311, 0, 0.18, 0.28, 'triangle')
    s.nota(440, 0.13, 0.28, 0.28, 'triangle')
  },
  solta(s) {
    oca(s, 0, 140, 0.4)
  },
  ping(s) {
    s.nota(880, 0, 0.6, 0.28, 'sine', 830)
    s.nota(1244, 0.04, 0.4, 0.1, 'sine')
  },
  porta(s) {
    s.nota(170, 0, 0.8, 0.22, 'sawtooth', 260)
    s.chiado(0, 0.8, 0.35, 900, 'bandpass', 8)
    oca(s, 0.82, 110, 0.6)
  },
  tique(s) {
    s.chiado(0, 0.02, 0.1, 2600, 'bandpass', 3)
  },
  toque(s) {
    s.nota(440, 0, 0.05, 0.1, 'triangle')
  },
  combate(s) {
    ;[65, 65, 92, 65].forEach((f, k) => s.nota(f, k * 0.17, 0.17, 0.75, 'sine', f * 0.7))
    orgao(s, 0.66, [130.8, 185, 196], 0.9, 0.1)
    asas(s, 0.1, 10, 0.24)
  },
  vitoria(s) {
    orgao(s, 0, [130.8, 164.8, 196], 0.22, 0.09)
    orgao(s, 0.24, [174.6, 220, 261.6], 0.22, 0.09)
    orgao(s, 0.48, [196, 246.9, 293.7, 392], 0.9, 0.1)
  },
  dano(s) {
    s.chiado(0, 0.12, 0.95, 780, 'bandpass', 1.4)
    oca(s, 0, 130, 0.8)
    s.nota(311, 0.02, 0.2, 0.2, 'sawtooth', 200)
  },
  cura(s) {
    ;[311, 392, 466, 622].forEach((f, k) => s.nota(f, k * 0.09, 0.5, 0.16, 'sine'))
  },
  nivel(s) {
    asas(s, 0, 14, 0.28)
    orgao(s, 0.5, [130.8, 155.6], 0.2, 0.1)
    orgao(s, 0.72, [155.6, 196], 0.2, 0.1)
    orgao(s, 0.94, [196, 233, 311, 392], 1.2, 0.11)
  },
  queda(s) {
    teremim(s, 0, 392, 98, 2.2, 0.24)
    orgao(s, 0.7, [65.4, 92.5], 1.7, 0.1)
  },
  descanso(s) {
    s.acorde([130.8, 196, 233], 0, 2.1, 0.22, 'sine', 0.24)
    s.nota(466, 0.9, 1.1, 0.07, 'sine')
  },
  mensagem(s) {
    asas(s, 0, 5, 0.26)
    s.nota(622, 0.26, 0.5, 0.18, 'triangle', 587)
  },
  salvou(s) {
    s.nota(622, 0, 0.14, 0.05, 'sine')
  },
}

export default sons
