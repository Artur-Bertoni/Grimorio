/* ---------- O ARQUIVO .DD2VTT / .UVTT ---------- */

type P = { x: number; y: number }

export type ParedeImportada = {
  tipo: 'PAREDE'
  dados: { kind: 'parede' | 'porta'; aberta: boolean; pts: [number, number][] }
}

export type MapaImportado = {
  casa: number
  colunas: number
  linhas: number
  paredes: number
  portas: number
  cortadas: number
  elementos: ParedeImportada[]
  imagem: string
}

export const EXTENSOES_VTT = ['.dd2vtt', '.uvtt', '.df2vtt']

const MAX_PONTOS = 100
const MAX_ELEMENTOS = 990

const num = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function ponto(v: unknown): P | null {
  if (!v || typeof v !== 'object') return null
  const { x, y } = v as Record<string, unknown>
  return Number.isFinite(Number(x)) && Number.isFinite(Number(y)) ? { x: Number(x), y: Number(y) } : null
}

function linhas(v: unknown): P[][] {
  if (!Array.isArray(v)) return []
  return v.map((l) => (Array.isArray(l) ? l.map(ponto).filter((p): p is P => !!p) : [])).filter((l) => l.length > 1)
}

export function emPedacos<T>(pts: T[], max = MAX_PONTOS): T[][] {
  const partes: T[][] = []
  for (let i = 0; i < pts.length - 1; i += max - 1) partes.push(pts.slice(i, i + max))
  return partes
}

export function leVtt(texto: string): MapaImportado | null {
  let j: Record<string, unknown>
  try {
    j = JSON.parse(texto) as Record<string, unknown>
  } catch {
    return null
  }
  const res = (j?.resolution ?? {}) as Record<string, unknown>
  const casa = num(res.pixels_per_grid)
  const tamanho = ponto(res.map_size)
  if (casa < 4 || !tamanho || typeof j.image !== 'string' || !j.image) return null
  const origem = ponto(res.map_origin) ?? { x: 0, y: 0 }
  const px = (p: P): [number, number] => [
    Math.round((p.x - origem.x) * casa * 10) / 10,
    Math.round((p.y - origem.y) * casa * 10) / 10,
  ]
  const elementos: ParedeImportada[] = []
  const portais = Array.isArray(j.portals) ? (j.portals as Record<string, unknown>[]) : []
  for (const p of portais) {
    const [a] = linhas([p?.bounds])
    if (a) elementos.push({ tipo: 'PAREDE', dados: { kind: 'porta', aberta: p.closed === false, pts: a.map(px) } })
  }
  const portas = elementos.length
  for (const l of [...linhas(j.line_of_sight), ...linhas(j.objects_line_of_sight)])
    for (const parte of emPedacos(l))
      elementos.push({ tipo: 'PAREDE', dados: { kind: 'parede', aberta: false, pts: parte.map(px) } })
  const cabem = elementos.slice(0, MAX_ELEMENTOS)
  return {
    casa,
    colunas: Math.round(tamanho.x),
    linhas: Math.round(tamanho.y),
    portas: Math.min(portas, cabem.length),
    paredes: Math.max(0, cabem.length - portas),
    cortadas: elementos.length - cabem.length,
    elementos: cabem,
    imagem: j.image.replace(/^data:[^,]*,/, ''),
  }
}

export function tipoDaImagem(base64: string): string {
  if (base64.startsWith('iVBOR')) return 'image/png'
  if (base64.startsWith('UklGR')) return 'image/webp'
  if (base64.startsWith('/9j/')) return 'image/jpeg'
  return ''
}
