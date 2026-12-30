import { createInstance, type TOptions } from 'i18next'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'
import { comMaiuscula } from '@/shared/lib/sentence'

/* ---------- IDIOMAS ---------- */

export type Idioma = 'pt' | 'en' | 'es'

export const NOMES_DOS_IDIOMAS: Record<Idioma, string> = { pt: 'Português', en: 'English', es: 'Español' }

export const IDIOMAS_PRONTOS: readonly Idioma[] = ['pt', 'en', 'es']

const LOCALES: Record<Idioma, string> = { pt: 'pt-BR', en: 'en-US', es: 'es-419' }
const CHAVE = 'grim_idioma'

export function idiomaPreferido(
  guardado: string,
  doAparelho: readonly string[],
  prontos: readonly Idioma[] = IDIOMAS_PRONTOS,
): Idioma {
  const serve = (x: string): Idioma | undefined => prontos.find((i) => i === x.slice(0, 2).toLowerCase())
  for (const x of [guardado, ...doAparelho]) {
    const i = serve(x)
    if (i) return i
  }
  return 'pt'
}

export const idiomaEscolhido = (): string => lerLocal(CHAVE)

function doAparelho(): readonly string[] {
  return typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])
}

function daPagina(): string {
  try {
    return sessionStorage.getItem('grim_idioma_pagina') ?? ''
  } catch {
    return ''
  }
}

/* ---------- DICIONARIOS ---------- */

type Dicionario = Record<string, string>
const g = globalThis as { GRIM_TEXTOS?: Partial<Record<Idioma, Dicionario>> }

const motor = createInstance()
void motor.init({
  lng: 'pt',
  fallbackLng: 'pt',
  initAsync: false,
  keySeparator: false,
  nsSeparator: false,
  returnEmptyString: false,
  interpolation: { escapeValue: false },
  resources: { pt: { translation: {} } },
})

const lojaIdioma = criaLoja<{ idioma: Idioma }>({ idioma: 'pt' })

function veste(idioma: Idioma): boolean {
  const textos = g.GRIM_TEXTOS?.[idioma]
  if (idioma !== 'pt' && !textos) return false
  if (textos && !motor.hasResourceBundle(idioma, 'translation')) motor.addResourceBundle(idioma, 'translation', textos)
  void motor.changeLanguage(idioma)
  lojaIdioma.set({ idioma })
  return true
}

function baixa(idioma: Idioma): Promise<void> {
  return new Promise((fim, falha) => {
    const src = '/app/textos-' + idioma + '.js'
    const ja = document.querySelector<HTMLScriptElement>(`script[src="${src}"]:not([data-falhou])`)
    const s = ja ?? document.createElement('script')
    s.addEventListener('load', () => fim())
    s.addEventListener('error', () => {
      s.remove()
      falha(new Error('textos-' + idioma))
    })
    if (ja) return
    s.src = src
    document.head.append(s)
  })
}

export function iniciaIdioma(
  idioma: Idioma = idiomaPreferido(lerLocal(CHAVE), [daPagina(), ...doAparelho()]),
): void | Promise<void> {
  if (veste(idioma)) return
  return baixa(idioma).then(
    () => {
      veste(idioma)
    },
    () => undefined,
  )
}

export function vesteAPagina(): void {
  document.documentElement.lang = localeAgora()
}

/* ---------- MENSAGENS DA API ---------- */

type Padrao = { re: RegExp; texto: string }
const padroes = new Map<Idioma, Padrao[]>()
const LACUNA = /\\\{\\\{(\d)\\\}\\\}/g

function padroesDe(idioma: Idioma): Padrao[] {
  let l = padroes.get(idioma)
  if (!l) {
    l = Object.entries(g.GRIM_TEXTOS?.[idioma] ?? {})
      .filter(([k, v]) => v && k.includes('{{1}}'))
      .map(([k, texto]) => ({
        re: new RegExp(
          '^' + k.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`).replaceAll(LACUNA, '(.*)') + '$',
          's',
        ),
        texto,
      }))
    padroes.set(idioma, l)
  }
  return l
}

export const traduzDaApi = (mensagem: string): string => comMaiuscula(traduzida(mensagem))

function traduzida(mensagem: string): string {
  const idioma = idiomaAgora()
  if (idioma === 'pt' || !mensagem) return mensagem
  if (motor.exists(mensagem)) return t(mensagem)
  for (const p of padroesDe(idioma)) {
    const m = p.re.exec(mensagem)
    if (m)
      return p.texto.replaceAll(/\{\{(\d)\}\}/g, (_, n: string) =>
        (m[Number(n)] ?? '').replace(/^(\d+),(\d+)$/, '$1.$2'),
      )
  }
  return mensagem
}

/* ---------- TRADUCAO ---------- */

export function t(texto: string, dados?: TOptions): string {
  return motor.t(texto, dados ?? {})
}

export const chave = <T extends string>(texto: T): T => texto

export const idiomaAgora = (): Idioma => lojaIdioma.get().idioma
export const localeAgora = (): string => LOCALES[idiomaAgora()]
export const useIdioma = (): Idioma => useLoja(lojaIdioma, (e) => e.idioma)

export function porIdioma<T>(cria: (locale: string) => T): () => T {
  const feitos = new Map<string, T>()
  return () => {
    const l = localeAgora()
    const pronto = feitos.get(l)
    if (pronto !== undefined) return pronto
    const x = cria(l)
    feitos.set(l, x)
    return x
  }
}

/* ---------- TROCA ---------- */

export async function mudaIdioma(idioma: Idioma): Promise<boolean> {
  if (idioma === idiomaAgora()) return true
  if (idioma !== 'pt' && !g.GRIM_TEXTOS?.[idioma]) {
    const veio = await baixa(idioma).then(
      () => true,
      () => false,
    )
    if (!veio) return false
  }
  gravarLocal(CHAVE, idioma)
  veste(idioma)
  vesteAPagina()
  return true
}
