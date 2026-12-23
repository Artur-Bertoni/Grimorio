import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function tecla(s: Sintetizador, ini: number, vol = 1): void {
  s.chiado(ini, 0.025, 0.9 * vol, 3200, 'bandpass', 1.2)
  s.chiado(ini + 0.004, 0.05, 0.7 * vol, 700, 'lowpass')
  s.nota(2100, ini, 0.02, 0.18 * vol, 'square', 1500)
}

function campainha(s: Sintetizador, ini: number, vol = 0.4): void {
  s.nota(1568, ini, 0.9, vol, 'sine')
  s.nota(3136, ini, 0.35, vol * 0.25, 'sine')
}

function isqueiro(s: Sintetizador, ini: number): void {
  s.chiado(ini, 0.03, 0.9, 3800, 'bandpass', 2)
  s.chiado(ini + 0.05, 0.09, 0.8, 2600, 'bandpass', 1.5)
  s.chiado(ini + 0.1, 0.55, 0.45, 650, 'lowpass')
}

function chuva(s: Sintetizador, ini: number, dur: number, vol: number): void {
  s.chiado(ini, dur, vol, 1400, 'bandpass', 0.4)
  for (let k = 0; k < 6; k++) s.chiado(ini + k * (dur / 6) + Math.random() * 0.1, 0.02, vol * 0.8, 2400, 'bandpass', 3)
}

/* ---------- RECEITAS ---------- */

export const sons: Partial<Record<Som, Receita>> = {
  toque(s) {
    tecla(s, 0, 0.7)
  },
  tique(s) {
    tecla(s, 0, 0.45)
  },
  dado(s) {
    for (let k = 0; k < 6; k++)
      s.chiado(k * 0.07 + Math.random() * 0.02, 0.04, 1, 1400 + Math.random() * 900, 'bandpass', 1.5)
  },
  cai(s) {
    s.chiado(0, 0.08, 1.2, 600, 'lowpass')
    s.nota(170, 0, 0.14, 0.6, 'sine', 110)
  },
  abre(s) {
    s.chiado(0, 0.2, 0.55, 1800, 'bandpass', 0.7)
    s.chiado(0.17, 0.04, 0.5, 900, 'lowpass')
  },
  fecha(s) {
    s.chiado(0, 0.07, 0.9, 850, 'lowpass')
    s.nota(120, 0, 0.09, 0.5, 'sine', 80)
  },
  pagina(s) {
    s.chiado(0, 0.26, 0.7, 2200, 'bandpass', 0.6)
  },
  max(s) {
    isqueiro(s, 0)
    s.acorde([311, 392, 466, 587], 0.2, 1.3, 0.55, 'triangle', 0.05)
    s.nota(156, 0.2, 1.1, 0.35, 'sine')
  },
  min(s) {
    s.nota(147, 0, 0.45, 0.7, 'triangle', 139)
    s.nota(131, 0.28, 0.8, 0.6, 'triangle', 117)
    s.chiado(0.28, 0.35, 0.25, 500, 'lowpass')
  },
  combate(s) {
    s.nota(65, 0, 1, 0.8, 'sine', 49)
    s.acorde([139, 147, 208], 0.02, 0.9, 0.55, 'triangle', 0)
    s.chiado(0, 0.5, 0.6, 260, 'lowpass')
    s.chiado(0.3, 0.12, 0.5, 3000, 'bandpass', 0.8)
    s.chiado(0.55, 0.12, 0.45, 3000, 'bandpass', 0.8)
  },
  vitoria(s) {
    isqueiro(s, 0)
    s.chiado(0.6, 0.9, 0.3, 500, 'lowpass')
    s.acorde([262, 330, 392, 494], 0.35, 1.2, 0.45, 'sine', 0.09)
  },
  dano(s) {
    s.chiado(0, 0.12, 1.2, 320, 'lowpass')
    s.nota(92, 0, 0.26, 0.8, 'sine', 52)
  },
  cura(s) {
    s.acorde([392, 494, 587], 0, 0.8, 0.4, 'sine', 0.07)
  },
  nivel(s) {
    for (let k = 0; k < 7; k++) s.chiado(k * 0.05, 0.025, 0.6, 2600, 'bandpass', 2)
    campainha(s, 0.4, 0.45)
    s.acorde([294, 370, 440, 554], 0.45, 1.2, 0.4, 'triangle', 0.06)
  },
  queda(s) {
    chuva(s, 0, 2.6, 0.22)
    ;[220, 196, 175, 147].forEach((f, i) => s.nota(f, 0.2 + i * 0.5, 1.2, 0.45, 'sine'))
    s.nota(73, 1.7, 1.4, 0.4, 'sine', 65)
  },
  descanso(s) {
    chuva(s, 0, 2.2, 0.28)
    s.acorde([147, 220, 277, 330], 0.2, 1.8, 0.32, 'sine', 0.18)
  },
  capitulo(s) {
    for (let k = 0; k < 16; k++) s.chiado(k * 0.09, 0.02, 0.45, 2000, 'bandpass', 2)
    s.nota(110, 0, 1.6, 0.3, 'triangle', 104)
    s.nota(233, 0.9, 1.1, 0.35, 'triangle', 220)
  },
  mensagem(s) {
    tecla(s, 0, 0.6)
    tecla(s, 0.09, 0.6)
    tecla(s, 0.17, 0.6)
    campainha(s, 0.28, 0.35)
  },
  vez(s) {
    tecla(s, 0, 0.7)
    campainha(s, 0.08, 0.3)
  },
  pedido(s) {
    tecla(s, 0, 0.7)
    tecla(s, 0.1, 0.7)
    s.nota(880, 0.2, 0.3, 0.4, 'sine')
  },
  revela(s) {
    s.chiado(0, 0.04, 1, 3400, 'bandpass', 1)
    s.nota(2200, 0.03, 0.6, 0.12, 'sine', 3400)
    s.acorde([392, 523, 659], 0.15, 0.8, 0.35, 'sine', 0.1)
  },
  ping(s) {
    s.nota(880, 0, 0.14, 0.35, 'sine')
    s.nota(1175, 0.09, 0.25, 0.25, 'sine')
  },
  solta(s) {
    s.chiado(0, 0.05, 0.9, 480, 'lowpass')
    s.nota(160, 0, 0.08, 0.4, 'sine', 110)
  },
  salvou(s) {
    tecla(s, 0, 0.5)
    s.chiado(0.04, 0.06, 0.6, 600, 'lowpass')
  },
}
