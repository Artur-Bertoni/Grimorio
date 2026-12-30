import { t } from '@/shared/i18n/i18n'
import { useEffect, useRef, useState } from 'react'
import type { DocCatalogo } from '@/shared/state/catalog'
import { inicial } from '@/shared/lib/text'
import { carregaPdfjs } from './pdf'

const COFRE = 'grim-capas'
const LARGURA = 360

/* ---------- A PRIMEIRA PAGINA, UMA DE CADA VEZ ---------- */

const prontas = new Map<string, Promise<string>>()
let fila: Promise<unknown> = Promise.resolve()

function chaveDe(d: DocCatalogo): string {
  return '/capa' + d.url + '?t=' + (d.tamanho ?? 0)
}

async function guardada(chave: string): Promise<Blob | null> {
  try {
    const r = await (await caches.open(COFRE)).match(chave)
    return r ? await r.blob() : null
  } catch {
    return null
  }
}

function guarda(chave: string, b: Blob): void {
  if (!('caches' in globalThis)) return
  caches
    .open(COFRE)
    .then((c) => c.put(chave, new Response(b, { headers: { 'Content-Type': b.type } })))
    .catch(() => undefined)
}

async function desenha(url: string): Promise<Blob> {
  const m = await carregaPdfjs()
  const carga = m.getDocument({ url, disableAutoFetch: true, disableStream: true })
  try {
    const pagina = await (await carga.promise).getPage(1)
    const base = pagina.getViewport({ scale: 1 })
    const viewport = pagina.getViewport({ scale: LARGURA / base.width })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)
    await pagina.render({ canvas, viewport }).promise
    return await new Promise<Blob>((ok, erro) => {
      canvas.toBlob((b) => (b ? ok(b) : erro(new Error(t('sem capa')))), 'image/webp', 0.82)
    })
  } finally {
    void carga.destroy()
  }
}

async function monta(d: DocCatalogo): Promise<string> {
  const chave = chaveDe(d)
  const ja = await guardada(chave)
  if (ja) return URL.createObjectURL(ja)
  const vez = fila.then(() => desenha(d.url))
  fila = vez.catch(() => undefined)
  const b = await vez
  guarda(chave, b)
  return URL.createObjectURL(b)
}

function capaDe(d: DocCatalogo): Promise<string> {
  const chave = chaveDe(d)
  let p = prontas.get(chave)
  if (!p) {
    p = monta(d)
    prontas.set(chave, p)
  }
  return p
}

/* ---------- CAPA ---------- */

export function CapaDoLivro({ d }: Readonly<{ d: DocCatalogo }>) {
  const ref = useRef<HTMLSpanElement>(null)
  const [src, setSrc] = useState('')
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    const alvo = ref.current
    if (!alvo) return
    let vivo = true
    const vigia = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return
        vigia.disconnect()
        capaDe(d).then(
          (u) => vivo && setSrc(u),
          () => vivo && setFalhou(true),
        )
      },
      { rootMargin: '200px' },
    )
    vigia.observe(alvo)
    return () => {
      vivo = false
      vigia.disconnect()
    }
  }, [d])

  return (
    <span ref={ref} className={'lvcapa' + (src || falhou ? '' : ' esqueleto')} aria-hidden="true">
      {src ? <img src={src} alt="" /> : <span className="lvsem">{falhou ? inicial(d.nome) : ''}</span>}
    </span>
  )
}
