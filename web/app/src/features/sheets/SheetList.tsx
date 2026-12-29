import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { useEffect, useState } from 'react'
import { IconeBusca, IconeEngrenagem } from '@/shared/ui/icons'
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
import { aviso, menu } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { abrirFicha, usarComoModelo } from './sheet'
import { tarefaLonga } from '@/shared/layers/task'
import { DonoDaFicha } from './sheet-owner'

const VAZIA: FichaResumo[] = []

let buscaGuardada = ''

async function apagar(cid: number, f: FichaResumo): Promise<void> {
  const sim = await confirmar('Não dá para desfazer.', {
    titulo: 'Apagar “' + f.nome + '”?',
    sim: 'Apagar a ficha',
    perigo: true,
  })
  if (!sim) return
  try {
    await apagaFicha(cid, f.id)
    aviso('Ficha apagada', 'ok')
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
  }
}

function Cartao({ cid, f, mestre }: Readonly<{ cid: number; f: FichaResumo; mestre: boolean }>) {
  const c = conteudoDe(f)
  const img = iconeDe(f, c)
  const barras = c.campos.filter((x) => x.tipo === 'barra' && x.max).slice(0, 2)
  const dono = mestre && !f.minha && f.dono ? f.dono : ''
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
        <p>
          {dono && (
            <>
              <DonoDaFicha f={f} />
              {' · '}
            </>
          )}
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
      <BotaoMais
        nome={f.nome}
        className="fxmais"
        data-fxmais={f.id}
        acoes={[
          {
            rotulo: 'Editar',
            dica: mestre ? 'Nome, ícone e quem joga' : 'Nome e ícone',
            faz: (a) => abrirFicha(f, { editar: true, origem: a.closest('article') }),
          },
          mestre && {
            rotulo: 'Usar como modelo',
            dica: 'Os campos dela viram os das próximas',
            faz: () => usarComoModelo(f.id),
          },
          { rotulo: 'Apagar', perigo: true, faz: () => void apagar(cid, f) },
        ]}
      />
    </article>
  )
}

function Grupo({
  cid,
  k,
  titulo,
  lista,
  mestre,
}: Readonly<{ cid: number; k: string; titulo: string; lista: FichaResumo[]; mestre: boolean }>) {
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
          <Cartao key={f.id} cid={cid} f={f} mestre={mestre} />
        ))}
      </div>
      {pg.nav}
    </section>
  )
}

function editarModelo(origem?: Element | null): void {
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
      origem,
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

  async function nova(origem: HTMLElement): Promise<void> {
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

  function escolheCriar(ancora: HTMLElement): void {
    const itens = [
      { valor: 'branco', rotulo: 'Em branco', dica: 'Com os campos do modelo' },
      { valor: 'pdf', rotulo: 'De um PDF', dica: 'Funciona melhor com ' + vmin('ficha') + ' preenchível' },
    ]
    if (mestre)
      itens.push({ valor: 'livros', rotulo: 'Pelos livros', dica: 'Monta os campos pelo que os livros trazem' })
    menu(
      ancora,
      'Criar ' + vmin('ficha'),
      itens,
      (v) => {
        if (v === 'branco') void nova(ancora)
        else if (v === 'pdf') void importa()
        else import('./sheets-from-books-window').then((m) => m.abrirFichaLivros()).catch(() => undefined)
      },
      { alinha: 'esquerda' },
    )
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
  else
    corpo = grupos.map((g) => <Grupo key={g.k} cid={cid} k={g.k} titulo={g.titulo} lista={g.lista} mestre={mestre} />)

  return (
    <>
      <p className="lead" data-monta>
        {mestre
          ? 'Você vê as ' + vmin('fichas') + ' de todo mundo. Cada ' + vmin('jogador') + ' vê só as dele.'
          : 'Só você e o ' + vmin('mestre') + ' veem as suas ' + vmin('fichas') + '.'}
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
            placeholder={'Buscar ' + vmin('ficha') + ' pelo nome'}
            aria-label={'Buscar ' + vmin('ficha') + ' pelo nome'}
            autoComplete="off"
            onChange={(e) => procura(e.target.value)}
          />
        </div>
        {mestre && (
          <button
            type="button"
            className="edb ico"
            id="fxModelo"
            title={'Modelo da ' + vmin('ficha')}
            aria-label={'Modelo da ' + vmin('ficha')}
            onClick={(e) => editarModelo(e.currentTarget)}
          >
            <IconeEngrenagem />
          </button>
        )}
      </div>
      <div id="fxList" className="mt-4">
        {corpo}
      </div>
    </>
  )
}
