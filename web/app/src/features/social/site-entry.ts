import { iniciaIdioma, idiomaPreferido } from '@/shared/i18n/i18n'

type Marca = {
  n: number | null
  em: number
  vivo?: boolean
  abre?: (origem: Element | null) => Promise<void>
  recebe?: (comConta: boolean) => Promise<void>
}

const g = globalThis as { GRIM_AMIGOS?: Marca }
g.GRIM_AMIGOS ??= { n: null, em: 0 }
const vesteAPagina = () => iniciaIdioma(idiomaPreferido(document.documentElement.lang, []))

g.GRIM_AMIGOS.abre = async (origem) => {
  await vesteAPagina()
  const m = await import('./site-panel')
  m.abre(origem)
}
g.GRIM_AMIGOS.recebe = async (comConta) => {
  await vesteAPagina()
  const m = await import('./site-panel')
  await m.recebe(comConta)
}
