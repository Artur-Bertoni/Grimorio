import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'

/* ---------- DESENHOS ---------- */

const BAU =
  '<svg viewBox="0 0 120 90" aria-hidden="true"><path class="ob-tampa" d="M8 36C8 14 30 6 60 6s52 8 52 30z"/>' +
  '<path class="ob-cinta" d="M28 9v27M92 9v27" fill="none"/>' +
  '<rect class="ob-corpo" x="8" y="36" width="104" height="50" rx="3"/>' +
  '<path class="ob-cinta" d="M28 36v50M92 36v50M8 50h104" fill="none"/>' +
  '<rect class="ob-tranca" x="52" y="42" width="16" height="16" rx="2"/></svg>'

const COROA =
  '<svg viewBox="0 0 120 80" aria-hidden="true"><path class="oc-aro" d="M10 70 4 18l28 22L60 6l28 34 28-22-6 52z"/>' +
  '<path class="oc-base" d="M10 70h100v8H10z"/>' +
  '<circle class="oc-joia" cx="60" cy="48" r="7"/><circle class="oc-joia" cx="30" cy="54" r="5"/><circle class="oc-joia" cx="90" cy="54" r="5"/></svg>'

const CHUVA: Rajada = {
  n: 50,
  forma: 'moeda',
  cores: ['gold2', 'gold', 'warn'],
  velocidade: [40, 160],
  vida: [1.4, 2.4],
  tamanho: [3, 6],
  gravidade: 560,
  arrasto: 0.5,
  espalha: 1,
  direcao: Math.PI / 2,
}
const BRILHO: Rajada = {
  n: 30,
  forma: 'estrela',
  cores: ['gold2', 'gold'],
  velocidade: [80, 260],
  vida: [0.7, 1.4],
  tamanho: [2, 4],
  gravidade: -40,
  arrasto: 1.6,
  espalha: 2,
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
  palco.classList.add('orcena')
  palco.style.setProperty('--orms', total + 'ms')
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
  const placa = elemento(palco, 'or-letreiro')
  const s = document.createElement('span')
  s.className = 'or-sub'
  s.textContent = sub
  const t = document.createElement('b')
  t.className = 'or-tit'
  t.textContent = titulo
  placa.append(s, t)
  return t
}

/* ---------- O BAU SE ABRE (critico) ---------- */

export function bauAberto(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(1900, kit.mov.cinema * 900)))
    return cena(palco, total, (agenda) => {
      palco.dataset.or = 'bau'
      elemento(palco, 'or-luz')
      elemento(palco, 'or-bau', BAU)
      const tit = letreiro(palco, rotulo, d.valor === undefined ? '' : String(d.valor))
      agenda(total * 0.15, () => kit.som('porta'))
      agenda(total * 0.34, () => {
        kit.som('max')
        kit.flash('gold2', 0.3)
        kit.rajada(BRILHO, { x: innerWidth / 2, y: innerHeight * 0.4 })
        void kit.revela(tit)
      })
      agenda(total * 0.4, () => kit.rajada(CHUVA, 'topo'))
    })
  }
}

/* ---------- A COROA DESCE (nivel) ---------- */

export function coroa(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(2100, kit.mov.cinema * 1000)))
    return cena(palco, total, (agenda) => {
      palco.dataset.or = 'coroa'
      elemento(palco, 'or-luz')
      elemento(palco, 'or-coroa', COROA)
      const tit = letreiro(palco, rotulo, d.quem ?? '')
      agenda(total * 0.42, () => {
        kit.som('nivel')
        kit.flash('gold2', 0.25)
        kit.rajada(BRILHO, { x: innerWidth / 2, y: innerHeight * 0.3 })
        void kit.revela(tit)
      })
      agenda(total * 0.5, () => kit.rajada({ ...CHUVA, n: 26 }, 'topo'))
    })
  }
}
