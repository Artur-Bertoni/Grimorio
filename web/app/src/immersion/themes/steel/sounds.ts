import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function bip(s: Sintetizador, f: number, ini: number, dur = 0.06, vol = 0.22): void {
  s.nota(f, ini, dur, vol, 'sine')
  s.nota(f * 2, ini, dur * 0.8, vol * 0.18, 'square')
}

function servo(s: Sintetizador, de: number, ate: number, ini: number, dur: number, vol = 0.22): void {
  s.nota(de, ini, dur, vol, 'sawtooth', ate)
  s.nota(de * 1.5, ini, dur, vol * 0.3, 'triangle', ate * 1.5)
}

function pneumatico(s: Sintetizador, ini: number, dur: number, vol = 0.4): void {
  s.chiado(ini, dur, vol, 3200, 'highpass')
}

function trava(s: Sintetizador, ini: number, vol = 0.5): void {
  s.chiado(ini, 0.03, vol, 2400, 'bandpass', 6)
  s.nota(95, ini, 0.09, vol, 'sine', 62)
}

function escada(s: Sintetizador, fs: number[], passo: number, dur: number, vol: number): void {
  fs.forEach((f, i) => bip(s, f, i * passo, dur, vol))
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  toque(s) {
    bip(s, 1480, 0, 0.035, 0.14)
  },
  tique(s) {
    s.nota(2200, 0, 0.02, 0.1, 'sine')
  },
  abre(s) {
    servo(s, 190, 320, 0, 0.2)
    pneumatico(s, 0.03, 0.16, 0.32)
    trava(s, 0.19, 0.35)
  },
  fecha(s) {
    servo(s, 320, 170, 0, 0.17)
    pneumatico(s, 0, 0.12, 0.3)
    trava(s, 0.16, 0.45)
  },
  porta(s) {
    servo(s, 120, 210, 0, 0.42, 0.28)
    pneumatico(s, 0.05, 0.36, 0.42)
    trava(s, 0.42, 0.6)
  },
  pagina(s) {
    servo(s, 260, 340, 0, 0.1, 0.14)
    s.chiado(0, 0.08, 0.35, 2600, 'highpass')
  },
  max(s) {
    escada(s, [988, 1319, 1760], 0.07, 0.07, 0.26)
    s.acorde([880, 1319, 1760], 0.24, 0.55, 0.42, 'sine')
  },
  min(s) {
    s.nota(220, 0, 0.18, 0.45, 'square', 208)
    s.nota(220, 0.24, 0.34, 0.45, 'square', 147)
    s.chiado(0, 0.45, 0.28, 420, 'lowpass')
  },
  combate(s) {
    s.nota(392, 0, 0.36, 0.3, 'sawtooth', 523)
    s.nota(392, 0.44, 0.36, 0.3, 'sawtooth', 523)
    s.nota(65, 0, 1, 0.7, 'sine', 50)
    pneumatico(s, 0, 0.32, 0.4)
    trava(s, 0.3, 0.6)
  },
  vitoria(s) {
    s.acorde([523, 659, 784, 1047], 0, 0.8, 0.55, 'sine', 0.07)
    pneumatico(s, 0.4, 0.5, 0.3)
  },
  nivel(s) {
    s.nota(330, 0, 0.55, 0.3, 'sawtooth', 1320)
    s.acorde([659, 880, 1319], 0.5, 0.9, 0.5, 'sine', 0.06)
    bip(s, 1760, 1.05, 0.08, 0.2)
  },
  queda(s) {
    s.nota(110, 0, 2.4, 0.5, 'sine', 82)
    s.nota(988, 0.35, 1.8, 0.09, 'sine')
    s.nota(165, 0.8, 1.8, 0.2, 'sine', 123)
  },
  descanso(s) {
    s.nota(220, 0, 1.5, 0.3, 'sine', 110)
    s.nota(330, 0.1, 1.3, 0.14, 'sine', 165)
    pneumatico(s, 0.15, 0.7, 0.22)
  },
  dano(s) {
    s.nota(140, 0, 0.18, 0.65, 'square', 70)
    s.chiado(0, 0.1, 0.7, 900, 'bandpass', 3)
    s.nota(2100, 0, 0.22, 0.07, 'sine', 1900)
  },
  cura(s) {
    escada(s, [880, 1175, 1568], 0.08, 0.09, 0.2)
  },
  mensagem(s) {
    s.chiado(0, 0.12, 0.28, 2400, 'bandpass', 4)
    bip(s, 1175, 0.1, 0.07, 0.24)
    bip(s, 1568, 0.19, 0.12, 0.22)
  },
  revela(s) {
    for (let k = 0; k < 6; k++) s.nota(1200 + ((k * 337) % 1100), k * 0.045, 0.03, 0.08, 'square')
    s.acorde([784, 1175], 0.3, 0.5, 0.36, 'sine')
  },
  capitulo(s) {
    s.nota(73, 0, 1.4, 0.65, 'sine', 55)
    servo(s, 150, 260, 0, 0.8, 0.22)
    pneumatico(s, 0.1, 0.9, 0.4)
    trava(s, 0.85, 0.6)
    bip(s, 1319, 1.15, 0.1, 0.22)
  },
  ping(s) {
    s.nota(1319, 0, 0.4, 0.32, 'sine', 1245)
    s.nota(2637, 0, 0.12, 0.05, 'sine')
  },
  vez(s) {
    bip(s, 880, 0, 0.06, 0.24)
    bip(s, 1175, 0.09, 0.1, 0.24)
  },
  pedido(s) {
    bip(s, 988, 0, 0.08, 0.26)
    bip(s, 988, 0.14, 0.08, 0.26)
    bip(s, 1480, 0.28, 0.14, 0.24)
  },
  solta(s) {
    trava(s, 0, 0.42)
  },
  dado(s) {
    for (let k = 0; k < 7; k++)
      s.chiado(k * 0.07 + Math.random() * 0.02, 0.035, 0.9, 2800 + Math.random() * 1400, 'bandpass', 5)
  },
  cai(s) {
    s.chiado(0, 0.06, 0.8, 1800, 'bandpass', 4)
    s.nota(180, 0, 0.1, 0.45, 'sine', 120)
  },
}

export default sons
