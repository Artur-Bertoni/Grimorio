import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function folhagem(s: Sintetizador, ini: number, dur: number, vol: number, fq = 3200): void {
  s.chiado(ini, dur, vol, fq, 'highpass', 0.6)
  s.chiado(ini + dur * 0.3, dur * 0.7, vol * 0.6, fq * 0.6, 'bandpass', 0.9)
}

function galho(s: Sintetizador, ini: number, vol: number): void {
  s.chiado(ini, 0.035, vol, 2400, 'bandpass', 3)
  s.chiado(ini + 0.04, 0.05, vol * 0.7, 1500, 'bandpass', 4)
  s.nota(180, ini, 0.09, vol * 0.5, 'sine', 90)
}

function sino(s: Sintetizador, freqs: number[], ini: number, passo: number, dur: number, vol: number): void {
  freqs.forEach((f, i) => {
    s.nota(f, ini + i * passo, dur, vol, 'sine')
    s.nota(f * 2.76, ini + i * passo, dur * 0.4, vol * 0.18, 'sine')
  })
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 6; k++)
      s.chiado(k * 0.07 + Math.random() * 0.02, 0.04, 0.9, 900 + Math.random() * 700, 'bandpass', 5)
  },
  cai(s) {
    s.chiado(0, 0.08, 0.9, 600, 'lowpass')
    s.nota(260, 0, 0.14, 0.5, 'sine', 170)
  },
  max(s) {
    folhagem(s, 0, 0.4, 0.35)
    sino(s, [784, 988, 1175, 1568], 0.05, 0.09, 1.4, 0.55)
  },
  min(s) {
    galho(s, 0, 0.9)
    s.nota(147, 0.06, 0.6, 0.6, 'triangle', 98)
  },
  pagina(s) {
    folhagem(s, 0, 0.22, 0.5, 2800)
  },
  abre(s) {
    folhagem(s, 0, 0.16, 0.35, 3600)
    s.nota(587, 0.03, 0.2, 0.22, 'sine', 698)
  },
  fecha(s) {
    folhagem(s, 0, 0.12, 0.28, 2400)
    s.nota(523, 0, 0.16, 0.18, 'sine', 440)
  },
  revela(s) {
    folhagem(s, 0, 0.45, 0.45)
    sino(s, [659, 880, 1319], 0.12, 0.12, 1, 0.5)
  },
  capitulo(s) {
    s.chiado(0, 1.6, 0.35, 500, 'lowpass')
    s.nota(110, 0, 1.8, 0.5, 'triangle', 110)
    sino(s, [440, 659, 880], 0.4, 0.25, 1.6, 0.4)
  },
  pedido(s) {
    sino(s, [880, 1175], 0, 0.14, 0.5, 0.45)
  },
  vez(s) {
    s.nota(1175, 0, 0.08, 0.3, 'sine', 1568)
    s.nota(1397, 0.1, 0.1, 0.25, 'sine', 1760)
  },
  solta(s) {
    s.chiado(0, 0.05, 0.6, 700, 'lowpass')
    s.nota(200, 0, 0.08, 0.35, 'sine', 140)
  },
  ping(s) {
    s.nota(1760, 0, 0.09, 0.3, 'sine', 2093)
    s.nota(2093, 0.1, 0.14, 0.22, 'sine', 2349)
  },
  tique(s) {
    s.nota(1400, 0, 0.025, 0.14, 'sine')
  },
  toque(s) {
    s.nota(820, 0, 0.04, 0.14, 'sine', 620)
    s.chiado(0, 0.02, 0.15, 3000, 'highpass')
  },
  combate(s) {
    galho(s, 0, 1)
    s.nota(98, 0.05, 1, 0.7, 'triangle', 82)
    s.nota(147, 0.25, 0.8, 0.5, 'triangle', 131)
    folhagem(s, 0.05, 0.7, 0.5, 1800)
  },
  vitoria(s) {
    sino(s, [523, 659, 784, 1047], 0, 0.12, 1.4, 0.45)
    folhagem(s, 0.3, 0.6, 0.2)
  },
  dano(s) {
    galho(s, 0, 0.8)
    s.nota(120, 0, 0.22, 0.5, 'sine', 70)
  },
  cura(s) {
    sino(s, [659, 880, 1047], 0, 0.07, 0.9, 0.35)
    folhagem(s, 0, 0.3, 0.15, 4000)
  },
  nivel(s) {
    folhagem(s, 0, 0.6, 0.3)
    sino(s, [523, 659, 784, 1047, 1319], 0.1, 0.1, 1.6, 0.45)
  },
  queda(s) {
    s.chiado(0, 2.6, 0.3, 380, 'lowpass')
    s.nota(196, 0.2, 2.4, 0.4, 'sine', 147)
    s.nota(147, 0.9, 2.2, 0.3, 'sine', 110)
    sino(s, [392], 1.4, 0, 1.8, 0.25)
  },
  descanso(s) {
    s.chiado(0, 1.8, 0.22, 420, 'lowpass')
    sino(s, [523, 659, 784], 0.2, 0.35, 1.8, 0.3)
  },
  mensagem(s) {
    folhagem(s, 0, 0.12, 0.2, 3800)
    sino(s, [988, 1319], 0.04, 0.11, 0.6, 0.35)
  },
  salvou(s) {
    s.chiado(0, 0.05, 0.4, 3000, 'highpass')
    s.nota(660, 0, 0.08, 0.2, 'sine', 880)
  },
}

export default sons
