import { corDaPaleta } from '@/immersion/colors'
import { desenhosDoMundo, fotoDoMundo, type DesenhosDoMundo } from '@/immersion/world-art'
import { logoTexto } from '@/shared/ui/Logo'
import { CORPO, ESTILOS, TEMAS } from '@/theme/themes'
import { emLinhas } from './share-text'

/* ---------- MEDIDAS ---------- */

export type Formato = 'story' | 'feed'

export type DadosDoCartaz = {
  nome: string
  sistema: string
  resumo: string
  selos: string[]
  capa: string
  tema: string
  endereco: string
}

type Medidas = {
  h: number
  capa: number
  pe: number
  topo: number
  titulo: number
  linhasDoTitulo: number
  linhasDoResumo: number
  letra: number
  emblema: number
  entraNaCapa: number
}

const W = 1080
const MARGEM = 104
const MEDIDAS: Record<Formato, Medidas> = {
  story: {
    h: 1920,
    capa: 1120,
    pe: 330,
    topo: 260,
    titulo: 104,
    linhasDoTitulo: 3,
    linhasDoResumo: 5,
    letra: 40,
    emblema: 230,
    entraNaCapa: 110,
  },
  feed: {
    h: 1080,
    capa: 620,
    pe: 84,
    topo: 84,
    titulo: 76,
    linhasDoTitulo: 2,
    linhasDoResumo: 2,
    letra: 33,
    emblema: 130,
    entraNaCapa: 80,
  },
}

/* ---------- PEÇAS ---------- */

type Cor = (k: string, a?: number) => string
type Ctx = CanvasRenderingContext2D

function imagem(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  return new Promise((ok) => {
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = () => ok(null)
    i.src = src
  })
}

