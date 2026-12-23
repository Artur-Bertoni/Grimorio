import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'

/* ---------- DESENHOS ---------- */

const ASA =
  '<svg viewBox="0 0 160 100" aria-hidden="true"><path class="dga-membrana" d="M158 96C150 70 140 40 120 6c-6 22-4 34 2 46-14-6-26-6-36 2-4-14-14-22-28-24 4 12 4 22 0 32-14-8-30-8-44-2 4 10 4 20-2 30C40 82 92 84 158 96z"/>' +
  '<path class="dga-osso" d="M158 96 120 6M158 96 86 54M158 96 58 60M158 96 14 92" fill="none"/></svg>'

const FOGO: Rajada = {
  n: 60,
  forma: 'brasa',
  cores: ['gold2', 'warn', 'blood2'],
  velocidade: [220, 620],
  vida: [0.6, 1.4],
  tamanho: [2, 4.5],
  gravidade: -120,
  arrasto: 1.4,
  espalha: 0.7,
  direcao: -Math.PI / 2,
  brilho: true,
}
const BRASAS: Rajada = {
  n: 40,
  forma: 'brasa',
  cores: ['gold2', 'blood2'],
  velocidade: [60, 200],
  vida: [1.2, 2.2],
  tamanho: [1.5, 3],
  gravidade: -90,
  arrasto: 1,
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
  palco.classList.add('dgcena')
  palco.style.setProperty('--dgms', total + 'ms')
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
  const placa = elemento(palco, 'dg-letreiro')
  const s = document.createElement('span')
  s.className = 'dg-sub'
  s.textContent = sub
  const t = document.createElement('b')
  t.className = 'dg-tit'
  t.textContent = titulo
  placa.append(s, t)
  return t
}

/* ---------- O OLHO QUE ABRE (critico) ---------- */

export function olhoDoDragao(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(2000, kit.mov.cinema * 900)))
    return cena(palco, total, (agenda) => {
      palco.dataset.dg = 'olho'
      elemento(palco, 'dg-calor')
      const olho = elemento(palco, 'dg-olho')
      elemento(olho, 'dg-pupila')
      const tit = letreiro(palco, rotulo, d.valor === undefined ? '' : String(d.valor))
      agenda(total * 0.12, () => kit.som('abre'))
      agenda(total * 0.42, () => {
        kit.som('max')
        kit.flash('gold2', 0.4)
        if (d.minha !== false) kit.tremor(4, 300)
        kit.rajada(FOGO, 'base')
        void kit.revela(tit)
      })
      agenda(total * 0.55, () => kit.rajada(BRASAS, 'centro'))
    })
  }
}

/* ---------- AS ASAS SE ABREM (nivel) ---------- */

export function asasAbertas(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(2200, kit.mov.cinema * 1000)))
    return cena(palco, total, (agenda) => {
      palco.dataset.dg = 'asas'
      elemento(palco, 'dg-calor')
      elemento(palco, 'dg-asa dg-esq', ASA)
      elemento(palco, 'dg-asa dg-dir', ASA)
      const tit = letreiro(palco, rotulo, d.quem ?? '')
      agenda(total * 0.2, () => kit.som('porta'))
      agenda(total * 0.4, () => {
        kit.som('nivel')
        kit.flash('gold2', 0.3)
        kit.rajada(BRASAS, 'base')
        void kit.revela(tit)
      })
    })
  }
}
