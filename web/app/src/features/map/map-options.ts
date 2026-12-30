import { t } from '@/shared/i18n/i18n'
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
export const CORES = (): [string, string][] => [
  ['ouro', t('Dourado')],
  ['sangue', t('Vermelho')],
  ['neutro', t('Neutro')],
  ['ok', t('Verde')],
  ['aviso', t('Laranja')],
]
export const PAREDES = (): [string, string][] => [
  ['parede', t('Parede')],
  ['janela', t('Janela')],
  ['porta', t('Porta')],
]
export const FOG_MODOS = (): [string, string][] => [
  ['nenhum', t('Desligada')],
  ['manual', t('Manual')],
  ['visao', t('Pela visão')],
]
export const FORMAS_FOG = (): [string, string][] => [
  ['retangulo', t('Retângulo')],
  ['circulo', t('Círculo')],
  ['poligono', t('Polígono')],
]
export const PONTAS = (): [string, string][] => [
  ['redondo', t('Redondo')],
  ['quadrado', t('Quadrado')],
  ['losango', t('Losango')],
]
export const TAMANHOS = (): [string, string][] => [
  ['0.5', t('Meia casa')],
  ['1', t('1 casa')],
  ['2', '2 × 2'],
  ['3', '3 × 3'],
  ['4', '4 × 4'],
]
export const CLIMAS = (): [string, string][] => [
  ['nenhum', t('Nenhum')],
  ['chuva', t('Chuva')],
  ['tempestade', t('Tempestade')],
  ['neve', t('Neve')],
  ['neblina', t('Neblina')],
  ['cinzas', t('Cinzas')],
]
export const FORMAS_DESENHO = ['linha', 'circulo', 'retangulo', 'poligono', 'marca', 'livre']
export const PING_MS = 3500

/* ---------- TAMANHO DO PINCEL ---------- */

const PINCEL_MENOR = 0.25
const PINCEL_MAIOR = 30
const FAIXA_DO_PINCEL = Math.log(PINCEL_MAIOR / PINCEL_MENOR)

export function casasDaBarra(v: number): number {
  const c = PINCEL_MENOR * Math.exp((Math.min(100, Math.max(0, v)) / 100) * FAIXA_DO_PINCEL)
  const passo = c < 4 ? 0.25 : 0.5
  return c >= 10 ? Math.round(c) : Math.round(c / passo) * passo
}

export function barraDoPincel(casas: number): number {
  return Math.round((Math.log(casas / PINCEL_MENOR) / FAIXA_DO_PINCEL) * 100)
}

/* ---------- O PAINEL SEGUE A FERRAMENTA ---------- */

export type ModoDoPainel = 'nevoa' | 'desenho' | 'paredes' | 'selecao' | 'geral'

export function modoDoPainel(f: Ferramenta, temSelecao: boolean): ModoDoPainel {
  if (f === 'fog' || f === 'pincel') return 'nevoa'
  if (f === 'parede') return 'paredes'
  if (FORMAS_DESENHO.includes(f) || f.startsWith('a-')) return 'desenho'
  if (f === 'selecionar' && temSelecao) return 'selecao'
  return 'geral'
}
