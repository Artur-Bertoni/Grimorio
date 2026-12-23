import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'

/* ---------- DESENHOS ---------- */

const CANECA =
  '<svg viewBox="0 0 64 72" aria-hidden="true"><path class="tvc-corpo" d="M10 14h36v50a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z"/>' +
  '<path class="tvc-alca" d="M46 24h7a7 7 0 0 1 7 7v14a7 7 0 0 1-7 7h-7" fill="none"/>' +
  '<path class="tvc-aro" d="M10 26h36M10 54h36" fill="none"/>' +
  '<path class="tvc-espuma" d="M7 16c0-7 6-10 11-8 2-5 11-6 14-1 4-4 12-2 13 4 5 0 7 6 3 9H9c-2-1-2-3-2-4z"/></svg>'

const PLACA =
  '<svg viewBox="0 0 240 120" preserveAspectRatio="none" aria-hidden="true">' +
  '<path class="tvp-corda" d="M60 0 40 30M180 0l20 30" fill="none"/>' +
  '<rect class="tvp-tabua" x="8" y="28" width="224" height="86" rx="6"/>' +
  '<path class="tvp-veio" d="M16 52c60-6 120 6 208-2M16 76c70 6 140-6 208 2M16 98c50-4 120 4 208-2" fill="none"/>' +
  '<circle class="tvp-prego" cx="40" cy="38" r="4"/><circle class="tvp-prego" cx="200" cy="38" r="4"/></svg>'

const MOEDAS: Rajada = {
  n: 34,
  forma: 'moeda',
  cores: ['gold2', 'gold', 'warn'],
  velocidade: [60, 160],
  vida: [1.4, 2.2],
  tamanho: [3, 5],
  gravidade: 520,
  arrasto: 0.6,
  espalha: 0.9,
  direcao: Math.PI / 2,
}
const ESPUMA: Rajada = {
  n: 26,
  forma: 'bolha',
  cores: ['fg', 'fg2', 'gold2'],
  velocidade: [80, 260],
  vida: [0.6, 1.2],
  tamanho: [2, 5],
  gravidade: 340,
  arrasto: 1.8,
  espalha: 1.6,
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
  palco.classList.add('tvcena')
  palco.style.setProperty('--tvms', total + 'ms')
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
  const placa = elemento(palco, 'tv-letreiro')
  const s = document.createElement('span')
  s.className = 'tv-sub'
  s.textContent = sub
  const t = document.createElement('b')
  t.className = 'tv-tit'
  t.textContent = titulo
  placa.append(s, t)
  return t
}

/* ---------- RODADA DA CASA (critico) ---------- */

export function brinde(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(1800, kit.mov.cinema * 1000)))
    return cena(palco, total, (agenda) => {
      palco.dataset.tv = 'brinde'
      elemento(palco, 'tv-luz')
      elemento(palco, 'tv-caneca tv-esq', CANECA)
      elemento(palco, 'tv-caneca tv-dir', CANECA)
      const tit = letreiro(palco, rotulo, d.valor === undefined ? '' : String(d.valor))
      agenda(total * 0.3, () => {
        kit.som('vitoria')
        kit.flash('gold2', 0.35)
        kit.rajada(ESPUMA, { x: innerWidth / 2, y: innerHeight * 0.42 })
        void kit.revela(tit)
      })
      agenda(total * 0.38, () => kit.rajada(MOEDAS, 'topo'))
    })
  }
}

/* ---------- NOVA MARCA NA VIGA (nivel) ---------- */

export function placaDeNivel(rotulo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = Math.round(Math.min(4000, Math.max(2000, kit.mov.cinema * 1100)))
    return cena(palco, total, (agenda) => {
      palco.dataset.tv = 'nivel'
      elemento(palco, 'tv-luz')
      const placa = elemento(palco, 'tv-placa', PLACA)
      const tit = letreiro(placa, rotulo, d.quem ?? '')
      for (let k = 0; k < 3; k++) {
        agenda(total * (0.5 + k * 0.05), () => {
          kit.som('solta')
          if (d.minha !== false) kit.tremor(2, 160)
        })
      }
      agenda(total * 0.66, () => {
        kit.som('nivel')
        kit.flash('gold2', 0.3)
        kit.rajada({ ...MOEDAS, n: 22 }, 'topo')
        void kit.revela(tit)
      })
    })
  }
}
