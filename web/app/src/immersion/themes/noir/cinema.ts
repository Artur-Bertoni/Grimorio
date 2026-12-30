import { t } from '@/shared/i18n/i18n'
import type { Cinema, DadosEvento, KitEfeitos } from '@/immersion/types'

/* ---------- DIRECAO ---------- */

function peca(tag: string, classe: string, pai: HTMLElement, texto?: string): HTMLElement {
  const e = document.createElement(tag)
  e.className = classe
  e.setAttribute('aria-hidden', 'true')
  if (texto) e.textContent = texto
  pai.appendChild(e)
  return e
}

function diretor(total: number) {
  const relogios: ReturnType<typeof setTimeout>[] = []
  const anims: Animation[] = []
  let solta: () => void = () => undefined
  const fim = new Promise<void>((r) => {
    solta = r
  })
  let acabou = false
  const encerra = () => {
    if (acabou) return
    acabou = true
    relogios.forEach(clearTimeout)
    anims.forEach((a) => a.cancel())
    solta()
  }
  relogios.push(setTimeout(encerra, total))
  return {
    cinema: { fim, pula: encerra } as Cinema,
    depois(ms: number, fn: () => void) {
      relogios.push(
        setTimeout(() => {
          if (!acabou) fn()
        }, ms),
      )
    },
    anima(e: Element, k: Keyframe[], o: KeyframeAnimationOptions): void {
      anims.push(e.animate(k, o))
    },
  }
}

const curva = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`

function furo(r: number): string {
  const pts = ['0 0', '100% 0', '100% 100%', '0 100%', '0 50%']
  for (let i = 0; i <= 32; i++) {
    const a = Math.PI + (i / 32) * Math.PI * 2
    pts.push(`calc(50% + ${(Math.cos(a) * r).toFixed(1)}px) calc(50% + ${(Math.sin(a) * r).toFixed(1)}px)`)
  }
  pts.push('0 50%')
  return `polygon(evenodd, ${pts.join(', ')})`
}

/* ---------- CONTAGEM DO FILME ---------- */

export function contagem(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const total = 3400
  const dir = diretor(total)
  palco.classList.add('nrcena')
  const fundo = peca('div', 'nrc-fundo', palco)
  const lider = peca('div', 'nrc-lider', palco)
  peca('i', 'nrc-cruz', lider)
  const ponteiro = peca('i', 'nrc-ponteiro', lider)
  const num = peca('b', 'nrc-num', lider, '3')
  const bloco = peca('div', 'nrc-bloco', palco)
  if (d.numero) peca('span', 'nrc-sub', bloco, d.numero)
  const tit = peca('b', 'nrc-tit', bloco, d.titulo || t('Um novo caso'))

  dir.anima(fundo, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'both' })
  dir.anima(ponteiro, [{ transform: 'rotate(0turn)' }, { transform: 'rotate(3turn)' }], {
    duration: 1500,
    easing: 'linear',
    fill: 'both',
  })
  dir.anima(bloco, [{ opacity: 0 }, { opacity: 0, offset: 0.48 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], {
    duration: total,
    fill: 'both',
  })
  kit.som('tique')
  dir.depois(500, () => {
    num.textContent = '2'
    kit.som('tique')
  })
  dir.depois(1000, () => {
    num.textContent = '1'
    kit.som('tique')
  })
  dir.depois(1500, () => dir.anima(lider, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }))
  dir.depois(1700, () => {
    void kit.revela(tit, 'maquina')
  })
  dir.depois(total - 420, () =>
    dir.anima(palco, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: curva(kit.mov.sai), fill: 'forwards' }),
  )
  return dir.cinema
}

/* ---------- FORA DE CENA ---------- */

export function obito(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  const total = 3600
  const dir = diretor(total)
  palco.classList.add('nrcena', 'nrc-queda')
  const iris = peca('div', 'nrc-iris', palco)
  const bloco = peca('div', 'nrc-bloco', palco)
  const tit = peca('b', 'nrc-tit', bloco, d.quem || t('Fora de cena'))
  if (d.texto) peca('span', 'nrc-epi', bloco, d.texto)

  const longe = Math.hypot(innerWidth, innerHeight) / 2 + 10
  const perto = Math.min(innerWidth, innerHeight) * 0.34
  dir.anima(iris, [{ clipPath: furo(longe) }, { clipPath: furo(perto) }], {
    duration: 1500,
    easing: curva(kit.mov.enfase),
    fill: 'both',
  })
  dir.anima(bloco, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1, offset: 0.3 }, { opacity: 1 }], {
    duration: total,
    fill: 'both',
  })
  dir.depois(1000, () => {
    void kit.revela(tit, 'maquina')
  })
  dir.depois(total - 520, () =>
    dir.anima(palco, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: curva(kit.mov.sai), fill: 'forwards' }),
  )
  return dir.cinema
}
