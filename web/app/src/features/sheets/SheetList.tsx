import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { useEffect, useState, type MouseEvent } from 'react'
import { IconeBusca } from '@/shared/ui/icons'
import { usePaginacao } from '@/shared/ui/pagination'
import { mensagemDeErro } from '@/shared/lib/api'
import { paginaFinal, paginaInicial } from '@/shared/state/pages'
import { importaFichaDoPdf } from './sheet-import'
import {
  campoLimpo,
  carregaFichas,
  conteudoDe,
  criaFicha,
  FICHA_TIPOS,
  formulaDaMesa,
  iconeDe,
  modeloDaMesa,
  useFichas,
  type FichaResumo,
} from './sheets'
import { lojaApp, salvarMesa, useApp, useVocab } from '@/shared/state/state'
import { inicial, norm } from '@/shared/lib/text'
import { escolherArquivos } from '@/shared/lib/transfer'
import { formulario } from '@/shared/forms/form'
import { aviso } from '@/shared/layers/layers'
import { abrirFicha } from './sheet'
import { tarefaLonga } from '@/shared/layers/task'

const VAZIA: FichaResumo[] = []

let buscaGuardada = ''

function Cartao({ f, mestre }: Readonly<{ f: FichaResumo; mestre: boolean }>) {
  const c = conteudoDe(f)
  const img = iconeDe(f, c)
  const barras = c.campos.filter((x) => x.tipo === 'barra' && x.max).slice(0, 2)
  const dono = mestre && !f.minha && f.dono ? 'de ' + f.dono + ' · ' : ''
  return (
    <button
      type="button"
      className="cad fxcard"
      data-ficha={f.id}
      onClick={(e) => abrirFicha(f, { origem: e.currentTarget })}
    >
      <span className="fxlava" aria-hidden="true">
        {img ? <img src={img} alt="" loading="lazy" /> : inicial(f.nome)}
      </span>
      <div className="cb">
        <b>{f.nome}</b>
        <p>
          {dono}
          {c.campos.length} campos
        </p>
        {barras.length > 0 && (
          <div className="ct2">
            {barras.map((x, i) => (
              <span key={x.rot + i} className="chip">
                {x.rot} {x.val || 0}/{x.max}
              </span>
            ))}
          </div>
        )}
      </div>
    </button>
  )
}

function Grupo({
  k,
  titulo,
  lista,
  mestre,
}: Readonly<{ k: string; titulo: string; lista: FichaResumo[]; mestre: boolean }>) {
  const { vmin } = useVocab()
  const pg = usePaginacao(
    'fichas:' + k,
    lista,
    24,
    titulo ? 'Páginas de ' + titulo.toLowerCase() : 'Páginas das ' + vmin('fichas'),
  )
  return (
    <section className="fxgrupo" aria-label={titulo || undefined} data-monta>
      {titulo && (
        <h3 className="fxgtit">
          {titulo}
          <span className="chip">{lista.length}</span>
        </h3>
      )}
      <div className="cadgrid">
        {pg.itens.map((f) => (
          <Cartao key={f.id} f={f} mestre={mestre} />
        ))}
      </div>
      {pg.nav}
    </section>
  )
}

function editarModelo(): void {
  const mesa = lojaApp.get().mesaBruta
  formulario(
    'Modelo da ficha',
    [
      {
        k: 'formula',
        rot: 'Rolagem ao clicar num número',
        dica: '{v} vira o valor do campo. Ex.: 1d20+{v}. Vazio, o clique não rola nada. Campo cujo valor já é uma rolagem (d10+d12) rola o próprio valor.',
      },
      {
        k: 'campos',
        rot: 'Campos',
        tipo: 'grupo',
        um: 'campo',
        novo: () => ({ sec: '', rot: '', tipo: 'texto' }),
        campos: [
          { k: 'sec', rot: 'Seção' },
          { k: 'rot', rot: 'Rótulo' },
          { k: 'tipo', rot: 'Tipo', tipo: 'sel', ops: FICHA_TIPOS },
        ],
      },
    ],
    { formula: formulaDaMesa(mesa), campos: modeloDaMesa(mesa) },
    {
      salvar: (w) => {
        const campos = (Array.isArray(w.campos) ? w.campos : [])
          .map((x) => {
            const y = campoLimpo(x)
            return { sec: y.sec, rot: y.rot, tipo: y.tipo }
          })
          .filter((x) => x.rot)
        salvarMesa({ fichaFormula: String(w.formula ?? '').trim(), fichaModelo: campos })
        aviso('Modelo salvo. Vale para as próximas fichas.', 'ok')
      },
    },
  )
}

