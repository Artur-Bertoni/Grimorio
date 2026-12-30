import type { Som } from '@/motion/sounds'
import type { Cinema, DadosEvento, KitEfeitos, Origem, Rajada, RevelaTexto, TokenCor } from '@/immersion/types'

/* ---------- PECAS DO PALCO ---------- */

export function peca(pai: HTMLElement, classe: string, html = ''): HTMLElement {
  const el = document.createElement('div')
  el.className = classe
  el.setAttribute('aria-hidden', 'true')
  if (html) el.innerHTML = html // NOSONAR
  pai.appendChild(el)
  return el
}

export function pecas(pai: HTMLElement, n: number, estilo: (i: number) => Record<string, string>): void {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i')
    s.style.setProperty('--i', String(i))
    for (const [k, v] of Object.entries(estilo(i))) s.style.setProperty(k, v)
    pai.appendChild(s)
  }
}

/* ---------- UMA CENA: FIGURA EM CIMA, LETREIRO EMBAIXO ---------- */

export type RoteiroDeCena = {
  nome: string
  rotulo: string
  sub: (d: DadosEvento) => string
  figura: (palco: HTMLElement) => void
  segundos?: number
  entrada?: Som
  auge: { em: number; som: Som; cor: TokenCor; rajada: Rajada; onde?: Origem; revela: RevelaTexto }
}

export function cena(r: RoteiroDeCena): (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos) => Cinema {
  return (palco, d, kit) => {
    const total = Math.round(Math.min(4000, Math.max(2200, kit.mov.cinema * 1000 * (r.segundos ?? 1))))
    const timers: ReturnType<typeof setTimeout>[] = []
    let resolve: () => void = () => undefined
    let acabou = false
    const fim = new Promise<void>((ok) => {
      resolve = ok
    })
    const encerra = () => {
      if (acabou) return
      acabou = true
      timers.forEach(clearTimeout)
      palco.getAnimations({ subtree: true }).forEach((a) => a.cancel())
      palco.replaceChildren()
      resolve()
    }
    const agenda = (ms: number, fn: () => void) => {
      timers.push(
        setTimeout(() => {
          if (!acabou) fn()
        }, ms),
      )
    }
    palco.classList.add('ktcena')
    palco.dataset.kt = r.nome
    palco.style.setProperty('--ktms', total + 'ms')
    r.figura(peca(palco, 'ktfig'))
    const placa = peca(palco, 'ktletreiro')
    const s = document.createElement('span')
    s.className = 'ktsub'
    s.textContent = r.sub(d)
    const t = document.createElement('b')
    t.className = 'kttit'
    t.textContent = r.rotulo
    placa.append(s, t)
    if (r.entrada) {
      const som = r.entrada
      agenda(total * 0.05, () => kit.som(som))
    }
    agenda(total * r.auge.em, () => {
      kit.som(r.auge.som)
      kit.flash(r.auge.cor, 0.32)
      kit.rajada(r.auge.rajada, r.auge.onde ?? 'centro')
      void kit.revela(t, r.auge.revela)
    })
    agenda(total, encerra)
    return { fim, pula: encerra }
  }
}

export const doValor = (d: DadosEvento): string => (d.valor === undefined ? '' : String(d.valor))
export const deQuem = (d: DadosEvento): string => d.quem ?? ''
