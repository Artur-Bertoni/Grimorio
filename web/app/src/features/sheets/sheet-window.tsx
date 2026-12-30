import { useEffect, useMemo, useState } from 'react'
import { achaPessoa, fichaDoItem, fichasLivres, type TipoPessoa } from '@/features/cast/cast-people'
import { EL, gravaElenco, novaPessoa } from '@/features/cast/cast-state'
import { Historia } from '@/features/cast/story'
import { t } from '@/shared/i18n/i18n'

import { abreEdicao, edicaoAberta, fechaEdicao } from '@/shared/edit/inline'
import { escolheDaLista } from '@/shared/layers/chooser'
import { aviso, avisoAcao, janela, mudaJanela } from '@/shared/layers/layers'
import { lojaGuia, useGuia, type ItemElenco } from '@/shared/state/guide'
import { lojaApp, salvarMesa, useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { chaveFx, CorpoDaFicha } from './sheet'
import { basesDaFicha, criaFichaPor, type BaseDaFicha } from './sheet-create'
import { carregaFichas, conteudoDe, fichaDaLista, gravaPendente, iconeDe, useFichas, type FichaResumo } from './sheets'

type Parte = 'historia' | 'ficha'

type Alvo = { tp: TipoPessoa; id: string; fichaId: number }

type OpcoesPessoa = {
  aba?: Parte
  origem?: Element | null
  editar?: boolean
  tiraDaSessao?: () => void
}

/* ---------- MODELO ---------- */

export function usarComoModelo(id: number): void {
  const f = fichaDaLista(id)
  if (!f) return
  const antes = lojaApp.get().mesaBruta?.fichaModelo
  const modelo = conteudoDe(f)
    .campos.map(({ sec, rot, tipo }) => ({ sec, rot, tipo }))
    .filter((x) => x.rot)
  salvarMesa({ fichaModelo: modelo })
  avisoAcao(
    t('Modelo trocado: {{n}} campos. As fichas que já existem não mudam.', { n: modelo.length }),
    t('Desfazer'),
    () => {
      salvarMesa({ fichaModelo: antes })
      aviso(t('Desfeito'), 'ok')
    },
  )
}

/* ---------- SEM FICHA AINDA ---------- */

function SemFicha({ tp, item }: Readonly<{ tp: TipoPessoa; item: ItemElenco }>) {
  const { vmin } = useVocab()
  const cid = useApp((e) => e.cid)
  const elenco = useGuia((e) => e.guia?.elenco)
  const fichas = useFichas((e) => e.lista)
  const [criando, setCriando] = useState(false)
  const livres = elenco ? fichasLivres(elenco, fichas, tp) : []
  const ficha = vmin('ficha')

  function liga(f: FichaResumo): void {
    gravaElenco(tp, { ...item, fichaId: String(f.id) })
  }

  async function cria(base: BaseDaFicha): Promise<void> {
    if (cid === null) return
    setCriando(base !== 'livros')
    const f = await criaFichaPor({ cid, base, nome: item.nome })
    setCriando(false)
    if (f) liga(f)
  }

  async function escolhe(origem: Element): Promise<void> {
    const id = await escolheDaLista(
      t('Ligar uma {{ficha}}', { ficha }),
      livres.map((f) => ({ id: f.id, nome: f.nome, sub: f.jogador ? f.dono : undefined, img: iconeDe(f) })),
      '',
      origem,
    )
    const f = livres.find((x) => String(x.id) === id)
    if (f) liga(f)
  }

  return (
    <div className="pessoavazia">
      <p className="lead m0">{t('{{nome}} ainda não tem {{ficha}}. Como quer começar?', { nome: item.nome, ficha })}</p>
      <div className="addrow">
        {basesDaFicha().map(([base, rotulo], i) => (
          <button
            key={base}
            type="button"
            className={i ? 'btn sec' : 'btn'}
            data-fxbase={base}
            disabled={criando}
            onClick={() => void cria(base)}
          >
            {rotulo}
          </button>
        ))}
        {livres.length > 0 && (
          <button
            type="button"
            className="btn sec"
            id="fxLigar"
            disabled={criando}
            onClick={(e) => void escolhe(e.currentTarget)}
          >
            {t('Ligar uma que já existe')}
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- SEM HISTORIA AINDA ---------- */

function SemHistoria({ ficha }: Readonly<{ ficha: FichaResumo }>) {
  const { vmin } = useVocab()
  const tp: TipoPessoa = ficha.jogador ? 'personagens' : 'npcs'
  const lista = useGuia((e) => e.guia?.elenco[tp])
  const soltos = (lista ?? []).filter((x) => !fichaDaLista(fichaDoItem(x)))

  async function escolhe(origem: Element): Promise<void> {
    const id = await escolheDaLista(
      t('De quem é esta {{ficha}}?', { ficha: vmin('ficha') }),
      soltos.map((x) => ({ id: x.id, nome: x.nome })),
      '',
      origem,
    )
    const x = soltos.find((y) => y.id === id)
    if (x) gravaElenco(tp, { ...x, fichaId: String(ficha.id) })
  }

  return (
    <div className="pessoavazia">
      <p className="lead m0">{t('{{nome}} ainda não tem história.', { nome: ficha.nome })}</p>
      <div className="addrow">
        <button type="button" className="btn" id="hsNova" onClick={() => novaPessoa(tp, ficha.nome, ficha.id)}>
          {t('Escrever a história')}
        </button>
        {soltos.length > 0 && (
          <button type="button" className="btn sec" id="hsLigar" onClick={(e) => void escolhe(e.currentTarget)}>
            {t('Ligar a um {{quem}} do elenco', { quem: vmin(EL[tp].voc) })}
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- JANELA ---------- */

function useDados(alvo: Alvo) {
  const elenco = useGuia((e) => e.guia?.elenco)
  const pessoa = useMemo(() => achaPessoa(elenco, { id: alvo.id, fichaId: alvo.fichaId }), [elenco, alvo])
  const fichaId = pessoa ? fichaDoItem(pessoa.item) : alvo.fichaId
  const ficha = useFichas((e) => e.lista.find((f) => f.id === fichaId) ?? null)
  const carregado = useFichas((e) => e.carregado)
  return { elenco, pessoa, ficha, carregado }
}

function CorpoDaPessoa({
  alvo,
  alca,
  o,
  fechar,
}: Readonly<{ alvo: Alvo; alca: { id: number }; o: OpcoesPessoa; fechar: () => void }>) {
  const { Vm, vmin } = useVocab()
  const cid = useApp((e) => e.cid)
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const { elenco, pessoa, ficha, carregado } = useDados(alvo)
  const [parte, setParte] = useState<Parte>(o.aba ?? 'ficha')
  const nome = pessoa?.nome || ficha?.nome || ''
  const dono = mestre && ficha && !ficha.minha && ficha.dono ? ' · ' + ficha.dono : ''

  useEffect(() => {
    if (mestre && cid !== null) carregaFichas(cid).catch(() => undefined)
  }, [mestre, cid])

  useEffect(() => {
    if (nome && alca.id) mudaJanela(alca.id, { titulo: nome + dono })
  }, [nome, dono, alca])

  if (!pessoa && !ficha) return <p className="empty">{t('Isto não existe mais.')}</p>
  if (!mestre || !elenco)
    return ficha ? <CorpoDaFicha id={ficha.id} fechar={fechar} /> : <p className="empty">{t('Sem ficha.')}</p>

  let corpo
  if (parte === 'historia') {
    if (pessoa?.item)
      corpo = <Historia p={{ ...pessoa, item: pessoa.item, ficha }} tiraDaSessao={o.tiraDaSessao} fechar={fechar} />
    else if (ficha) corpo = <SemHistoria ficha={ficha} />
  } else if (ficha) corpo = <CorpoDaFicha id={ficha.id} fechar={fechar} />
  else if (pessoa?.item && carregado) corpo = <SemFicha tp={pessoa.tp} item={pessoa.item} />

  return (
    <>
      <div className="pessoanav">
        <fieldset className="vmodes" aria-label={t('O que ver de {{nome}}', { nome })}>
          <button
            type="button"
            data-ps="historia"
            aria-pressed={parte === 'historia'}
            onClick={() => setParte('historia')}
          >
            {t('História')}
          </button>
          <button type="button" data-ps="ficha" aria-pressed={parte === 'ficha'} onClick={() => setParte('ficha')}>
            {Vm('ficha')}
          </button>
        </fieldset>
        {parte === 'ficha' && ficha && (
          <button
            type="button"
            className="ibtn empurra"
            id="fxMod"
            title={t('Os campos desta {{ficha}} viram o modelo das próximas', { ficha: vmin('ficha') })}
            onClick={() => usarComoModelo(ficha.id)}
          >
            {t('Usar como modelo')}
          </button>
        )}
      </div>
      {corpo}
    </>
  )
}

function abre(alvo: Alvo, titulo: string, o: OpcoesPessoa): void {
  const alca = { id: 0 }
  const j = janela(titulo, (fechar) => <CorpoDaPessoa alvo={alvo} alca={alca} o={o} fechar={fechar} />, {
    larga: true,
    classe: 'fichasheet',
    origem: o.origem,
    aoFechar: () => {
      if (edicaoAberta().startsWith('fx:')) fechaEdicao(false)
      const id = alvo.fichaId || fichaDoItem(achaPessoa(lojaGuia.get().guia?.elenco, { id: alvo.id })?.item)
      if (id) void gravaPendente(id)
    },
  })
  alca.id = j.id
}

export function abrirPessoa(tp: TipoPessoa, x: ItemElenco, o: OpcoesPessoa = {}): void {
  abre({ tp, id: x.id, fichaId: 0 }, x.nome, { aba: 'historia', ...o })
}

export function abrirFicha(f: FichaResumo, o: { editar?: boolean; origem?: Element | null } = {}): void {
  abre({ tp: f.jogador ? 'personagens' : 'npcs', id: '', fichaId: f.id }, f.nome, { ...o, aba: 'ficha' })
  if (o.editar) abreEdicao(chaveFx(f.id, 'topo'))
}

export async function abrirFichaPorId(cid: number, id: number, origem?: Element | null): Promise<void> {
  let f = fichaDaLista(id)
  if (!f) {
    await carregaFichas(cid, true)
    f = fichaDaLista(id)
  }
  if (f) abrirFicha(f, { origem })
  else aviso(t('Essa {{ficha}} não existe mais ou não é sua.', { ficha: vocabAgora().vmin('ficha') }), 'aviso')
}
