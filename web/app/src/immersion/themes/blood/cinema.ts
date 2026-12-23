import type { Cinema, DadosEvento, KitEfeitos } from '@/immersion/types'

/* ---------- PALCO ---------- */

type Roteiro = {
  poe: (classe: string, pai?: HTMLElement, tag?: string) => HTMLElement
  anima: (el: HTMLElement, quadros: Keyframe[], ini: number, dur: number, curva?: string) => void
  depois: (ms: number, fn: () => void) => void
}

function filme(palco: HTMLElement, total: number, monta: (r: Roteiro) => void): Cinema {
  const anims: Animation[] = []
  const timers: ReturnType<typeof setTimeout>[] = []
  let acaba: () => void = () => undefined
  const fim = new Promise<void>((resolve) => {
    acaba = resolve
  })
  let acabou = false
  const encerra = () => {
    if (acabou) return
    acabou = true
    timers.forEach(clearTimeout)
    anims.forEach((a) => a.cancel())
    palco.replaceChildren()
    acaba()
  }
  palco.classList.add('sgc')
  const r: Roteiro = {
    poe(classe, pai = palco, tag = 'div') {
      const el = document.createElement(tag)
      el.className = classe
      el.setAttribute('aria-hidden', 'true')
      pai.appendChild(el)
      return el
    },
    anima(el, quadros, ini, dur, curva = 'cubic-bezier(.55,0,.25,1)') {
      anims.push(el.animate(quadros, { duration: dur, delay: ini, easing: curva, fill: 'both' }))
    },
    depois(ms, fn) {
      timers.push(
        setTimeout(() => {
          if (!acabou) fn()
        }, ms),
      )
    },
  }
  monta(r)
  timers.push(setTimeout(encerra, total))
  return { fim, pula: encerra }
}

function duracao(kit: KitEfeitos, base: number): number {
  return Math.round(Math.max(1500, Math.min(4000, base * (kit.mov.cinema / 3.2))))
}

/* ---------- COMBATE ---------- */

export function cinemaCombate(titulo: string) {
  return (palco: HTMLElement, _d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = duracao(kit, 3000)
    return filme(palco, total, (r) => {
      const veu = r.poe('sgc-veu')
      r.anima(
        veu,
        [{ opacity: 0 }, { opacity: 0.88, offset: 0.2 }, { opacity: 0.88, offset: 0.78 }, { opacity: 0 }],
        0,
        total,
        'linear',
      )
      const pulso = r.poe('sgc-pulso')
      r.anima(
        pulso,
        [
          { opacity: 0, transform: 'scale(1.08)' },
          { opacity: 0.9, transform: 'scale(1)', offset: 0.12 },
          { opacity: 0.45, transform: 'scale(1.03)', offset: 0.22 },
          { opacity: 0.85, transform: 'scale(1)', offset: 0.3 },
          { opacity: 0.4, transform: 'scale(1.03)', offset: 0.5 },
          { opacity: 0.8, transform: 'scale(1)', offset: 0.58 },
          { opacity: 0, transform: 'scale(1.06)' },
        ],
        0,
        total,
        'ease-in-out',
      )
      const n = kit.intensidade === 'epico' ? 13 : 9
      for (let i = 0; i < n; i++) {
        const fio = r.poe('sgc-fio')
        fio.style.left = ((i + 0.3 + Math.random() * 0.4) / n) * 100 + '%'
        fio.style.setProperty('--sgc-larg', (0.3 + Math.random() * 0.5).toFixed(2) + 'rem')
        fio.style.setProperty('--sgc-alt', Math.round(30 + Math.random() * 50) + 'vh')
        r.anima(
          fio,
          [
            { transform: 'translateY(-100%)', opacity: 1 },
            { transform: 'translateY(0)', opacity: 1, offset: 0.7 },
            { transform: 'translateY(4%)', opacity: 0 },
          ],
          Math.random() * total * 0.18,
          total * 0.78,
        )
      }
      const tit = r.poe('sgc-tit', palco, 'b')
      tit.textContent = titulo
      r.anima(
        tit,
        [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }],
        total * 0.22,
        total * 0.74,
        'linear',
      )
      r.depois(total * 0.22, () => {
        kit.revela(tit, 'escorre').catch(() => undefined)
      })
    })
  }
}

/* ---------- SESSAO ---------- */

export function cinemaSessao(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const total = duracao(kit, 2900)
  return filme(palco, total, (r) => {
    const veu = r.poe('sgc-veu')
    r.anima(
      veu,
      [{ opacity: 0 }, { opacity: 0.92, offset: 0.15 }, { opacity: 0.92, offset: 0.8 }, { opacity: 0 }],
      0,
      total,
      'linear',
    )
    const queda = total * 0.26
    const gota = r.poe('sgc-gota')
    r.anima(
      gota,
      [
        { transform: 'translateY(-55vh) scale(.6, 1.4)', opacity: 1 },
        { transform: 'translateY(0) scale(1.1, .8)', opacity: 1, offset: 0.92 },
        { transform: 'translateY(0) scale(2, .2)', opacity: 0 },
      ],
      total * 0.04,
      queda,
      'cubic-bezier(.6,0,1,1)',
    )
    const bate = total * 0.04 + queda
    const anel = r.poe('sgc-anel')
    r.anima(
      anel,
      [
        { transform: 'scale(.1)', opacity: 0.9 },
        { transform: 'scale(4)', opacity: 0 },
      ],
      bate,
      total * 0.35,
      'cubic-bezier(.2,.7,.2,1)',
    )
    const mancha = r.poe('sgc-mancha')
    r.anima(
      mancha,
      [
        { transform: 'scale(.2)', opacity: 0 },
        { transform: 'scale(1)', opacity: 0.32, offset: 0.12 },
        { transform: 'scale(1.04)', opacity: 0.32, offset: 0.8 },
        { transform: 'scale(1.06)', opacity: 0 },
      ],
      bate,
      total - bate,
      'cubic-bezier(.2,.7,.2,1)',
    )
    const corpo = r.poe('sgc-cap')
    if (d.numero) {
      const sub = r.poe('sgc-sub', corpo, 'span')
      sub.textContent = d.numero
    }
    const tit = r.poe('sgc-tit', corpo, 'b')
    tit.textContent = d.titulo ?? ''
    r.anima(
      corpo,
      [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }],
      bate,
      total - bate,
      'linear',
    )
    r.depois(bate, () => {
      kit.tremor(3, 360)
      kit.revela(tit, 'escorre').catch(() => undefined)
    })
  })
}
