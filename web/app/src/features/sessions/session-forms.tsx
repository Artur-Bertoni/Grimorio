import { navega } from '@/shared/navigation/navigation'
import { EL, type TipoElenco } from '@/features/cast/cast-state'
import { lojaGuia, mudaGuia, useGuia, type ItemElenco, type SessaoGuia } from '@/shared/state/guide'
import { uid } from '@/shared/lib/paths'
import { encerra, mudaSessao, sessaoDe, territoriosDe, txt, type Territorio } from './session-state'
import { CORES_T } from './session-list'
import { lojaApp, marcaTourVisto, tourVisto, useVocab, vocabAgora } from '@/shared/state/state'
import { pedeResumo } from './summaries'
import { comDesfazer } from '@/shared/state/undo'
import { aviso, janela } from '@/shared/layers/layers'
import { editarElenco } from '@/features/cast/cast-forms'
import { formulario } from '@/shared/forms/form'

/* ---------- TERRITORIO ---------- */

export function editarTerritorio(sid: string, tid: string | null, origem?: Element | null): void {
  const s = sessaoDe(lojaGuia.get().guia, sid)
  if (!s) return
  const { V, Vm } = vocabAgora()
  const terrs = territoriosDe(s)
  const atual = tid ? terrs.find((x) => x.id === tid) : undefined
  const cor = atual?.cor ?? CORES_T[terrs.length % CORES_T.length]?.[0] ?? ''
  const ops: [string, string][] = [...CORES_T]
  if (!ops.some(([v]) => v === cor)) ops.push([cor, 'cor atual'])
  formulario<{ nome: string; cor: string }>(
    (atual ? 'Editar ' : 'Novo ') + V('territorio').toLowerCase(),
    [
      {
        k: 'nome',
        rot: 'Nome',
        obrig: true,
        ph: 'um lugar, um ato, um grupo de ' + V('cenas').toLowerCase(),
        larg: 'mg',
      },
      { k: 'cor', rot: 'Cor', tipo: 'sel', ops, larg: 'p' },
    ],
    { nome: atual?.nome ?? '', cor },
    {
      origem,
      salvar: (w) => {
        const nome = String(w.nome).trim()
        mudaSessao(sid, (x) => {
          const lista = territoriosDe(x)
          if (!atual) return { ...x, territorios: [...lista, { id: uid('t'), nome, cor: w.cor }] }
          return {
            ...x,
            territorios: lista.map((t) => {
              if (t.id !== atual.id) return t
              const { padrao: _padrao, ...resto } = t
              return { ...resto, nome, cor: w.cor }
            }),
          }
        })
      },
      remover: atual
        ? () => {
            const agora = sessaoDe(lojaGuia.get().guia, sid)
            if (agora?.cenas.some((c) => c.territorio === atual.id)) {
              aviso('Mova ou remova as ' + V('cenas').toLowerCase() + ' dele primeiro', 'aviso')
              return
            }
            comDesfazer(Vm('territorio') + ' removido', () => {
              mudaSessao(sid, (x) => ({
                ...x,
                territorios: territoriosDe(x).filter((t: Territorio) => t.id !== atual.id),
              }))
            })
          }
        : undefined,
    },
  )
}

/* ---------- ADICIONAR DO ELENCO ---------- */

function idsDa(s: SessaoGuia | null, tp: TipoElenco): string[] {
  const k = EL[tp].ids
  const v = k && s ? s[k] : null
  return Array.isArray(v) ? (v as string[]) : []
}

function poeNaSessao(sid: string, tp: TipoElenco, id: string): void {
  const k = EL[tp].ids
  if (!k) return
  mudaSessao(sid, (s) => (idsDa(s, tp).includes(id) ? s : { ...s, [k]: [...idsDa(s, tp), id] }))
}

export function tiraDaSessao(sid: string, tp: TipoElenco, id: string): void {
  const k = EL[tp].ids
  if (!k) return
  mudaSessao(sid, (s) => ({ ...s, [k]: idsDa(s, tp).filter((x) => x !== id) }))
}

