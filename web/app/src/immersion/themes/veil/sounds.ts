import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function sino(s: Sintetizador, f: number, ini: number, dur: number, vol: number): void {
  s.nota(f, ini, dur, vol, 'sine')
  s.nota(f * 2.76, ini, dur * 0.55, vol * 0.32, 'sine')
  if (f * 5.4 < 6000) s.nota(f * 5.4, ini, dur * 0.25, vol * 0.12, 'sine')
}

function sussurro(s: Sintetizador, ini: number, dur: number, vol: number): void {
  s.chiado(ini, dur, vol, 2300, 'bandpass', 2.2)
  s.chiado(ini + dur * 0.15, dur * 0.8, vol * 0.6, 3400, 'bandpass', 3)
}

function embaralha(s: Sintetizador, ini: number, n: number, vol: number): void {
  for (let k = 0; k < n; k++)
    s.chiado(ini + k * 0.048 + Math.random() * 0.012, 0.032, vol, 2600 + Math.random() * 1400, 'highpass')
}

function seda(s: Sintetizador, ini: number, dur: number, vol: number, sobe: boolean): void {
  s.chiado(ini, dur, vol, sobe ? 1500 : 2200, 'bandpass', 0.8)
  s.chiado(ini + dur * 0.3, dur * 0.7, vol * 0.5, sobe ? 2600 : 1400, 'bandpass', 1.2)
}

function cascata(s: Sintetizador, freqs: number[], ini: number, passo: number, dur: number, vol: number): void {
  freqs.forEach((f, i) => sino(s, f, ini + i * passo, dur, vol))
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    embaralha(s, 0, 8, 0.7)
  },
  cai(s) {
    s.chiado(0, 0.07, 0.8, 1100, 'lowpass')
    sino(s, 1047, 0.03, 0.5, 0.18)
  },
  max(s) {
    sussurro(s, 0, 0.6, 0.35)
    cascata(s, [784, 988, 1175, 1568], 0.05, 0.11, 1.4, 0.55)
  },
  min(s) {
    sussurro(s, 0, 0.7, 0.45)
    sino(s, 233, 0.05, 1.6, 0.6)
    s.nota(196, 0.2, 1.1, 0.4, 'sine', 147)
  },
  pagina(s) {
    seda(s, 0, 0.32, 0.6, true)
  },
  abre(s) {
    seda(s, 0, 0.18, 0.35, true)
    sino(s, 1175, 0.04, 0.35, 0.14)
  },
  fecha(s) {
    seda(s, 0, 0.16, 0.3, false)
    sino(s, 880, 0.02, 0.3, 0.12)
  },
  revela(s) {
    sussurro(s, 0, 0.5, 0.4)
    cascata(s, [523, 784, 1047], 0.12, 0.13, 1, 0.42)
  },
  capitulo(s) {
    seda(s, 0, 1.2, 0.5, true)
    sino(s, 196, 0.1, 2.6, 0.7)
    sino(s, 294, 0.55, 2.2, 0.45)
    sino(s, 392, 1, 1.8, 0.35)
    sussurro(s, 1.2, 1.1, 0.25)
  },
  pedido(s) {
    sino(s, 880, 0, 0.5, 0.45)
    sino(s, 1175, 0.16, 0.6, 0.45)
  },
  vez(s) {
    sino(s, 659, 0, 0.45, 0.4)
    sino(s, 988, 0.12, 0.55, 0.4)
  },
  solta(s) {
    s.chiado(0, 0.06, 0.7, 700, 'lowpass')
    sino(s, 1319, 0.02, 0.22, 0.1)
  },
  ping(s) {
    sino(s, 1319, 0, 0.5, 0.35)
    sino(s, 1760, 0.09, 0.6, 0.28)
  },
  porta(s) {
    seda(s, 0, 0.6, 0.5, true)
    sino(s, 330, 0.2, 1, 0.3)
  },
  tique(s) {
    s.nota(1568, 0, 0.04, 0.14, 'sine')
  },
  toque(s) {
    s.nota(1397, 0, 0.05, 0.12, 'sine', 1175)
  },
  combate(s) {
    s.nota(73, 0, 1.2, 0.7, 'sine', 62)
    sino(s, 147, 0.05, 1.6, 0.55)
    sino(s, 208, 0.18, 1.5, 0.45)
    sussurro(s, 0.1, 1, 0.45)
  },
  vitoria(s) {
    cascata(s, [523, 659, 784, 1047], 0, 0.12, 1.5, 0.42)
  },
  dano(s) {
    s.nota(117, 0, 0.35, 0.75, 'sine', 70)
    sussurro(s, 0, 0.22, 0.4)
  },
  cura(s) {
    cascata(s, [659, 784, 988], 0, 0.08, 1, 0.32)
  },
  nivel(s) {
    embaralha(s, 0, 5, 0.45)
    cascata(s, [523, 659, 784, 1047, 1319, 1568], 0.2, 0.09, 1.4, 0.4)
  },
  queda(s) {
    sino(s, 131, 0, 2.4, 0.6)
    sino(s, 131, 1.3, 2.2, 0.45)
    sussurro(s, 0.6, 1.8, 0.22)
  },
  descanso(s) {
    cascata(s, [392, 494, 587], 0, 0.35, 1.8, 0.28)
  },
  mensagem(s) {
    sussurro(s, 0, 0.45, 0.35)
    sino(s, 988, 0.12, 0.7, 0.3)
    sino(s, 1319, 0.26, 0.8, 0.22)
  },
  salvou(s) {
    sino(s, 1319, 0, 0.3, 0.12)
  },
}

export default sons
