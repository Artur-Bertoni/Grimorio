import { intensidadeAgora } from '@/motion/level'
import type { RevelaTexto } from './types'

const SIMBOLOS = '!<>-_\\/[]{}=+*^?#01ABCDEFXZ'
const KATAKANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン◇◆▲▼'

const espera = (ms: number) =>
  new Promise<void>((r) => {
    setTimeout(r, ms)
  })

function quebra(el: HTMLElement, texto: string): HTMLElement[] {
  el.setAttribute('aria-label', texto)
  el.textContent = ''
  let palavra: HTMLElement | null = null
  return [...texto].map((ch) => {
    const s = document.createElement('rv-letra')
    s.className = 'rvch'
    s.setAttribute('aria-hidden', 'true')
    s.textContent = ch
    if (ch === ' ') {
      palavra = null
      el.appendChild(s)
      return s
    }
    if (!palavra) {
      palavra = document.createElement('rv-palavra')
      el.appendChild(palavra)
    }
    palavra.appendChild(s)
    return s
  })
}

function prendeTamanho(el: HTMLElement): () => void {
  const { minWidth, minHeight } = el.style
  const r = getComputedStyle(el)
  el.style.minWidth = r.width
  el.style.minHeight = r.height
  return () => {
    el.style.minWidth = minWidth
    el.style.minHeight = minHeight
  }
}

function devolve(el: HTMLElement, texto: string): void {
  el.textContent = texto
  el.removeAttribute('aria-label')
  el.classList.remove('rv-andando')
}

async function porLetra(
  el: HTMLElement,
  texto: string,
  total: number,
  quadro: (s: HTMLElement, i: number) => Keyframe[],
  dur: number,
): Promise<void> {
  const ss = quebra(el, texto)
  const passo = ss.length > 1 ? Math.min(60, total / ss.length) : 0
  const anims = ss.map((s, i) =>
    s.animate(quadro(s, i), { duration: dur, delay: i * passo, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }),
  )
  await Promise.all(anims.map((a) => a.finished.catch(() => undefined)))
}

async function sorteando(el: HTMLElement, texto: string, total: number, alfabeto: string): Promise<void> {
  const ss = quebra(el, texto)
  const chars = [...texto]
  const largos = ss.map((s) => s.offsetWidth)
  ss.forEach((s, i) => {
    if (chars[i] === ' ') return
    s.style.width = (largos[i] ?? 0) + 'px'
    s.classList.add('rvfixa')
  })
  const fim = ss.map((_, i) => (i / Math.max(1, ss.length)) * total * 0.7 + total * 0.3 * Math.random())
  const t0 = performance.now()
  await new Promise<void>((resolve) => {
    const laco = () => {
      const t = performance.now() - t0
      let falta = false
      ss.forEach((s, i) => {
        const ch = chars[i] ?? ''
        if (t >= (fim[i] ?? 0) || ch === ' ') {
          if (s.textContent !== ch) s.textContent = ch
          s.classList.remove('rvsorte')
        } else {
          falta = true
          s.textContent = alfabeto[Math.floor(Math.random() * alfabeto.length)] ?? ''
          s.classList.add('rvsorte')
        }
      })
      if (falta && el.isConnected) setTimeout(laco, 45)
      else resolve()
    }
    laco()
  })
}

async function datilografa(el: HTMLElement, texto: string, total: number): Promise<void> {
  const solta = prendeTamanho(el)
  const ss = quebra(el, texto)
  ss.forEach((s) => {
    s.style.display = 'none'
  })
  const passo = Math.max(18, Math.min(70, total / Math.max(1, ss.length)))
  for (const s of ss) {
    if (!el.isConnected) break
    s.style.display = ''
    s.classList.add('rvbate')
    await espera(passo * (s.textContent === ' ' ? 0.4 : 0.7 + Math.random() * 0.6))
  }
  solta()
}

export async function revelaTexto(el: HTMLElement, modo: RevelaTexto, ms = 900): Promise<void> {
  const texto = el.textContent ?? ''
  const i = intensidadeAgora()
  if (!texto.trim() || i === 'desligado') return
  if (i === 'minimo') {
    await el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }).finished.catch(() => undefined)
    return
  }
  const total = i === 'epico' ? ms * 1.3 : ms
  el.classList.add('rv-andando', 'rv-' + modo)
  try {
    switch (modo) {
      case 'maquina':
        await datilografa(el, texto, total)
        break
      case 'decodifica':
        await sorteando(el, texto, total, SIMBOLOS)
        break
      case 'embaralha':
        await sorteando(el, texto, total, KATAKANA + SIMBOLOS)
        break
      case 'nevoa':
        await el.animate(
          [
            { opacity: 0, filter: 'blur(12px)', letterSpacing: '.18em' },
            { opacity: 1, filter: 'blur(0)', letterSpacing: 'normal' },
          ],
          { duration: total, easing: 'cubic-bezier(.2,.7,.2,1)' },
        ).finished
        break
      case 'tinta':
        await el.animate(
          [
            { clipPath: 'inset(0 100% 0 0)', filter: 'blur(1.5px)' },
            { clipPath: 'inset(0 0 0 0)', filter: 'blur(0)' },
          ],
          { duration: total, easing: 'cubic-bezier(.45,.05,.3,1)' },
        ).finished
        break
      case 'entalhe':
        await porLetra(
          el,
          texto,
          total * 0.7,
          () => [
            { opacity: 0, transform: 'scale(1.25)', textShadow: '0 0 .6em currentColor' },
            { opacity: 1, transform: 'none', textShadow: '0 0 0 transparent' },
          ],
          420,
        )
        break
      case 'escorre':
        await porLetra(
          el,
          texto,
          total * 0.8,
          (_, k) => [
            { opacity: 0, transform: `translateY(-.5em) scaleY(${1.4 + (k % 3) * 0.2})`, filter: 'blur(1px)' },
            { opacity: 1, transform: 'none', filter: 'blur(0)' },
          ],
          520,
        )
        break
      default:
        await el.animate(
          [
            { opacity: 0, filter: 'blur(6px)', transform: 'translateY(.3em) skewX(-6deg)' },
            { opacity: 1, filter: 'blur(0)', transform: 'none' },
          ],
          { duration: total, easing: 'cubic-bezier(.2,.7,.2,1)' },
        ).finished
    }
  } catch {
    return
  } finally {
    el.classList.remove('rv-' + modo)
    devolve(el, texto)
  }
}
