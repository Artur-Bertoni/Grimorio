import { afterEach, describe, expect, it } from 'vitest'
import en from './locales/en.json'
import es from './locales/es.json'
import { idiomaPreferido, iniciaIdioma, localeAgora, mudaIdioma, porIdioma, t, traduzDaApi } from './i18n'
import { doSite, enderecoNoIdioma, semIdioma } from './site'

;(globalThis as { GRIM_TEXTOS?: unknown }).GRIM_TEXTOS = { en, es }

afterEach(() => void iniciaIdioma('pt'))

describe('idiomaPreferido', () => {
  it('a escolha da pessoa vale mais que a do aparelho', () => {
    expect(idiomaPreferido('es', ['en-US'])).toBe('es')
  })
  it('sem escolha, usa o primeiro idioma do aparelho que existe aqui', () => {
    expect(idiomaPreferido('', ['fr-FR', 'es-MX', 'en-US'])).toBe('es')
  })
  it('sem nenhum conhecido, fica no português', () => {
    expect(idiomaPreferido('xx', ['fr-FR'])).toBe('pt')
  })
})

describe('troca de idioma', () => {
  it('muda o texto e o locale na hora', () => {
    expect(t('Configurações')).toBe('Configurações')
    void iniciaIdioma('en')
    expect(t('Configurações')).toBe('Settings')
    expect(localeAgora()).toBe('en-US')
    void iniciaIdioma('es')
    expect(t('Configurações')).toBe('Configuración')
  })
  it('texto sem tradução cai no português', () => {
    void iniciaIdioma('en')
    expect(t('Frase que ninguém traduziu {{n}}', { n: 2 })).toBe('Frase que ninguém traduziu 2')
  })
  it('não guarda idioma que não existe', async () => {
    expect(await mudaIdioma('pt')).toBe(true)
  })
  it('refaz por idioma o que depende dele', () => {
    const f = porIdioma((l) => new Intl.NumberFormat(l))
    expect(f().format(1.5)).toBe('1,5')
    void iniciaIdioma('en')
    expect(f().format(1.5)).toBe('1.5')
  })
})

describe('mensagens da api', () => {
  it('traduz a mensagem fixa e deixa a desconhecida como veio', () => {
    void iniciaIdioma('en')
    expect(traduzDaApi('Mensagem que não existe')).toBe('Mensagem que não existe')
    const k = Object.keys(en).find((x) => x.includes('{{1}}')) as keyof typeof en
    const veio = k.replaceAll(/\{\{\d\}\}/g, '7')
    expect(traduzDaApi(veio)).toBe(en[k].replaceAll(/\{\{\d\}\}/g, '7'))
  })
})

describe('endereços do site', () => {
  it('põe e tira o prefixo do idioma', () => {
    expect(enderecoNoIdioma('/sobre', 'en')).toBe('/en/sobre')
    expect(enderecoNoIdioma('/', 'es')).toBe('/es/')
    expect(enderecoNoIdioma('/es/sobre#apoie', 'pt')).toBe('/pt/sobre#apoie')
    expect(enderecoNoIdioma('/sobre', 'pt')).toBe('/pt/sobre')
    expect(semIdioma('/en/guias/x')).toBe('/guias/x')
    expect(semIdioma('/pt/')).toBe('/')
    expect(semIdioma('/es')).toBe('/')
    expect(semIdioma('/entrada')).toBe('/entrada')
  })
  it('segue o idioma de agora', () => {
    void iniciaIdioma('en')
    expect(doSite('/novidades')).toBe('/en/novidades')
    void iniciaIdioma('pt')
    expect(doSite('/novidades')).toBe('/pt/novidades')
  })
})

describe('dicionários', () => {
  const lacunas = (x: string) => [...x.matchAll(/\{\{\w+\}\}|<\/?\d+>/g)].map((m) => m[0])
  it.each([
    ['en', en],
    ['es', es],
  ])('%s está completo e não inventa lacuna', (_, d: Record<string, string>) => {
    const ruins = Object.entries(d).filter(([k, v]) => !v || lacunas(v).some((x) => !k.includes(x)))
    expect(ruins).toEqual([])
  })
  it('os dois têm as mesmas chaves', () => {
    expect(Object.keys(en)).toEqual(Object.keys(es))
  })
})
