import type { Direcao } from '@/shared/navigation/routes'
import type { Som } from '@/motion/sounds'

/* ---------- IDENTIDADE ---------- */

export type IdTema =
  | 'floresta'
  | 'pergaminho'
  | 'taverna'
  | 'dragao'
  | 'ouro'
  | 'sangue'
  | 'abismo'
  | 'veu'
  | 'luar'
  | 'maldicao'
  | 'noir'
  | 'dossie'
  | 'cinza'
  | 'neon'
  | 'alien'
  | 'vapor'
  | 'pirata'
  | 'hacker'
  | 'esqueleto'
  | 'natal'
  | 'halloween'
  | 'anonovo'
  | 'pascoa'

export type Intensidade = 'epico' | 'equilibrado' | 'minimo' | 'desligado'

export type Curva = readonly [number, number, number, number]

export type RevelaTexto = 'tinta' | 'maquina' | 'decodifica' | 'nevoa' | 'embaralha' | 'entalhe' | 'escorre' | 'emerge'

export type Materia =
  | 'casca'
  | 'pergaminho'
  | 'madeira'
  | 'carne'
  | 'aguaprofunda'
  | 'seda'
  | 'noite'
  | 'filme'
  | 'papel'
  | 'aco'
  | 'holograma'
  | 'escama'
  | 'ouro'
  | 'feitico'
  | 'latao'
  | 'organico'
  | 'conves'
  | 'codigo'
  | 'osso'
  | 'neve'
  | 'abobora'
  | 'festa'
  | 'ninho'

export type TokenCor =
  | 'bg'
  | 'bg2'
  | 'bg3'
  | 'bg4'
  | 'fg'
  | 'fg2'
  | 'fg3'
  | 'blood'
  | 'blood2'
  | 'blood-dim'
  | 'gold'
  | 'gold2'
  | 'ok'
  | 'warn'
  | 'line'
  | 'line2'

/* ---------- MOVIMENTO ---------- */

export type Movimento = {
  entra: Curva
  sai: Curva
  enfase: Curva
  micro: number
  base: number
  painel: number
  cinema: number
  mola: { stiffness: number; damping: number; mass: number }
}

/* ---------- AMBIENTE ---------- */

export type Mouse = { x: number; y: number; ativo: boolean }

export type ContextoAmbiente = {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  dpr: number
  intensidade: Intensidade
  densidade: number
  claro: boolean
  cor: (token: TokenCor, alfa?: number) => string
  mouse: Mouse
  clima: () => Clima
  ceu?: boolean
}

export type PintorAmbiente = {
  redimensiona?: (w: number, h: number) => void
  quadro: (dt: number, t: number) => void
  fim?: () => void
}

export type FabricaPintor = (c: ContextoAmbiente) => PintorAmbiente

export type Ceu = { frag: string; cores: TokenCor[]; escala?: number }

export type QuadroDeBloco = { ctx: CanvasRenderingContext2D; w: number; h: number; dt: number; t: number; p: number }
export type PintorDeBloco = (q: QuadroDeBloco) => void
export type FabricaBloco = (c: ContextoAmbiente) => PintorDeBloco

export type Ambiente = { fundo: FabricaPintor; frente?: FabricaPintor; miniatura?: FabricaPintor; bloco?: FabricaBloco }

export type Clima = 'normal' | 'combate' | 'descanso' | 'luto'

/* ---------- TRANSICOES ---------- */

export type ContextoTransicao = {
  intensidade: Intensidade
  dir: Direcao
  mov: Movimento
  ms: (s: number) => number
  atraso: number
}

export type TransicaoTela = {
  entra?: (el: HTMLElement, c: ContextoTransicao) => Animation | null
  sai?: (el: HTMLElement, c: ContextoTransicao) => Animation | null
  cortina?: (veu: HTMLElement, c: ContextoTransicao) => Animation[]
}

export type ContextoJanela = ContextoTransicao & { origem: DOMRect | null; documento: boolean }

export type TransicaoJanela = {
  entra?: (caixa: HTMLElement, c: ContextoJanela) => Animation | null
  sai?: (caixa: HTMLElement, c: ContextoJanela) => Animation | null
}

export type TransicaoAviso = {
  entra?: (el: HTMLElement, c: ContextoTransicao) => Animation | null
}

export type Travessia = {
  sai?: (c: ContextoTransicao) => Keyframe[]
  entra?: (c: ContextoTransicao) => Keyframe[]
  ms?: number
}

/* ---------- PARTICULAS ---------- */

export type FormaParticula =
  | 'ponto'
  | 'faisca'
  | 'folha'
  | 'gota'
  | 'brasa'
  | 'bolha'
  | 'estrela'
  | 'runa'
  | 'pixel'
  | 'papel'
  | 'fumaca'
  | 'moeda'
  | 'cinza'
  | 'anel'
  | 'traco'

export type Particula = {
  x: number
  y: number
  vx: number
  vy: number
  vida: number
  total: number
  tam: number
  giro: number
  ang: number
  cor: string
  semente: number
}

