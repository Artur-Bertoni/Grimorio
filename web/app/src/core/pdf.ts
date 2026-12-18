import type * as Pdfjs from 'pdfjs-dist'

export type ModuloPdf = typeof Pdfjs

let carga: Promise<ModuloPdf> | null = null

export function carregaPdfjs(): Promise<ModuloPdf> {
  carga ??= import('./pdf-compat')
    .then(() => Promise.all([import('pdfjs-dist'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]))
    .then(([m, w]) => {
      m.GlobalWorkerOptions.workerSrc = w.default
      return m
    })
    .catch((e: unknown) => {
      carga = null
      throw e
    })
  return carga
}

export async function abrePdfDeDados(dados: ArrayBuffer): Promise<Pdfjs.PDFDocumentProxy> {
  const m = await carregaPdfjs()
  return m.getDocument({ data: dados }).promise
}
