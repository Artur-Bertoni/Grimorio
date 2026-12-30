import { t } from '@/shared/i18n/i18n'
import { mensagemDeErro } from '@/shared/lib/api'
import { ligaPausaEmSegundoPlano } from './background-pause'
import { aviso } from '@/shared/layers/layers'

/* ---------- CONEXAO ---------- */

function ligaConexao(): void {
  addEventListener('online', () => {
    document.body.classList.remove('offline')
    aviso(t('Conexão de volta.'), 'ok')
  })
  addEventListener('offline', () => {
    document.body.classList.add('offline')
    aviso(t('Sem internet. O que você mudar será salvo quando ela voltar.'), 'aviso')
  })
}

/* ---------- FUNDO PARADO ---------- */

let aquieta: ReturnType<typeof setTimeout> | undefined

function acordaFundo(): void {
  document.documentElement.classList.remove('quieto')
  clearTimeout(aquieta)
  aquieta = setTimeout(() => document.documentElement.classList.add('quieto'), 20000)
}

function ligaFundo(): void {
  for (const ev of ['pointermove', 'keydown', 'scroll', 'touchstart'])
    addEventListener(ev, acordaFundo, { passive: true, capture: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) document.documentElement.classList.add('quieto')
    else acordaFundo()
  })
  acordaFundo()
}

/* ---------- DETALHES QUE ABREM ---------- */

function ligaDetalhes(): void {
  document.addEventListener(
    'click',
    (e) => {
      const s = e.target instanceof Element ? e.target.closest('summary') : null
      s?.parentElement?.classList.add('abriu')
    },
    true,
  )
}

/* ---------- MINIATURA QUE FALHOU ---------- */

function ligaMiniaturas(): void {
  document.addEventListener(
    'error',
    (e) => {
      const img = e.target
      if (!(img instanceof HTMLImageElement)) return
      const src = img.getAttribute('src') ?? ''
      if (src.startsWith('/midia/') && src.endsWith('?mini=1')) img.src = src.slice(0, -'?mini=1'.length)
    },
    true,
  )
}

/* ---------- ERROS SEM DONO ---------- */

function ligaErros(): void {
  addEventListener('error', (e) => {
    if (!e.message || e.message.startsWith('ResizeObserver loop')) return
    if (!e.filename.startsWith(location.origin + '/')) return
    aviso(t('Algo falhou nesta tela. Se continuar, recarregue a página.'), 'erro')
  })
  addEventListener('unhandledrejection', (e) => aviso(mensagemDeErro(e.reason), 'erro'))
}

export function ligaEventosDaPagina(): void {
  ligaPausaEmSegundoPlano()
  ligaConexao()
  ligaFundo()
  ligaDetalhes()
  ligaMiniaturas()
  ligaErros()
}
