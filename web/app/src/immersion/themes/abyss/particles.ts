import type { Particula, Rajada } from '@/immersion/types'

/* ---------- LUZ VIVA ---------- */

const sprites = new Map<string, HTMLCanvasElement | null>()

function spriteDe(cor: string): HTMLCanvasElement | null {
  if (sprites.has(cor)) return sprites.get(cor) ?? null
  const cv = document.createElement('canvas')
  cv.width = 32
  cv.height = 32
  const g = cv.getContext('2d')
  let pronto: HTMLCanvasElement | null = null
  if (g) {
    const meio = cor.replace(/\/\s*[\d.]+\)$/, '/ 0.3)')
    const nada = cor.replace(/\/\s*[\d.]+\)$/, '/ 0)')
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, cor)
    r.addColorStop(0.45, meio)
    r.addColorStop(1, nada)
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
    pronto = cv
  }
  if (sprites.size > 24) sprites.clear()
  sprites.set(cor, pronto)
  return pronto
}

function desenhaLuz(ctx: CanvasRenderingContext2D, p: Particula, f: number): void {
  const s = spriteDe(p.cor)
  const r = p.tam * (2.6 + Math.sin(p.semente * 20 + f * 6) * 0.4)
  ctx.globalAlpha = Math.max(0, Math.min(1, f * 1.5))
  if (s) ctx.drawImage(s, p.x - r, p.y - r, r * 2, r * 2)
  else {
    ctx.fillStyle = p.cor
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.tam * 0.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

/* ---------- RAJADAS ---------- */

export const ESPOROS: Rajada = {
  n: 46,
  forma: 'ponto',
  cores: ['blood2', 'fg', 'ok'],
  velocidade: [60, 220],
  vida: [1.2, 2.4],
  tamanho: [1.6, 3.4],
  gravidade: -40,
  arrasto: 2.2,
  desenha: desenhaLuz,
}

export const BOLHAS: Rajada = {
  n: 26,
  forma: 'bolha',
  cores: ['fg3', 'blood2'],
  velocidade: [40, 160],
  vida: [1, 2],
  tamanho: [2, 6],
  gravidade: -160,
  arrasto: 2.6,
  direcao: -Math.PI / 2,
  espalha: Math.PI * 0.8,
}

export const CURA: Rajada = {
  n: 28,
  forma: 'ponto',
  cores: ['ok', 'blood2'],
  velocidade: [30, 110],
  vida: [1.2, 2.2],
  tamanho: [1.5, 3],
  gravidade: -70,
  arrasto: 2,
  desenha: desenhaLuz,
}

export const LODO: Rajada = {
  n: 16,
  forma: 'ponto',
  cores: ['blood-dim', 'line2'],
  velocidade: [20, 80],
  vida: [1, 1.8],
  tamanho: [1.5, 3],
  gravidade: 60,
  arrasto: 2.4,
}

export const DESCIDA: Rajada = {
  n: 40,
  forma: 'bolha',
  cores: ['fg3', 'blood2'],
  velocidade: [80, 200],
  vida: [1, 2],
  tamanho: [2, 7],
  gravidade: -140,
  arrasto: 1.4,
  direcao: -Math.PI / 2,
  espalha: 0.5,
}
