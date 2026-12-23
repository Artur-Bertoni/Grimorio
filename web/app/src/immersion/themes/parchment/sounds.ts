import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- MATERIAS DO SOM ---------- */

function papel(s: Sintetizador, ini: number, dur: number, vol: number, sobe = true): void {
  const n = 5
  for (let k = 0; k < n; k++) {
    const f = sobe ? 1400 + k * 520 : 3400 - k * 480
    s.chiado(ini + (k * dur) / n, (dur / n) * 1.6, vol * (0.6 + Math.random() * 0.4), f, 'bandpass', 0.8)
  }
}

function pena(s: Sintetizador, ini: number, tracos: number, vol: number): void {
  let t = ini
  for (let k = 0; k < tracos; k++) {
    const dur = 0.035 + Math.random() * 0.05
    s.chiado(t, dur, vol * (0.55 + Math.random() * 0.45), 3600 + Math.random() * 1600, 'bandpass', 3.5)
    t += dur + 0.015 + Math.random() * 0.03
  }
}

function selo(s: Sintetizador, ini: number, vol: number): void {
  s.chiado(ini, 0.09, vol * 0.9, 520, 'lowpass')
  s.nota(150, ini, 0.22, vol, 'sine', 62)
  s.chiado(ini + 0.06, 0.16, vol * 0.35, 1100, 'bandpass', 1.2)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  pagina(s) {
    papel(s, 0, 0.32, 0.8)
  },
  abre(s) {
    papel(s, 0, 0.26, 0.55)
    s.nota(392, 0.04, 0.16, 0.18, 'triangle', 523)
  },
  fecha(s) {
    papel(s, 0, 0.2, 0.5, false)
    s.nota(330, 0.02, 0.12, 0.14, 'triangle', 247)
  },
  toque(s) {
    s.chiado(0, 0.03, 0.45, 2400, 'bandpass', 2)
    s.nota(660, 0, 0.04, 0.1, 'triangle', 520)
  },
  tique(s) {
    s.chiado(0, 0.025, 0.3, 4200, 'bandpass', 4)
  },
  salvou(s) {
    selo(s, 0, 0.7)
  },
  max(s) {
    pena(s, 0, 6, 0.55)
    for (const [i, f] of [523, 659, 784, 1047].entries()) s.nota(f, 0.22 + i * 0.08, 0.6, 0.55, 'triangle')
    s.nota(1568, 0.6, 0.9, 0.18, 'sine')
  },
  min(s) {
    s.chiado(0, 0.18, 0.7, 700, 'lowpass')
    s.nota(220, 0.04, 0.45, 0.6, 'triangle', 110)
    s.nota(165, 0.2, 0.6, 0.45, 'triangle', 82)
    s.chiado(0.3, 0.25, 0.25, 1600, 'bandpass', 1)
  },
  combate(s) {
    s.nota(98, 0, 0.5, 0.9, 'sine', 55)
    s.chiado(0, 0.12, 0.8, 380, 'lowpass')
    s.nota(98, 0.42, 0.45, 0.7, 'sine', 55)
    s.chiado(0.42, 0.1, 0.6, 380, 'lowpass')
    s.acorde([196, 247, 294], 0.7, 0.9, 0.55, 'sawtooth', 0.05)
  },
  vitoria(s) {
    s.acorde([392, 494, 587, 784], 0, 1.1, 0.55, 'triangle', 0.12)
    pena(s, 0.55, 5, 0.35)
  },
  mensagem(s) {
    papel(s, 0, 0.18, 0.45)
    s.nota(988, 0.16, 0.35, 0.3, 'sine')
    s.nota(1319, 0.26, 0.45, 0.22, 'sine')
  },
  revela(s) {
    papel(s, 0, 0.4, 0.55)
    ;[392, 523, 659].forEach((f, i) => s.nota(f, 0.18 + i * 0.12, 0.6, 0.45, 'triangle'))
  },
  capitulo(s) {
    papel(s, 0, 0.5, 0.7)
    s.nota(131, 0.1, 1.8, 0.6, 'triangle', 131)
    s.nota(196, 0.3, 1.6, 0.4, 'triangle')
    s.nota(262, 0.6, 1.4, 0.32, 'triangle')
    pena(s, 0.8, 9, 0.4)
    selo(s, 1.9, 0.6)
  },
  nivel(s) {
    pena(s, 0, 8, 0.45)
    s.acorde([392, 523, 659, 784, 1047], 0.3, 1.2, 0.6, 'triangle', 0.09)
    selo(s, 1.2, 0.55)
  },
  queda(s) {
    s.nota(110, 0, 2.6, 0.55, 'sine', 82)
    s.nota(139, 0.5, 2.3, 0.35, 'sine', 104)
    s.nota(165, 1, 2, 0.25, 'sine', 123)
    papel(s, 1.6, 0.6, 0.25, false)
  },
  descanso(s) {
    s.acorde([262, 330, 392], 0, 1.8, 0.32, 'sine', 0.3)
    papel(s, 0.2, 0.5, 0.18, false)
  },
  dano(s) {
    s.chiado(0, 0.14, 0.9, 420, 'lowpass')
    s.nota(123, 0, 0.3, 0.7, 'triangle', 62)
    s.chiado(0.05, 0.12, 0.35, 2200, 'bandpass', 1.5)
  },
  cura(s) {
    s.acorde([523, 659, 784], 0, 0.7, 0.4, 'sine', 0.07)
    s.chiado(0, 0.3, 0.15, 3000, 'bandpass', 1)
  },
  vez(s) {
    pena(s, 0, 2, 0.4)
    s.nota(494, 0.08, 0.22, 0.4, 'triangle')
  },
  pedido(s) {
    papel(s, 0, 0.14, 0.4)
    s.nota(659, 0.08, 0.18, 0.45, 'triangle')
    s.nota(880, 0.24, 0.3, 0.45, 'triangle')
  },
  ping(s) {
    s.chiado(0, 0.05, 0.35, 900, 'lowpass')
    s.nota(784, 0.02, 0.4, 0.3, 'sine', 740)
  },
  solta(s) {
    s.chiado(0, 0.06, 0.7, 600, 'lowpass')
    s.nota(170, 0, 0.1, 0.4, 'sine', 110)
  },
  cai(s) {
    s.chiado(0, 0.08, 1, 650, 'lowpass')
    s.nota(200, 0, 0.12, 0.5, 'sine', 100)
  },
}

export default sons
