/* ---------- QUEBRA DE LINHA ---------- */

export type Mede = (texto: string) => number

const SOBRA = new Set([' ', ',', ';', ':', '.', '-', '–'])

function encurta(linha: string, largura: number, mede: Mede): string {
  const letras = [...linha]
  while (letras.length && mede(letras.join('').trimEnd() + '…') > largura) letras.pop()
  while (letras.length && SOBRA.has(letras.at(-1) ?? '')) letras.pop()
  return letras.join('') + '…'
}

function partePalavra(palavra: string, largura: number, mede: Mede): string[] {
  const partes: string[] = []
  let atual = ''
  for (const letra of palavra) {
    if (atual && mede(atual + letra) > largura) {
      partes.push(atual)
      atual = ''
    }
    atual += letra
  }
  return atual ? [...partes, atual] : partes
}

export function emLinhas(texto: string, largura: number, mede: Mede, max: number): string[] {
  const linhas: string[] = []
  let atual = ''
  const palavras = texto
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((p) => (mede(p) > largura ? partePalavra(p, largura, mede) : [p]))
  for (const p of palavras) {
    const junto = atual ? atual + ' ' + p : p
    if (mede(junto) <= largura) {
      atual = junto
      continue
    }
    linhas.push(atual)
    atual = p
  }
  if (atual) linhas.push(atual)
  if (linhas.length <= max) return linhas
  const ficam = linhas.slice(0, max)
  return [...ficam.slice(0, -1), encurta(ficam.at(-1) ?? '', largura, mede)]
}

/* ---------- ENDEREÇO DE CADA REDE ---------- */

export type Rede = 'whatsapp' | 'instagram' | 'facebook' | 'x' | 'telegram' | 'reddit' | 'threads' | 'discord'

export const REDES: { id: Rede; nome: string }[] = [
  { id: 'whatsapp', nome: 'WhatsApp' },
  { id: 'instagram', nome: 'Instagram' },
  { id: 'facebook', nome: 'Facebook' },
  { id: 'x', nome: 'X' },
  { id: 'telegram', nome: 'Telegram' },
  { id: 'reddit', nome: 'Reddit' },
  { id: 'threads', nome: 'Threads' },
  { id: 'discord', nome: 'Discord' },
]

export function enderecoDaRede(rede: Rede, texto: string, url: string): string {
  const u = encodeURIComponent(url)
  const tx = encodeURIComponent(texto)
  const juntos = encodeURIComponent([texto, url].filter(Boolean).join('\n'))
  switch (rede) {
    case 'whatsapp':
      return 'https://wa.me/?text=' + juntos
    case 'facebook':
      return 'https://www.facebook.com/sharer/sharer.php?u=' + u
    case 'x':
      return 'https://x.com/intent/tweet?text=' + tx + '&url=' + u
    case 'telegram':
      return 'https://t.me/share/url?url=' + u + '&text=' + tx
    case 'reddit':
      return 'https://www.reddit.com/submit?url=' + u + '&title=' + tx
    case 'threads':
      return 'https://www.threads.com/intent/post?text=' + juntos
    default:
      return ''
  }
}

export function nomeDoArquivo(nome: string, formato: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join('-')
  return 'grimorio-' + (base ? base + '-' : '') + formato + '.jpg'
}
