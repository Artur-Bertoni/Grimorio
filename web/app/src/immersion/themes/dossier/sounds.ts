import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function carimbo(s: Sintetizador, ini: number, forca = 1): void {
  s.chiado(ini, 0.016, 0.5 * forca, 3200, 'highpass')
  s.chiado(ini, 0.07, 0.9 * forca, 420, 'lowpass')
  s.nota(130, ini, 0.14, 0.75 * forca, 'sine', 62)
}

function papel(s: Sintetizador, ini: number, dur = 0.24, vol = 0.55): void {
  s.chiado(ini, dur, vol, 2800, 'highpass')
  s.chiado(ini + dur * 0.2, dur * 0.7, vol * 0.5, 1400, 'bandpass', 0.8)
}

function tecla(s: Sintetizador, ini: number, vol = 0.5): void {
  s.chiado(ini, 0.018, vol, 2300, 'bandpass', 2.5)
  s.nota(720, ini, 0.022, vol * 0.25, 'square', 520)
}

function sino(s: Sintetizador, ini: number, vol = 0.32): void {
  s.nota(2093, ini, 0.7, vol, 'sine')
  s.nota(3136, ini, 0.35, vol * 0.3, 'sine')
}

function grampeador(s: Sintetizador, ini: number): void {
  s.chiado(ini, 0.025, 0.85, 2600, 'bandpass', 4)
  s.nota(1700, ini, 0.03, 0.2, 'square', 1100)
  s.chiado(ini + 0.06, 0.035, 0.8, 1700, 'bandpass', 3)
  s.nota(170, ini + 0.06, 0.07, 0.45, 'sine', 90)
}

function telefone(s: Sintetizador, ini: number, vezes: number): void {
  for (let k = 0; k < vezes; k++) s.nota(k % 2 ? 1318 : 1108, ini + k * 0.042, 0.05, 0.22, 'triangle')
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  cai(s) {
    s.chiado(0, 0.06, 0.9, 600, 'lowpass')
    s.nota(190, 0, 0.09, 0.45, 'sine', 120)
  },
  max(s) {
    papel(s, 0, 0.2, 0.45)
    carimbo(s, 0.32, 1)
    sino(s, 0.44, 0.3)
  },
  min(s) {
    carimbo(s, 0.3, 1)
    carimbo(s, 0.48, 0.7)
    s.nota(98, 0.5, 0.5, 0.45, 'sine', 70)
  },
  pagina(s) {
    papel(s, 0, 0.28, 0.6)
  },
  abre(s) {
    papel(s, 0, 0.18, 0.4)
    s.nota(210, 0, 0.07, 0.25, 'sine', 150)
  },
  fecha(s) {
    papel(s, 0, 0.12, 0.32)
    s.chiado(0.1, 0.05, 0.5, 380, 'lowpass')
  },
  revela(s) {
    s.chiado(0, 0.22, 0.55, 1600, 'bandpass', 0.6)
    s.chiado(0.08, 0.16, 0.45, 3400, 'highpass')
    papel(s, 0.25, 0.25, 0.45)
  },
  capitulo(s) {
    papel(s, 0, 0.3, 0.5)
    for (let k = 0; k < 9; k++) tecla(s, 0.9 + k * 0.085 + (k % 3) * 0.012, 0.45)
    sino(s, 1.75, 0.28)
    carimbo(s, 1.9, 0.9)
  },
  pedido(s) {
    sino(s, 0, 0.36)
    sino(s, 0.22, 0.3)
  },
  vez(s) {
    sino(s, 0, 0.22)
  },
  solta(s) {
    s.chiado(0, 0.04, 0.6, 520, 'lowpass')
    s.nota(320, 0, 0.05, 0.3, 'sine', 210)
  },
  ping(s) {
    s.chiado(0, 0.015, 0.5, 2600, 'highpass')
    s.nota(1480, 0.01, 0.16, 0.3, 'sine', 1320)
  },
  tique(s) {
    tecla(s, 0, 0.32)
  },
  toque(s) {
    tecla(s, 0, 0.42)
  },
  combate(s) {
    telefone(s, 0, 14)
    telefone(s, 0.85, 14)
    carimbo(s, 0, 0.8)
  },
  vitoria(s) {
    grampeador(s, 0)
    carimbo(s, 0.32, 0.9)
    sino(s, 0.5, 0.3)
  },
  dano(s) {
    grampeador(s, 0)
    s.nota(110, 0.05, 0.2, 0.5, 'sine', 60)
  },
  cura(s) {
    papel(s, 0, 0.16, 0.3)
    s.acorde([523, 659, 784], 0.05, 0.5, 0.4, 'sine', 0.05)
  },
  nivel(s) {
    carimbo(s, 0, 0.6)
    carimbo(s, 0.22, 0.8)
    carimbo(s, 0.44, 1)
    sino(s, 0.6, 0.34)
  },
  queda(s) {
    s.nota(110, 0, 2.2, 0.5, 'sine', 82)
    s.nota(147, 0.35, 1.8, 0.3, 'sine', 110)
    s.chiado(1.1, 0.6, 0.5, 300, 'lowpass')
    s.nota(70, 1.65, 0.25, 0.5, 'sine', 50)
  },
  descanso(s) {
    papel(s, 0, 0.3, 0.3)
    s.acorde([262, 330, 392], 0.2, 1.5, 0.3, 'sine', 0.2)
  },
  mensagem(s) {
    for (let k = 0; k < 5; k++) s.nota(1180, k * 0.09 + (k > 2 ? 0.08 : 0), k % 2 ? 0.1 : 0.04, 0.24, 'sine')
    sino(s, 0.62, 0.22)
  },
  salvou(s) {
    carimbo(s, 0, 0.45)
  },
}

export default sons
