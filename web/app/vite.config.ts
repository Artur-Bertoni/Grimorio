import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AtRule, Plugin as PostcssPlugin } from 'postcss'

const API = process.env.API_URL ?? 'http://localhost:8080'
const SITE = fileURLToPath(new URL('../site', import.meta.url))
const AMBIENTE_DO_SITE = fileURLToPath(new URL('./src/immersion/site.ts', import.meta.url))
const ESTILO_DO_SITE = fileURLToPath(new URL('./src/styles/site-app.css', import.meta.url))
const AMIGOS_DO_SITE = fileURLToPath(new URL('./src/features/social/site-entry.ts', import.meta.url))
const INDICE = fileURLToPath(new URL('./index.html', import.meta.url))
const SRC = fileURLToPath(new URL('./src', import.meta.url))
const NOVIDADES = join(SITE, 'texts', 'pt', 'updates')
const DICIONARIOS = join(SRC, 'shared', 'i18n', 'locales')
const FIXOS = new Set(['ambiente', 'social', 'estilo'])

function fimDoComposto(s: string): number {
  let fundo = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '(' || c === '[') fundo++
    else if (c === ')' || c === ']') fundo--
    else if (fundo === 0 && (c === ' ' || c === '>' || c === '+' || c === '~')) return i
  }
  return s.length
}

function noPainel(seletor: string): string | null {
  const s = seletor.trim()
  if (s.includes('::view-transition')) return null
  if (s.startsWith('#sclSite')) return s
  const fim = fimDoComposto(s)
  const primeiro = s.slice(0, fim)
  const resto = s.slice(fim).trim()
  if (/^body(?![\w-])/.test(primeiro)) return null
  if (!/^(?:html|:root)(?![\w-])/.test(primeiro)) return ':where(#sclSite) ' + s
  if (!resto) return s
  if (/^[>+~]/.test(resto) || /^body(?![\w-])/.test(resto)) return null
  return primeiro + ' :where(#sclSite) ' + resto
}

function painelDoSite(): PostcssPlugin {
  return {
    postcssPlugin: 'painel-do-site',
    Once(raiz) {
      if (!raiz.source?.input.file?.endsWith('site-social.css')) return
      raiz.walkRules((regra) => {
        const pai = regra.parent
        if (pai?.type === 'atrule' && /keyframes$/i.test((pai as AtRule).name)) return
        const seletores = regra.selectors.map(noPainel).filter((s): s is string => s !== null)
        if (!seletores.length) {
          regra.remove()
          return
        }
        const raizes = seletores.filter((s) => !s.includes('#sclSite'))
        const dentro = seletores.filter((s) => s.includes('#sclSite'))
        if (!raizes.length) {
          regra.selectors = dentro
          return
        }
        const daRaiz = dentro.length ? regra.cloneBefore() : regra
        daRaiz.selectors = raizes
        daRaiz.walkDecls((d) => {
          if (!d.prop.startsWith('--')) d.remove()
        })
        if (!daRaiz.nodes.length) daRaiz.remove()
        if (dentro.length) regra.selectors = dentro
      })
    },
  }
}

/* ---------- DICIONARIOS ---------- */

function dicionario(idioma: string): string {
  const textos = JSON.parse(readFileSync(join(DICIONARIOS, idioma + '.json'), 'utf8')) as Record<string, string>
  const cheios = Object.fromEntries(Object.entries(textos).filter(([k, v]) => v && v !== k))
  return '(globalThis.GRIM_TEXTOS??={}).' + idioma + '=' + JSON.stringify(cheios)
}

function dicionarios(): Plugin {
  return {
    name: 'dicionarios',
    configureServer(servidor) {
      servidor.middlewares.use((req, res, next) => {
        const m = /^\/app\/textos-(en|es)\.js/.exec(req.url ?? '')
        if (!m?.[1]) return next()
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        res.end(dicionario(m[1]))
      })
    },
    generateBundle() {
      for (const idioma of ['en', 'es']) {
        this.addWatchFile(join(DICIONARIOS, idioma + '.json'))
        this.emitFile({ type: 'asset', fileName: 'textos-' + idioma + '.js', source: dicionario(idioma) })
      }
    },
  }
}

