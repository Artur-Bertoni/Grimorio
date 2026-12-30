import { emite } from '@/immersion/bus'
import type { ReactNode } from 'react'
import { criaLoja, useLoja } from '@/shared/state/store'
import { comMaiuscula } from '@/shared/lib/sentence'

export type OpcoesJanela = {
  larga?: boolean
  alerta?: boolean
  firme?: boolean
  classe?: string
  fundo?: string
  foco?: string
  origem?: Element | null
  travada?: boolean
  projecao?: string
  antesDeFechar?: () => boolean
  aoFechar?: () => void
  cabeca?: () => ReactNode
  voltar?: () => void
}

export type CamadaJanela = {
  id: number
  tipo: 'janela'
  titulo: string
  corpo: (fechar: () => void) => ReactNode
  o: OpcoesJanela
  origem: DOMRect | null
  volta: Element | null
}

export type ItemMenu = {
  valor: string
  rotulo: string
  dica?: string
  perigo?: boolean
  desligado?: boolean
  imagem?: string
  marcado?: boolean
  idioma?: string
}

export type CamadaMenu = {
  id: number
  tipo: 'menu'
  titulo: string
  ancora: HTMLElement
  itens: ItemMenu[]
  escolheu: (valor: string) => void
  alinha: 'esquerda' | 'direita'
  volta: Element | null
}

export type Camada = CamadaJanela | CamadaMenu

export const lojaCamadas = criaLoja({ lista: [] as Camada[] })

let proximo = 0

function quemTemFoco(): Element | null {
  const a = document.activeElement
  return a && a !== document.body ? a : null
}

export type AlcaJanela = { id: number; fechar: () => void; forca: () => void }

export function janela(titulo: string, corpo: CamadaJanela['corpo'], o: OpcoesJanela = {}): AlcaJanela {
  const id = ++proximo
  const origem = o.origem?.isConnected ? o.origem.getBoundingClientRect() : null
  const camada: CamadaJanela = { id, tipo: 'janela', titulo, corpo, o, origem, volta: quemTemFoco() }
  lojaCamadas
    .get()
    .lista.filter((c) => c.tipo === 'menu')
    .forEach((c) => fecharCamada(c.id))
  lojaCamadas.set((e) => ({ lista: [...e.lista, camada] }))
  return { id, fechar: () => fecharCamada(id), forca: () => fecharCamada(id, true) }
}

export function fecharCamada(id: number, forca = false): void {
  const c = lojaCamadas.get().lista.find((x) => x.id === id)
  if (!c) return
  if (!forca && c.tipo === 'janela' && (c.o.travada || c.o.antesDeFechar?.() === false)) return
  lojaCamadas.set((e) => ({ lista: e.lista.filter((x) => x.id !== id) }))
  if (c.tipo === 'janela') c.o.aoFechar?.()
  if (c.tipo === 'menu') c.ancora.setAttribute('aria-expanded', 'false')
}

export function mudaJanela(id: number, parte: { titulo?: string; o?: Partial<OpcoesJanela> }): void {
  lojaCamadas.set((e) => ({
    lista: e.lista.map((c) =>
      c.id === id && c.tipo === 'janela' ? { ...c, titulo: parte.titulo ?? c.titulo, o: { ...c.o, ...parte.o } } : c,
    ),
  }))
}

export function camadaDoTopo(): Camada | null {
  return lojaCamadas.get().lista.at(-1) ?? null
}

export function fechaTopo(): boolean {
  const t = camadaDoTopo()
  if (!t) return false
  fecharCamada(t.id)
  return true
}

export function menu(
  ancora: HTMLElement,
  titulo: string,
  itens: ItemMenu[],
  escolheu: (valor: string) => void,
  o: { alinha?: 'esquerda' | 'direita' } = {},
): void {
  const aberto = lojaCamadas.get().lista.find((c): c is CamadaMenu => c.tipo === 'menu')
  if (aberto) {
    fecharCamada(aberto.id)
    if (aberto.ancora === ancora) return
  }
  const camada: CamadaMenu = {
    id: ++proximo,
    tipo: 'menu',
    titulo,
    ancora,
    itens,
    escolheu,
    alinha: o.alinha ?? 'direita',
    volta: ancora,
  }
  ancora.setAttribute('aria-expanded', 'true')
  lojaCamadas.set((e) => ({ lista: [...e.lista, camada] }))
}

export function useCamadas(): Camada[] {
  return useLoja(lojaCamadas, (e) => e.lista)
}

export type Aviso = {
  id: number
  msg: string
  tipo: '' | 'ok' | 'erro' | 'aviso'
  duracao: number
  acao?: { rotulo: string; faz: () => void }
  rol?: { texto: string; valor: string }
}

const lojaAvisos = criaLoja({ lista: [] as Aviso[] })

const MAX_AVISOS = 3

function tipoDoAviso(m: string): Aviso['tipo'] {
  if (/^(erro|falh|não consegui|não deu|não vou|não foi|sem conexão|recusad)/i.test(m)) return 'erro'
  if (/^(salvo|pronto|feito|desfeito|liberado|enviad|copiad|criad|importad|você entrou)/i.test(m)) return 'ok'
  return ''
}

function duracaoAviso(m: string, minimo = 5000): number {
  return Math.min(12000, Math.max(minimo, 2500 + m.length * 60))
}

function poeAviso(a: Aviso): void {
  lojaAvisos.set((e) => ({ lista: [...e.lista, a].slice(-MAX_AVISOS) }))
}

export function anunciar(texto: string, urgente = false): void {
  const alvo = document.getElementById(urgente ? 'alerta' : 'anuncio')
  if (!alvo) return
  alvo.textContent = ''
  requestAnimationFrame(() => {
    alvo.textContent = texto
  })
}

export function aviso(msg: string, tipo?: Aviso['tipo']): void {
  const m = comMaiuscula(String(msg ?? ''))
  const t = tipo ?? tipoDoAviso(m)
  poeAviso({ id: ++proximo, msg: m, tipo: t, duracao: duracaoAviso(m) })
  if (t === 'erro') {
    anunciar(m, true)
    emite('erro', { texto: m })
  }
}

export function avisoAcao(
  msg: string,
  rotulo: string,
  faz: () => void,
  o: { tipo?: Aviso['tipo']; duracao?: number } = {},
): void {
  lojaAvisos.set((e) => ({ lista: e.lista.filter((x) => !x.acao) }))
  poeAviso({
    id: ++proximo,
    msg: comMaiuscula(msg),
    tipo: o.tipo ?? '',
    duracao: o.duracao ?? duracaoAviso(msg, 8000),
    acao: { rotulo, faz },
  })
}

export function avisoRolagem(texto: string, valor: string): void {
  lojaAvisos.set((e) => ({ lista: e.lista.filter((x) => !x.rol) }))
  poeAviso({ id: ++proximo, msg: texto + ': ' + valor, tipo: '', duracao: 4500, rol: { texto, valor } })
}

export function tiraAviso(id: number): void {
  lojaAvisos.set((e) => ({ lista: e.lista.filter((x) => x.id !== id) }))
}

export function ultimaAcao(): Aviso | null {
  return lojaAvisos.get().lista.findLast((x) => !!x.acao) ?? null
}

export function useAvisos(): Aviso[] {
  return useLoja(lojaAvisos, (e) => e.lista)
}
