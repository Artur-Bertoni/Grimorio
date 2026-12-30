import { t } from '@/shared/i18n/i18n'
const LADO = 320

export async function reduzFoto(f: File): Promise<Blob> {
  const img = await createImageBitmap(f)
  const lado = Math.min(img.width, img.height)
  const tela = document.createElement('canvas')
  tela.width = LADO
  tela.height = LADO
  const ctx = tela.getContext('2d')
  if (!ctx) throw new Error(t('Não deu para ler essa imagem.'))
  ctx.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, LADO, LADO)
  img.close()
  const blob = await new Promise<Blob | null>((fim) => tela.toBlob(fim, 'image/webp', 0.86))
  if (blob?.type === 'image/webp') return blob
  const jpg = await new Promise<Blob | null>((fim) => tela.toBlob(fim, 'image/jpeg', 0.88))
  if (!jpg) throw new Error(t('Não deu para ler essa imagem.'))
  return jpg
}
