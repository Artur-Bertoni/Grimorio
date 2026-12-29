import '@/styles/site-social.css'
import { createRoot } from 'react-dom/client'
import { Camadas } from '@/shared/layers/LayerHost'
import { lojaCamadas } from '@/shared/layers/layers'
import { navegaPeloSite } from '@/shared/navigation/navigation'
import { recarregaSessao } from '@/shared/state/state'
import { abrePainelSocial } from './social-panel'
import { contaDoSino, ligaConta, lojaSocial } from './social-state'

/* ---------- CONTAGEM NO BOTAO ---------- */

type Marca = { n: number | null; em: number; vivo?: boolean }

function marca(): Marca {
  const g = globalThis as { GRIM_AMIGOS?: Marca }
  g.GRIM_AMIGOS ??= { n: null, em: 0 }
  return g.GRIM_AMIGOS
}

function pinta(n: number): void {
  const b = document.getElementById('btnAmigos')
  if (!b) return
  b.setAttribute('aria-label', 'Amigos' + (n ? ', ' + n + (n === 1 ? ' novidade' : ' novidades') : ''))
  const s = b.querySelector<HTMLElement>('.ibadge')
  if (!s) return
  s.textContent = n > 9 ? '9+' : String(n)
  s.hidden = n === 0
}

function acompanhaContagem(): void {
  const atualiza = () => {
    const e = lojaSocial.get()
    if (!e.carregado || !e.gruposCarregados) return
    const n = contaDoSino(e)
    const m = marca()
    m.n = n
    m.em = Date.now()
    pinta(n)
  }
  lojaSocial.assina(atualiza)
  atualiza()
}

/* ---------- FUNDO INERTE ---------- */

function vigiaFundo(raiz: HTMLElement): void {
  const marcados = new Set<Element>()
  const aplica = () => {
    const aberta = lojaCamadas.get().lista.some((c) => c.tipo === 'janela')
    for (const el of marcados) {
      if (aberta && el.isConnected) continue
      ;(el as HTMLElement).inert = false
      marcados.delete(el)
    }
    if (!aberta) return
    for (const el of document.body.children) {
      if (el === raiz || el.matches('.ambsite, script') || (el as HTMLElement).inert) continue
      ;(el as HTMLElement).inert = true
      marcados.add(el)
    }
  }
  lojaCamadas.assina(aplica)
  new MutationObserver(aplica).observe(document.body, { childList: true })
}

/* ---------- MONTAGEM ---------- */

let montado = false

function monta(): void {
  if (montado) return
  montado = true
  navegaPeloSite()
  const raiz = document.createElement('div')
  raiz.id = 'sclSite'
  raiz.dataset.fica = ''
  document.body.append(raiz)
  createRoot(raiz).render(<Camadas />)
  vigiaFundo(raiz)
  acompanhaContagem()
  marca().vivo = true
  recarregaSessao()
    .then((eu) => ligaConta(eu.id))
    .catch(() => undefined)
}

export function abre(origem: Element | null): void {
  monta()
  if (lojaCamadas.get().lista.some((c) => c.tipo === 'janela')) return
  abrePainelSocial(origem)
}
