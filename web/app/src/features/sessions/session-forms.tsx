import { doSite } from '@/shared/i18n/site'
import { t as traduz } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { navega } from '@/shared/navigation/navigation'
import { pessoasDoElenco } from '@/features/cast/cast-people'
import { EL, novaPessoa, type TipoElenco } from '@/features/cast/cast-state'
import { useFichas } from '@/features/sheets/sheets'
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
  if (!ops.some(([v]) => v === cor)) ops.push([cor, traduz('cor atual')])
  formulario<{ nome: string; cor: string }>(
    (atual ? traduz('Editar') + ' ' : traduz('Novo') + ' ') + V('territorio').toLowerCase(),
    [
      {
        k: 'nome',
        rot: traduz('Nome'),
        obrig: true,
        ph: traduz('um lugar, um ato, um grupo de {{x}}', { x: V('cenas').toLowerCase() }),
        larg: 'mg',
      },
      { k: 'cor', rot: traduz('Cor'), tipo: 'sel', ops, larg: 'p' },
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
              aviso(traduz('Mova ou remova as {{x}} dele primeiro', { x: V('cenas').toLowerCase() }), 'aviso')
              return
            }
            comDesfazer(traduz('{{territorio}} removido', { territorio: Vm('territorio') }), () => {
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
  const elenco = useGuia((e) => e.guia?.elenco)
  const fichas = useFichas((e) => e.lista)
  const soltas = tp === 'npcs' && elenco ? pessoasDoElenco(elenco, fichas).npcs.filter((p) => !p.item) : []
  const todos = [...(elenco?.[tp] ?? []), ...soltas.map((p): ItemElenco => ({ id: p.chave, nome: p.nome }))]
  const dentro = useGuia((e) => idsDa(sessaoDe(e.guia, sid), tp).join('\n'))
  const ids = new Set(dentro.split('\n'))
  const visiveis = todos.filter((x: ItemElenco) => !ids.has(x.id))

  function poe(x: ItemElenco): void {
    const ficha = soltas.find((p) => p.chave === x.id)?.ficha
    poeNaSessao(sid, tp, ficha ? novaPessoa('npcs', x.nome, ficha.id).id : x.id)
    aviso(traduz('Adicionado'), 'ok')
  }

  function novo(alvo: HTMLElement): void {
    fechar()
    void editarElenco(tp, null, { origem: alvo, aoCriar: (x) => poeNaSessao(sid, tp, x.id) })
  }

  return (
    <>
      <div className="addrow mb-3">
        <button type="button" className="btn" id="asNovo" onClick={(e) => novo(e.currentTarget)}>
          {traduz('Criar novo')}
        </button>
      </div>
      {visiveis.length ? (
        <>
          <span className="flb">{traduz('Já no elenco')}</span>
          <div className="libgrid mt-2">
            {visiveis.map((x) => (
              <button key={x.id} type="button" className="libit" data-add={x.id} onClick={() => poe(x)}>
                {x.nome}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="muted sm">
          {traduz('Tudo que está no elenco já faz parte desta {{sessao}}.', { sessao: vmin('sessao') })}
        </p>
      )}
    </>
  )
}

export function adicionarNaSessao(sid: string, tp: TipoElenco, origem?: Element | null): void {
  const { V } = vocabAgora()
  const um = V(EL[tp].voc).toLowerCase()
  janela(
    traduz('Adicionar {{um}} à {{x}}', { um, x: V('sessao').toLowerCase() }),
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
        {frase(traduz('A <1>{{Um}} {{numero}}</1> vai ser marcada como encerrada.', { Um, numero }), [
          (x) => <b>{x}</b>,
        ])}
        {pend.length > 0 && (
          <>
            {' '}
            {traduz('O que não foi marcado como feito passa para')}{' '}
            {prox ? (
              <>
                a{' '}
                <b>
                  {Um} {prox.numero} · {prox.titulo}
                </b>
              </>
            ) : (
              <>{frase(traduz('uma <1>{{Um}} {{numero}}</1> nova', { Um, numero: numero + 1 }), [(x) => <b>{x}</b>])}</>
            )}
            {traduz(', na mesma ordem.')}
          </>
        )}
      </p>
      {pend.length ? (
        <div className="fld mt-4">
          <span className="flb">
            {traduz('Passam adiante {{n}} de {{n2}}', { n: pend.length, n2: s.cenas.length })}
          </span>
          <ul className="fl">
            {pend.map((c) => (
              <li key={c.id}>
                <b className="forte">{txt(c.n)}</b> · {txt(c.titulo)}
              </li>
            ))}
          </ul>
          <p className="sm muted">
            {traduz('Os {{territorios}} delas vão junto, e o elenco desta {{sessao}} fica disponível lá também.', {
              territorios: vmin('territorios'),
              sessao: vmin('sessao'),
            })}
          </p>
        </div>
      ) : (
        <p className="sm muted mt-3">
          {traduz('Todas as {{n}} {{cenas}} estão feitas. Nada passa adiante.', {
            n: s.cenas.length,
            cenas: vmin('cenas'),
          })}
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
          {traduz('Encerrar')}
        </button>
        <button type="button" className="btn sec" id="encNo" onClick={fechar}>
          {traduz('Cancelar')}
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
        {traduz('{{Um}} {{numero}} encerrada.', { Um, numero: r.numero })}
        {r.prox !== null && <> {traduz('Você está agora na {{Um}} {{prox}}.', { Um, prox: r.prox })}</>}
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
        <span className="flb">{traduz('Resumo para os {{jogadores}}', { jogadores: vmin('jogadores') })}</span>
        <p className="sm muted">
          {traduz('É o que eles leem na {{mesa}} para lembrar o que aconteceu.', { mesa: Vm('mesa') })}
        </p>
        <div className="addrow">
          <button type="button" className="btn" id="encRes" onClick={escreve}>
            {traduz('Escrever o resumo agora')}
          </button>
          <button type="button" className="btn sec" id="encDep" onClick={fechar}>
            {traduz('Depois')}
          </button>
        </div>
      </div>
      {r.apoio && (
        <p className="sm muted mt-4">
          {frase(traduz('Se o Grimório está ajudando a sua mesa, <1>considere apoiar o projeto</1>.'), [
            (x) => (
              <a className="dourado" href={doSite('/sobre#apoie')} target="_blank" rel="noopener">
                {x}
              </a>
            ),
          ])}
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
      {
        titulo: traduz('{{cenas}} que passaram adiante', { cenas: Vm('cenas') }),
        itens: r.pend.map((c) => txt(c.n) + ' · ' + txt(c.titulo)),
      },
      { titulo: traduz('{{territorios}} levados junto', { territorios: Vm('territorios') }), itens: r.movTerr },
    ].filter((b) => b.itens.length),
  }
  janela(traduz('{{sessao}} encerrada', { sessao: Vm('sessao') }), (fechar) => <Encerrada r={res} fechar={fechar} />)
}

export function mostraEncerrada(apoio: boolean): void {
  const { Vm } = vocabAgora()
  const r: Resultado = {
    numero: 3,
    titulo: '',
    prox: 4,
    apoio,
    blocos: [
      {
        titulo: traduz('{{cenas}} que passaram adiante', { cenas: Vm('cenas') }),
        itens: [traduz('2 · A emboscada na ponte')],
      },
    ],
  }
  janela(traduz('{{sessao}} encerrada', { sessao: Vm('sessao') }), (fechar) => <Encerrada r={r} fechar={fechar} />)
}

export function encerrarSessao(sid: string, origem?: Element | null): void {
  const s = sessaoDe(lojaGuia.get().guia, sid)
  if (!s) return
  const { V } = vocabAgora()
  janela(
    traduz('Encerrar {{x}} {{Number}}', { x: V('sessao').toLowerCase(), Number: Number(s.numero) || 0 }),
    (fechar) => <Confirma s={s} fechar={fechar} ok={() => aplica(sid)} />,
    { origem },
  )
}
