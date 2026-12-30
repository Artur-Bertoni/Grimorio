import { doSite } from '@/shared/i18n/site'
import { t } from '@/shared/i18n/i18n'
import { ErroApi } from '@/shared/lib/api'
import { avisoAcao } from '@/shared/layers/layers'
import { criaLoja } from './store'

const AVISA_EM = 2000
const LIMITE = 90_000
const INTERVALO = 1500
const MINIMO_NA_TELA = 3000
const PRONTINHO_NA_TELA = 6000
const ACORDOU_NO_LOGIN = 'grim_acordou'
const PRONTINHO = () => t('Prontinho, o Grimório acordou. Boa sessão!')

export const lojaDespertar = criaLoja<{ acordando: boolean }>({ acordando: false })

function pausa(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export function avisaQueAcordou(): void {
  avisoAcao(
    PRONTINHO(),
    t('Apoiar o Grimório'),
    () => {
      window.open(doSite('/sobre#apoie'), '_blank', 'noopener')
    },
    { tipo: 'ok', duracao: PRONTINHO_NA_TELA },
  )
}

export function acordouNoLogin(): boolean {
  try {
    const sim = sessionStorage.getItem(ACORDOU_NO_LOGIN) === '1'
    sessionStorage.removeItem(ACORDOU_NO_LOGIN)
    return sim
  } catch {
    return false
  }
}

function aindaAcordando(e: unknown): boolean {
  if (!(e instanceof ErroApi)) return false
  if (e.status === 0) return navigator.onLine
  return e.status === 502 || e.status === 503 || e.status === 504
}

export async function esperaAcordar<T>(pedido: () => Promise<T>): Promise<T> {
  const ini = Date.now()
  let mostrouEm = 0
  let deu = false
  const relogio = setTimeout(() => {
    mostrouEm = Date.now()
    lojaDespertar.set({ acordando: true })
  }, AVISA_EM)
  const tenta = async (): Promise<T> => {
    try {
      const r = await pedido()
      deu = true
      return r
    } catch (e) {
      if (!aindaAcordando(e) || Date.now() - ini > LIMITE) throw e
      await pausa(INTERVALO)
      return tenta()
    }
  }
  try {
    return await tenta()
  } finally {
    clearTimeout(relogio)
    if (mostrouEm) {
      const falta = MINIMO_NA_TELA - (Date.now() - mostrouEm)
      if (deu && falta > 0) await pausa(falta)
      lojaDespertar.set({ acordando: false })
      if (deu) avisaQueAcordou()
    }
  }
}