function Adicionar({ sid, tp, fechar }: Readonly<{ sid: string; tp: TipoElenco; fechar: () => void }>) {
  const { vmin } = useVocab()
  const todos = useGuia((e) => e.guia?.elenco[tp] ?? [])
  const dentro = useGuia((e) => idsDa(sessaoDe(e.guia, sid), tp).join('\n'))
  const ids = new Set(dentro.split('\n'))
  const visiveis = todos.filter((x: ItemElenco) => !ids.has(x.id))

  function poe(x: ItemElenco): void {
    poeNaSessao(sid, tp, x.id)
    aviso('Adicionado', 'ok')
  }

  function novo(alvo: HTMLElement): void {
    fechar()
    void editarElenco(tp, null, { origem: alvo, aoCriar: (x) => poeNaSessao(sid, tp, x.id) })
  }

  return (
    <>
      <div className="addrow mb-3">
        <button type="button" className="btn" id="asNovo" onClick={(e) => novo(e.currentTarget)}>
          Criar novo
        </button>
      </div>
      {visiveis.length ? (
        <>
          <span className="flb">Já no elenco</span>
          <div className="libgrid mt-2">
            {visiveis.map((x) => (
              <button key={x.id} type="button" className="libit" data-add={x.id} onClick={() => poe(x)}>
                {x.nome}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="muted sm">Tudo que está no elenco já faz parte desta {vmin('sessao')}.</p>
      )}
    </>
  )
}

export function adicionarNaSessao(sid: string, tp: TipoElenco, origem?: Element | null): void {
  const { V } = vocabAgora()
  const um = V(EL[tp].voc).toLowerCase()
  janela(
    'Adicionar ' + um + ' à ' + V('sessao').toLowerCase(),
    (fechar) => <Adicionar sid={sid} tp={tp} fechar={fechar} />,
    { origem },
  )
}

/* ---------- ENCERRAR ---------- */

function hoje(): string {
  const d = new Date()
  return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear()
}

function Confirma({ s, fechar, ok }: Readonly<{ s: SessaoGuia; fechar: () => void; ok: () => void }>) {
  const { Vm, vmin } = useVocab()
  const Um = Vm('sessao')
  const g = lojaGuia.get().guia
  const pend = s.cenas.filter((c) => !c.feito)
  const numero = Number(s.numero) || 0
  const prox = g?.sessoes.find((x) => Number(x.numero) === numero + 1) ?? null
  return (
    <>
      <p className="lead">
        A{' '}
        <b>
          {Um} {numero}
        </b>{' '}
        vai ser marcada como encerrada.
        {pend.length > 0 && (
          <>
            {' '}
            O que não foi marcado como feito passa para{' '}
            {prox ? (
              <>
                a{' '}
                <b>
                  {Um} {prox.numero} · {prox.titulo}
                </b>
              </>
            ) : (
              <>
                uma{' '}
                <b>
                  {Um} {numero + 1}
                </b>{' '}
                nova
              </>
            )}
            , na mesma ordem.
          </>
        )}
      </p>
      {pend.length ? (
        <div className="fld mt-4">
          <span className="flb">
            Passam adiante {pend.length} de {s.cenas.length}
          </span>
          <ul className="fl">
            {pend.map((c) => (
              <li key={c.id}>
                <b className="forte">{txt(c.n)}</b> · {txt(c.titulo)}
              </li>
            ))}
          </ul>
          <p className="sm muted">
            Os {vmin('territorios')} delas vão junto, e o elenco desta {vmin('sessao')} fica disponível lá também.
          </p>
        </div>
      ) : (
        <p className="sm muted mt-3">
          Todas as {s.cenas.length} {vmin('cenas')} estão feitas. Nada passa adiante.
        </p>
      )}
      <div className="addrow mt-4">
        <button
          type="button"
          className="btn"
          id="encOk"
          onClick={() => {
            fechar()
            ok()
          }}
        >
          Encerrar
        </button>
        <button type="button" className="btn sec" id="encNo" onClick={fechar}>
          Cancelar
        </button>
      </div>
    </>
  )
}

type Resultado = {
  numero: number
  titulo: string
  prox: number | null
  blocos: { titulo: string; itens: string[] }[]
  apoio: boolean
}

function Encerrada({ r, fechar }: Readonly<{ r: Resultado; fechar: () => void }>) {
  const { Vm, vmin } = useVocab()
  const Um = Vm('sessao')
  function escreve(): void {
    fechar()
    const cid = lojaApp.get().cid
    pedeResumo({ n: r.numero, titulo: r.titulo, data: hoje(), texto: '' })
    if (cid !== null) navega({ tela: 'campanha', cid, view: 'mesa', sub: 'resumos', extra: '' })
  }
  return (
    <>
      <p className="lead">
        {Um} {r.numero} encerrada.
        {r.prox !== null && (
          <>
            {' '}
            Você está agora na {Um} {r.prox}.
          </>
        )}
      </p>
      {r.blocos.map((b) => (
        <div key={b.titulo} className="fld mt-3">
          <span className="flb">
            {b.titulo} ({b.itens.length})
          </span>
          <ul className="fl">
            {b.itens.map((x, i) => (
              <li key={i} /* NOSONAR */>{x}</li>
            ))}
          </ul>
        </div>
      ))}
      <div className="fld mt-4">
        <span className="flb">Resumo para os {vmin('jogadores')}</span>
        <p className="sm muted">É o que eles leem na {Vm('mesa')} para lembrar o que aconteceu.</p>
        <div className="addrow">
          <button type="button" className="btn" id="encRes" onClick={escreve}>
            Escrever o resumo agora
          </button>
          <button type="button" className="btn sec" id="encDep" onClick={fechar}>
            Depois
          </button>
        </div>
      </div>
      {r.apoio && (
        <p className="sm muted mt-4">
          Se o Grimório está ajudando a sua mesa,{' '}
          <a className="dourado" href="/sobre#apoie" target="_blank" rel="noopener">
            considere apoiar o projeto
          </a>
          .
        </p>
      )}
    </>
  )
}

function aplica(sid: string): void {
  const g = lojaGuia.get().guia
  const cid = lojaApp.get().cid
  if (!g || cid === null) return
  const { Vm } = vocabAgora()
  const r = encerra(g, sid, Vm)
  const s = sessaoDe(g, sid)
  if (!r || !s) return
  mudaGuia(() => r.guia)
  if (r.prox) navega({ tela: 'campanha', cid, view: 'sessao', sub: r.prox.id, extra: '' })
  else navega({ tela: 'campanha', cid, view: 'sessoes', sub: '', extra: '' })
  const encerradas = r.guia.sessoes.filter((x) => x.status === 'encerrada').length
  const apoio = encerradas >= 3 && !tourVisto('aviso-apoio')
  if (apoio) marcaTourVisto('aviso-apoio')
  const res: Resultado = {
    numero: Number(s.numero) || 0,
    titulo: s.titulo,
    prox: r.prox ? Number(r.prox.numero) || 0 : null,
    apoio,
    blocos: [
      { titulo: Vm('cenas') + ' que passaram adiante', itens: r.pend.map((c) => txt(c.n) + ' · ' + txt(c.titulo)) },
      { titulo: Vm('territorios') + ' levados junto', itens: r.movTerr },
    ].filter((b) => b.itens.length),
  }
  janela(Vm('sessao') + ' encerrada', (fechar) => <Encerrada r={res} fechar={fechar} />)
}

export function mostraEncerrada(apoio: boolean): void {
  const { Vm } = vocabAgora()
  const r: Resultado = {
    numero: 3,
    titulo: '',
    prox: 4,
    apoio,
    blocos: [{ titulo: Vm('cenas') + ' que passaram adiante', itens: ['2 · A emboscada na ponte'] }],
  }
  janela(Vm('sessao') + ' encerrada', (fechar) => <Encerrada r={r} fechar={fechar} />)
}

export function encerrarSessao(sid: string, origem?: Element | null): void {
  const s = sessaoDe(lojaGuia.get().guia, sid)
  if (!s) return
  const { V } = vocabAgora()
  janela(
    'Encerrar ' + V('sessao').toLowerCase() + ' ' + (Number(s.numero) || 0),
    (fechar) => <Confirma s={s} fechar={fechar} ok={() => aplica(sid)} />,
    { origem },
  )
}