export function FichasDaMesa({ cid, mestre }: Readonly<{ cid: number; mestre: boolean }>) {
  const { Vm, vmin } = useVocab()
  const carregado = useFichas((e) => e.cid === cid && e.carregado)
  const lista = useFichas((e) => (e.cid === cid ? e.lista : VAZIA))
  const mesa = useApp((e) => e.mesaBruta)
  const [busca, setBusca] = useState(buscaGuardada)
  const [criando, setCriando] = useState(false)

  useEffect(() => {
    void carregaFichas(cid, true)
  }, [cid])

  function procura(v: string): void {
    buscaGuardada = v
    setBusca(v)
    ;['pj', 'npc', 'minhas'].forEach((k) => paginaInicial('fichas:' + k))
  }

  async function nova(e: MouseEvent<HTMLButtonElement>): Promise<void> {
    const origem = e.currentTarget
    setCriando(true)
    try {
      const f = await criaFicha(
        cid,
        'Novo personagem',
        modeloDaMesa(mesa).map((x) => campoLimpo(x)),
        !mestre,
      )
      paginaFinal(mestre ? 'fichas:npc' : 'fichas:minhas')
      abrirFicha(f, { editar: true, origem })
    } catch (err) {
      aviso(mensagemDeErro(err), 'erro')
    } finally {
      setCriando(false)
    }
  }

  async function importa(): Promise<void> {
    const [arq] = await escolherArquivos({ aceita: 'application/pdf,.pdf', um: true })
    if (!arq) return
    const h = tarefaLonga('Importando a ' + vmin('ficha'), 'Lendo ' + arq.name + '…')
    const r = await importaFichaDoPdf(cid, arq, (t) => h.passo(t, null))
    const f = r.ficha
    h.fim(r.msg, r.tipo, null, f ? () => abrirFicha(f, { editar: true }) : undefined)
  }

  const q = norm(busca.trim())
  const achadas = q ? lista.filter((f) => norm(f.nome).includes(q)) : lista
  const grupos: { k: string; titulo: string; lista: FichaResumo[] }[] = []
  if (mestre) {
    const pj = achadas.filter((f) => f.jogador)
    const npc = achadas.filter((f) => !f.jogador)
    if (pj.length) grupos.push({ k: 'pj', titulo: Vm('personagens'), lista: pj })
    if (npc.length) grupos.push({ k: 'npc', titulo: Vm('npcs'), lista: npc })
  } else if (achadas.length) {
    grupos.push({ k: 'minhas', titulo: '', lista: achadas })
  }

  let corpo
  if (!carregado) corpo = <CarregandoLista />
  else if (!lista.length)
    corpo = <Vazio chave="fichas">Nenhuma {vmin('ficha')} ainda. Crie uma ou importe um PDF.</Vazio>
  else if (!achadas.length) corpo = <p className="empty">Nenhuma {vmin('ficha')} com esse nome.</p>
  else corpo = grupos.map((g) => <Grupo key={g.k} k={g.k} titulo={g.titulo} lista={g.lista} mestre={mestre} />)

  return (
    <>
      <p className="lead" data-monta>
        {mestre
          ? 'Você vê as ' +
            vmin('fichas') +
            ' de todo mundo. Cada ' +
            vmin('jogador') +
            ' vê só as dele. Abra uma ' +
            vmin('ficha') +
            ' para entregá-la a alguém da ' +
            vmin('mesa') +
            ' e pôr o ' +
            vmin('token') +
            ' no ' +
            vmin('mapa') +
            '.'
          : 'Só você e o ' + vmin('mestre') + ' veem as suas ' + vmin('fichas') + '.'}
      </p>
      <div className="addrow" data-monta>
        <button
          type="button"
          className="btn"
          id="fxNova"
          disabled={criando}
          aria-busy={criando || undefined}
          onClick={(e) => {
            void nova(e)
          }}
        >
          + {Vm('ficha')}
        </button>
        <button
          type="button"
          className="btn sec"
          id="fxPdf"
          onClick={() => {
            void importa()
          }}
        >
          Importar de PDF
        </button>
        {mestre && (
          <button type="button" className="btn sec" id="fxModelo" onClick={editarModelo}>
            Modelo da {vmin('ficha')}
          </button>
        )}
        {mestre && (
          <button
            type="button"
            className="btn sec"
            id="fxLivros"
            onClick={() => {
              import('./sheets-from-books-window').then((m) => m.abrirFichaLivros()).catch(() => undefined)
            }}
          >
            Montar pelos livros
          </button>
        )}
      </div>
      <p className="sm muted m0 mt-2" data-monta>
        O PDF funciona melhor com ficha preenchível.
      </p>
      <div className="sfield fxbusca mt-4" data-monta>
        <IconeBusca />
        <input
          id="fxBusca"
          type="search"
          value={busca}
          placeholder={'Buscar ' + vmin('ficha') + ' pelo nome'}
          aria-label={'Buscar ' + vmin('ficha') + ' pelo nome'}
          autoComplete="off"
          onChange={(e) => procura(e.target.value)}
        />
      </div>
      <div id="fxList" className="mt-4">
        {corpo}
      </div>
    </>
  )
}
