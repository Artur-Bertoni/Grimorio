import { api } from '@/shared/lib/api'

export type EstadoPush = 'sem-suporte' | 'negado' | 'ligado' | 'desligado'

const SW = '/sw.js'

export function suportaPush(): boolean {
  return (
    globalThis.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in globalThis &&
    'Notification' in globalThis
  )
}

export function registraServico(): Promise<ServiceWorkerRegistration | null> {
  if (!globalThis.isSecureContext || !('serviceWorker' in navigator)) return Promise.resolve(null)
  return navigator.serviceWorker.register(SW, { scope: '/' }).catch(() => null)
}

function bytes(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64.replaceAll('-', '+').replaceAll('_', '/') + '==='.slice((b64.length + 3) % 4))
  const out = new Uint8Array(new ArrayBuffer(s.length))
  for (let i = 0; i < s.length; i++) out[i] = s.codePointAt(i) ?? 0
  return out
}

async function inscricaoAtual(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration('/')
  return reg ? reg.pushManager.getSubscription() : null
}

export async function estadoPush(): Promise<EstadoPush> {
  if (!suportaPush()) return 'sem-suporte'
  if (Notification.permission === 'denied') return 'negado'
  return (await inscricaoAtual()) ? 'ligado' : 'desligado'
}

export async function ligaPush(): Promise<EstadoPush> {
  if (!suportaPush()) return 'sem-suporte'
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') return permissao === 'denied' ? 'negado' : 'desligado'
  await registraServico()
  const reg = await navigator.serviceWorker.ready
  const { chave } = await api<{ chave: string }>('/api/push/chave')
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(chave) }))
  await api('/api/push/inscricao', { method: 'POST', body: sub.toJSON() })
  return 'ligado'
}

export async function desligaPush(): Promise<EstadoPush> {
  const sub = await inscricaoAtual()
  if (sub) {
    await api('/api/push/sair', { method: 'POST', body: { endpoint: sub.endpoint } }).catch(() => undefined)
    await sub.unsubscribe().catch(() => false)
  }
  return 'desligado'
}
