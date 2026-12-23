import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'

/* ---------- DESENHOS ---------- */

function circuloArcano(): string {
  let marcas = ''
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    const r1 = 92
    const r2 = i % 3 ? 86 : 80
    marcas += `M${(100 + Math.cos(a) * r1).toFixed(1)} ${(100 + Math.sin(a) * r1).toFixed(1)}L${(100 + Math.cos(a) * r2).toFixed(1)} ${(100 + Math.sin(a) * r2).toFixed(1)}`
  }
  let estrela = ''
  for (let i = 0; i <= 7; i++) {
    const a = (((i * 3) % 7) / 7) * Math.PI * 2 - Math.PI / 2
    estrela += (i ? 'L' : 'M') + (100 + Math.cos(a) * 74).toFixed(1) + ' ' + (100 + Math.sin(a) * 74).toFixed(1)
  }
  return (
    '<svg viewBox="0 0 200 200" aria-hidden="true" fill="none">' +
    '<circle class="mc-aro" cx="100" cy="100" r="96" pathLength="1"/>' +
    '<circle class="mc-aro" cx="100" cy="100" r="76" pathLength="1"/>' +
    `<path class="mc-marca" d="${marcas}"/>` +
    `<path class="mc-estrela" d="${estrela}" pathLength="1"/>` +
    '<circle class="mc-aro" cx="100" cy="100" r="22" pathLength="1"/></svg>'
  )
}

const CIRCULO = circuloArcano()

const RUNAS = ['✦', '☽', '✧', '✶', '☾', '✷', '✹']

const CHAMAS: Rajada = {
  n: 48,
  forma: 'runa',
  cores: ['blood2', 'gold'],
  velocidade: [120, 380],
  vida: [0.8, 1.6],
  tamanho: [3, 6],
  gravidade: -80,
  arrasto: 1.4,
  espalha: 2,
  brilho: true,
}
const ALMAS: Rajada = {
  n: 30,
  forma: 'bolha',
  cores: ['blood2', 'gold2'],
  velocidade: [40, 140],
  vida: [1.2, 2.2],
  tamanho: [2, 4],
  gravidade: -120,
  arrasto: 1,
  espalha: 1.6,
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
  palco.classList.add('mlcena')
  palco.style.setProperty('--mlms', total + 'ms')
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
  const placa = elemento(palco, 'ml-letreiro')
  const s = document.createElement('span')
  s.className = 'ml-sub'
  s.textContent = sub
  const t = document.createElement('b')
  t.className = 'ml-tit'
  t.textContent = titulo
  placa.append(s, t)
  return t
}

/* ---------- O CIRCULO SE FECHA (critico) ---------- */

export function circuloDoFeitico(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(2200, kit.mov.cinema * 900)))
    return cena(palco, total, (agenda) => {
      palco.dataset.ml = 'circulo'
      elemento(palco, 'ml-circulo', CIRCULO)
      const tit = letreiro(palco, rotulo, d.valor === undefined ? '' : String(d.valor))
      agenda(total * 0.08, () => kit.som('abre'))
      agenda(total * 0.45, () => {
        kit.som('max')
        kit.flash('blood2', 0.35)
        kit.rajada(CHAMAS, 'centro')
        void kit.revela(tit, 'embaralha')
      })
    })
  }
}

/* ---------- AS RUNAS SOBEM (nivel) ---------- */

export function runasQueSobem(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(2400, kit.mov.cinema * 1000)))
    return cena(palco, total, (agenda) => {
      palco.dataset.ml = 'runas'
      const coluna = elemento(palco, 'ml-runas')
      RUNAS.forEach((r, i) => {
        const s = document.createElement('span')
        s.textContent = r
        s.style.setProperty('--i', String(i))
        coluna.appendChild(s)
      })
      const tit = letreiro(palco, rotulo, d.quem ?? '')
      agenda(total * 0.5, () => {
        kit.som('nivel')
        kit.flash('gold2', 0.3)
        kit.rajada(ALMAS, 'base')
        void kit.revela(tit, 'embaralha')
      })
    })
  }
}
