import type { Cinema, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'

/* ---------- ROTEIRO ---------- */

type Roteiro = {
  anima: (e: Element, k: Keyframe[], o: KeyframeAnimationOptions) => void
  depois: (ms: number, fn: () => void) => void
  cinema: Cinema
}

function roteiro(total: number): Roteiro {
  const anims: Animation[] = []
  const relogios: ReturnType<typeof setTimeout>[] = []
  let acabou = false
  let avisa: () => void = () => undefined
  const fim = new Promise<void>((r) => {
    avisa = r
  })
  const encerra = () => {
    if (acabou) return
    acabou = true
    relogios.forEach(clearTimeout)
    avisa()
  }
  relogios.push(setTimeout(encerra, total))
  return {
    anima: (e, k, o) => {
      anims.push(e.animate(k, o))
    },
    depois: (ms, fn) => {
      relogios.push(
        setTimeout(() => {
          if (!acabou) fn()
        }, ms),
      )
    },
    cinema: {
      fim,
      pula: () => {
        anims.forEach((a) => a.cancel())
        encerra()
      },
    },
  }
}

function peca(pai: HTMLElement, tag: string, classe: string, texto?: string): HTMLElement {
  const e = document.createElement(tag)
  e.className = classe
  e.setAttribute('aria-hidden', 'true')
  if (texto) e.textContent = texto
  pai.appendChild(e)
  return e
}

const FAISCAS_GOLPE: Rajada = {
  n: 34,
  forma: 'faisca',
  cores: ['gold2', 'blood2', 'warn'],
  velocidade: [240, 640],
  vida: [0.35, 0.9],
  tamanho: [1.5, 3],
  gravidade: 760,
  arrasto: 1.8,
  brilho: true,
}

/* ---------- MARTELO NA BIGORNA (CRITICO) ---------- */

export function marteloNaBigorna(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos, rotulo: string): Cinema {
  const r = roteiro(2000)
  const raiz = peca(palco, 'div', 'acocena acogolpeia')
  const brasa = peca(raiz, 'i', 'acobrasa')
  const corpo = peca(raiz, 'div', 'acocorpo acobarra')
  if (d.valor !== undefined) peca(corpo, 'span', 'acosub', String(d.valor))
  peca(corpo, 'b', 'acotit', rotulo)
  const marreta = peca(raiz, 'div', 'acomarreta')
  peca(marreta, 'i', 'acocabo')
  peca(marreta, 'i', 'acocabeca')
  const cai = 'cubic-bezier(.6,0,.9,.4)'
  r.anima(
    marreta,
    [
      { opacity: 0, transform: 'rotate(74deg)', easing: 'cubic-bezier(.2,.6,.3,1)' },
      { opacity: 1, transform: 'rotate(84deg)', offset: 0.12, easing: cai },
      { transform: 'rotate(0deg)', offset: 0.25, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: 'rotate(26deg)', offset: 0.4, easing: cai },
      { transform: 'rotate(0deg)', offset: 0.5, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { opacity: 1, transform: 'rotate(12deg)', offset: 0.6 },
      { opacity: 0, transform: 'rotate(40deg)', offset: 0.78 },
      { opacity: 0, transform: 'rotate(40deg)' },
    ],
    { duration: 1900, fill: 'both' },
  )
  r.anima(
    corpo,
    [
      { opacity: 0, transform: 'scale(1.1, .8)' },
      { opacity: 1, transform: 'scale(1.06, .9)', offset: 0.3 },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 260, delay: 440, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'both' },
  )
  r.anima(
    brasa,
    [
      { opacity: 0, transform: 'scale(.4)' },
      { opacity: 1, transform: 'scale(1)', offset: 0.12 },
      { opacity: 0.45, offset: 0.34 },
      { opacity: 0.9, offset: 0.37 },
      { opacity: 0, transform: 'scale(1.15)' },
    ],
    { duration: 1500, delay: 440, easing: 'ease-out', fill: 'both' },
  )
  const golpe = (forte: boolean) => () => {
    kit.flash('blood2', forte ? 0.3 : 0.14)
    kit.rajada(forte && d.minha !== false ? FAISCAS_GOLPE : { ...FAISCAS_GOLPE, n: 14 }, 'centro')
    kit.som('solta')
    if (forte && d.minha !== false) kit.tremor(5, 240)
  }
  r.depois(470, golpe(true))
  r.depois(945, golpe(false))
  r.anima(raiz, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 380,
    delay: 1600,
    easing: 'cubic-bezier(.55,0,.85,.35)',
    fill: 'forwards',
  })
  return r.cinema
}

/* ---------- PORTAS DA FORNALHA (COMBATE) ---------- */

export function portasDaFornalha(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos, rotulo: string): Cinema {
  const r = roteiro(2400)
  const raiz = peca(palco, 'div', 'acocena acoalerta')
  const fogo = peca(raiz, 'i', 'acofogo')
  const esq = peca(raiz, 'i', 'acoporta e')
  const dir = peca(raiz, 'i', 'acoporta d')
  const corpo = peca(raiz, 'div', 'acocorpo')
  const tit = peca(corpo, 'b', 'acotit', rotulo)
  const fecha: KeyframeAnimationOptions = { duration: 380, easing: 'cubic-bezier(.55,0,.2,1)', fill: 'both' }
  const abre: KeyframeAnimationOptions = {
    duration: 420,
    delay: 1700,
    easing: 'cubic-bezier(.6,0,.2,1)',
    fill: 'forwards',
  }
  r.anima(
    esq,
    [{ transform: 'translateX(-101%)' }, { transform: 'translateX(1.5%)', offset: 0.82 }, { transform: 'none' }],
    fecha,
  )
  r.anima(
    dir,
    [{ transform: 'translateX(101%)' }, { transform: 'translateX(-1.5%)', offset: 0.82 }, { transform: 'none' }],
    fecha,
  )
  r.anima(
    fogo,
    [
      { opacity: 0 },
      { opacity: 0.35, offset: 0.2 },
      { opacity: 0.6, offset: 0.45 },
      { opacity: 0.4, offset: 0.6 },
      { opacity: 1, offset: 0.82 },
      { opacity: 0 },
    ],
    { duration: 2200, delay: 200, easing: 'linear', fill: 'both' },
  )
  r.anima(
    corpo,
    [
      { opacity: 0, clipPath: 'inset(50% 0 50% 0)' },
      { opacity: 1, clipPath: 'inset(0% 0 0% 0)' },
    ],
    { duration: 220, delay: 420, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' },
  )
  r.anima(corpo, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 1550, fill: 'forwards' })
  r.anima(esq, [{ transform: 'none' }, { transform: 'translateX(-101%)' }], abre)
  r.anima(dir, [{ transform: 'none' }, { transform: 'translateX(101%)' }], abre)
  r.anima(raiz, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 2120, fill: 'forwards' })
  r.depois(380, () => {
    if (d.minha !== false) kit.tremor(5, 320)
    void kit.revela(tit, 'entalhe')
  })
  r.depois(1700, () => {
    kit.som('porta')
    kit.rajada({ ...FAISCAS_GOLPE, n: 26, gravidade: 120, velocidade: [120, 420] }, 'centro')
  })
  return r.cinema
}
