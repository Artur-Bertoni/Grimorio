import { useMemo, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { useOrdemDaTabela } from '@/shared/ui/table-sort'
import type { ColunaOrdenavel } from '@/shared/lib/table-order'
import { api } from '@/shared/lib/api'
import { paginaInicial } from '@/shared/state/pages'
import { useApp, useVocab } from '@/shared/state/state'
import { norm } from '@/shared/lib/text'
import { aviso } from '@/shared/layers/layers'
import { t } from '@/shared/i18n/i18n'
import { abrePerfil } from '@/features/social/profile-window'
import { Avatar } from '@/shared/ui/avatar'
import { BotaoMais } from '@/shared/ui/item-menu'
import { acoesDaConta, type Conta } from './account-actions'
import { dataCurta, dataHora, emLista, falhou, plural, useCarga } from './common'

function acessoDe(c: Conta): string {
  if (c.admin) return 'admin'
  if (c.bloqueada) return 'bloqueada'
  return c.ativo ? 'comum' : 'desativada'
}

function colunasDasContas(campanhas: string): ColunaOrdenavel<Conta>[] {
  return [
    { id: 'conta', rotulo: t('Usuário'), valor: (c) => c.nome || c.login },
    { id: 'campanhas', rotulo: campanhas, valor: (c) => c.campanhas },
    { id: 'criada', rotulo: t('Criada'), valor: (c) => c.criadaEm },
    { id: 'acesso', rotulo: t('Acesso'), valor: acessoDe },
    { id: 'apoiador', rotulo: t('Apoiador'), valor: (c) => !!c.apoiador },
  ]
}

export function Contas() {
  const { Vm, vmin } = useVocab()
  const eu = useApp((e) => e.eu?.id)
  const { dado, erro, recarrega } = useCarga<Conta[]>('/api/admin/usuarios', emLista)
  const [q, setQ] = useState('')
  const [apoios, setApoios] = useState<Record<number, boolean>>({})
  const termo = norm(q).trim()
  const todas = dado ?? []
  const lista = todas.filter((u) => !termo || norm(u.nome + ' ' + u.login).includes(termo))
  const rotCampanhas = Vm('campanhas')
  const colunas = useMemo(() => colunasDasContas(rotCampanhas), [rotCampanhas])
  const ord = useOrdemDaTabela('sis:contas', lista, colunas)
  const pg = usePaginacao('sis:contas', ord.lista, 20, t('Páginas dos usuários'), { fixa: true })

  async function mudaApoiador(c: Conta, v: boolean): Promise<void> {
    setApoios((a) => ({ ...a, [c.id]: v }))
    try {
      await api('/api/admin/usuarios/' + c.id, { method: 'PUT', body: { apoiador: v } })
      aviso((v ? t('Apoio marcado:') + ' ' : t('Apoio desmarcado:') + ' ') + c.nome, 'ok')
      recarrega()
    } catch (e) {
      setApoios((a) => ({ ...a, [c.id]: !v }))
      falhou(e)
    }
  }

  const avisoDeExcluir = t(
    'A pessoa perde o acesso ao Grimório. As {{campanhas}} que só ela mestrava ficam sem {{mestre}}.',
    { campanhas: vmin('campanhas'), mestre: vmin('mestre') },
  )

  let corpo = <CarregandoLista />
  if (erro && !dado) corpo = <ErroAoCarregar texto={t('Não consegui listar.')} tentar={recarrega} />
  else if (dado && !lista.length)
    corpo = <p className="empty">{termo ? t('Ninguém com esse nome.') : t('Ninguém ainda.')}</p>
  else if (dado) {
    corpo = (
      <>
        {pg.nav}
        <div className="sis-tabw">
          <table className="sis-tab">
            <caption className="sr-only">{t('Usuários')}</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{t('Foto')}</span>
                </th>
                {ord.cab('conta')}
                {ord.cab('campanhas', { className: 'num' })}
                {ord.cab('criada')}
                {ord.cab('acesso')}
                {ord.cab('apoiador')}
                <th scope="col">
                  <span className="sr-only">{t('Ações')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pg.itens.map((u) => (
                <tr key={u.id}>
                  <td className="sis-foto" data-rot="">
                    <button
                      type="button"
                      className="sclfoto"
                      data-sisperfil={u.id}
                      title={t('Ver o perfil')}
                      aria-label={t('Ver o perfil de {{nome}}', { nome: u.nome })}
                      onClick={(e) => abrePerfil(u.id, e.currentTarget)}
                    >
                      <Avatar p={u} />
                    </button>
                  </td>
                  <td data-rot="">
                    <b>{u.nome}</b>
                    <span className="sis-sub">{u.login}</span>
                  </td>
                  <td className="num" data-rot={Vm('campanhas')}>
                    {u.campanhas}
                  </td>
                  <td data-rot={t('Criada')}>{u.criadaEm ? dataCurta(u.criadaEm) : '—'}</td>
                  <td data-rot={t('Acesso')}>
                    {u.admin && <span className="chip g">admin</span>}
                    {!u.ativo && <span className="chip b">{t('Desativada')}</span>}
                    {u.bloqueada && (
                      <span
                        className="chip b"
                        title={
                          (u.bloqueadaAte ? t('Até {{dataHora}}.', { dataHora: dataHora(u.bloqueadaAte) }) + ' ' : '') +
                          (u.bloqueioMotivo ?? '')
                        }
                      >
                        {u.bloqueadaAte
                          ? t('Bloqueada até {{dataCurta}}', { dataCurta: dataCurta(u.bloqueadaAte) })
                          : t('bloqueada')}
                      </span>
                    )}
                    {!!u.denuncias && (
                      <span className="chip">
                        {u.denuncias + plural(u.denuncias, ' ' + t('denúncia'), ' ' + t('denúncias'))}
                      </span>
                    )}
                    {!u.admin && u.ativo && !u.bloqueada && !u.denuncias && (
                      <span className="muted sm">{t('Comum')}</span>
                    )}
                  </td>
                  <td data-rot={t('Apoiador')}>
                    <label className="sw">
                      <input
                        type="checkbox"
                        role="switch"
                        data-sisapoio={u.id}
                        checked={apoios[u.id] ?? !!u.apoiador}
                        onChange={(e) => {
                          void mudaApoiador(u, e.target.checked)
                        }}
                      />
                      <span className="sr-only">{t('Apoiador · {{nome}}', { nome: u.nome })}</span>
                    </label>
                  </td>
                  <td className="sis-acoes">
                    <BotaoMais
                      nome={u.nome}
                      data-sisconta={u.id}
                      acoes={acoesDaConta(u, { eu, avisoDeExcluir, depois: recarrega })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  return (
    <>
      <p className="lead" data-monta>
        {t('Clique na foto para ver o perfil. No ⋯ de cada linha ficam mensagem, senha, acesso e bloqueio.')}
      </p>
      <div className="sis-filtro" data-monta>
        <label className="rotulo cresce">
          <span className="sr-only">{t('Procurar usuário')}</span>
          <input
            className="inp"
            id="sisUsQ"
            type="search"
            placeholder={t('Procurar por nome ou login')}
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              paginaInicial('sis:contas')
            }}
          />
        </label>
        <span className="sm muted" id="sisUsN" aria-live="polite">
          {termo
            ? t('{{n}} de {{n2}}', { n: lista.length, n2: todas.length })
            : todas.length + plural(todas.length, ' ' + t('usuário'), ' ' + t('usuários'))}
        </span>
        {ord.escolha}
      </div>
      <div id="sisUs" data-monta>
        {corpo}
      </div>
    </>
  )
}
