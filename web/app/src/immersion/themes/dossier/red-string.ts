export type Alfinete = { x: number; y: number }

export type CoresBarbante = { linha: string; sombra: string; alfinete: string; reflexo: string }

/* ---------- BARBANTE ENTRE ALFINETES ---------- */

export function desenhaBarbante(
  ctx: CanvasRenderingContext2D,
  a: Alfinete,
  b: Alfinete,
  cores: CoresBarbante,
  folga = 0.08,
  largura = 1.4,
): void {
  const mx = (a.x + b.x) / 2
  const dist = Math.hypot(b.x - a.x, b.y - a.y)
  const my = (a.y + b.y) / 2 + dist * folga
  ctx.lineCap = 'round'
  ctx.strokeStyle = cores.sombra
  ctx.lineWidth = largura + 0.6
  ctx.beginPath()
  ctx.moveTo(a.x + 1.5, a.y + 2.5)
  ctx.quadraticCurveTo(mx + 1.5, my + 2.5, b.x + 1.5, b.y + 2.5)
  ctx.stroke()
  ctx.strokeStyle = cores.linha
  ctx.lineWidth = largura
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.quadraticCurveTo(mx, my, b.x, b.y)
  ctx.stroke()
}

export function desenhaAlfinete(ctx: CanvasRenderingContext2D, p: Alfinete, cores: CoresBarbante, raio = 4): void {
  ctx.fillStyle = cores.sombra
  ctx.beginPath()
  ctx.arc(p.x + raio * 0.45, p.y + raio * 0.7, raio, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = cores.alfinete
  ctx.beginPath()
  ctx.arc(p.x, p.y, raio, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = cores.reflexo
  ctx.beginPath()
  ctx.arc(p.x - raio * 0.35, p.y - raio * 0.35, raio * 0.35, 0, Math.PI * 2)
  ctx.fill()
}

export function desenhaQuadroDePistas(
  ctx: CanvasRenderingContext2D,
  pontos: readonly Alfinete[],
  ligacoes: readonly (readonly [number, number])[],
  cores: CoresBarbante,
  raio = 4,
): void {
  for (const [i, j] of ligacoes) {
    const a = pontos[i]
    const b = pontos[j]
    if (a && b) desenhaBarbante(ctx, a, b, cores)
  }
  for (const p of pontos) desenhaAlfinete(ctx, p, cores, raio)
}
