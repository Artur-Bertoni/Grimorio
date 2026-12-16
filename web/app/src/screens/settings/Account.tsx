import { useState } from 'react'
import { navega } from '../../app/navigation'
import { Campo } from '../../components/page'
import { api, mensagemDeErro } from '../../core/api'
import { recarregaSessao, useApp, useVocab } from '../../core/state'
import { confirmar } from '../../layers/confirm'
import { focar } from '../../layers/focus'
import { aviso } from '../../layers/layers'

export function faltaNaSenha(s: string): string[] {
  const f: string[] = []
  if (s.length < 6) f.push('6 caracteres ou mais')
  if (!/\p{L}/u.test(s)) f.push('uma letra')
  if (!/\d/.test(s)) f.push('um número')
  if (!/[^\p{L}\d\s]/u.test(s)) f.push('um caractere especial')
  return f
}

function pareceEmail(em: string): boolean {
  const a = em.indexOf('@')
  if (a < 1 || em.includes('@', a + 1) || /\s/.test(em)) return false
  return em.slice(a + 2, -1).includes('.')
}

type Erros = Record<string, string>

export function sair(): void {
  api('/api/logout', { method: 'POST' })
    .catch(() => undefined)
    .finally(() => { location.href = '/login' })
}

export function Conta({ cid, mestre }: Readonly<{ cid: number | null; mestre: boolean }>) {
  const { V, vmin } = useVocab()
  const eu = useApp((e) => e.eu)
  const [nome, setNome] = useState(eu?.nome ?? '')
  const [email, setEmail] = useState(eu?.email ?? '')
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [repete, setRepete] = useState('')
  const [erros, setErros] = useState<Erros>({})
  const [ocupado, setOcupado] = useState('')

  function erro(id: string, msg: string): void {
    setErros({ [id]: msg })
    requestAnimationFrame(() => focar(document.getElementById(id)))
  }

  async function grava(qual: string, corpo: Record<string, string>, ok: string, campo: string): Promise<void> {
    setErros({})
    setOcupado(qual)
    try {
      await api('/api/perfil', { method: 'PUT', body: corpo })
      await recarregaSessao().catch(() => undefined)
      aviso(ok, 'ok')
      if (qual === 'senha') { setAtual(''); setNova(''); setRepete('') }
    } catch (e) {
      if (qual === 'nome') aviso(mensagemDeErro(e), 'erro')
      else erro(campo, mensagemDeErro(e))
    } finally {
      setOcupado('')
    }
  }

  function salvaNome(): void {
    const n = nome.trim()
    if (!n) { erro('cnNome', 'Escreva um nome.'); return }
    grava('nome', { nome: n }, 'Nome salvo', 'cnNome').catch(() => undefined)
  }

  function salvaEmail(): void {
    const em = email.trim()
    if (em && !pareceEmail(em)) { erro('cnEmail', 'Esse e-mail parece errado.'); return }
    grava('email', { email: em }, em ? 'E-mail salvo' : 'E-mail tirado da conta', 'cnEmail').catch(() => undefined)
  }

  function trocaSenha(): void {
    const falta = faltaNaSenha(nova)
    if (!atual) { erro('cnAtual', 'Escreva a senha atual.'); return }
    if (falta.length) { erro('cnNova', 'A senha nova precisa de: ' + falta.join(', ') + '.'); return }
    if (nova !== repete) { erro('cnNova2', 'As duas senhas novas não são iguais.'); return }
    grava('senha', { senhaAtual: atual, senhaNova: nova }, 'Senha trocada', 'cnAtual').catch(() => undefined)
  }

  async function saiDaCampanha(): Promise<void> {
    if (cid === null) return
    const sim = await confirmar('Você perde o acesso até receber outro convite.', { titulo: 'Sair desta ' + V('campanha').toLowerCase() + '?', sim: 'Sair' })
    if (!sim) return
    try {
      await api('/api/campanhas/' + cid + '/sair', { method: 'POST' })
      navega({ tela: 'campanhas' })
      recarregaSessao().catch(() => undefined)
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  const botao = (qual: string, rotulo: string, faz: () => void, id: string) => (
    <div className="linha">
      <button type="button" className="btn sec m" id={id} disabled={ocupado === qual} aria-busy={ocupado === qual || undefined} onClick={faz}>{rotulo}</button>
    </div>
  )

  return (
    <>
      <section className="fld" aria-labelledby="cnLoginT" data-monta>
        <h3 className="flb" id="cnLoginT">Login</h3>
        <p className="lead m0"><b className="dourado">{eu?.login ?? '?'}</b></p>
        <p className="sm muted">O login não pode ser trocado.</p>
      </section>
      <section className="fld form" aria-labelledby="cnNomeT" data-monta>
        <h3 className="flb" id="cnNomeT">Nome na mesa</h3>
        <div className="fgrid">
          <Campo id="cnNome" className="fc fc-m" rotulo="Como a mesa te vê" valor={nome} auto="name" erro={erros.cnNome} muda={setNome} aoEnter={salvaNome} />
        </div>
        {botao('nome', 'Salvar o nome', salvaNome, 'cnNomeOk')}
      </section>
      <section className="fld form" aria-labelledby="cnEmailT" data-monta>
        <h3 className="flb" id="cnEmailT">E-mail de recuperação</h3>
        <div className="fgrid">
          <Campo
            id="cnEmail"
            className="fc fc-m"
            rotulo="E-mail"
            tipo="email"
            auto="email"
            valor={email}
            dica="Opcional, para recuperar a senha. Ninguém da mesa vê."
            erro={erros.cnEmail}
            muda={setEmail}
            aoEnter={salvaEmail}
          />
        </div>
        {botao('email', 'Salvar o e-mail', salvaEmail, 'cnEmailOk')}
      </section>
      <section className="fld form" aria-labelledby="cnSenhaT" data-monta>
        <h3 className="flb" id="cnSenhaT">Trocar a senha</h3>
        <div className="fgrid">
          <Campo id="cnAtual" className="fc fc-p" rotulo="Senha atual" tipo="password" auto="current-password" valor={atual} erro={erros.cnAtual} muda={setAtual} />
          <Campo
            id="cnNova"
            className="fc fc-p"
            rotulo="Senha nova"
            tipo="password"
            auto="new-password"
            valor={nova}
            dica="6 caracteres ou mais, com letra, número e caractere especial."
            erro={erros.cnNova}
            muda={setNova}
          />
          <Campo id="cnNova2" className="fc fc-p" rotulo="Repita a nova" tipo="password" auto="new-password" valor={repete} erro={erros.cnNova2} muda={setRepete} aoEnter={trocaSenha} />
        </div>
        {botao('senha', 'Trocar a senha', trocaSenha, 'cnSenhaOk')}
      </section>
      <div className="fld mt-4" data-monta>
        <span className="flb">Sair</span>
        <div className="addrow">
          {cid !== null && !mestre && <button type="button" className="btn sec" id="mSaiCamp" onClick={() => { saiDaCampanha().catch(() => undefined) }}>Sair desta {vmin('campanha')}</button>}
          <button type="button" className="btn sec" id="mSair" onClick={sair}>Sair da conta</button>
        </div>
      </div>
    </>
  )
}
