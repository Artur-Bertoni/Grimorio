import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, janela } from '@/shared/layers/layers'
import { catalogoDeConquistas, Insignia, nomeDoNivel, Pontos } from '@/shared/ui/badges'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'

/* ---------- DADOS ---------- */

export type Conquista = { id: string; valor: number; nivel: number; limiares: number[]; unica?: boolean }

export type MinhasConquistas = {
  conquistas: Conquista[]
  insignias: string[]
  esconde: boolean
  maximo: number
  novas: { id: string; nivel: number }[]
}

const NUM = new Intl.NumberFormat('pt-BR')

function andamento(c: Conquista): { texto: string; pc: number } {
  if (c.unica) return { texto: c.nivel > 0 ? 'Obrigado por apoiar o Grimório' : '', pc: c.nivel > 0 ? 100 : 0 }
  if (c.nivel >= 3) return { texto: NUM.format(c.valor) + ' · ouro alcançado', pc: 100 }
  const proximo = c.limiares[c.nivel] ?? 1
  const falta = Math.max(1, proximo - c.valor)
  const pc = Math.max(0, Math.min(100, Math.round((c.valor * 100) / proximo)))
  return {
    texto:
      NUM.format(c.valor) +
      ' de ' +
      NUM.format(proximo) +
      ' · ' +
      (falta === 1 ? 'falta 1' : 'faltam ' + NUM.format(falta)) +
      ' para ' +
      nomeDoNivel(c.nivel + 1).toLowerCase(),
    pc,
  }
}

/* ---------- TELA ---------- */

function Item({
  c,
  escolhida,
  cheias,
  ocupado,
  nova,
  muda,
}: Readonly<{
  c: Conquista
  escolhida: boolean
  cheias: boolean
  ocupado: boolean
  nova: boolean
  muda: (v: boolean) => void
}>) {
  const info = catalogoDeConquistas()[c.id]
  if (!info) return null
  const a = andamento(c)
  const nivel = c.nivel > 0 ? nomeDoNivel(c.nivel, info.unica) : 'Ainda não conquistada'
  return (
    <li className={'cqitem n' + c.nivel + (escolhida ? ' escolhida' : '')} data-cq={c.id}>
      <Insignia id={c.id} nivel={c.nivel} tam="g" rotulo={false} />
      <div className="cqtx">
        <b className="cqnome">
          {info.nome}
          {nova && <span className="chip cqnova">nova</span>}
        </b>
        <span className="muted sm">{info.oque}</span>
        <span className="cqnivel">
          {!info.unica && <Pontos nivel={c.nivel} />}
          <span className="sm">{nivel}</span>
        </span>
        <span className="cqbarra" aria-hidden="true" style={{ '--pc': a.pc + '%' } as CSSProperties}>
          <i />
        </span>
        <span className="sm muted">{a.texto}</span>
        <label className="cqmarca">
          <input
            type="checkbox"
            id={'cq-' + c.id}
            checked={escolhida}
            disabled={ocupado || c.nivel < 1 || (!escolhida && cheias)}
            onChange={(e) => muda(e.target.checked)}
          />
          <span>
            {'No perfil'}
            <span className="sr-only"> · {info.nome}</span>
          </span>
        </label>
      </div>
    </li>
  )
}

export function Conquistas({ aoMudar }: Readonly<{ aoMudar?: () => void }> = {}) {
  const [r, setR] = useState<MinhasConquistas | null>(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [novas, setNovas] = useState<Set<string>>(() => new Set())

  const carrega = useCallback(() => {
    setErro('')
    api<MinhasConquistas>('/api/eu/conquistas')
      .then((x) => {
        if (x.novas.length) {
          setNovas(new Set(x.novas.map((n) => n.id)))
          api('/api/eu/conquistas/avisadas', { method: 'POST' }).catch(() => undefined)
        }
        setR(x)
      })
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [])
  useEffect(carrega, [carrega])

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!r) return <CarregandoLista linhas={4} rotulo="Carregando as conquistas" />
  const atual = r

  function grava(corpo: { insignias?: string[]; esconde?: boolean }): void {
    const antes = atual
    setR({ ...atual, ...corpo })
    setOcupado(true)
    api<MinhasConquistas>('/api/eu/conquistas', { method: 'PUT', body: corpo })
      .then((x) => {
        setR(x)
        aoMudar?.()
      })
      .catch((e: unknown) => {
        setR(antes)
        aviso(mensagemDeErro(e), 'erro')
      })
      .finally(() => setOcupado(false))
  }

  function marca(id: string, v: boolean): void {
    const l = atual.insignias.filter((x) => x !== id)
    grava({ insignias: v ? [...l, id] : l })
  }

  const niveis = new Map(atual.conquistas.map((c) => [c.id, c.nivel]))
  const alguma = atual.conquistas.some((c) => c.nivel > 0)
  const cheias = atual.insignias.length >= atual.maximo

  return (
    <>
      <div className="fld form" data-monta>
        <h3 className="flb">No seu perfil</h3>
        {atual.insignias.length > 0 ? (
          <ul className="cqescolhidas" aria-label="Insígnias escolhidas">
            {atual.insignias.map((id) => (
              <li key={id}>
                <Insignia id={id} nivel={niveis.get(id) ?? 0} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="sm muted m0">
            {alguma
              ? 'Marque até ' + atual.maximo + ' insígnias abaixo para mostrar no seu perfil.'
              : 'As insígnias aparecem conforme você joga, mestra e conversa no Grimório.'}
          </p>
        )}
        <label className="sw">
          <input
            type="checkbox"
            role="switch"
            id="cqEsconde"
            checked={atual.esconde}
            disabled={ocupado}
            aria-describedby="cqEscondeD"
            onChange={(e) => grava({ esconde: e.target.checked })}
          />
          <span>Esconder as insígnias do perfil</span>
          <span className="dica" id="cqEscondeD">
            {atual.insignias.length + ' de ' + atual.maximo + ' escolhidas.'}
          </span>
        </label>
      </div>
      <ul className="cqlista" aria-label="Conquistas">
        {atual.conquistas.map((c) => (
          <Item
            key={c.id}
            c={c}
            escolhida={atual.insignias.includes(c.id)}
            cheias={cheias}
            ocupado={ocupado}
            nova={novas.has(c.id)}
            muda={(v) => marca(c.id, v)}
          />
        ))}
      </ul>
    </>
  )
}

/* ---------- JANELA ---------- */

export function abreConquistas(origem?: Element | null, aoFechar?: () => void): void {
  let mudou = false
  janela(
    'Conquistas',
    () => (
      <Conquistas
        aoMudar={() => {
          mudou = true
        }}
      />
    ),
    {
      origem,
      larga: true,
      classe: 'cqjanela',
      aoFechar: () => {
        if (mudou) aoFechar?.()
      },
    },
  )
}
