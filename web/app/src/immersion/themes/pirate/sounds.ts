import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function madeira(s: Sintetizador, ini: number, f = 190, vol = 0.6): void {
  s.nota(f, ini, 0.09, vol, 'triangle', f * 0.6)
  s.chiado(ini, 0.04, vol * 0.7, 900, 'bandpass', 2)
}

function moeda(s: Sintetizador, ini: number, f = 2300, vol = 0.2): void {
  s.nota(f, ini, 0.35, vol, 'sine')
  s.nota(f * 1.52, ini, 0.22, vol * 0.6, 'sine')
}

function sino(s: Sintetizador, ini: number, vol = 0.4): void {
  s.nota(622, ini, 1.7, vol, 'sine')
  s.nota(1571, ini, 0.9, vol * 0.4, 'sine')
  s.nota(2480, ini, 0.4, vol * 0.2, 'sine')
}

function onda(s: Sintetizador, ini: number, dur: number, vol = 0.5): void {
  s.chiado(ini, dur, vol, 700, 'lowpass')
  s.chiado(ini + dur * 0.25, dur * 0.7, vol * 0.4, 2600, 'highpass')
}

function canhao(s: Sintetizador, ini: number, vol = 0.9): void {
  s.nota(92, ini, 0.6, vol, 'sine', 34)
  s.chiado(ini, 0.4, vol * 0.8, 380, 'lowpass')
  s.chiado(ini + 0.05, 0.9, vol * 0.25, 1200, 'lowpass')
}

function sanfona(s: Sintetizador, freqs: number[], ini: number, dur: number, vol: number): void {
  s.acorde(freqs, ini, dur, vol, 'sawtooth', 0.02)
  s.acorde(
    freqs.map((f) => f * 1.006),
    ini,
    dur,
    vol * 0.6,
    'square',
    0.02,
  )
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 7; k++) madeira(s, k * 0.07 + (k % 3) * 0.012, 150 + (k % 4) * 40, 0.45)
  },
  cai(s) {
    madeira(s, 0, 140, 0.8)
    moeda(s, 0.05, 2100, 0.08)
  },
  max(s) {
    canhao(s, 0, 0.7)
    for (let k = 0; k < 7; k++) moeda(s, 0.3 + k * 0.06, 1900 + ((k * 370) % 1100), 0.12)
    sanfona(s, [294, 370, 440, 587], 0.3, 0.9, 0.2)
  },
  min(s) {
    onda(s, 0, 0.9, 0.7)
    s.nota(220, 0.1, 0.7, 0.4, 'triangle', 98)
  },
  pagina(s) {
    s.chiado(0, 0.24, 0.6, 1900, 'bandpass', 1)
  },
  abre(s) {
    madeira(s, 0, 210, 0.35)
    s.nota(160, 0.03, 0.2, 0.16, 'sawtooth', 215)
  },
  fecha(s) {
    madeira(s, 0, 120, 0.45)
  },
  revela(s) {
    s.nota(180, 0, 0.5, 0.18, 'sawtooth', 260)
    for (let k = 0; k < 4; k++) moeda(s, 0.35 + k * 0.08, 1800 + k * 260, 0.13)
  },
  capitulo(s) {
    onda(s, 0, 1.6, 0.45)
    sino(s, 0.2, 0.35)
    sino(s, 0.75, 0.3)
    sanfona(s, [147, 220, 294], 0.9, 1.3, 0.16)
  },
  pedido(s) {
    sino(s, 0, 0.28)
  },
  vez(s) {
    sino(s, 0, 0.22)
    madeira(s, 0.16, 260, 0.3)
  },
  solta(s) {
    madeira(s, 0, 170, 0.5)
  },
  ping(s) {
    moeda(s, 0, 2500, 0.22)
  },
  porta(s) {
    s.nota(120, 0, 0.7, 0.26, 'sawtooth', 190)
    madeira(s, 0.6, 95, 0.7)
  },
  tique(s) {
    madeira(s, 0, 420, 0.14)
  },
  toque(s) {
    madeira(s, 0, 360, 0.16)
  },
  combate(s) {
    canhao(s, 0, 0.9)
    canhao(s, 0.42, 0.6)
    s.acorde([147, 156, 220], 0.2, 0.9, 0.35, 'sawtooth', 0.05)
  },
  vitoria(s) {
    sanfona(s, [294, 370, 440], 0, 0.35, 0.22)
    sanfona(s, [330, 440, 554], 0.32, 0.35, 0.22)
    sanfona(s, [370, 440, 587, 740], 0.64, 0.9, 0.24)
  },
  dano(s) {
    s.chiado(0, 0.08, 0.9, 2600, 'bandpass', 3)
    s.nota(1300, 0, 0.12, 0.18, 'square', 700)
    madeira(s, 0.03, 90, 0.8)
  },
  cura(s) {
    onda(s, 0, 0.5, 0.2)
    for (let k = 0; k < 3; k++) s.nota(440 + k * 147, k * 0.1, 0.4, 0.16, 'triangle')
  },
  nivel(s) {
    sino(s, 0, 0.35)
    ;[294, 330, 370, 440, 587].forEach((f, k) => s.nota(f, 0.2 + k * 0.09, 0.4, 0.2, 'sawtooth'))
    sanfona(s, [294, 370, 440, 587], 0.7, 1.1, 0.24)
    for (let k = 0; k < 6; k++) moeda(s, 0.8 + k * 0.07, 2000 + k * 170, 0.1)
  },
  queda(s) {
    onda(s, 0, 2.2, 0.5)
    sino(s, 0.3, 0.3)
    s.nota(147, 0.8, 1.8, 0.28, 'triangle', 110)
    sino(s, 1.6, 0.22)
  },
  descanso(s) {
    onda(s, 0, 1.8, 0.3)
    s.acorde([147, 220, 294], 0.2, 1.7, 0.22, 'triangle', 0.2)
  },
  mensagem(s) {
    s.chiado(0, 0.2, 0.4, 1700, 'bandpass', 1)
    sino(s, 0.12, 0.18)
  },
  salvou(s) {
    moeda(s, 0, 2700, 0.07)
  },
}

export default sons