function paginasDoSite(): Plugin {
  return {
    name: 'paginas-do-site',
    configureServer(servidor) {
      servidor.middlewares.use((req, _res, next) => {
        if (req.url)
          req.url = req.url.replace(/^(?:\/(pt|en|es))?\/login(?=\?|$)/, (_, i) => `/pages/${i ?? 'pt'}/login.html`)
        if (req.url && /^\/campanhas(\?|$)/.test(req.url)) req.url = req.url.replace('/campanhas', '/')
        if (req.url?.startsWith('/app/ambiente.js')) req.url = '/src/immersion/site.ts'
        else if (req.url?.startsWith('/app/estilo.css')) req.url = '/src/styles/site-app.css'
        if (req.url?.startsWith('/app/social.js')) req.url = '/src/features/social/site-entry.ts'
        next()
      })
    },
  }
}

function exportaLegais(vigia: (a: string) => void): string {
  const data = (nome: string): string => {
    const arq = join(NOVIDADES, '..', nome)
    if (!existsSync(arq)) return ''
    vigia(arq)
    const l = readFileSync(arq, 'utf8')
      .split(/\r?\n/)
      .find((x) => x.startsWith('atualizado:'))
    return (l?.slice(11) ?? '').trim().replace(/^(["'])(.*)\1$/, '$2')
  }
  return (
    'export const TEXTOS_LEGAIS = ' +
    JSON.stringify({ privacidade: data('privacy.md'), termos: data('terms.md') }) +
    '\n'
  )
}

function novidades(): Plugin {
  const ID = 'virtual:novidades'
  const RESOLVIDO = '\0' + ID
  return {
    name: 'novidades',
    resolveId: (id) => (id === ID ? RESOLVIDO : undefined),
    load(id) {
      if (id !== RESOLVIDO) return undefined
      if (this.environment.mode === 'build') this.addWatchFile(NOVIDADES)
      const legais = exportaLegais((a) => this.addWatchFile(a))
      const arquivos = existsSync(NOVIDADES)
        ? readdirSync(NOVIDADES)
            .filter((a) => a.endsWith('.md'))
            .sort((a, b) => a.localeCompare(b))
        : []
      const ultimo = arquivos.at(-1)
      if (!ultimo) return legais + 'export const ULTIMA_NOVIDADE = null'
      this.addWatchFile(join(NOVIDADES, ultimo))
      const texto = readFileSync(join(NOVIDADES, ultimo), 'utf8')
      const campo = (k: string, de = texto) =>
        (
          de
            .split(/\r?\n/)
            .find((l) => l.startsWith(k + ':'))
            ?.slice(k.length + 1) ?? ''
        )
          .trim()
          .replace(/^(["'])(.*)\1$/, '$2')
      const tituloEm = (idioma: string) => {
        const arq = join(SITE, 'texts', idioma, 'updates', ultimo)
        if (!existsSync(arq)) return campo('titulo')
        this.addWatchFile(arq)
        return campo('titulo', readFileSync(arq, 'utf8'))
      }
      return (
        legais +
        'export const ULTIMA_NOVIDADE = ' +
        JSON.stringify({
          id: ultimo.slice(0, -3),
          titulo: { pt: campo('titulo'), en: tituloEm('en'), es: tituloEm('es') },
          data: campo('data'),
          destinos: [...new Set([...texto.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]))],
        })
      )
    },
  }
}

function primeiroQuadroComOApp(): Plugin {
  return {
    name: 'primeiro-quadro-com-o-app',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        html.replace(/<script type="module"(?![^>]*blocking)/, '<script type="module" blocking="render"'),
    },
  }
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/app/' : '/',
  plugins: [react(), paginasDoSite(), dicionarios(), novidades(), primeiroQuadroComOApp()],
  publicDir: command === 'serve' ? SITE : false,
  resolve: { alias: { '@': SRC } },
  css: { postcss: { plugins: [painelDoSite()] } },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: API },
      '/midia': { target: API },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: 'hidden',
    assetsInlineLimit: (arquivo: string) => (/[\\/]country-flag-icons[\\/]/.test(arquivo) ? false : undefined),
    rolldownOptions: {
      input: { index: INDICE, ambiente: AMBIENTE_DO_SITE, social: AMIGOS_DO_SITE, estilo: ESTILO_DO_SITE },
      output: {
        assetFileNames: (a) => (a.names?.includes('estilo.css') ? 'estilo.css' : 'assets/[name]-[hash][extname]'),
        entryFileNames: (c) => (FIXOS.has(c.name) ? c.name + '.js' : 'assets/[name]-[hash].js'),
        codeSplitting: {
          groups: [
            { name: 'precarga', test: /preload-helper/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'idiomas', test: /node_modules[\\/]i18next[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/ },
            { name: 'fisica', test: /node_modules[\\/]cannon-es[\\/]/ },
            { name: 'tres-nucleo', test: /node_modules[\\/]three[\\/]build[\\/]three\.core/ },
            { name: 'tres', test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
  },
}))
