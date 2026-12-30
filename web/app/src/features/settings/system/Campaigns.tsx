import { t } from '@/shared/i18n/i18n'
import { useMemo, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { useOrdemDaTabela } from '@/shared/ui/table-sort'
import type { ColunaOrdenavel } from '@/shared/lib/table-order'
import { api } from '@/shared/lib/api'
import { paginaInicial } from '@/shared/state/pages'
import { useVocab } from '@/shared/state/state'
import { juntaLista, norm } from '@/shared/lib/text'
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
    { id: 'midia', rotulo: t('Mídia'), valor: (c) => c.bytes ?? 0 },
    { id: 'criada', rotulo: t('Criada'), valor: (c) => c.criadaEm },
    { id: 'acesso', rotulo: t('Último acesso'), valor: (c) => c.acessadaEm },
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
  const pg = usePaginacao(
    'sis:campanhas',
    ord.lista,
    20,
    t('Páginas das {{campanhas}}', { campanhas: vmin('campanhas') }),
    { fixa: true },
  )
  const orfas = lista.some((c) => !(c.mestres ?? []).length)

  async function apaga(c: CampanhaSis): Promise<void> {
    const sim = await confirmar(t('Tudo de “{{nome}}” será apagado para sempre.', { nome: c.nome }), {
      titulo: t('Apagar esta {{campanha}} sem {{mestre}}?', { campanha: vmin('campanha'), mestre: vmin('mestre') }),
      sim: t('Apagar para sempre'),
    })
    if (!sim) return
    try {
      await api('/api/admin/campanhas/' + c.id, { method: 'DELETE' })
      aviso(t('“{{nome}}” apagada', { nome: c.nome }), 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    }
  }

  let corpo = <CarregandoLista />
  if (erro && !dado) corpo = <ErroAoCarregar texto={t('Não consegui listar.')} tentar={recarrega} />
  else if (dado && !lista.length)
    corpo = (
      <p className="empty">
        {termo
          ? t('Nenhuma {{campanha}} com esse nome.', { campanha: vmin('campanha') })
          : t('Nenhuma {{campanha}} ainda.', { campanha: vmin('campanha') })}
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
                  <span className="sr-only">{t('Ações')}</span>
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
                        {c.sistema || t('sem sistema')}
                        {c.arquivada && ' · ' + t('arquivada')}
                      </span>
                    </td>
                    <td data-rot={Vm('mestre')}>
                      {mestres.length ? (
                        juntaLista(mestres)
                      ) : (
                        <span className="chip b">{t('sem {{mestre}}', { mestre: vmin('mestre') })}</span>
                      )}
                    </td>
                    <td className="num" data-rot={Vm('jogadores')}>
                      {c.jogadores ?? 0}
                      {!!c.conectados && (
                        <span
                          className="sis-sub sis-on"
                          title={t('{{conectados}} com a {{campanha}} aberta agora', {
                            conectados: c.conectados,
                            campanha: vmin('campanha'),
                          })}
                        >
                          {t('{{conectados}} agora', { conectados: c.conectados })}
                        </span>
                      )}
                    </td>
                    <td className="num" data-rot={t('Mídia')}>
                      {c.bytes ? mb(c.bytes) : '—'}
                    </td>
                    <td data-rot={t('Criada')}>{dataCurta(c.criadaEm)}</td>
                    <td data-rot={t('Último acesso')}>{dataCurta(c.acessadaEm)}</td>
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
                          {t('Apagar')}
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
            {t('{{campanha}} sem {{mestre}} pode ser apagada daqui.', {
              campanha: Vm('campanha'),
              mestre: vmin('mestre'),
            })}
          </p>
        )}
      </>
    )
  }

  return (
    <>
      <p className="lead" data-monta>
        {t('Todas as {{campanhas}} do servidor e quem mestra cada uma.', { campanhas: vmin('campanhas') })}
      </p>
      <div className="sis-filtro" data-monta>
        <label className="rotulo cresce">
          <span className="sr-only">{t('Procurar {{campanha}}', { campanha: vmin('campanha') })}</span>
          <input
            className="inp"
            id="sisCaQ"
            type="search"
            placeholder={t('Procurar por {{campanha}}, sistema ou {{mestre}}', {
              campanha: vmin('campanha'),
              mestre: vmin('mestre'),
            })}
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              paginaInicial('sis:campanhas')
            }}
          />
        </label>
        <span className="sm muted" id="sisCaN" aria-live="polite">
          {termo ? t('{{n}} de {{n2}}', { n: lista.length, n2: todas.length }) : contagem}
        </span>
        {ord.escolha}
      </div>
      <div id="sisCa" data-monta>
        {corpo}
      </div>
    </>
  )
}
