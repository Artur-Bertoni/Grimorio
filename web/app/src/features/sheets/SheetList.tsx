import { t as traduz } from '@/shared/i18n/i18n'
import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { useEffect, useState } from 'react'
import { IconeBusca } from '@/shared/ui/icons'
import { BotaoMais } from '@/shared/ui/item-menu'
import { usePaginacao } from '@/shared/ui/pagination'
import { mensagemDeErro } from '@/shared/lib/api'
import { paginaFinal, paginaInicial } from '@/shared/state/pages'
import { importaFichaDoPdf } from './sheet-import'
import {
  campoLimpo,
  carregaFichas,
  apagaFicha,
  conteudoDe,
  criaFicha,
  iconeDe,
  modeloDaMesa,
  useFichas,
  type FichaResumo,
} from './sheets'
import { useApp, useVocab } from '@/shared/state/state'
import { inicial, norm } from '@/shared/lib/text'
import { escolherArquivos } from '@/shared/lib/transfer'
import { aviso, menu } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { abrirFicha } from './sheet-window'
import { tarefaLonga } from '@/shared/layers/task'

const VAZIA: FichaResumo[] = []

let buscaGuardada = ''

async function apagar(cid: number, f: FichaResumo): Promise<void> {
  const sim = await confirmar(traduz('Não dá para desfazer.'), {
    titulo: traduz('Apagar “{{nome}}”?', { nome: f.nome }),
    sim: traduz('Apagar a ficha'),
    perigo: true,
  })
  if (!sim) return
  try {
    await apagaFicha(cid, f.id)
    aviso(traduz('Ficha apagada'), 'ok')
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
  }
}

function Cartao({ cid, f }: Readonly<{ cid: number; f: FichaResumo }>) {
  const c = conteudoDe(f)
  const img = iconeDe(f, c)
  const barras = c.campos.filter((x) => x.tipo === 'barra' && x.max).slice(0, 2)
  return (
    <article className="cad fxcard">
      <span className="fxlava" aria-hidden="true">
        {img ? <img src={img} alt="" loading="lazy" /> : inicial(f.nome)}
      </span>
      <div className="cb">
        <b>
          <button
            type="button"
            className="cadabre"
            data-ficha={f.id}
            onClick={(e) => abrirFicha(f, { origem: e.currentTarget.closest('article') })}
          >
            {f.nome}
          </button>
        </b>
        <p>{c.campos.length === 1 ? traduz('1 campo') : traduz('{{n}} campos', { n: c.campos.length })}</p>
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
      <BotaoMais
        nome={f.nome}
        className="fxmais"
        data-fxmais={f.id}
        acoes={[
          {
            rotulo: traduz('Editar'),
            dica: traduz('Nome e ícone'),
            faz: (a) => abrirFicha(f, { editar: true, origem: a.closest('article') }),
          },
          { rotulo: traduz('Apagar'), perigo: true, faz: () => void apagar(cid, f) },
        ]}
      />
    </article>
  )
}

function Lista({ cid, lista }: Readonly<{ cid: number; lista: FichaResumo[] }>) {
  const { vmin } = useVocab()
  const pg = usePaginacao('fichas:minhas', lista, 24, traduz('Páginas das {{fichas}}', { fichas: vmin('fichas') }))
  return (
    <section className="fxgrupo" data-monta>
      <div className="cadgrid">
        {pg.itens.map((f) => (
          <Cartao key={f.id} cid={cid} f={f} />
        ))}
      </div>
      {pg.nav}
    </section>
  )
}

export function MinhasFichas({ cid }: Readonly<{ cid: number }>) {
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
    paginaInicial('fichas:minhas')
  }

  async function nova(origem: HTMLElement): Promise<void> {
    setCriando(true)
    try {
      const f = await criaFicha(
        cid,
        traduz('Novo personagem'),
        modeloDaMesa(mesa).map((x) => campoLimpo(x)),
        true,
      )
      paginaFinal('fichas:minhas')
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
    const h = tarefaLonga(
      traduz('Importando a {{ficha}}', { ficha: vmin('ficha') }),
      traduz('Lendo {{name}}…', { name: arq.name }),
    )
    const r = await importaFichaDoPdf(cid, arq, (t) => h.passo(t, null))
    const f = r.ficha
    h.fim(r.msg, r.tipo, null, f ? () => abrirFicha(f, { editar: true }) : undefined)
  }

  function escolheCriar(ancora: HTMLElement): void {
    const itens = [
      { valor: 'branco', rotulo: traduz('Em branco'), dica: traduz('Com os campos do modelo') },
      {
        valor: 'pdf',
        rotulo: traduz('De um PDF'),
        dica: traduz('Funciona melhor com {{ficha}} preenchível', { ficha: vmin('ficha') }),
      },
    ]
    menu(
      ancora,
      traduz('Criar {{ficha}}', { ficha: vmin('ficha') }),
      itens,
      (v) => {
        if (v === 'branco') void nova(ancora)
        else void importa()
      },
      { alinha: 'esquerda' },
    )
  }

  const q = norm(busca.trim())
  const achadas = q ? lista.filter((f) => norm(f.nome).includes(q)) : lista

  let corpo
  if (!carregado) corpo = <CarregandoLista />
  else if (!lista.length)
    corpo = (
      <Vazio chave="fichas">
        {traduz('Nenhuma {{ficha}} ainda. Crie uma ou importe um PDF.', { ficha: vmin('ficha') })}
      </Vazio>
    )
  else if (!achadas.length)
    corpo = <p className="empty">{traduz('Nenhuma {{ficha}} com esse nome.', { ficha: vmin('ficha') })}</p>
  else corpo = <Lista cid={cid} lista={achadas} />

  return (
    <>
      <p className="lead" data-monta>
        {traduz('Só você e o {{mestre}} veem as suas {{fichas}}.', { mestre: vmin('mestre'), fichas: vmin('fichas') })}
      </p>
      <div className="addrow fxbarra" data-monta>
        <button
          type="button"
          className="btn"
          id="fxNova"
          disabled={criando}
          aria-busy={criando || undefined}
          aria-haspopup="menu"
          aria-expanded="false"
          onClick={(e) => escolheCriar(e.currentTarget)}
        >
          + {Vm('ficha')}
          <svg
            className="seta"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </button>
        <div className="sfield fxbusca">
          <IconeBusca />
          <input
            id="fxBusca"
            type="search"
            value={busca}
            placeholder={traduz('Buscar {{ficha}} pelo nome', { ficha: vmin('ficha') })}
            aria-label={traduz('Buscar {{ficha}} pelo nome', { ficha: vmin('ficha') })}
            autoComplete="off"
            onChange={(e) => procura(e.target.value)}
          />
        </div>
      </div>
      <div id="fxList" className="mt-4">
        {corpo}
      </div>
    </>
  )
}
