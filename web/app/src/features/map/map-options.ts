import type { Elemento, Pt, Xy } from './map-geometry'

/* ---------- FERRAMENTAS E OPÇÕES ---------- */

export type Ferramenta =
  | 'mover'
  | 'selecionar'
  | 'ping'
  | 'regua'
  | 'a-cone'
  | 'a-circulo'
  | 'a-linha'
  | 'linha'
  | 'circulo'
  | 'retangulo'
  | 'poligono'
  | 'marca'
  | 'livre'
  | 'parede'
  | 'fog'
  | 'pincel'

export type Ping = { x: number; y: number; quem: string; t: number }
export type Regua = { a: Xy; b: Xy; pts?: Xy[]; fim?: boolean; cursor?: Xy | null }
export type Medida = {
  x0: number
  y0: number
  x1: number
  y1: number
  el?: Elemento
  destino?: { x: number; y: number; R: number }
  trilha?: Pt[]
  semCaminho?: boolean
  contorno?: boolean
  rotaChave?: string
  visao?: boolean
}
export type Rascunho = { forma: string; pts: Pt[]; cursor?: Xy | null; larg?: number; ponta?: string; suave?: boolean }
export type EstiloDesenho = { cor: string; esp: number; preench: number; vis: boolean }
export type Pincel = { casas: number; ponta: string; suave: boolean }
export type Camera = { z: number; x: number; y: number; novo: boolean; modo?: 'inteiro' | 'preenche' }

export const CAMADAS = ['cenario', 'objetos', 'personagens', 'npcs', 'decoracao'] as const
export const CORES: [string, string][] = [
  ['ouro', 'Dourado'],
  ['sangue', 'Vermelho'],
  ['neutro', 'Neutro'],
  ['ok', 'Verde'],
  ['aviso', 'Laranja'],
]
export const PAREDES: [string, string][] = [
  ['parede', 'Parede'],
  ['janela', 'Janela'],
  ['porta', 'Porta'],
]
export const FOG_MODOS: [string, string][] = [
  ['nenhum', 'Desligada'],
  ['manual', 'Manual'],
  ['visao', 'Pela visão'],
]
export const FORMAS_FOG: [string, string][] = [
  ['retangulo', 'Retângulo'],
  ['circulo', 'Círculo'],
  ['poligono', 'Polígono'],
]
export const PONTAS: [string, string][] = [
  ['redondo', 'Redondo'],
  ['quadrado', 'Quadrado'],
  ['losango', 'Losango'],
]
export const TAMANHOS: [string, string][] = [
  ['0.5', 'Meia casa'],
  ['1', '1 casa'],
  ['2', '2 × 2'],
  ['3', '3 × 3'],
  ['4', '4 × 4'],
]
export const CLIMAS: [string, string][] = [
  ['nenhum', 'Nenhum'],
  ['chuva', 'Chuva'],
  ['tempestade', 'Tempestade'],
  ['neve', 'Neve'],
  ['neblina', 'Neblina'],
  ['cinzas', 'Cinzas'],
]
export const FORMAS_DESENHO = ['linha', 'circulo', 'retangulo', 'poligono', 'marca', 'livre']
export const PING_MS = 3500

/* ---------- O PAINEL SEGUE A FERRAMENTA ---------- */

export type ModoDoPainel = 'nevoa' | 'desenho' | 'paredes' | 'selecao' | 'geral'

export function modoDoPainel(f: Ferramenta, temSelecao: boolean): ModoDoPainel {
  if (f === 'fog' || f === 'pincel') return 'nevoa'
  if (f === 'parede') return 'paredes'
  if (FORMAS_DESENHO.includes(f) || f.startsWith('a-')) return 'desenho'
  if (f === 'selecionar' && temSelecao) return 'selecao'
  return 'geral'
}
