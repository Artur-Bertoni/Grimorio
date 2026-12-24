import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = process.env.API_URL ?? 'http://localhost:8080'
const SITE = fileURLToPath(new URL('../site', import.meta.url))
const AMBIENTE_DO_SITE = fileURLToPath(new URL('./src/immersion/site.ts', import.meta.url))
const INDICE = fileURLToPath(new URL('./index.html', import.meta.url))
const SRC = fileURLToPath(new URL('./src', import.meta.url))
const NOVIDADES = join(SITE, 'texts', 'updates')

function paginasDoSite(): Plugin {
  return {
    name: 'paginas-do-site',
    configureServer(servidor) {
      servidor.middlewares.use((req, _res, next) => {
        if (req.url && /^\/login(\?|$)/.test(req.url)) req.url = req.url.replace('/login', '/pages/login.html')
        if (req.url?.startsWith('/app/ambiente.js')) req.url = '/src/immersion/site.ts'
        next()
      })
    },
  }
}

function novidades(): Plugin {
  const ID = 'virtual:novidades'
  const RESOLVIDO = '\0' + ID
  return {
    name: 'novidades',
    resolveId: (id) => (id === ID ? RESOLVIDO : undefined),
    load(id) {
      if (id !== RESOLVIDO) return undefined
      this.addWatchFile(NOVIDADES)
      const arquivos = existsSync(NOVIDADES)
        ? readdirSync(NOVIDADES)
            .filter((a) => a.endsWith('.md'))
            .sort((a, b) => a.localeCompare(b))
        : []
      const ultimo = arquivos.at(-1)
      if (!ultimo) return 'export const ULTIMA_NOVIDADE = null'
      const texto = readFileSync(join(NOVIDADES, ultimo), 'utf8')
      const linhas = texto.split(/\r?\n/)
      const campo = (k: string) =>
        (linhas.find((l) => l.startsWith(k + ':'))?.slice(k.length + 1) ?? '').trim().replace(/^(["'])(.*)\1$/, '$2')
      return (
        'export const ULTIMA_NOVIDADE = ' +
        JSON.stringify({ id: ultimo.slice(0, -3), titulo: campo('titulo'), data: campo('data') })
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
  plugins: [react(), paginasDoSite(), novidades(), primeiroQuadroComOApp()],
  publicDir: command === 'serve' ? SITE : false,
  resolve: { alias: { '@': SRC } },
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
      input: { index: INDICE, ambiente: AMBIENTE_DO_SITE },
      output: {
        entryFileNames: (c) => (c.name === 'ambiente' ? 'ambiente.js' : 'assets/[name]-[hash].js'),
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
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
