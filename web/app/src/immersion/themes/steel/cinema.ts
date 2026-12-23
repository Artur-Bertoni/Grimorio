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

const FAISCAS_TRAVA: Rajada = {
  n: 24,
  forma: 'faisca',
  cores: ['blood2', 'gold2'],
  velocidade: [160, 420],
  vida: [0.3, 0.7],
  tamanho: [1.5, 2.5],
  gravidade: 300,
  arrasto: 2.4,
  brilho: true,
}

/* ---------- MIRA TRAVADA (CRITICO) ---------- */

const CANTOS: readonly [string, number, number][] = [
  ['no', -1, -1],
  ['ne', 1, -1],
  ['so', -1, 1],
  ['se', 1, 1],
]

export function miraTravada(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos, rotulo: string): Cinema {
  const r = roteiro(1900)
  const raiz = peca(palco, 'div', 'acocena acomira')
  const anel = peca(raiz, 'i', 'acoanel')
  const anel2 = peca(raiz, 'i', 'acoanel acoanel2')
  const corpo = peca(raiz, 'div', 'acocorpo')
  if (d.valor !== undefined) peca(corpo, 'span', 'acosub', String(d.valor))
  const tit = peca(corpo, 'b', 'acotit', rotulo)
  const trava = 'cubic-bezier(.5,0,.2,1)'
  for (const [nome, sx, sy] of CANTOS) {
    const c = peca(raiz, 'i', 'acocanto ' + nome)
    r.anima(
      c,
      [
        { opacity: 0, transform: `translate(${sx * 38}vw, ${sy * 38}vh)` },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(${-sx * 5}px, ${-sy * 5}px)`, offset: 0.82 },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 520, easing: trava, fill: 'both' },
    )
  }
  r.anima(
    anel,
    [
      { opacity: 0, transform: 'scale(2.2) rotate(-90deg)' },
      { opacity: 1, transform: 'scale(.94) rotate(6deg)', offset: 0.78 },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 600, easing: trava, fill: 'both' },
  )
  r.anima(anel2, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(140deg)' }], {
    duration: 1900,
    easing: 'linear',
    fill: 'both',
  })
  r.anima(
    corpo,
    [
      { opacity: 0, clipPath: 'inset(50% 0 50% 0)' },
      { opacity: 1, clipPath: 'inset(0% 0 0% 0)' },
    ],
    { duration: 220, delay: 480, easing: trava, fill: 'both' },
  )
  r.depois(500, () => {
    kit.flash('blood2', 0.3)
    kit.rajada(d.minha === false ? { ...FAISCAS_TRAVA, n: 10 } : FAISCAS_TRAVA, 'centro')
    kit.som('solta')
    void kit.revela(tit, 'decodifica')
  })
  r.anima(raiz, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 380,
    delay: 1500,
    easing: 'cubic-bezier(.55,0,.85,.35)',
    fill: 'forwards',
  })
  return r.cinema
}

/* ---------- PORTAS BLINDADAS (COMBATE) ---------- */

export function portasBlindadas(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos, rotulo: string): Cinema {
  const r = roteiro(2400)
  const raiz = peca(palco, 'div', 'acocena acoalerta')
  const giro = peca(raiz, 'i', 'acogiro')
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
    giro,
    [
      { opacity: 0, transform: 'rotate(0deg)' },
      { opacity: 1, offset: 0.1 },
      { opacity: 1, offset: 0.85 },
      { opacity: 0, transform: 'rotate(360deg)' },
    ],
    { duration: 2000, delay: 200, easing: 'linear', fill: 'both' },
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
    void kit.revela(tit, 'decodifica')
  })
  r.depois(1700, () => kit.som('porta'))
  return r.cinema
}
