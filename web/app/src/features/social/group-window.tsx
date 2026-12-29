import { useCallback, useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { escolherArquivos, upload } from '@/shared/lib/transfer'
import { confirmar } from '@/shared/layers/confirm'
import { aviso, janela } from '@/shared/layers/layers'
import { useApp } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { reduzFoto } from './photo'
import { abrePerfil } from './profile-window'
import { abreGrupo, carregaGrupos, urlDoGrupo, type Grupo } from './social-state'

const MAX_MEMBROS = 20
const NOME_MAX = 80

type Detalhe = Omit<Grupo, 'naoLidas' | 'ultima'> & { pessoas: Pessoa[] }

/* ---------- ESCOLHER PESSOAS ---------- */

function useCandidatos(): { lista: Pessoa[] | null; erro: string; tentar: () => void } {
  const [lista, setLista] = useState<Pessoa[] | null>(null)
  const [erro, setErro] = useState('')
  const tentar = useCallback(() => {
    setErro('')
    api<Pessoa[]>('/api/grupos/candidatos')
      .then(setLista)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [])
  useEffect(tentar, [tentar])
  return { lista, erro, tentar }
}

function Escolha({
  lista,
  fora,
  marcados,
  muda,
  cabem,
}: Readonly<{ lista: Pessoa[]; fora: Set<number>; marcados: number[]; muda: (ids: number[]) => void; cabem: number }>) {
  const livres = lista.filter((p) => !fora.has(p.id))
  if (!livres.length)
    return <p className="muted sm m0">Ninguém para chamar ainda. Entram amigos e quem divide mesa com você.</p>
  return (
    <fieldset className="grpescolha">
      <legend className="flb">
        Quem entra <span className="muted sm">(até {cabem})</span>
      </legend>
      <ul className="sclul">
        {livres.map((p) => {
          const marcado = marcados.includes(p.id)
          return (
            <li key={p.id} className="scllin">
              <label className="grpquem">
                <input
                  type="checkbox"
                  checked={marcado}
                  disabled={!marcado && marcados.length >= cabem}
                  onChange={() => muda(marcado ? marcados.filter((x) => x !== p.id) : [...marcados, p.id])}
                />
                <Avatar p={p} />
                <span className="sclnome">
                  <b>{p.nome}</b>
                  {p.login && <span className="muted sm">@{p.login}</span>}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}

/* ---------- NOVO GRUPO ---------- */

function NovoGrupo({ fechar }: Readonly<{ fechar: () => void }>) {
  const eu = useApp((e) => e.eu?.id ?? 0)
  const { lista, erro, tentar } = useCandidatos()
  const [nome, setNome] = useState('')
  const [marcados, setMarcados] = useState<number[]>([])
  const [falta, setFalta] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function cria(): Promise<void> {
    if (!nome.trim()) {
      setFalta('Dê um nome ao grupo.')
      document.getElementById('grpNome')?.focus()
      return
    }
    if (!marcados.length) {
      setFalta('Escolha quem entra no grupo.')
      return
    }
    setOcupado(true)
    try {
      const g = await api<Grupo>('/api/grupos', { method: 'POST', body: { nome: nome.trim(), pessoas: marcados } })
      await carregaGrupos()
      fechar()
      aviso('Grupo criado', 'ok')
      abreGrupo(g.id).catch(() => undefined)
    } catch (e) {
      setFalta(mensagemDeErro(e))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form
      className="grpjan"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        cria().catch(() => undefined)
      }}
    >
      <label className="fc">
        <span className="frotx">Nome do grupo</span>
        <input
          id="grpNome"
          className="inp"
          value={nome}
          maxLength={NOME_MAX}
          autoComplete="off"
          onChange={(e) => {
            setNome(e.target.value)
            setFalta('')
          }}
        />
      </label>
      {erro && <ErroAoCarregar texto={erro} tentar={tentar} />}
      {!lista && !erro && <CarregandoLista linhas={3} rotulo="Carregando quem pode entrar" />}
      {lista && (
        <Escolha
          lista={lista}
          fora={new Set([eu])}
          marcados={marcados}
          muda={(ids) => {
            setMarcados(ids)
            setFalta('')
          }}
          cabem={MAX_MEMBROS - 1}
        />
      )}
      {falta && (
        <p className="erro sm m0" role="alert">
          {falta}
        </p>
      )}
      <div className="linha fimjan">
        <button type="button" className="btn sec" onClick={fechar}>
          Cancelar
        </button>
        <button type="submit" className="btn" id="grpCria" disabled={ocupado}>
          Criar o grupo
        </button>
      </div>
    </form>
  )
}

export function abreNovoGrupo(origem: Element | null): void {
  janela('Novo grupo', (fechar) => <NovoGrupo fechar={fechar} />, { origem })
}

/* ---------- DETALHES ---------- */

function Adicionar({ d, pronto }: Readonly<{ d: Detalhe; pronto: () => void }>) {
  const { lista, erro, tentar } = useCandidatos()
  const [marcados, setMarcados] = useState<number[]>([])
  const [ocupado, setOcupado] = useState(false)
  const dentro = new Set(d.pessoas.map((p) => p.id))
  const cabem = MAX_MEMBROS - d.pessoas.length
  if (erro) return <ErroAoCarregar texto={erro} tentar={tentar} />
  if (!lista) return <CarregandoLista linhas={2} rotulo="Carregando quem pode entrar" />
  if (cabem <= 0) return <p className="muted sm m0">O grupo já tem {MAX_MEMBROS} pessoas.</p>
  return (
    <div className="grpadd">
      <Escolha lista={lista} fora={dentro} marcados={marcados} muda={setMarcados} cabem={cabem} />
      {marcados.length > 0 && (
        <button
          type="button"
          className="btn sec m"
          id="grpPoe"
          disabled={ocupado}
          onClick={() => {
            setOcupado(true)
            api('/api/grupos/' + d.id + '/pessoas', { method: 'POST', body: { pessoas: marcados } })
              .then(() => {
                aviso(marcados.length > 1 ? 'Pessoas adicionadas' : 'Pessoa adicionada', 'ok')
                setMarcados([])
                pronto()
              })
              .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
              .finally(() => setOcupado(false))
          }}
        >
          Adicionar ao grupo
        </button>
      )}
    </div>
  )
}

function Administra({ d, recarrega }: Readonly<{ d: Detalhe; recarrega: () => void }>) {
  const [nome, setNome] = useState(d.nome)
  const [ocupado, setOcupado] = useState('')
  const faz = (qual: string, fn: () => Promise<unknown>, ok: string) => {
    setOcupado(qual)
    fn()
      .then(() => {
        aviso(ok, 'ok')
        recarrega()
        carregaGrupos().catch(() => undefined)
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(''))
  }
  function trocaFoto(): void {
    escolherArquivos({ aceita: 'image/png,image/jpeg,image/webp', um: true })
      .then(([f]) => {
        if (!f) return
        faz(
          'foto',
          async () => {
            const blob = await reduzFoto(f)
            const fd = new FormData()
            fd.append('arquivo', blob, blob.type === 'image/webp' ? 'foto.webp' : 'foto.jpg')
            await upload('/api/grupos/' + d.id + '/foto', fd)
          },
          'Foto trocada',
        )
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
  }
  return (
    <section className="grpsec" aria-labelledby="grpAdmT">
      <h3 className="flb" id="grpAdmT">
        Administrar
      </h3>
      <form
        className="linha"
        onSubmit={(e) => {
          e.preventDefault()
          faz('nome', () => api('/api/grupos/' + d.id, { method: 'PUT', body: { nome: nome.trim() } }), 'Nome salvo')
        }}
      >
        <label className="fc cresce">
          <span className="frotx">Nome</span>
          <input
            id="grpRenome"
            className="inp"
            value={nome}
            maxLength={NOME_MAX}
            onChange={(e) => setNome(e.target.value)}
          />
        </label>
        <button
          type="submit"
          className="btn sec m"
          disabled={ocupado === 'nome' || !nome.trim() || nome.trim() === d.nome}
        >
          Salvar o nome
        </button>
      </form>
      <div className="linha">
        <button type="button" className="btn sec m" id="grpFoto" disabled={ocupado === 'foto'} onClick={trocaFoto}>
          {d.foto ? 'Trocar a foto' : 'Adicionar uma foto'}
        </button>
        {d.foto && (
          <button
            type="button"
            className="btn fant m"
            disabled={ocupado === 'foto'}
            onClick={() => faz('foto', () => api('/api/grupos/' + d.id + '/foto', { method: 'DELETE' }), 'Foto tirada')}
          >
            Tirar a foto
          </button>
        )}
      </div>
      <h4 className="flb">Adicionar pessoas</h4>
      <Adicionar d={d} pronto={recarrega} />
    </section>
  )
}

function Pessoas({ d, eu, recarrega }: Readonly<{ d: Detalhe; eu: number; recarrega: () => void }>) {
  const admin = d.dono === eu
  async function tira(p: Pessoa): Promise<void> {
    try {
      await api('/api/grupos/' + d.id + '/pessoas/' + p.id, { method: 'DELETE' })
      aviso(p.nome + ' saiu do grupo', 'ok')
      recarrega()
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }
  async function passa(p: Pessoa): Promise<void> {
    const sim = await confirmar(p.nome + ' passa a cuidar do nome, da foto e de quem está no grupo.', {
      titulo: 'Passar a administração?',
      sim: 'Passar',
    })
    if (!sim) return
    try {
      await api('/api/grupos/' + d.id + '/dono', { method: 'PUT', body: { id: p.id } })
      aviso('Administração passada a ' + p.nome, 'ok')
      recarrega()
      carregaGrupos().catch(() => undefined)
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }
  return (
    <section className="grpsec" aria-labelledby="grpPesT">
      <h3 className="flb" id="grpPesT">
        Pessoas{' '}
        <span className="muted sm">
          ({d.pessoas.length} de {MAX_MEMBROS})
        </span>
      </h3>
      <ul className="sclul" id="grpPessoas">
        {d.pessoas.map((p) => (
          <li key={p.id} className="scllin">
            <button
              type="button"
              className="sclfoto"
              aria-label={'Perfil de ' + p.nome}
              title="Ver o perfil"
              onClick={(e) => abrePerfil(p.id, e.currentTarget)}
            >
              <Avatar p={p} />
            </button>
            <span className="sclnome">
              <b>{p.id === eu ? 'Você' : p.nome}</b>
              <span className="muted sm">{p.id === d.dono ? 'administra' : '@' + (p.login ?? '')}</span>
            </span>
            {admin && p.id !== eu && (
              <span className="sclacs">
                <button type="button" className="btn fant m" onClick={() => void passa(p)}>
                  Tornar admin
                </button>
                <button type="button" className="btn fant m" onClick={() => void tira(p)}>
                  Tirar
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function DetalhesDoGrupo({ gid, fechar }: Readonly<{ gid: number; fechar: () => void }>) {
  const eu = useApp((e) => e.eu?.id ?? 0)
  const [d, setD] = useState<Detalhe | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    setErro('')
    api<Detalhe>('/api/grupos/' + gid)
      .then(setD)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [gid])
  useEffect(carrega, [carrega])

  async function sai(): Promise<void> {
    if (!d) return
    const sozinho = d.pessoas.length <= 1
    const sim = await confirmar(
      sozinho
        ? 'Você é a última pessoa: o grupo e as mensagens somem.'
        : 'Você para de receber as mensagens. Para voltar, alguém do grupo precisa chamar você.',
      { titulo: 'Sair de ' + d.nome + '?', sim: 'Sair', perigo: true },
    )
    if (!sim) return
    try {
      await api('/api/grupos/' + gid + '/sair', { method: 'POST' })
      fechar()
      await abreGrupo(null)
      await carregaGrupos()
      aviso('Você saiu do grupo', 'ok')
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!d) return <CarregandoLista linhas={4} rotulo="Carregando o grupo" />
  return (
    <div className="grpjan">
      <div className="perfilcab">
        <Avatar p={d} tam="g" url={urlDoGrupo(d)} />
        <div className="perfilid">
          <b className="perfilnome">{d.nome}</b>
          <span className="muted sm">{d.pessoas.length} pessoas</span>
        </div>
      </div>
      <Pessoas d={d} eu={eu} recarrega={carrega} />
      {d.dono === eu && <Administra key={d.nome + (d.foto ?? '')} d={d} recarrega={carrega} />}
      <div className="linha">
        <button type="button" className="btn dang m" id="grpSai" onClick={() => void sai()}>
          Sair do grupo
        </button>
      </div>
    </div>
  )
}

export function abreDetalhesDoGrupo(gid: number, origem: Element | null): void {
  janela('Grupo', (fechar) => <DetalhesDoGrupo gid={gid} fechar={fechar} />, { origem })
}
