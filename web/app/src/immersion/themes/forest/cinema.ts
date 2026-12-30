import { t } from '@/shared/i18n/i18n'
import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'
import { clareira } from './transitions'

/* ---------- PALCO ---------- */

type Roteiro = {
  pecas: HTMLElement[]
  anims: Animation[]
  timers: ReturnType<typeof setTimeout>[]
}

function peca(pai: HTMLElement, classe: string, tag = 'div', texto = ''): HTMLElement {
  const el = document.createElement(tag)
  el.className = classe
  el.setAttribute('aria-hidden', 'true')
  if (texto) el.textContent = texto
  pai.appendChild(el)
  return el
}

function duracao(kit: KitEfeitos, base: number): number {
  return Math.round(Math.max(1500, Math.min(4000, base * (kit.mov.cinema / 2.6))))
}

function roda(palco: HTMLElement, ms: number, monta: (r: Roteiro) => void): Cinema {
  const r: Roteiro = { pecas: [], anims: [], timers: [] }
  let fecha: () => void = () => undefined
  const fim = new Promise<void>((resolve) => {
    fecha = resolve
  })
  let acabou = false
  const encerra = () => {
    if (acabou) return
    acabou = true
    r.timers.forEach(clearTimeout)
    r.anims.forEach((a) => a.cancel())
    r.pecas.forEach((p) => p.remove())
    fecha()
  }
  palco.classList.add('flcena')
  monta(r)
  r.timers.push(setTimeout(encerra, ms))
  return { fim, pula: encerra }
}

/* ---------- CRITICO: A COPA SE ABRE ---------- */

const FOLHAS_DE_LUZ: Rajada = {
  n: 34,
  forma: 'folha',
  cores: ['gold2', 'ok', 'blood2'],
  velocidade: [90, 300],
  vida: [1.4, 2.4],
  tamanho: [2.5, 4.5],
  gravidade: 70,
  arrasto: 1.3,
  direcao: -Math.PI / 2,
  espalha: Math.PI * 1.6,
}

export function copaSeAbre(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos, titulo: string): Cinema {
  const ms = duracao(kit, 2600)
  return roda(palco, ms, (r) => {
    const copa = peca(palco, 'flcopa')
    const feixe = peca(palco, 'flfeixe')
    const corpo = peca(palco, 'fltexto')
    const sub = peca(corpo, 'flsub', 'span', d.valor === undefined ? '' : t('Crítico · {{valor}}', { valor: d.valor }))
    const tit = peca(corpo, 'fltit', 'b', titulo)
    r.pecas.push(copa, feixe, corpo)
    r.anims.push(
      copa.animate(
        [
          { opacity: 0, clipPath: clareira(0.02) },
          { opacity: 1, clipPath: clareira(0.02), offset: 0.12 },
          { opacity: 1, clipPath: clareira(0.3), offset: 0.4 },
          { opacity: 0.9, clipPath: clareira(0.36), offset: 0.8 },
          { opacity: 0, clipPath: clareira(0.9) },
        ],
        { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' },
      ),
      feixe.animate(
        [
          { opacity: 0, transform: 'rotate(14deg) scaleY(.2)' },
          { opacity: 0, transform: 'rotate(14deg) scaleY(.2)', offset: 0.2 },
          { opacity: 0.9, transform: 'rotate(14deg) scaleY(1)', offset: 0.42 },
          { opacity: 0.7, transform: 'rotate(13deg) scaleY(1)', offset: 0.8 },
          { opacity: 0, transform: 'rotate(13deg) scaleY(1.05)' },
        ],
        { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' },
      ),
      corpo.animate(
        [
          { opacity: 0 },
          { opacity: 0, offset: 0.3 },
          { opacity: 1, offset: 0.4 },
          { opacity: 1, offset: 0.84 },
          { opacity: 0 },
        ],
        { duration: ms, fill: 'both' },
      ),
      sub.animate(
        [
          { opacity: 0, transform: 'translateY(.4em)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 500, delay: ms * 0.45, easing: 'ease-out', fill: 'backwards' },
      ),
    )
    r.timers.push(
      setTimeout(() => {
        kit.flash('gold2', 0.3)
        kit.rajada(FOLHAS_DE_LUZ, 'centro')
        void kit.revela(tit, 'entalhe')
      }, ms * 0.36),
    )
  })
}

/* ---------- QUEDA: VOLTA A TERRA ---------- */

const FOLHAS_SECAS: Rajada = {
  n: 14,
  forma: 'folha',
  cores: ['fg3', 'line2', 'warn'],
  velocidade: [10, 40],
  vida: [2.6, 3.6],
  tamanho: [2.5, 4],
  gravidade: 38,
  arrasto: 0.6,
  direcao: Math.PI / 2,
  espalha: 0.8,
}

export function voltaATerra(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos, rotulo: string): Cinema {
  const ms = duracao(kit, 3400)
  return roda(palco, ms, (r) => {
    const sombra = peca(palco, 'flsombra')
    const corpo = peca(palco, 'fltexto solene')
    const sub = peca(corpo, 'flsub', 'span', d.texto?.trim() ? d.texto : rotulo)
    const tit = peca(corpo, 'fltit', 'b', d.quem?.trim() ? d.quem : rotulo)
    const ramo = peca(corpo, 'flramo', 'i')
    r.pecas.push(sombra, corpo)
    r.anims.push(
      sombra.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], {
        duration: ms,
        easing: 'ease-in-out',
        fill: 'both',
      }),
      corpo.animate([{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], {
        duration: ms,
        easing: 'ease-in-out',
        fill: 'both',
      }),
      ramo.animate(
        [
          { transform: 'scaleX(0)', opacity: 0 },
          { transform: 'scaleX(1)', opacity: 1 },
        ],
        { duration: 1200, delay: ms * 0.2, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' },
      ),
      sub.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 900,
        delay: ms * 0.35,
        easing: 'ease-out',
        fill: 'backwards',
      }),
    )
    r.timers.push(
      setTimeout(() => {
        kit.rajada(FOLHAS_SECAS, 'topo')
        void kit.revela(tit, 'entalhe')
      }, ms * 0.12),
    )
  })
}
