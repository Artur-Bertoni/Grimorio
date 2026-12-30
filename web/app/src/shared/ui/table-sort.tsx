import { t } from '@/shared/i18n/i18n'
import { useMemo, useState, type ReactNode } from 'react'
import { paginaInicial } from '@/shared/state/pages'
import { ordena, proximaOrdem, type ColunaOrdenavel, type Ordem } from '@/shared/lib/table-order'

const GUARDADAS = new Map<string, Ordem>()

function Setas({ dir }: Readonly<{ dir: 'asc' | 'desc' | null }>) {
  return (
    <svg className={'ordsetas' + (dir ? ' ' + dir : '')} viewBox="0 0 8 14" aria-hidden="true">
      <path className="sobe" d="M4 1 7.5 5.5h-7z" />
      <path className="desce" d="M4 13 .5 8.5h7z" />
    </svg>
  )
}

type Tabela<T> = {
  lista: T[]
  ordem: Ordem
  cab: (id: string, o?: { className?: string; conteudo?: ReactNode }) => ReactNode
  escolha: ReactNode
}

export function useOrdemDaTabela<T>(
  nome: string,
  lista: readonly T[],
  colunas: readonly ColunaOrdenavel<T>[],
): Tabela<T> {
  const [ordem, setOrdem] = useState<Ordem>(() => GUARDADAS.get(nome) ?? null)
  const ordenada = useMemo(() => ordena(lista, colunas, ordem), [lista, colunas, ordem])

  const muda = (o: Ordem) => {
    GUARDADAS.set(nome, o)
    setOrdem(o)
    paginaInicial(nome)
  }

  const cab = (id: string, o: { className?: string; conteudo?: ReactNode } = {}) => {
    const col = colunas.find((c) => c.id === id)
    if (!col) return null
    const dir = ordem?.col === id ? ordem.dir : null
    let sort: 'ascending' | 'descending' | undefined
    if (dir) sort = dir === 'asc' ? 'ascending' : 'descending'
    return (
      <th scope="col" className={o.className} aria-sort={sort}>
        <button
          type="button"
          className={'ordcol' + (dir ? ' on' : '')}
          data-ordcol={id}
          title={t('Ordenar por {{x}}', { x: col.rotulo.toLowerCase() })}
          onClick={() => muda(proximaOrdem(ordem, id))}
        >
          {o.conteudo ?? col.rotulo}
          <Setas dir={dir} />
        </button>
      </th>
    )
  }

  const valor = ordem ? ordem.col + ':' + ordem.dir : ''
  const escolha = (
    <label className="ordsel">
      <span>{t('Ordenar por')}</span>
      <select
        className="inp"
        data-ordsel={nome}
        value={valor}
        onChange={(e) => {
          const [col, dir] = e.target.value.split(':')
          muda(col && (dir === 'asc' || dir === 'desc') ? { col, dir } : null)
        }}
      >
        <option value="">{t('Padrão')}</option>
        {colunas.flatMap((c) => [
          <option key={c.id + ':asc'} value={c.id + ':asc'}>
            {t('{{rotulo}} (crescente)', { rotulo: c.rotulo })}
          </option>,
          <option key={c.id + ':desc'} value={c.id + ':desc'}>
            {t('{{rotulo}} (decrescente)', { rotulo: c.rotulo })}
          </option>,
        ])}
      </select>
    </label>
  )

  return { lista: ordenada, ordem, cab, escolha }
}
