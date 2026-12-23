import { juntaLista, plural } from '@/shared/lib/text'

export type ResultadoPacote = {
  pdfs?: number
  faixas?: number
  imagens?: number
  indices?: number
  fichas?: number
  guia?: boolean
}

export function resumoPacote(r: ResultadoPacote | null | undefined): string {
  const x = r ?? {}
  const l = (
    [
      [x.pdfs, 'livro', 'livros'],
      [x.faixas, 'faixa', 'faixas'],
      [x.imagens, 'imagem', 'imagens'],
      [x.indices, 'índice', 'índices'],
      [x.fichas, 'ficha', 'fichas'],
    ] as const
  )
    .filter(([n]) => (n ?? 0) > 0)
    .map(([n, um, varios]) => plural(n ?? 0, um, varios))
  if (!l.length) return x.guia ? 'Pacote importado' : 'O pacote não trouxe arquivos'
  return 'Importado: ' + juntaLista(l)
}
