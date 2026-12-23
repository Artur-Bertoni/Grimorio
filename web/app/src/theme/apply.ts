import { flushSync } from 'react-dom'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { logoTexto } from '@/shared/ui/Logo'
import { contextoTransicao } from '@/immersion'
import { ativaTema, temaCarregado } from '@/immersion/registry'
import { nivelAgora } from '@/motion/level'
import { esquemaDe, paletaDe, prefEsquema } from './scheme'
import { CORPO, ESTILOS, TEMAS } from './themes'

type Origem = { x: number; y: number }

const PADRAO = 'sangue'

export function temaPessoal(): string {
  const p = lerLocal('grim_tema')
  return TEMAS[p] ? p : ''
}

export function temaDaCampanha(cid: number | null): string {
  if (cid === null) return ''
  const c = lerLocal('grim_tema_c' + cid)
  return TEMAS[c] ? c : ''
}

export function segueMesa(): boolean {
  return lerLocal('grim_segue') !== '0'
}

export function temaAtivo(cid: number | null, temaMesa: string): string {
  const p = temaPessoal()
  if (cid === null) return p || PADRAO
  const escolhido = temaDaCampanha(cid)
  if (escolhido) return escolhido
  const m = TEMAS[temaMesa] ? temaMesa : ''
  if (m && segueMesa()) return m
  return p || m || PADRAO
}

function atualizaFavicon(pele: Record<string, string>): void {
  const l = document.getElementById('favicon') as HTMLLinkElement | null
  if (l) l.href = 'data:image/svg+xml,' + encodeURIComponent(logoTexto((k) => pele[k] ?? '#888'))
}

export function aplicarTema(id: string, foraDeCampanha: boolean): void {
  const tema = TEMAS[id] ?? (TEMAS[PADRAO] as NonNullable<(typeof TEMAS)[string]>)
  const estilo = ESTILOS[tema.estilo] ?? (ESTILOS.terror as NonNullable<(typeof ESTILOS)[string]>)
  const r = document.documentElement
  const fontes = { disp: estilo.disp, body: estilo.body ?? CORPO }
  const esquema = esquemaDe(tema)
  const outro = esquema === 'dark' ? 'light' : 'dark'
  const pele: Record<string, string> = { ...(esquema === tema.esquema ? tema.v : tema.alt), ...fontes }
  for (const [k, v] of Object.entries(pele)) r.style.setProperty('--' + k, v)
  atualizaFavicon(pele)
  r.style.setProperty('color-scheme', esquema)
  r.dataset.tema = TEMAS[id] ? id : PADRAO
  ativaTema(r.dataset.tema)
  r.dataset.estilo = tema.estilo
  r.dataset.esquema = esquema
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', esquema)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pele.bg2 ?? '')
  if (foraDeCampanha)
    gravarLocal(
      'grim_pele',
      JSON.stringify({
        v: pele,
        estilo: tema.estilo,
        esquema,
        tema: r.dataset.tema,
        sistema: prefEsquema() === 'sistema',
        outro: { v: { ...(outro === tema.esquema ? tema.v : tema.alt), ...fontes }, esquema: outro },
      }),
    )
}

function temaSegue(): boolean {
  return !!TEMAS[document.documentElement.dataset.tema ?? '']?.segue
}

type Troca = { origem?: Origem; depois?: () => void }

export function trocarTema(id: string, foraDeCampanha: boolean, o: Troca = {}): void {
  const r = document.documentElement
  if (r.dataset.tema === id && r.dataset.esquema === paletaDe(id).esquema) {
    o.depois?.()
    return
  }
  const nivel = nivelAgora()
  const aplica = () => {
    aplicarTema(id, foraDeCampanha)
    if (o.depois) flushSync(o.depois)
  }
  if (nivel === 'desligado' || typeof document.startViewTransition !== 'function') {
    aplica()
    return
  }
  const revela = nivel === 'completo' && !!o.origem
  r.classList.add(revela ? 'vt-revela' : 'vt-tema')
  const vt = document.startViewTransition(aplica)
  vt.updateCallbackDone.catch(() => undefined)
  if (!revela) vt.ready.catch(() => undefined)
  if (revela && o.origem) {
    const { x, y } = o.origem
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const de = r.dataset.tema ?? ''
    vt.ready
      .then(() => {
        const ms = travessia(de, id)
        r.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
          { duration: ms, easing: 'cubic-bezier(.32,.72,0,1)', pseudoElement: '::view-transition-new(root)' },
        )
      })
      .catch(() => undefined)
  }
  vt.finished.catch(() => undefined).finally(() => r.classList.remove('vt-revela', 'vt-tema'))
}

function travessia(de: string, para: string): number {
  const velho = temaCarregado(de)?.transicoes.travessia
  const novo = temaCarregado(para)?.transicoes.travessia
  const ms = Math.max(620, Math.min(1200, novo?.ms ?? 620))
  const c = contextoTransicao()
  const r = document.documentElement
  try {
    if (velho?.sai)
      r.animate(velho.sai(c), {
        duration: ms,
        easing: 'ease-in',
        fill: 'forwards',
        pseudoElement: '::view-transition-old(root)',
      })
    if (novo?.entra)
      r.animate(novo.entra(c), {
        duration: ms,
        easing: 'cubic-bezier(.2,.7,.2,1)',
        pseudoElement: '::view-transition-new(root)',
      })
  } catch {
    return 620
  }
  return ms
}

export function origemDoClique(e: { clientX: number; clientY: number; currentTarget: EventTarget | null }): Origem {
  if (e.clientX || e.clientY) return { x: e.clientX, y: e.clientY }
  const alvo = e.currentTarget instanceof Element ? e.currentTarget.getBoundingClientRect() : null
  return alvo
    ? { x: alvo.left + alvo.width / 2, y: alvo.top + alvo.height / 2 }
    : { x: innerWidth / 2, y: innerHeight / 2 }
}

/* ---------- TEMA QUE SEGUE O MOUSE ---------- */

const BLOCOS_QUE_SEGUEM = '.ccard,.cad,.pc,.sec-wrap,.caixa,.blk,.card,.evcard,.qcard,.post,.resitem'
let quadroDoMouse = 0

addEventListener(
  'pointermove',
  (e) => {
    if (quadroDoMouse || !temaSegue() || nivelAgora() !== 'completo') return
    const { clientX: x, clientY: y, target } = e
    quadroDoMouse = requestAnimationFrame(() => {
      quadroDoMouse = 0
      const b = target instanceof Element ? target.closest<HTMLElement>(BLOCOS_QUE_SEGUEM) : null
      if (!b) return
      const r = b.getBoundingClientRect()
      const k = b.offsetWidth && r.width ? r.width / b.offsetWidth : 1
      b.style.setProperty('--mx', (x - r.left) / k + 'px')
      b.style.setProperty('--my', (y - r.top) / k + 'px')
    })
  },
  { passive: true },
)
