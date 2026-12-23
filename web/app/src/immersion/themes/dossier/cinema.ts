import type { Cinema, Curva, DadosEvento, KitEfeitos, Rajada } from '@/immersion/types'

/* ---------- ROTEIRO ---------- */

type Roteiro = {
  fim: Promise<void>
  termina: (pulou: boolean) => void
  depois: (ms: number, fn: () => void) => void
  anima: (el: Element, quadros: Keyframe[], o: KeyframeAnimationOptions) => void
}

function roteiro(total: number): Roteiro {
  const relogios: ReturnType<typeof setTimeout>[] = []
  const anims: Animation[] = []
  let resolve: () => void = () => undefined
  const fim = new Promise<void>((r) => {
    resolve = r
  })
  let acabou = false
  const termina = (pulou: boolean) => {
    if (acabou) return
    acabou = true
    relogios.forEach(clearTimeout)
    if (pulou) anims.forEach((a) => a.cancel())
    resolve()
  }
  relogios.push(setTimeout(() => termina(false), total))
  return {
    fim,
    termina,
    depois: (ms, fn) => {
      relogios.push(
        setTimeout(() => {
          if (!acabou) fn()
        }, ms),
      )
    },
    anima: (el, quadros, o) => {
      anims.push(el.animate(quadros, o))
    },
  }
}

function poe(tag: string, classe: string, pai: HTMLElement, texto = ''): HTMLElement {
  const el = document.createElement(tag)
  el.className = classe
  if (texto) el.textContent = texto
  pai.appendChild(el)
  return el
}

const curva = (c: Curva) => `cubic-bezier(${c.join(',')})`

function datilografa(kit: KitEfeitos, el: HTMLElement, texto: string): void {
  if (!texto) return
  el.textContent = texto
  void kit.revela(el, 'maquina')
}

/* ---------- O CARIMBO (CRITICO E FALHA) ---------- */

export function cenaCarimbo(tipo: 'critico' | 'falha', titulo: string, rotulo: string, tinta: Rajada) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = kit.intensidade === 'epico' ? 2300 : 1800
    const r = roteiro(total)
    const cena = poe('div', 'dscena dscarimbo', palco)
    cena.dataset.tipo = tipo
    cena.setAttribute('aria-hidden', 'true')
    const folha = poe('div', 'dsfolha', cena)
    poe('span', 'dsrot', folha, d.quem ? rotulo + ' · ' + d.quem : rotulo)
    const valor = poe('b', 'dsvalor', folha)
    poe('i', 'dslinhas', folha)
    const marca = poe('span', 'dsmarca', folha, titulo)
    const bloco = poe('i', 'dsbloco', cena)
    const entra = curva(kit.mov.entra)
    r.anima(
      folha,
      [
        { transform: 'translateY(60vh) rotate(-7deg)', opacity: 0 },
        { transform: 'translateY(-.5rem) rotate(.8deg)', opacity: 1, offset: 0.75 },
        { transform: 'rotate(-1.2deg)', opacity: 1 },
      ],
      { duration: 300, easing: entra, fill: 'both' },
    )
    r.anima(
      bloco,
      [
        { transform: 'translateY(-75vh) scale(1.25)' },
        { transform: 'translateY(-1.5rem) scale(1.08)', offset: 0.8 },
        { transform: 'none' },
      ],
      { duration: 330, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'both' },
    )
    r.depois(330, () => {
      r.anima(
        marca,
        [
          { opacity: 0, transform: 'scale(1.3)' },
          { opacity: 0.95, transform: 'none' },
        ],
        { duration: 110, easing: 'ease-out', fill: 'both' },
      )
      if (d.minha !== false) kit.tremor(3, 260)
      kit.rajada({ ...tinta, n: d.minha === false ? 8 : tinta.n }, { x: innerWidth / 2, y: innerHeight / 2 })
      r.anima(bloco, [{ transform: 'none' }, { transform: 'translateY(-80vh) scale(1.2)' }], {
        duration: 380,
        delay: 90,
        easing: 'cubic-bezier(.4,0,.9,.5)',
        fill: 'forwards',
      })
    })
    r.depois(380, () => datilografa(kit, valor, d.valor === undefined ? '' : String(d.valor)))
    r.anima(folha, [{ transform: 'rotate(-1.2deg)' }, { transform: 'translateX(30vw) rotate(6deg)' }], {
      duration: 300,
      delay: total - 320,
      easing: curva(kit.mov.sai),
      fill: 'forwards',
      composite: 'replace',
    })
    r.anima(cena, [{ opacity: 1 }, { opacity: 0 }], {
      duration: 300,
      delay: total - 320,
      easing: 'ease-in',
      fill: 'forwards',
    })
    return { fim: r.fim, pula: () => r.termina(true) }
  }
}

/* ---------- A PASTA (INICIO DA SESSAO) ---------- */

export function cenaPasta(carimbo: string) {
  return (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema => {
    const total = 3400
    const r = roteiro(total)
    const cena = poe('div', 'dscena dspasta', palco)
    cena.setAttribute('aria-hidden', 'true')
    const pasta = poe('div', 'dspastafundo', cena)
    poe('span', 'dsaba', pasta, d.numero ?? '')
    const folha = poe('div', 'dsfolha', pasta)
    const sub = poe('span', 'dsrot', folha)
    const tit = poe('b', 'dstit', folha)
    poe('i', 'dslinhas', folha)
    const marca = poe('span', 'dsmarca', folha, carimbo)
    const capa = poe('div', 'dscapa', pasta)
    const entra = curva(kit.mov.entra)
    r.anima(
      pasta,
      [
        { transform: 'translateY(50vh) rotate(5deg)', opacity: 0 },
        { transform: 'translateY(-.4rem) rotate(-1.6deg)', opacity: 1, offset: 0.8 },
        { transform: 'rotate(-1deg)', opacity: 1 },
      ],
      { duration: 450, easing: entra, fill: 'both' },
    )
    r.anima(
      capa,
      [
        { transform: 'perspective(1400px) rotateX(0deg)', opacity: 1 },
        { transform: 'perspective(1400px) rotateX(-70deg)', opacity: 0.9, offset: 0.7 },
        { transform: 'perspective(1400px) rotateX(-88deg)', opacity: 0 },
      ],
      { duration: 420, delay: 450, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' },
    )
    r.anima(
      folha,
      [
        { transform: 'translateY(40%)' },
        { transform: 'translateY(-34%) rotate(.8deg)', offset: 0.8 },
        { transform: 'translateY(-30%) rotate(.4deg)' },
      ],
      { duration: 520, delay: 700, easing: entra, fill: 'both' },
    )
    r.depois(950, () => datilografa(kit, sub, d.numero ?? ''))
    r.depois(1200, () => datilografa(kit, tit, d.titulo ?? ''))
    r.anima(
      marca,
      [
        { opacity: 0, transform: 'scale(1.6)' },
        { opacity: 0.92, transform: 'scale(.97)', offset: 0.7 },
        { opacity: 0.9, transform: 'none' },
      ],
      { duration: 160, delay: 1900, easing: 'ease-out', fill: 'both' },
    )
    r.anima(
      cena,
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateY(1.5rem)' },
      ],
      { duration: 380, delay: total - 400, easing: curva(kit.mov.sai), fill: 'forwards' },
    )
    return { fim: r.fim, pula: () => r.termina(true) }
  }
}
