import type { Particula, Rajada } from '@/immersion/types'

/* ---------- DESENHOS ---------- */

function respingo(c: CanvasRenderingContext2D, p: Particula, f: number): void {
  c.globalAlpha = Math.min(1, f * 1.6)
  c.fillStyle = p.cor
  c.translate(p.x, p.y)
  const v = Math.hypot(p.vx, p.vy)
  const estica = 1 + Math.min(2.2, v / 200)
  c.rotate(Math.atan2(p.vy, p.vx))
  c.beginPath()
  c.ellipse(0, 0, p.tam * estica, p.tam, 0, 0, Math.PI * 2)
  c.fill()
  if (p.semente > 0.55) {
    c.beginPath()
    c.arc(-p.tam * estica * 1.7, 0, p.tam * 0.45, 0, Math.PI * 2)
    c.fill()
  }
}

function folhaDeOuro(c: CanvasRenderingContext2D, p: Particula, f: number): void {
  c.globalAlpha = Math.min(1, f * 1.5)
  c.fillStyle = p.cor
  c.translate(p.x, p.y)
  c.rotate(p.ang)
  c.scale(1, Math.abs(Math.cos(p.ang * 1.7 + p.semente * 6)) + 0.15)
  const s = p.tam
  c.beginPath()
  c.moveTo(-s, -s * 0.7)
  c.lineTo(s * 0.8, -s)
  c.lineTo(s * 1.1, s * 0.6)
  c.lineTo(-s * 0.6, s * 0.9)
  c.closePath()
  c.fill()
}

function lasca(c: CanvasRenderingContext2D, p: Particula, f: number): void {
  c.globalAlpha = Math.min(1, f * 1.8)
  c.fillStyle = p.cor
  c.translate(p.x, p.y)
  c.rotate(p.ang)
  const s = p.tam
  c.beginPath()
  c.moveTo(0, -s)
  c.lineTo(s * 0.9, s * 0.4)
  c.lineTo(-s * 0.7, s * 0.8)
  c.closePath()
  c.fill()
}

/* ---------- RAJADAS ---------- */

export const TINTA: Rajada = {
  n: 28,
  forma: 'gota',
  cores: ['fg', 'fg2', 'blood'],
  velocidade: [140, 420],
  vida: [0.7, 1.3],
  tamanho: [1.8, 4.2],
  gravidade: 760,
  arrasto: 1.4,
  desenha: respingo,
}

export const OURO: Rajada = {
  n: 46,
  forma: 'papel',
  cores: ['gold', 'gold2', 'warn'],
  velocidade: [180, 460],
  vida: [1.2, 2.3],
  tamanho: [2.5, 5],
  gravidade: 110,
  arrasto: 2.6,
  desenha: folhaDeOuro,
}

export const CERA: Rajada = {
  n: 18,
  forma: 'cinza',
  cores: ['blood', 'blood2'],
  velocidade: [90, 260],
  vida: [0.6, 1.1],
  tamanho: [1.6, 3.2],
  gravidade: 620,
  arrasto: 1.5,
  desenha: lasca,
}

export const POEIRA: Rajada = {
  n: 26,
  forma: 'ponto',
  cores: ['gold2', 'ok', 'gold'],
  velocidade: [30, 120],
  vida: [1, 2],
  tamanho: [1.2, 2.6],
  gravidade: -50,
  arrasto: 1.6,
}

export const CHUVA_DE_OURO: Rajada = {
  ...OURO,
  n: 60,
  velocidade: [40, 140],
  direcao: Math.PI / 2,
  espalha: 0.8,
  gravidade: 160,
}
