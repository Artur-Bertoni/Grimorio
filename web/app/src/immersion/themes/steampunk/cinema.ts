import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'

/* ---------- DESENHOS ---------- */

function roda(dentes: number): string {
  const ro = 48
  const ri = 40
  const passo = (Math.PI * 2) / dentes
  let d = ''
  for (let i = 0; i < dentes; i++) {
    const a = i * passo
    const p = (r: number, ang: number) =>
      `${(50 + Math.cos(ang) * r).toFixed(1)} ${(50 + Math.sin(ang) * r).toFixed(1)}`
    d +=
      (i ? 'L' : 'M') +
      p(ri, a - passo * 0.3) +
      'L' +
      p(ro, a - passo * 0.18) +
      'L' +
      p(ro, a + passo * 0.18) +
      'L' +
      p(ri, a + passo * 0.3)
  }
  return (
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    `<path class="vr-roda" fill-rule="evenodd" d="${d}ZM74 50a24 24 0 1 0-48 0 24 24 0 1 0 48 0z"/>` +
    '<path class="vr-raio" d="M50 26v48M26 50h48M33 33l34 34M67 33 33 67" fill="none"/>' +
    '<circle class="vr-eixo" cx="50" cy="50" r="8"/></svg>'
  )
}

const MANOMETRO =
  '<svg viewBox="0 0 120 120" aria-hidden="true">' +
  '<circle class="vm-caixa" cx="60" cy="60" r="56"/><circle class="vm-mostrador" cx="60" cy="60" r="46"/>' +
  '<path class="vm-escala" d="M27 85A40 40 0 1 1 93 85" fill="none"/>' +
  '<path class="vm-perigo" d="M88 38A40 40 0 0 1 93 85" fill="none"/>' +
  '<g class="vm-ponteiro"><path d="M60 60 60 22" /><circle cx="60" cy="60" r="6"/></g></svg>'

const VAPOR: Rajada = {
  n: 18,
  forma: 'fumaca',
  cores: ['fg3', 'line2'],
  velocidade: [120, 300],
  vida: [0.9, 1.5],
  tamanho: [4, 9],
  gravidade: -60,
  arrasto: 1.6,
  espalha: 1.2,
  direcao: -Math.PI / 2,
}
const FAISCAS: Rajada = {
  n: 36,
  forma: 'faisca',
  cores: ['gold2', 'warn'],
  velocidade: [180, 460],
  vida: [0.5, 1],
  tamanho: [1.5, 3],
  gravidade: 700,
  arrasto: 1.2,
  espalha: 1.4,
  brilho: true,
}

/* ---------- MONTAGEM ---------- */

function elemento(pai: HTMLElement, classe: string, html = ''): HTMLElement {
  const el = document.createElement('div')
  el.className = classe
  el.setAttribute('aria-hidden', 'true')
  if (html) el.innerHTML = html // NOSONAR
  pai.appendChild(el)
  return el
}

function cena(
  palco: HTMLElement,
  total: number,
  montar: (agenda: (ms: number, fn: () => void) => void) => void,
): Cinema {
  const timers: ReturnType<typeof setTimeout>[] = []
  let resolve: () => void = () => undefined
  let acabou = false
  const fim = new Promise<void>((r) => {
    resolve = r
  })
  const encerra = () => {
    if (acabou) return
    acabou = true
    timers.forEach(clearTimeout)
    palco.getAnimations({ subtree: true }).forEach((a) => a.cancel())
    palco.replaceChildren()
    resolve()
  }
  palco.classList.add('vpcena')
  palco.style.setProperty('--vpms', total + 'ms')
  montar((ms, fn) => {
    timers.push(
      setTimeout(() => {
        if (!acabou) fn()
      }, ms),
    )
  })
  timers.push(setTimeout(encerra, total))
  return { fim, pula: encerra }
}

function letreiro(palco: HTMLElement, titulo: string, sub: string): HTMLElement {
  const placa = elemento(palco, 'vp-letreiro')
  const s = document.createElement('span')
  s.className = 'vp-sub'
  s.textContent = sub
  const t = document.createElement('b')
  t.className = 'vp-tit'
  t.textContent = titulo
  placa.append(s, t)
  return t
}

/* ---------- PRESSAO MAXIMA (critico) ---------- */

export function caldeira(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(1900, kit.mov.cinema * 900)))
    return cena(palco, total, (agenda) => {
      palco.dataset.vp = 'caldeira'
      elemento(palco, 'vp-manometro', MANOMETRO)
      const tit = letreiro(palco, rotulo, d.valor === undefined ? '' : String(d.valor))
      for (let k = 0; k < 4; k++) agenda(total * (0.1 + k * 0.06), () => kit.som('tique'))
      agenda(total * 0.42, () => {
        kit.som('max')
        kit.flash('gold2', 0.3)
        if (d.minha !== false) kit.tremor(3, 260)
        kit.rajada(VAPOR, 'base')
        void kit.revela(tit, 'maquina')
      })
    })
  }
}

/* ---------- NOVA PATENTE (nivel) ---------- */

export function engrenagens(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(2200, kit.mov.cinema * 1000)))
    return cena(palco, total, (agenda) => {
      palco.dataset.vp = 'engrenagens'
      elemento(palco, 'vp-roda vp-r1', roda(14))
      elemento(palco, 'vp-roda vp-r2', roda(10))
      elemento(palco, 'vp-roda vp-r3', roda(8))
      const tit = letreiro(palco, rotulo, d.quem ?? '')
      agenda(total * 0.15, () => kit.som('porta'))
      agenda(total * 0.45, () => {
        kit.som('nivel')
        kit.flash('gold2', 0.3)
        kit.rajada(FAISCAS, 'centro')
        void kit.revela(tit, 'maquina')
      })
    })
  }
}
