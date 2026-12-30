import { t } from '@/shared/i18n/i18n'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { norm } from '@/shared/lib/text'
import { upload } from '@/shared/lib/transfer'
import { pinta } from './templates/paint'
import type { Planta } from './templates/plan'

export async function imagemDaPlanta(p: Planta): Promise<Blob> {
  const cv = document.createElement('canvas')
  pinta(cv, p, 1, false)
  const b = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/webp', 0.86))
  if (!b) throw new Error(t('Não consegui desenhar o {{mapa}}', { mapa: vocabAgora().vmin('mapa') }))
  return b
}

const EXT: Record<string, string> = { 'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg' }

export async function enviaImagemDoMapa(
  b: Blob,
  nome: string,
  progresso?: Parameters<typeof upload>[2],
): Promise<string> {
  const base = norm(nome)
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/(^-)|(-$)/g, '')
  const fd = new FormData()
  fd.append('nome', nome)
  fd.append('arquivo', new File([b], (base || 'mapa') + (EXT[b.type] ?? '.png'), { type: b.type }))
  const r = await upload<{ arquivo?: string }>('/api/c/' + (lojaApp.get().cid ?? 0) + '/midia/img', fd, progresso)
  if (!r?.arquivo) throw new Error(t('A imagem do {{mapa}} não foi enviada', { mapa: vocabAgora().vmin('mapa') }))
  return r.arquivo
}
