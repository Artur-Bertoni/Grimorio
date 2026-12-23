import type { Cinema, DadosEvento, KitEfeitos } from '@/immersion/types'
import { CERA, CHUVA_DE_OURO } from './bursts'

/* ---------- PECAS ---------- */

const SVG = 'http://www.w3.org/2000/svg'
const ESCRITA = 'cubic-bezier(.45,.05,.3,1)'

type Roteiro = { anims: Animation[]; timers: ReturnType<typeof setTimeout>[]; k: number; calmo: boolean }

function peca<K extends keyof HTMLElementTagNameMap>(tag: K, classe: string, pai: Element): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  e.className = classe
  pai.appendChild(e)
  return e
}

function anima(
  r: Roteiro,
  alvo: Element,
  quadros: Keyframe[],
  dur: number,
  atraso = 0,
  easing = 'cubic-bezier(.22,.8,.3,1)',
): void {
  const duration = r.calmo ? Math.min(dur, 200) : dur * r.k
  const delay = atraso * r.k
  r.anims.push(
    alvo.animate(r.calmo ? [{ opacity: 0 }, { opacity: 1 }] : quadros, { duration, delay, easing, fill: 'both' }),
  )
}

function depois(r: Roteiro, ms: number, fn: () => void): void {
  r.timers.push(setTimeout(fn, ms * r.k))
}

function escrita(pai: Element, texto: string, r: Roteiro, ini: number, dur: number): void {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', '0 0 1000 170')
  svg.setAttribute('class', 'pgm-escrita')
  const tam = Math.round(Math.max(40, Math.min(112, 1800 / Math.max(6, [...texto].length))))
  const linhas = ['pgm-traco', 'pgm-tinta'].map((classe) => {
    const t = document.createElementNS(SVG, 'text')
    t.setAttribute('x', '500')
    t.setAttribute('y', '118')
    t.setAttribute('text-anchor', 'middle')
    t.setAttribute('font-size', String(tam))
    t.setAttribute('class', classe)
    if ([...texto].length > 24) {
      t.setAttribute('textLength', '960')
      t.setAttribute('lengthAdjust', 'spacingAndGlyphs')
    }
    t.textContent = texto
    svg.appendChild(t)
    return t
  })
  pai.appendChild(svg)
  const [traco, tinta] = linhas
  if (!traco || !tinta) return
  anima(
    r,
    traco,
    [
      { strokeDashoffset: 1600, opacity: 1 },
      { strokeDashoffset: 0, opacity: 1 },
    ],
    dur,
    ini,
    ESCRITA,
  )
  anima(
    r,
    tinta,
    [
      { opacity: 0, filter: 'blur(.6px)' },
      { opacity: 1, filter: 'blur(0)' },
    ],
    dur * 0.55,
    ini + dur * 0.6,
    'ease-out',
  )
}

function pena(pai: HTMLElement, r: Roteiro, ini: number, dur: number): void {
  if (r.calmo) return
  const p = peca('i', 'pgm-pena', pai)
  const largura = pai.getBoundingClientRect().width || 600
  const de = largura * 0.12
  const ate = largura * 0.86
  const quadros: Keyframe[] = []
  for (let i = 0; i <= 10; i++) {
    const f = i / 10
    quadros.push({
      opacity: i === 0 || i === 10 ? 0 : 1,
      transform: `translate(${de + (ate - de) * f}px, ${i % 2 ? -6 : 4}px) rotate(${i % 2 ? -4 : 3}deg)`,
    })
  }
  anima(r, p, quadros, dur, ini, 'linear')
}

function cena(
  palco: HTMLElement,
  kit: KitEfeitos,
  total: number,
  monta: (raiz: HTMLElement, r: Roteiro) => void,
): Cinema {
  let resolve: () => void = () => undefined
  const fim = new Promise<void>((ok) => {
    resolve = ok
  })
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
  const r: Roteiro = { anims: [], timers: [], k: Math.max(0.7, Math.min(1.4, kit.mov.cinema / 2.6)), calmo }
  palco.classList.add('pgm-palco')
  const veu = peca('div', 'pgm-veu', palco)
  anima(
    r,
    veu,
    [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }],
    total,
    0,
    'linear',
  )
  const raiz = peca('div', 'pgm-rolo', palco)
  monta(raiz, r)
  anima(
    r,
    raiz,
    [{ opacity: 1 }, { opacity: 1, offset: 0.86 }, { opacity: 0, transform: 'translateY(-.75rem)' }],
    total,
    0,
    'ease-in',
  )
  let acabou = false
  const encerra = () => {
    if (acabou) return
    acabou = true
    r.timers.forEach(clearTimeout)
    resolve()
  }
  r.timers.push(setTimeout(encerra, total * r.k + 60))
  return { fim, pula: encerra }
}

