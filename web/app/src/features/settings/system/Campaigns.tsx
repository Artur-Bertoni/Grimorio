import { useMemo, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { useOrdemDaTabela } from '@/shared/ui/table-sort'
import type { ColunaOrdenavel } from '@/shared/lib/table-order'
import { api } from '@/shared/lib/api'
import { paginaInicial } from '@/shared/state/pages'
import { useVocab } from '@/shared/state/state'
import { norm } from '@/shared/lib/text'
import { mb } from '@/shared/lib/transfer'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { dataCurta, emLista, falhou, useCarga, plural } from './common'

type CampanhaSis = {
  id: number
  nome: string
  sistema?: string
  mestres?: string[]
  jogadores?: number
  bytes?: number
  conectados?: number
  criadaEm?: number
  acessadaEm?: number
  arquivada?: boolean
}

type Rotulos = { campanha: string; mestre: string; jogadores: string }

function colunasDasCampanhas(r: Rotulos): ColunaOrdenavel<CampanhaSis>[] {
  return [
    { id: 'campanha', rotulo: r.campanha, valor: (c) => c.nome },
    { id: 'mestre', rotulo: r.mestre, valor: (c) => (c.mestres ?? []).join(', ') },
    { id: 'jogadores', rotulo: r.jogadores, valor: (c) => c.jogadores ?? 0 },
    { id: 'midia', rotulo: 'Mídia', valor: (c) => c.bytes ?? 0 },
    { id: 'criada', rotulo: 'Criada', valor: (c) => c.criadaEm },
    { id: 'acesso', rotulo: 'Último acesso', valor: (c) => c.acessadaEm },
  ]
}

export function CampanhasDoSistema() {
  const { Vm, vmin } = useVocab()
  const { dado, erro, recarrega } = useCarga<CampanhaSis[]>('/api/admin/campanhas', emLista)
  const [q, setQ] = useState('')
  const termo = norm(q).trim()
  const todas = dado ?? []
  const lista = todas.filter(
    (c) => !termo || norm([c.nome, c.sistema ?? '', ...(c.mestres ?? [])].join(' ')).includes(termo),
  )
  const contagem = todas.length + ' ' + plural(todas.length, vmin('campanha'), vmin('campanhas'))
  const rotCampanha = Vm('campanha')
  const rotMestre = Vm('mestre')
  const rotJogadores = Vm('jogadores')
  const colunas = useMemo(
    () => colunasDasCampanhas({ campanha: rotCampanha, mestre: rotMestre, jogadores: rotJogadores }),
    [rotCampanha, rotMestre, rotJogadores],
  )
  const ord = useOrdemDaTabela('sis:campanhas', lista, colunas)
  const pg = usePaginacao('sis:campanhas', ord.lista, 20, 'Páginas das ' + vmin('campanhas'), { fixa: true })
  const orfas = lista.some((c) => !(c.mestres ?? []).length)

  async function apaga(c: CampanhaSis): Promise<void> {
    const sim = await confirmar('Tudo de “' + c.nome + '” será apagado para sempre.', {
      titulo: 'Apagar esta ' + vmin('campanha') + ' sem ' + vmin('mestre') + '?',
      sim: 'Apagar para sempre',
    })
    if (!sim) return
    try {
      await api('/api/admin/campanhas/' + c.id, { method: 'DELETE' })
      aviso('“' + c.nome + '” apagada', 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    }
  }

  let corpo = <CarregandoLista />
  if (erro && !dado) corpo = <ErroAoCarregar texto="Não consegui listar." tentar={recarrega} />
  else if (dado && !lista.length)
    corpo = (
      <p className="empty">
        {termo ? 'Nenhuma ' + vmin('campanha') + ' com esse nome.' : 'Nenhuma ' + vmin('campanha') + ' ainda.'}
      </p>
    )
  else if (dado) {
    corpo = (
      <>
        {pg.nav}
        <div className="sis-tabw">
          <table className="sis-tab">
            <caption className="sr-only">{Vm('campanhas')}</caption>
            <thead>
              <tr>
                {ord.cab('campanha')}
                {ord.cab('mestre')}
                {ord.cab('jogadores', { className: 'num' })}
                {ord.cab('midia', { className: 'num' })}
                {ord.cab('criada')}
                {ord.cab('acesso')}
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pg.itens.map((c) => {
                const mestres = c.mestres ?? []
                return (
                  <tr key={c.id} className={mestres.length ? '' : 'orfa'}>
                    <td data-rot="">
                      <b>{c.nome}</b>
                      <span className="sis-sub">
                        {c.sistema || 'sem sistema'}
                        {c.arquivada && ' · arquivada'}
                      </span>
                    </td>
                    <td data-rot={Vm('mestre')}>
                      {mestres.length ? mestres.join(', ') : <span className="chip b">sem {vmin('mestre')}</span>}
                    </td>
                    <td className="num" data-rot={Vm('jogadores')}>
                      {c.jogadores ?? 0}
                      {!!c.conectados && (
                        <span
                          className="sis-sub sis-on"
                          title={c.conectados + ' com a ' + vmin('campanha') + ' aberta agora'}
                        >
                          {c.conectados} agora
                        </span>
                      )}
                    </td>
                    <td className="num" data-rot="Mídia">
                      {c.bytes ? mb(c.bytes) : '—'}
                    </td>
                    <td data-rot="Criada">{dataCurta(c.criadaEm)}</td>
                    <td data-rot="Último acesso">{dataCurta(c.acessadaEm)}</td>
                    <td className="sis-acoes">
                      {!mestres.length && (
                        <button
                          type="button"
                          className="tbtn d"
                          data-carm={c.id}
                          onClick={() => {
                            void apaga(c)
                          }}
                        >
                          Apagar
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {orfas && (
          <p className="sm muted">
            {Vm('campanha')} sem {vmin('mestre')} pode ser apagada daqui.
          </p>
        )}
      </>
    )
  }

  return (
    <>
      <p className="lead" data-monta>
        Todas as {vmin('campanhas')} do servidor e quem mestra cada uma.
      </p>
      <div className="sis-filtro" data-monta>
        <label className="rotulo cresce">
          <span className="sr-only">Procurar {vmin('campanha')}</span>
          <input
            className="inp"
            id="sisCaQ"
            type="search"
            placeholder={'Procurar por ' + vmin('campanha') + ', sistema ou ' + vmin('mestre')}
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              paginaInicial('sis:campanhas')
            }}
          />
        </label>
        <span className="sm muted" id="sisCaN" aria-live="polite">
          {termo ? lista.length + ' de ' + todas.length : contagem}
        </span>
        {ord.escolha}
      </div>
      <div id="sisCa" data-monta>
        {corpo}
      </div>
    </>
  )
}
