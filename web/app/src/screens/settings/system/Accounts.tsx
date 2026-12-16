import { useState } from 'react'
import { Campo } from '../../../components/page'
import { usePaginacao } from '../../../components/pagination'
import { api } from '../../../core/api'
import { paginaInicial } from '../../../core/pages'
import { useApp, useVocab } from '../../../core/state'
import { norm } from '../../../core/text'
import { formulario } from '../../../forms/form'
import { confirmar } from '../../../layers/confirm'
import { aviso } from '../../../layers/layers'
import { faltaNaSenha } from '../Account'
import { emLista, falhou, useCarga } from './common'

type Conta = { id: number; nome: string; login: string; campanhas: number; admin: boolean; ativo: boolean }

const DICA_SENHA = '6 caracteres ou mais, com letra, número e caractere especial.'

function validaSenha(v: unknown): string {
  const f = faltaNaSenha(typeof v === 'string' ? v : '')
  return f.length ? 'Falta: ' + f.join(', ') + '.' : ''
}

function trocaSenha(c: Conta): void {
  formulario('Nova senha', [{ k: 'senha', rot: 'Nova senha', tipo: 'senha', obrig: true, dica: DICA_SENHA, valida: validaSenha }], { senha: '' }, {
    rotSalvar: 'Trocar a senha',
    salvar: async (w) => {
      await api('/api/admin/usuarios/' + c.id, { method: 'PUT', body: { senha: w.senha } })
      aviso('Senha trocada', 'ok')
    },
  })
}

function NovaConta({ depois }: Readonly<{ depois: () => void }>) {
  const [login, setLogin] = useState('')
  const [nome, setNome] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')

  async function cria(): Promise<void> {
    const falta = faltaNaSenha(senha)
    if (falta.length) { setErro('Falta na senha: ' + falta.join(', ') + '.'); return }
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
      <h3 className="flb" id="sisNovaT">Criar uma conta</h3>
      <div className="form cvform">
        <Campo id="auL" rotulo="Login" valor={login} muda={setLogin} />
        <Campo id="auN" rotulo="Nome" valor={nome} muda={setNome} />
        <Campo id="auS" rotulo="Senha" tipo="password" auto="new-password" valor={senha} muda={(v) => { setSenha(v); setErro('') }} erro={erro} aoEnter={() => { void cria() }} />
        <button type="button" className="btn sec m" id="auGo" onClick={() => { void cria() }}>Criar a conta</button>
      </div>
      <p className="sm muted">A senha precisa de {DICA_SENHA.charAt(0).toLowerCase() + DICA_SENHA.slice(1)}</p>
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
    const sim = await confirmar('A pessoa perde o acesso ao Grimório. As ' + vmin('campanhas') + ' que só ela mestrava ficam sem ' + vmin('mestre') + '.', {
      titulo: 'Remover essa conta?', sim: 'Remover a conta',
    })
    if (!sim) return
    try {
      await api('/api/admin/usuarios/' + c.id, { method: 'DELETE' })
      aviso('Conta removida', 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    }
  }

  let corpo = <p className="muted sm">Carregando…</p>
  if (erro && !dado) corpo = <p className="empty">Não consegui listar.</p>
  else if (dado && !lista.length) corpo = <p className="empty">{termo ? 'Nenhuma conta com esse nome.' : 'Nenhuma conta.'}</p>
  else if (dado) {
    corpo = (
      <>
        <div className="sis-tabw">
          <table className="sis-tab">
            <caption className="sr-only">Contas</caption>
            <thead><tr><th scope="col">Conta</th><th scope="col" className="num">{Vm('campanhas')}</th><th scope="col">Acesso</th><th scope="col"><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {pg.itens.map((u) => (
                <tr key={u.id}>
                  <td data-rot=""><b>{u.nome}</b><span className="sis-sub">{u.login}</span></td>
                  <td className="num" data-rot={Vm('campanhas')}>{u.campanhas}</td>
                  <td data-rot="Acesso">
                    {u.admin && <span className="chip g">admin</span>}
                    {!u.ativo && <span className="chip b">desativada</span>}
                    {!u.admin && u.ativo && <span className="muted sm">comum</span>}
                  </td>
                  <td className="sis-acoes">
                    <button type="button" className="tbtn" data-pw={u.id} onClick={() => trocaSenha(u)}>Trocar senha</button>
                    {u.id !== eu && (
                      <button type="button" className="tbtn" data-sisadm={u.id} onClick={() => { void mudaAdmin(u) }}>{u.admin ? 'Tirar admin' : 'Tornar admin'}</button>
                    )}
                    {!u.admin && <button type="button" className="tbtn d" data-ur={u.id} onClick={() => { void remove(u) }}>Remover</button>}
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
      <p className="lead" data-monta>Crie contas, troque senhas e dê acesso à administração.</p>
      <div className="sis-filtro" data-monta>
        <label className="rotulo cresce">
          <span className="sr-only">Procurar conta</span>
          <input className="inp" id="sisUsQ" type="search" placeholder="Procurar por nome ou login" autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); paginaInicial('sis:contas') }} />
        </label>
        <span className="sm muted" id="sisUsN" aria-live="polite">{termo ? lista.length + ' de ' + todas.length : todas.length + ' conta(s)'}</span>
      </div>
      <div id="sisUs" data-monta>{corpo}</div>
      <NovaConta depois={recarrega} />
    </>
  )
}
