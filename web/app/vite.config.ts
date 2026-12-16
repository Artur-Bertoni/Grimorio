import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const API = process.env.API_URL ?? 'http://localhost:8080'
const SITE = fileURLToPath(new URL('../site', import.meta.url))

function paginasDoSite(): Plugin {
  return {
    name: 'paginas-do-site',
    configureServer(servidor) {
      servidor.middlewares.use((req, _res, next) => {
        if (req.url && /^\/login(\?|$)/.test(req.url)) req.url = req.url.replace('/login', '/pages/login.html')
        next()
      })
    },
  }
}

function primeiroQuadroComOApp(): Plugin {
  return {
    name: 'primeiro-quadro-com-o-app',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) => html.replace(/<script type="module"(?![^>]*blocking)/, '<script type="module" blocking="render"'),
    },
  }
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/app/' : '/',
  plugins: [react(), paginasDoSite(), primeiroQuadroComOApp()],
  publicDir: command === 'serve' ? SITE : false,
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
    sourcemap: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/ },
          ],
        },
      },
    },
  },
}))