function folha(raiz: HTMLElement): HTMLElement {
  peca('i', 'pgm-vara', raiz)
  const corpo = peca('div', 'pgm-folha', raiz)
  peca('i', 'pgm-vara', raiz)
  return corpo
}

function desenrola(raiz: HTMLElement, corpo: HTMLElement, r: Roteiro): void {
  const meio = corpo.getBoundingClientRect().height / 2
  const [cima, baixo] = raiz.querySelectorAll('.pgm-vara')
  anima(r, corpo, [{ clipPath: 'inset(50% 0 50% 0)' }, { clipPath: 'inset(0 0 0 0)' }], 700, 120)
  if (cima) anima(r, cima, [{ transform: 'translateY(' + meio + 'px)' }, { transform: 'none' }], 700, 120)
  if (baixo) anima(r, baixo, [{ transform: 'translateY(' + -meio + 'px)' }, { transform: 'none' }], 700, 120)
}

function carimbo(corpo: HTMLElement, r: Roteiro, kit: KitEfeitos, d: DadosEvento, ini: number): void {
  const s = peca('i', 'pgm-selo', corpo)
  anima(
    r,
    s,
    [
      { opacity: 0, transform: 'scale(2.4) rotate(-28deg)' },
      { opacity: 1, transform: 'scale(.9) rotate(-10deg)', offset: 0.7 },
      { opacity: 1, transform: 'scale(1) rotate(-12deg)' },
    ],
    380,
    ini,
    'cubic-bezier(.5,0,.75,0)',
  )
  depois(r, ini + 300, () => {
    kit.som('salvou')
    const b = s.getBoundingClientRect()
    kit.rajada(d.minha === false ? { ...CERA, n: 9 } : CERA, { x: b.left + b.width / 2, y: b.top + b.height / 2 })
    if (d.minha !== false) kit.tremor(2, 220)
  })
}

/* ---------- CENAS ---------- */

export function cenaDoCapitulo(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  return cena(palco, kit, 3400, (raiz, r) => {
    raiz.classList.add('pgm-capitulo')
    const corpo = folha(raiz)
    const num = peca('span', 'pgm-num', corpo)
    num.textContent = d.numero ?? ''
    anima(
      r,
      num,
      [
        { opacity: 0, transform: 'translateY(.4rem)' },
        { opacity: 1, transform: 'none' },
      ],
      420,
      700,
    )
    const linha = peca('div', 'pgm-linha', corpo)
    escrita(linha, d.titulo || d.texto || '', r, 900, 1300)
    pena(linha, r, 900, 1300)
    const orn = peca('i', 'pgm-floreio', corpo)
    anima(r, orn, [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0 0 0)' }], 520, 2000)
    carimbo(corpo, r, kit, d, 2350)
    desenrola(raiz, corpo, r)
  })
}

export function cenaDoNivel(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos, rotulo: string): Cinema {
  return cena(palco, kit, 3300, (raiz, r) => {
    raiz.classList.add('pgm-nivel')
    const corpo = folha(raiz)
    const sub = peca('span', 'pgm-num', corpo)
    sub.textContent = rotulo
    anima(
      r,
      sub,
      [
        { opacity: 0, transform: 'translateY(.4rem)' },
        { opacity: 1, transform: 'none' },
      ],
      420,
      650,
    )
    const linha = peca('div', 'pgm-linha', corpo)
    escrita(linha, d.quem || rotulo, r, 820, 1200)
    pena(linha, r, 820, 1200)
    if (d.texto) {
      const txt = peca('p', 'pgm-texto', corpo)
      txt.textContent = d.texto
      anima(
        r,
        txt,
        [
          { opacity: 0, filter: 'blur(1px)' },
          { opacity: 1, filter: 'blur(0)' },
        ],
        700,
        1800,
        'ease-out',
      )
    }
    depois(r, 1500, () => kit.rajada(d.minha === false ? { ...CHUVA_DE_OURO, n: 26 } : CHUVA_DE_OURO, 'topo'))
    carimbo(corpo, r, kit, d, 2250)
    desenrola(raiz, corpo, r)
  })
}
