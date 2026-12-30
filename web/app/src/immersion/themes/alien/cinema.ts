import { t } from '@/shared/i18n/i18n'
import type { Cinema, DadosEvento, KitEfeitos } from '@/immersion/types'

type Roteiro = { classe: string; titulo: string; sub?: string; aneis?: number; fator?: number }

function poe(pai: HTMLElement, tag: string, classe: string, texto?: string): HTMLElement {
  const e = document.createElement(tag)
  e.className = classe
  if (texto !== undefined) e.textContent = texto
  pai.appendChild(e)
  return e
}

function cena(palco: HTMLElement, kit: KitEfeitos, r: Roteiro): Cinema {
  const total = Math.round(Math.min(4000, Math.max(1500, kit.mov.cinema * 1000 * (r.fator ?? 1))))
  const raiz = poe(palco, 'div', 'alcena ' + r.classe)
  raiz.setAttribute('aria-hidden', 'true')
  const anims: Animation[] = []
  const relogios: ReturnType<typeof setTimeout>[] = []
  const nucleo = poe(raiz, 'i', 'alnucleo')
  anims.push(
    nucleo.animate(
      [
        { transform: 'scale(.2)', opacity: 0 },
        { offset: 0.35, transform: 'scale(1)', opacity: 1 },
        { offset: 0.6, transform: 'scale(.92)', opacity: 0.85 },
        { transform: 'scale(1.06)', opacity: 0.9 },
      ],
      { duration: Math.round(total * 0.8), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' },
    ),
  )
  const aneis = r.aneis ?? 3
  for (let i = 0; i < aneis; i++) {
    const anel = poe(raiz, 'i', 'alanel')
    anims.push(
      anel.animate(
        [
          { transform: 'scale(.15)', opacity: 0 },
          { offset: 0.2, opacity: 0.8 },
          { transform: 'scale(2.6)', opacity: 0 },
        ],
        { duration: Math.round(total * 0.55), delay: Math.round(i * total * 0.16), easing: 'ease-out', fill: 'both' },
      ),
    )
  }
  const corpo = poe(raiz, 'div', 'alcorpo')
  if (r.sub) poe(corpo, 'span', 'alsub', r.sub)
  const tit = poe(corpo, 'b', 'altit', r.titulo)
  tit.style.visibility = 'hidden'
  relogios.push(
    setTimeout(
      () => {
        tit.style.visibility = ''
        kit.revela(tit, 'emerge').catch(() => undefined)
      },
      Math.round(total * 0.22),
    ),
  )

  let feito = false
  let resolve: () => void = () => undefined
  const fim = new Promise<void>((ok) => {
    resolve = ok
  })
  const encerra = () => {
    if (feito) return
    feito = true
    relogios.forEach(clearTimeout)
    anims.forEach((a) => a.cancel())
    raiz.remove()
    resolve()
  }
  relogios.push(
    setTimeout(() => {
      const a = raiz.animate(
        [
          { opacity: 1, filter: 'blur(0)' },
          { opacity: 0, filter: 'blur(6px)' },
        ],
        { duration: 420, easing: 'ease-in', fill: 'forwards' },
      )
      anims.push(a)
      a.finished.then(encerra, encerra)
    }, total - 420),
  )
  return { fim, pula: encerra }
}

/* ---------- CENAS ---------- */

export function cenaCombate(palco: HTMLElement, _d: DadosEvento, kit: KitEfeitos): Cinema {
  return cena(palco, kit, { classe: 'al-combate', titulo: t('A colmeia desperta'), aneis: 4, fator: 0.95 })
}

export function cenaNivel(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  return cena(palco, kit, { classe: 'al-nivel', titulo: t('Mutação'), sub: d.quem ?? '', fator: 1.15 })
}

export function cenaSessao(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  return cena(palco, kit, {
    classe: 'al-sessao',
    titulo: d.titulo || t('O ciclo recomeça'),
    sub: d.numero ?? '',
    aneis: 2,
    fator: 1.1,
  })
}
