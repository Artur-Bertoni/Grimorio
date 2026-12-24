import { inicial } from '@/shared/lib/text'

export type Pessoa = { id: number; nome: string; login?: string; foto?: string | null }

export function urlDaFoto(id: number, foto: string | null | undefined): string {
  return foto ? '/api/usuarios/' + id + '/foto?v=' + encodeURIComponent(foto) : ''
}

type Props = { p: Pick<Pessoa, 'id' | 'nome' | 'foto'>; tam?: 'p' | 'm' | 'g'; online?: boolean; url?: string }

export function Avatar({ p, tam = 'm', online, url: propria }: Readonly<Props>) {
  const url = propria ?? urlDaFoto(p.id, p.foto)
  return (
    <span className={'avatar ' + tam + (online ? ' online' : '')} aria-hidden="true">
      {url ? <img src={url} alt="" loading="lazy" decoding="async" /> : <span>{inicial(p.nome)}</span>}
    </span>
  )
}