export type Rajada = {
  n: number
  forma: FormaParticula
  cores: TokenCor[]
  velocidade?: [number, number]
  vida?: [number, number]
  tamanho?: [number, number]
  gravidade?: number
  arrasto?: number
  espalha?: number
  direcao?: number
  brilho?: boolean
  desenha?: (ctx: CanvasRenderingContext2D, p: Particula, f: number) => void
}

export type Origem = 'centro' | 'topo' | 'base' | 'bordas' | { x: number; y: number }

/* ---------- EVENTOS DE JOGO ---------- */

export type EventoJogo =
  | 'dado:rolou'
  | 'dado:critico'
  | 'dado:falha'
  | 'sessao:inicio'
  | 'combate:inicio'
  | 'combate:fim'
  | 'dano'
  | 'cura'
  | 'buff'
  | 'debuff'
  | 'nivel'
  | 'queda'
  | 'descanso'
  | 'mensagem'
  | 'revela'
  | 'ping'
  | 'turno'
  | 'salvou'
  | 'erro'

export const EVENTOS: readonly EventoJogo[] = [
  'dado:rolou',
  'dado:critico',
  'dado:falha',
  'sessao:inicio',
  'combate:inicio',
  'combate:fim',
  'dano',
  'cura',
  'buff',
  'debuff',
  'nivel',
  'queda',
  'descanso',
  'mensagem',
  'revela',
  'ping',
  'turno',
  'salvou',
  'erro',
]

export type DadosEvento = {
  quem?: string
  valor?: number
  dado?: string
  titulo?: string
  numero?: string
  texto?: string
  quanto?: number
  fracao?: number
  x?: number
  y?: number
  doDado?: boolean
  minha?: boolean
  privado?: boolean
  remoto?: boolean
}

export type KitEfeitos = {
  intensidade: Intensidade
  mov: Movimento
  flash: (cor: TokenCor, forca?: number) => void
  tremor: (px: number, ms?: number) => void
  rajada: (r: Rajada, onde?: Origem) => void
  banner: (b: Banner) => void
  som: (s: Som) => void
  abafaTrilha: (ms: number) => void
  revela: (el: HTMLElement, modo?: RevelaTexto) => Promise<void>
  clima: (c: Clima, ms?: number) => void
}

export type Banner = { titulo: string; sub?: string; classe?: string; ms?: number; solene?: boolean }
export type PontoDeSaida = { x: number; y: number }

export type Cinema = { fim: Promise<void>; pula: () => void }

export type ReacaoEvento = {
  som?: Som
  flash?: { cor: TokenCor; forca: number }
  tremor?: number | ((d: DadosEvento) => number)
  rajada?: Rajada
  onde?: Origem
  banner?: (d: DadosEvento) => Banner | null
  clima?: Clima
  abafa?: number
  cinema?: (palco: HTMLElement, d: DadosEvento, kit: KitEfeitos) => Cinema
}

/* ---------- DADO 3D ---------- */

export type SkinDado = {
  corpo: TokenCor
  corpo2?: TokenCor
  numero: TokenCor
  borda?: TokenCor
  rugosidade: number
  metal: number
  brilho?: number
  transparencia?: number
  textura?: (ctx: CanvasRenderingContext2D, w: number, h: number, cor: (t: TokenCor, a?: number) => string) => void
  fonte?: string
  luz?: TokenCor
}

/* ---------- MAPA ---------- */

export type EstiloNevoa = {
  forma: 'fumaca' | 'escuridao' | 'estatica' | 'persiana' | 'nevoa'
  tinta?: TokenCor
  alfa: number
  velocidade: number
  borda: number
}

export type EstiloMapa = {
  nevoa: EstiloNevoa
  poeira: Rajada
  rastro: { cor: TokenCor; largura: number; ms: number }
  ping: { cor: TokenCor; aneis: number; ms: number }
  aura: { cor: TokenCor; pulso: number }
}

/* ---------- MANIFESTO ---------- */

export type Rotulos = {
  critico: string
  falha: string
  combate: string
  vitoria: string
  nivel: string
  queda: string
  descanso: string
  mensagem: string
  carregando: string
  despertando: string
  salvou: string
}

export type CursorTema = { base: string; ponteiro?: string; texto?: string; outros?: Record<string, string> }

export type Manifesto = {
  id: IdTema
  materia: Materia
  revela: RevelaTexto
  movimento: Movimento
  ambiente: Ambiente
  transicoes: { tela?: TransicaoTela; janela?: TransicaoJanela; aviso?: TransicaoAviso; travessia?: Travessia }
  cursor?: CursorTema
  sons?: Partial<Record<Som, Receita>>
  eventos: Partial<Record<EventoJogo, ReacaoEvento>>
  rotulos: Rotulos
  dicas: string[]
  vazio: string[]
  prologo: string
  dado: SkinDado
  quique?: Rajada
  mapa: EstiloMapa
}

export type Sintetizador = {
  nota: (freq: number, ini: number, dur: number, vol: number, tipo?: OscillatorType | null, ate?: number) => void
  chiado: (ini: number, dur: number, vol: number, freq: number, filtro?: BiquadFilterType, q?: number) => void
  acorde: (freqs: number[], ini: number, dur: number, vol: number, tipo?: OscillatorType | null, passo?: number) => void
}

export type Receita = (s: Sintetizador) => void
