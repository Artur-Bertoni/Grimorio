import { useCallback, useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso } from '@/shared/layers/layers'

export const MASCARA = '••••••••••••'

export function falhou(e: unknown): void {
  aviso(mensagemDeErro(e), 'erro')
}

export function duracao(ms: number): string {
  const t = Math.max(0, ms || 0)
  const h = Math.floor(t / 3600000)
  const d = Math.floor(h / 24)
  if (d) return d + (d === 1 ? ' dia e ' : ' dias e ') + (h % 24) + ' h'
  return h ? h + ' h' : Math.floor(t / 60000) + ' min'
}

export function arquivos(n: number): string {
  return n + (n === 1 ? ' arquivo' : ' arquivos')
}

export function dataCurta(ms?: number | null): string {
  if (!ms) return '—'
  const d = new Date(ms)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR')
}

export function dataHora(ms?: number | string | null): string {
  if (!ms) return ''
  const d = new Date(ms)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
}

export function pc(parte = 0, total = 0): number {
  return total > 0 ? Math.max(0, Math.min(100, Math.round((parte * 100) / total))) : 0
}

export function plural(n: number, um: string, varios: string): string {
  return n === 1 ? um : varios
}

type Carga<T> = { dado: T | null; erro: string; recarrega: () => void }

export function useCarga<T>(url: string, normaliza: (r: unknown) => T): Carga<T> {
  const [dado, setDado] = useState<T | null>(null)
  const [erro, setErro] = useState('')
  const recarrega = useCallback(() => {
    setErro('')
    api<unknown>(url)
      .then((r) => {
        setDado(normaliza(r))
        setErro('')
      })
      .catch((e: unknown) => setErro(mensagemDeErro(e) || 'Não consegui ler agora.'))
  }, [url, normaliza])
  useEffect(recarrega, [recarrega])
  return { dado, erro, recarrega }
}

export function emLista<T>(r: unknown): T[] {
  return Array.isArray(r) ? (r as T[]) : []
}
