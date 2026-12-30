import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function bigorna(s: Sintetizador, ini: number, vol = 0.3, f = 1180): void {
  s.chiado(ini, 0.018, vol, 3400, 'bandpass', 3)
  s.nota(f, ini, 0.55, vol * 0.6, 'sine', f * 0.995)
  s.nota(f * 2.36, ini, 0.32, vol * 0.28, 'sine')
  s.nota(f * 3.75, ini, 0.14, vol * 0.12, 'sine')
}

function martelada(s: Sintetizador, ini: number, vol = 0.5): void {
  s.nota(120, ini, 0.12, vol, 'sine', 58)
  bigorna(s, ini, vol * 0.7, 980)
}

function fole(s: Sintetizador, ini: number, dur: number, vol = 0.35): void {
  s.chiado(ini, dur, vol, 520, 'lowpass')
  s.chiado(ini + dur * 0.15, dur * 0.7, vol * 0.4, 1500, 'bandpass', 0.8)
}

function tempera(s: Sintetizador, ini: number, dur: number, vol = 0.3): void {
  s.chiado(ini, dur, vol, 4200, 'highpass')
  s.chiado(ini, dur * 0.6, vol * 0.6, 1800, 'bandpass', 1.2)
}

function ferrolho(s: Sintetizador, ini: number, vol = 0.4): void {
  s.chiado(ini, 0.03, vol, 1500, 'bandpass', 5)
  s.nota(150, ini, 0.08, vol * 0.8, 'triangle', 90)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  toque(s) {
    s.chiado(0, 0.014, 0.4, 3000, 'bandpass', 4)
    s.nota(1560, 0, 0.09, 0.07, 'sine')
  },
  tique(s) {
    s.chiado(0, 0.01, 0.3, 3600, 'bandpass', 5)
  },
  abre(s) {
    fole(s, 0, 0.2, 0.3)
    ferrolho(s, 0.15, 0.32)
  },
  fecha(s) {
    s.chiado(0, 0.12, 0.25, 900, 'bandpass', 1.4)
    ferrolho(s, 0.12, 0.42)
  },
  porta(s) {
    s.nota(92, 0, 0.45, 0.24, 'sawtooth', 74)
    s.chiado(0, 0.42, 0.35, 700, 'bandpass', 2)
    fole(s, 0.1, 0.5, 0.35)
    ferrolho(s, 0.4, 0.55)
  },
  pagina(s) {
    s.chiado(0, 0.1, 0.4, 2400, 'highpass')
    s.nota(1900, 0.05, 0.08, 0.04, 'sine')
  },
  max(s) {
    martelada(s, 0, 0.5)
    bigorna(s, 0.24, 0.34, 1180)
    s.acorde([590, 885, 1180], 0.3, 0.9, 0.36, 'triangle', 0.05)
  },
  min(s) {
    s.chiado(0, 0.05, 0.8, 1400, 'bandpass', 2)
    s.nota(410, 0, 0.5, 0.28, 'triangle', 180)
    s.nota(97, 0.02, 0.4, 0.45, 'sine', 55)
    s.chiado(0.16, 0.05, 0.4, 2600, 'bandpass', 4)
    s.chiado(0.28, 0.04, 0.28, 3100, 'bandpass', 4)
  },
  combate(s) {
    martelada(s, 0, 0.6)
    martelada(s, 0.36, 0.5)
    martelada(s, 0.72, 0.65)
    s.nota(65, 0, 1.2, 0.6, 'sine', 48)
    s.acorde([196, 294], 0.72, 0.9, 0.26, 'sawtooth')
  },
  vitoria(s) {
    tempera(s, 0, 0.9, 0.28)
    s.acorde([392, 494, 587, 784], 0.1, 1, 0.46, 'triangle', 0.09)
    bigorna(s, 0.5, 0.18, 1568)
  },
  nivel(s) {
    bigorna(s, 0, 0.26, 880)
    bigorna(s, 0.2, 0.28, 1108)
    bigorna(s, 0.4, 0.3, 1318)
    s.acorde([440, 659, 880], 0.42, 1, 0.42, 'triangle', 0.06)
  },
  queda(s) {
    s.nota(98, 0, 2.6, 0.45, 'sine', 73)
    bigorna(s, 0.3, 0.16, 590)
    bigorna(s, 1.3, 0.1, 554)
    fole(s, 0.6, 1.8, 0.14)
  },
  descanso(s) {
    fole(s, 0, 0.9, 0.22)
    fole(s, 1, 1, 0.16)
    s.nota(165, 0.1, 1.6, 0.18, 'sine', 123)
  },
  dano(s) {
    s.nota(130, 0, 0.16, 0.65, 'triangle', 60)
    s.chiado(0, 0.07, 0.75, 1500, 'bandpass', 2.5)
    s.nota(2350, 0, 0.25, 0.08, 'sine', 2280)
  },
  cura(s) {
    tempera(s, 0, 0.4, 0.14)
    s.acorde([587, 784, 1175], 0.05, 0.6, 0.34, 'sine', 0.08)
  },
  mensagem(s) {
    bigorna(s, 0, 0.2, 1320)
    bigorna(s, 0.16, 0.16, 1760)
  },
  revela(s) {
    tempera(s, 0, 0.55, 0.22)
    s.acorde([587, 880], 0.25, 0.7, 0.34, 'triangle', 0.05)
  },
  capitulo(s) {
    fole(s, 0, 0.9, 0.34)
    s.nota(73, 0, 1.5, 0.55, 'sine', 55)
    martelada(s, 0.75, 0.5)
    s.acorde([294, 440, 587], 0.85, 1, 0.3, 'triangle', 0.05)
  },
  ping(s) {
    bigorna(s, 0, 0.3, 1480)
  },
  vez(s) {
    bigorna(s, 0, 0.24, 1180)
    bigorna(s, 0.13, 0.2, 1568)
  },
  pedido(s) {
    bigorna(s, 0, 0.24, 1048)
    bigorna(s, 0.18, 0.24, 1048)
    bigorna(s, 0.36, 0.26, 1397)
  },
  solta(s) {
    martelada(s, 0, 0.4)
  },
  dado(s) {
    for (let k = 0; k < 7; k++)
      s.chiado(k * 0.07 + Math.random() * 0.02, 0.035, 0.9, 2800 + Math.random() * 1400, 'bandpass', 5)
  },
  cai(s) {
    s.chiado(0, 0.05, 0.7, 1800, 'bandpass', 4)
    s.nota(180, 0, 0.1, 0.4, 'sine', 110)
    s.nota(1720, 0, 0.18, 0.06, 'sine')
  },
}

export default sons