const comMedida = (svg: string, w: number, h: number): string =>
  svg
    .replace(/<svg([^>]*?) width=(['"])[\d.]+\2 height=(['"])[\d.]+\3/, '<svg$1')
    .replace('<svg', `<svg width="${w}" height="${h}"`)

const semSombra = (svg: string): string => svg.replace(/<ellipse[^>]*\/>/, '')

const svgEmImagem = (svg: string): Promise<HTMLImageElement | null> =>
  imagem('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))

function desenhoDaFolha(url: string, w: number, h: number): Promise<HTMLImageElement | null> {
  const i = url.indexOf(',')
  if (i < 0) return Promise.resolve(null)
  try {
    return svgEmImagem(comMedida(decodeURIComponent(url.slice(i + 1)), w, h))
  } catch {
    return Promise.resolve(null)
  }
}

function folha(w: number, h: number): Ctx | null {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}

function espacaLetras(ctx: Ctx, px: number): void {
  if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'
}

/* ---------- FUNDO ---------- */

function pintaCapa(ctx: Ctx, img: HTMLImageElement, alt: number): void {
  const f = folha(W, alt)
  if (!f) return
  const k = Math.max(W / img.naturalWidth, alt / img.naturalHeight)
  const w = img.naturalWidth * k
  const h = img.naturalHeight * k
  f.drawImage(img, (W - w) / 2, (alt - h) * 0.3, w, h)
  const g = f.createLinearGradient(0, alt * 0.5, 0, alt)
  g.addColorStop(0, 'black')
  g.addColorStop(0.5, 'rgb(0 0 0 / 0.72)')
  g.addColorStop(0.8, 'rgb(0 0 0 / 0.22)')
  g.addColorStop(1, 'transparent')
  f.globalCompositeOperation = 'destination-in'
  f.fillStyle = g
  f.fillRect(0, 0, W, alt)
  ctx.drawImage(f.canvas, 0, 0)
}

async function pintaCena(ctx: Ctx, url: string, H: number, cor: Cor): Promise<void> {
  const alt = Math.round(H * (H > W ? 0.17 : 0.13))
  const larg = alt * 6
  const img = await desenhoDaFolha(url, larg, alt)
  const f = folha(W, alt)
  if (!img || !f) return
  for (let x = 0; x < W; x += larg) f.drawImage(img, x, 0, larg, alt)
  f.globalCompositeOperation = 'source-in'
  const g = f.createLinearGradient(0, 0, 0, alt)
  g.addColorStop(0, cor('line'))
  g.addColorStop(1, cor('line', 0.7))
  f.fillStyle = g
  f.fillRect(0, 0, W, alt)
  f.globalCompositeOperation = 'source-atop'
  f.fillStyle = cor('blood', 0.22)
  f.fillRect(0, 0, W, alt)
  ctx.drawImage(f.canvas, 0, H - alt)
}

const MIOLO: [number, number] = [186, 24]

async function pintaMoldura(ctx: Ctx, url: string, H: number, cor: Cor): Promise<void> {
  const fora = 30
  const canto = 132
  ctx.strokeStyle = cor('gold', 0.35)
  ctx.lineWidth = 2
  const img = await desenhoDaFolha(url, 396, 396)
  if (!img) {
    ctx.strokeRect(fora, fora, W - fora * 2, H - fora * 2)
    return
  }
  const xs = [fora, fora + canto, W - fora - canto]
  const ys = [fora, fora + canto, H - fora - canto]
  const ws = [canto, W - 2 * (fora + canto), canto]
  const hs = [canto, H - 2 * (fora + canto), canto]
  for (let l = 0; l < 3; l++)
    for (let c = 0; c < 3; c++) {
      if (l === 1 && c === 1) continue
      const [sx, sw] = c === 1 ? MIOLO : [c * 132, 132]
      const [sy, sh] = l === 1 ? MIOLO : [l * 132, 132]
      ctx.drawImage(img, sx, sy, sw, sh, xs[c] ?? 0, ys[l] ?? 0, ws[c] ?? 0, hs[l] ?? 0)
    }
}

/* ---------- TEXTO ---------- */

type Bloco = { alt: number; pinta: (y: number) => void }

function blocoDeTexto(ctx: Ctx, linhas: string[], fonte: string, cor: string, entre: number, espaco = 0): Bloco {
  return {
    alt: linhas.length * entre,
    pinta(y) {
      ctx.font = fonte
      ctx.fillStyle = cor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      espacaLetras(ctx, espaco)
      linhas.forEach((l, i) => ctx.fillText(l, W / 2 + espaco / 2, y + entre * (i + 0.5)))
      espacaLetras(ctx, 0)
    },
  }
}

function blocoDoTitulo(ctx: Ctx, nome: string, m: Medidas, disp: string, cor: Cor): Bloco {
  const larg = W - MARGEM * 2
  const mede = (s: string): number => ctx.measureText(s).width
  const cabe = (tam: number): boolean => {
    ctx.font = `700 ${tam}px ${disp}`
    return emLinhas(nome, larg, mede, 99).length <= m.linhasDoTitulo
  }
  let tam = m.titulo
  while (tam > m.titulo * 0.55 && !cabe(tam)) tam -= 4
  ctx.font = `700 ${tam}px ${disp}`
  const linhas = emLinhas(nome, larg, mede, m.linhasDoTitulo)
  return blocoDeTexto(ctx, linhas, `700 ${tam}px ${disp}`, cor('gold'), tam * 1.14)
}

function blocoDoOrnamento(ctx: Ctx, cor: Cor): Bloco {
  return {
    alt: 56,
    pinta(y) {
      const cy = y + 28
      for (const s of [-1, 1]) {
        const g = ctx.createLinearGradient(W / 2 + s * 30, 0, W / 2 + s * 280, 0)
        g.addColorStop(0, cor('gold', 0.8))
        g.addColorStop(1, cor('gold', 0))
        ctx.fillStyle = g
        ctx.fillRect(s < 0 ? W / 2 - 280 : W / 2 + 30, cy - 1, 250, 2)
      }
      ctx.save()
      ctx.translate(W / 2, cy)
      ctx.rotate(Math.PI / 4)
      ctx.strokeStyle = cor('gold', 0.9)
      ctx.lineWidth = 2
      ctx.strokeRect(-8, -8, 16, 16)
      ctx.fillStyle = cor('blood2')
      ctx.fillRect(-4, -4, 8, 8)
      ctx.restore()
    },
  }
}

function blocoDosSelos(ctx: Ctx, selos: string[], m: Medidas, body: string, cor: Cor): Bloco {
  const tam = Math.round(m.letra * 0.82)
  const fonte = `600 ${tam}px ${body}`
  const alt = Math.round(tam * 2.1)
  const vao = 18
  const teto = W - MARGEM * 2
  ctx.font = fonte
  const mede = (s: string): number => ctx.measureText(s).width
  const textos = selos.map((s) => emLinhas(s, teto - alt, mede, 1)[0] ?? '').filter(Boolean)
  const larguras = textos.map((s) => mede(s) + alt)
  const linhas: number[][] = []
  larguras.forEach((w, i) => {
    const l = linhas.at(-1)
    const usado = l ? l.reduce((n, j) => n + (larguras[j] ?? 0) + vao, 0) : Infinity
    if (l && usado + w <= teto) l.push(i)
    else linhas.push([i])
  })
  return {
    alt: linhas.length * (alt + vao) - (linhas.length ? vao : 0),
    pinta(y) {
      ctx.font = fonte
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      linhas.forEach((l, n) => {
        let x = (W - l.reduce((t, j) => t + (larguras[j] ?? 0), 0) - vao * (l.length - 1)) / 2
        for (const j of l) {
          const w = larguras[j] ?? 0
          const cy = y + n * (alt + vao)
          ctx.beginPath()
          ctx.roundRect(x, cy, w, alt, alt / 2)
          ctx.fillStyle = cor('bg3', 0.88)
          ctx.fill()
          ctx.strokeStyle = cor('gold', 0.55)
          ctx.lineWidth = 2
          ctx.stroke()
          ctx.fillStyle = cor('fg')
          ctx.fillText(textos[j] ?? '', x + w / 2, cy + alt / 2 + 1)
          x += w + vao
        }
      })
    },
  }
}

function blocoDaMarca(ctx: Ctx, logo: HTMLImageElement | null, endereco: string, body: string, cor: Cor): Bloco {
  return {
    alt: 124,
    pinta(y) {
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.font = '700 46px "Cinzel", Georgia, serif'
      const w = ctx.measureText('Grimório').width
      const x = (W - w - (logo ? 72 : 0)) / 2
      if (logo) ctx.drawImage(logo, x, y, 58, 58)
      ctx.fillStyle = cor('fg')
      ctx.fillText('Grimório', x + (logo ? 72 : 0), y + 32)
      ctx.textAlign = 'center'
      ctx.font = `400 30px ${body}`
      ctx.fillStyle = cor('fg2')
      ctx.fillText(endereco, W / 2, y + 100)
    },
  }
}

function blocoDoEmblema(ctx: Ctx, logo: HTMLImageElement, tam: number, cor: Cor): Bloco {
  return {
    alt: tam,
    pinta(y) {
      const cy = y + tam / 2
      const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, tam * 1.9)
      g.addColorStop(0, cor('blood2', 0.34))
      g.addColorStop(0.5, cor('blood', 0.16))
      g.addColorStop(1, cor('blood', 0))
      ctx.fillStyle = g
      ctx.fillRect(W / 2 - tam * 2, cy - tam * 2, tam * 4, tam * 4)
      ctx.drawImage(logo, (W - tam) / 2, y, tam, tam)
    },
  }
}

/* ---------- CARTAZ ---------- */

async function carregaFontes(disp: string, body: string, texto: string): Promise<void> {
  const l = [`700 80px ${disp}`, `400 36px ${body}`, `600 32px ${body}`, '700 46px "Cinzel"']
  await Promise.all(l.map((f) => document.fonts.load(f, texto).catch(() => [])))
}

export async function desenhaCartaz(d: DadosDoCartaz, formato: Formato): Promise<Blob> {
  const m = MEDIDAS[formato]
  const tema = TEMAS[d.tema] ? d.tema : 'sangue'
  const def = TEMAS[tema]
  const ctx = folha(W, m.h)
  if (!def || !ctx) throw new Error('sem canvas')
  const cor: Cor = (k, a = 1) => corDaPaleta(def.v, k, a)
  const estilo = ESTILOS[def.estilo]
  const disp = estilo?.disp ?? CORPO
  const body = estilo?.body ?? CORPO
  const semDesenho: DesenhosDoMundo = { moldura: '', cena: '' }
  const [capa, foto, desenhos, logo] = await Promise.all([
    imagem(d.capa),
    fotoDoMundo(tema, W / 2.5, m.h / 2.5, 2.5).catch(() => null),
    desenhosDoMundo(tema).catch(() => semDesenho),
    svgEmImagem(comMedida(semSombra(logoTexto((k) => cor(k))), 232, 232)),
    carregaFontes(disp, body, d.nome + d.sistema + d.resumo + d.selos.join('') + 'Grimório'),
  ])

  ctx.fillStyle = cor('bg')
  ctx.fillRect(0, 0, W, m.h)
  if (foto) ctx.drawImage(foto, 0, 0, W, m.h)

  const larg = W - MARGEM * 2
  ctx.font = `400 ${m.letra}px ${body}`
  const resumo = emLinhas(d.resumo, larg, (s) => ctx.measureText(s).width, m.linhasDoResumo)
  const tamSis = Math.round(m.letra * 0.8)
  ctx.font = `600 ${tamSis}px ${body}`
  const sistema = emLinhas(d.sistema.toLocaleUpperCase(), larg - 60, (s) => ctx.measureText(s).width * 1.2, 1)
  const comEmblema = !capa && !!logo
  const marca = blocoDaMarca(ctx, comEmblema ? null : logo, d.endereco, body, cor)
  const blocos: [Bloco, number][] = [
    [blocoDeTexto(ctx, sistema, `600 ${tamSis}px ${body}`, cor('fg2'), tamSis * 1.6, 5), sistema.length ? 10 : 0],
    [blocoDoTitulo(ctx, d.nome, m, disp, cor), 14],
    [blocoDoOrnamento(ctx, cor), resumo.length ? 18 : 10],
    [blocoDeTexto(ctx, resumo, `400 ${m.letra}px ${body}`, cor('fg'), m.letra * 1.42), resumo.length ? 34 : 0],
    [blocoDosSelos(ctx, d.selos, m, body, cor), 0],
  ]
  if (comEmblema) blocos.unshift([blocoDoEmblema(ctx, logo, m.emblema, cor), m.emblema * 0.24])
  const alt = blocos.reduce((n, [b, vao]) => n + b.alt + vao, 0)
  const yMarca = m.h - m.pe - marca.alt
  const fim = yMarca - (formato === 'story' ? 72 : 44)
  let y = capa ? fim - alt : Math.max(m.topo, m.topo + (fim - m.topo - alt) / 2)

  if (capa) pintaCapa(ctx, capa, Math.min(m.capa, y + m.entraNaCapa))
  const v = ctx.createLinearGradient(0, y - 160, 0, y + 60)
  v.addColorStop(0, cor('bg', 0))
  v.addColorStop(1, cor('bg', capa ? 0.62 : 0.5))
  ctx.fillStyle = v
  ctx.fillRect(0, y - 160, W, m.h)
  await pintaCena(ctx, desenhos.cena, m.h, cor)

  for (const [b, vao] of blocos) {
    b.pinta(y)
    y += b.alt + vao
  }
  marca.pinta(yMarca)
  await pintaMoldura(ctx, desenhos.moldura, m.h, cor)

  return new Promise((ok, falha) =>
    ctx.canvas.toBlob((b) => (b ? ok(b) : falha(new Error('sem imagem'))), 'image/jpeg', 0.92),
  )
}
