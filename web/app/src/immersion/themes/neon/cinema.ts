import { t as traduz } from '@/shared/i18n/i18n'
import type { Cinema, DadosEvento, KitEfeitos } from '@/immersion/types'

type Roteiro = { classe: string; linhas: string[]; titulo: string; sub?: string; barra?: boolean; fator?: number }

function poe(pai: HTMLElement, tag: string, classe: string, texto?: string): HTMLElement {
  const e = document.createElement(tag)
  e.className = classe
  if (texto !== undefined) e.textContent = texto
  pai.appendChild(e)
  return e
}

function cena(palco: HTMLElement, kit: KitEfeitos, r: Roteiro): Cinema {
  const total = Math.round(Math.min(4000, Math.max(1500, kit.mov.cinema * 1000 * (r.fator ?? 1))))
  const raiz = poe(palco, 'div', 'nxcena ' + r.classe)
  raiz.setAttribute('aria-hidden', 'true')
  raiz.style.setProperty('--nxms', total + 'ms')
  poe(raiz, 'i', 'nxvarre')
  const term = poe(raiz, 'div', 'nxterm')
  const anims: Animation[] = []
  const relogios: ReturnType<typeof setTimeout>[] = []
  r.linhas.forEach((t, i) => {
    const l = poe(term, 'p', 'nxlinha', t)
    anims.push(
      l.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
        duration: 220,
        delay: 80 + i * 170,
        easing: `steps(${Math.max(4, t.length)}, end)`,
        fill: 'backwards',
      }),
    )
  })
  const corpo = poe(raiz, 'div', 'nxcorpo')
  if (r.sub) poe(corpo, 'span', 'nxsub', r.sub)
  const tit = poe(corpo, 'b', 'nxtit', r.titulo)
  tit.style.visibility = 'hidden'
  if (r.barra) {
    const barra = poe(corpo, 'i', 'nxbarra')
    const valor = poe(barra, 'i', 'nxvalor')
    anims.push(
      valor.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: Math.round(total * 0.45),
        delay: Math.round(total * 0.25),
        easing: 'steps(10, end)',
        fill: 'both',
      }),
    )
  }
  relogios.push(
    setTimeout(
      () => {
        tit.style.visibility = ''
        kit.revela(tit, 'embaralha').catch(() => undefined)
      },
      200 + r.linhas.length * 170,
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
          { opacity: 1, clipPath: 'inset(0 0 0 0)' },
          { offset: 0.6, opacity: 1, clipPath: 'inset(49% 0 49% 0)' },
          { opacity: 0, clipPath: 'inset(50% 50% 50% 50%)' },
        ],
        { duration: 280, easing: 'linear', fill: 'forwards' },
      )
      anims.push(a)
      a.finished.then(encerra, encerra)
    }, total - 280),
  )
  return { fim, pula: encerra }
}

/* ---------- CENAS ---------- */

export function cenaCombate(palco: HTMLElement, _d: DadosEvento, kit: KitEfeitos): Cinema {
  return cena(palco, kit, {
    classe: 'nx-combate',
    linhas: [
      traduz('> assinatura hostil detectada'),
      traduz('> protocolo de defesa: ativo'),
      traduz('> canal da mesa: travado'),
    ],
    titulo: traduz('Alerta de combate'),
    fator: 0.95,
  })
}

export function cenaNivel(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  return cena(palco, kit, {
    classe: 'nx-nivel',
    linhas: [traduz('> pacote recebido'), traduz('> assinatura verificada'), traduz('> instalando atualização')],
    titulo: traduz('Atualização instalada'),
    sub: d.quem ?? '',
    barra: true,
    fator: 1.15,
  })
}

export function cenaSessao(palco: HTMLElement, d: DadosEvento, kit: KitEfeitos): Cinema {
  return cena(palco, kit, {
    classe: 'nx-sessao',
    linhas: [traduz('> ligando os sistemas'), traduz('> rede da mesa: estável'), traduz('> abrindo o arquivo')],
    titulo: d.titulo || traduz('Conexão estabelecida'),
    sub: d.numero ?? '',
    fator: 1.1,
  })
}
