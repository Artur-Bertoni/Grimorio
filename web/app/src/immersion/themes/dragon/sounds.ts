import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function rugido(s: Sintetizador, ini: number, dur: number, vol: number, de = 120, ate = 58): void {
  s.nota(de, ini, dur, vol, 'sawtooth', ate)
  s.nota(de * 1.5, ini + 0.02, dur * 0.8, vol * 0.4, 'sawtooth', ate * 1.4)
  s.chiado(ini, dur, vol * 1.1, 420, 'lowpass')
}

function fogo(s: Sintetizador, ini: number, dur: number, vol: number): void {
  s.chiado(ini, dur, vol, 900, 'bandpass', 0.7)
  s.chiado(ini + 0.03, dur * 0.8, vol * 0.5, 2600, 'highpass')
}

function estalo(s: Sintetizador, ini: number, vol = 0.4): void {
  s.chiado(ini, 0.02, vol, 3200, 'highpass')
}

function asa(s: Sintetizador, ini: number, vol = 0.6): void {
  s.chiado(ini, 0.2, vol, 260, 'lowpass')
  s.nota(70, ini, 0.18, vol * 0.5, 'sine', 50)
}

function moeda(s: Sintetizador, ini: number, f = 2800, vol = 0.16): void {
  s.nota(f, ini, 0.08, vol, 'sine')
  s.nota(f * 1.5, ini + 0.004, 0.05, vol * 0.4, 'sine')
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 6; k++) s.chiado(k * 0.07 + (k % 2) * 0.02, 0.05, 0.8, 700 + k * 160, 'bandpass', 2)
  },
  cai(s) {
    s.chiado(0, 0.08, 1, 520, 'lowpass')
    s.nota(150, 0, 0.14, 0.6, 'sine', 80)
    estalo(s, 0.05, 0.25)
  },
  max(s) {
    fogo(s, 0, 0.9, 0.6)
    rugido(s, 0.05, 0.9, 0.22, 140, 70)
    s.acorde([196, 247, 294, 392], 0.3, 1, 0.6, 'triangle', 0.06)
  },
  min(s) {
    s.chiado(0, 0.12, 0.8, 1800, 'bandpass', 3)
    s.nota(160, 0.05, 0.5, 0.5, 'triangle', 70)
    estalo(s, 0.1, 0.3)
    estalo(s, 0.18, 0.2)
  },
  pagina(s) {
    s.chiado(0, 0.24, 0.6, 2000, 'highpass')
  },
  abre(s) {
    asa(s, 0, 0.35)
  },
  fecha(s) {
    s.chiado(0, 0.06, 0.6, 500, 'lowpass')
    s.nota(110, 0, 0.12, 0.4, 'sine', 70)
  },
  revela(s) {
    fogo(s, 0, 0.5, 0.4)
    s.acorde([262, 330, 392], 0.2, 0.8, 0.5, 'triangle', 0.08)
  },
  capitulo(s) {
    rugido(s, 0, 1.6, 0.18, 100, 52)
    fogo(s, 0.4, 1.2, 0.3)
    s.acorde([98, 147, 196, 247], 0.6, 1.6, 0.6, 'triangle', 0.12)
  },
  pedido(s) {
    s.nota(880, 0, 0.5, 0.3, 'triangle')
    s.nota(1320, 0.06, 0.35, 0.12, 'sine')
  },
  vez(s) {
    asa(s, 0, 0.45)
    asa(s, 0.22, 0.35)
  },
  solta(s) {
    s.chiado(0, 0.06, 0.6, 600, 'lowpass')
  },
  ping(s) {
    estalo(s, 0, 0.3)
    s.nota(1047, 0, 0.3, 0.25, 'sine')
  },
  porta(s) {
    asa(s, 0, 0.6)
    asa(s, 0.3, 0.5)
    asa(s, 0.6, 0.4)
  },
  tique(s) {
    estalo(s, 0, 0.15)
  },
  toque(s) {
    estalo(s, 0, 0.2)
    s.nota(1400, 0, 0.05, 0.08, 'sine')
  },
  combate(s) {
    rugido(s, 0, 1.1, 0.26, 130, 55)
    fogo(s, 0.2, 0.8, 0.45)
    s.acorde([110, 131, 165], 0.25, 0.9, 0.5, 'sawtooth', 0.05)
  },
  vitoria(s) {
    for (let k = 0; k < 5; k++) moeda(s, k * 0.07, 2400 + k * 260, 0.14)
    s.acorde([262, 330, 392, 523], 0.15, 1, 0.6, 'triangle', 0.08)
  },
  dano(s) {
    s.chiado(0, 0.1, 1, 800, 'bandpass', 3)
    s.nota(110, 0, 0.24, 0.7, 'sine', 55)
  },
  cura(s) {
    for (let k = 0; k < 4; k++) s.nota(330 + k * 110, k * 0.08, 0.1, 0.28, 'sine', 440 + k * 120)
  },
  nivel(s) {
    asa(s, 0, 0.5)
    for (let k = 0; k < 4; k++) moeda(s, 0.15 + k * 0.07, 2600 + k * 300, 0.12)
    s.acorde([196, 247, 294, 392, 494], 0.3, 1.3, 0.7, 'triangle', 0.09)
  },
  queda(s) {
    s.nota(196, 0, 1.1, 0.4, 'triangle')
    s.nota(165, 0.55, 1.1, 0.35, 'triangle')
    s.nota(147, 1.1, 1.3, 0.32, 'triangle')
    s.nota(98, 1.6, 2.2, 0.42, 'sine', 82)
    s.chiado(1.6, 2, 0.12, 300, 'lowpass')
  },
  descanso(s) {
    for (let k = 0; k < 6; k++) estalo(s, k * 0.19 + (k % 3) * 0.05, 0.2)
    s.acorde([147, 196, 247], 0.1, 1.7, 0.4, 'sine', 0.2)
  },
  mensagem(s) {
    asa(s, 0, 0.3)
    s.nota(988, 0.1, 0.5, 0.25, 'sine')
  },
  salvou(s) {
    estalo(s, 0, 0.2)
    s.chiado(0.02, 0.08, 0.25, 1400, 'bandpass', 2)
  },
}

export default sons
