import { useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { Campo } from '@/shared/ui/page'
import { usePaginacao } from '@/shared/ui/pagination'
import { api } from '@/shared/lib/api'
import { paginaInicial } from '@/shared/state/pages'
import { useApp, useVocab } from '@/shared/state/state'
import { norm } from '@/shared/lib/text'
import { formulario } from '@/shared/forms/form'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { avisoDaSenha, DICA_SENHA, faltaNaSenha } from '@/features/settings/Account'
import { emLista, falhou, useCarga } from './common'

type Conta = { id: number; nome: string; login: string; campanhas: number; admin: boolean; ativo: boolean }

function trocaSenha(c: Conta): void {
  const validaSenha = (v: unknown): string => avisoDaSenha(faltaNaSenha(typeof v === 'string' ? v : '', c.login))
  formulario(
    'Nova senha',
    [{ k: 'senha', rot: 'Nova senha', tipo: 'senha', obrig: true, dica: DICA_SENHA, valida: validaSenha }],
    { senha: '' },
    {
      rotSalvar: 'Trocar a senha',
      salvar: async (w) => {
        await api('/api/admin/usuarios/' + c.id, { method: 'PUT', body: { senha: w.senha } })
        aviso('Senha trocada', 'ok')
      },
    },
  )
}

function NovaConta({ depois }: Readonly<{ depois: () => void }>) {
  const [login, setLogin] = useState('')
  const [nome, setNome] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')

  async function cria(): Promise<void> {
    const falta = faltaNaSenha(senha, login)
    if (falta.length) {
      setErro(avisoDaSenha(falta))
      return
    }
    setErro('')
    try {
      await api('/api/admin/usuarios', { method: 'POST', body: { login, nome, senha } })
      setLogin('')
      setNome('')
      setSenha('')
      aviso('Conta criada', 'ok')
      depois()
    } catch (e) {
      falhou(e)
    }
  }

  return (
    <section className="fld sis-sec" aria-labelledby="sisNovaT" data-monta>
      <h3 className="flb" id="sisNovaT">
        Criar uma conta
      </h3>
      <div className="form cvform">
        <Campo id="auL" rotulo="Login" valor={login} muda={setLogin} />
        <Campo id="auN" rotulo="Nome" valor={nome} muda={setNome} />
        <Campo
          id="auS"
          rotulo="Senha"
          tipo="password"
          auto="new-password"
          valor={senha}
          muda={(v) => {
            setSenha(v)
            setErro('')
          }}
          erro={erro}
          aoEnter={() => {
            void cria()
          }}
        />
        <button
          type="button"
          className="btn sec m"
          id="auGo"
          onClick={() => {
            void cria()
          }}
        >
          Criar a conta
        </button>
      </div>
      <p className="sm muted">A senha precisa ter 8 caracteres ou mais e ser diferente do login.</p>
    </section>
  )
}

export function Contas() {
  const { Vm, vmin } = useVocab()
  const eu = useApp((e) => e.eu?.id)
  const { dado, erro, recarrega } = useCarga<Conta[]>('/api/admin/usuarios', emLista)
  const [q, setQ] = useState('')
  const termo = norm(q).trim()
  const todas = dado ?? []
  const lista = todas.filter((u) => !termo || norm(u.nome + ' ' + u.login).includes(termo))
  const pg = usePaginacao('sis:contas', lista, 20, 'Páginas das contas')

  async function mudaAdmin(c: Conta): Promise<void> {
    try {
      await api('/api/admin/usuarios/' + c.id, { method: 'PUT', body: { admin: !c.admin } })
      aviso(c.admin ? 'Deixou de ser admin' : 'Agora é admin', 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    }
  }

  async function remove(c: Conta): Promise<void> {
    const sim = await confirmar(
      'A pessoa perde o acesso ao Grimório. As ' +
        vmin('campanhas') +
        ' que só ela mestrava ficam sem ' +
        vmin('mestre') +
        '.',
      {
        titulo: 'Remover essa conta?',
        sim: 'Remover a conta',
      },
    )
    if (!sim) return
    try {
      await api('/api/admin/usuarios/' + c.id, { method: 'DELETE' })
      aviso('Conta removida', 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    }
  }

  let corpo = <CarregandoLista />
  if (erro && !dado) corpo = <ErroAoCarregar texto="Não consegui listar." tentar={recarrega} />
  else if (dado && !lista.length)
    corpo = <p className="empty">{termo ? 'Nenhuma conta com esse nome.' : 'Nenhuma conta.'}</p>
  else if (dado) {
    corpo = (
      <>
        <div className="sis-tabw">
          <table className="sis-tab">
            <caption className="sr-only">Contas</caption>
            <thead>
              <tr>
                <th scope="col">Conta</th>
                <th scope="col" className="num">
                  {Vm('campanhas')}
                </th>
                <th scope="col">Acesso</th>
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pg.itens.map((u) => (
                <tr key={u.id}>
                  <td data-rot="">
                    <b>{u.nome}</b>
                    <span className="sis-sub">{u.login}</span>
                  </td>
                  <td className="num" data-rot={Vm('campanhas')}>
                    {u.campanhas}
                  </td>
                  <td data-rot="Acesso">
                    {u.admin && <span className="chip g">admin</span>}
                    {!u.ativo && <span className="chip b">desativada</span>}
                    {!u.admin && u.ativo && <span className="muted sm">comum</span>}
                  </td>
                  <td className="sis-acoes">
                    <button type="button" className="tbtn" data-pw={u.id} onClick={() => trocaSenha(u)}>
                      Trocar senha
                    </button>
                    {u.id !== eu && (
                      <button
                        type="button"
                        className="tbtn"
                        data-sisadm={u.id}
                        onClick={() => {
                          void mudaAdmin(u)
                        }}
                      >
                        {u.admin ? 'Tirar admin' : 'Tornar admin'}
                      </button>
                    )}
                    {!u.admin && (
                      <button
                        type="button"
                        className="tbtn d"
                        data-ur={u.id}
                        onClick={() => {
                          void remove(u)
                        }}
                      >
                        Remover
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pg.nav}
      </>
    )
  }

  return (
    <>
      <p className="lead" data-monta>
        Crie contas, troque senhas e dê acesso à administração.
      </p>
      <div className="sis-filtro" data-monta>
        <label className="rotulo cresce">
          <span className="sr-only">Procurar conta</span>
          <input
            className="inp"
            id="sisUsQ"
            type="search"
            placeholder="Procurar por nome ou login"
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              paginaInicial('sis:contas')
            }}
          />
        </label>
        <span className="sm muted" id="sisUsN" aria-live="polite">
          {termo ? lista.length + ' de ' + todas.length : todas.length + ' conta(s)'}
        </span>
      </div>
      <div id="sisUs" data-monta>
        {corpo}
      </div>
      <NovaConta depois={recarrega} />
    </>
  )
}
