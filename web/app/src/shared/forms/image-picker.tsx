import { t } from '@/shared/i18n/i18n'
import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { useEffect, useState } from 'react'
import { usePaginacao } from '@/shared/ui/pagination'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { arquivoDaImagem, carregaCatalogo, type ImagemCatalogo } from '@/shared/state/catalog'
import { IMG } from '@/shared/lib/media'
import { vaiParaPagina } from '@/shared/state/pages'
import { lojaApp, useVocab } from '@/shared/state/state'
import { escolherArquivos, upload } from '@/shared/lib/transfer'
import { aviso, janela } from '@/shared/layers/layers'

type Subir = (f: File) => Promise<{ arquivo?: string } | null | undefined>

const POR_PAGINA = 48
const PAGINAS = 'escolher-imagem'

function subirImagem(f: File): Promise<{ arquivo?: string }> {
  const fd = new FormData()
  fd.append('nome', f.name.replace(/\.[^.]+$/, ''))
  fd.append('arquivo', f)
  return upload<{ arquivo?: string }>('/api/c/' + lojaApp.get().cid + '/midia/img', fd)
}

async function enviaEmFila(fs: File[], subir: Subir): Promise<string | null> {
  let ultimo: string | null = null
  for (const f of fs) {
    const r = await subir(f) // NOSONAR
    ultimo = r?.arquivo ?? ultimo
  }
  return ultimo
}

type PropsEscolha = { atual: string; subir: Subir; escolhe: (rel: string) => void }

function Grade({
  figs,
  atual,
  escolhe,
}: Readonly<{ figs: ImagemCatalogo[]; atual: string; escolhe: (rel: string) => void }>) {
  const { vmin } = useVocab()
  const pg = usePaginacao(PAGINAS, figs, POR_PAGINA, t('Páginas das imagens'))
  if (!figs.length)
    return (
      <Vazio chave="imagens-escolha">
        {t('Nenhuma imagem nesta {{campanha}} ainda.', { campanha: vmin('campanha') })}
      </Vazio>
    )
  return (
    <>
      <div className="eigrid">
        {pg.itens.map((x) => {
          const rel = arquivoDaImagem(x)
          return (
            <button
              key={x.id + rel}
              type="button"
              data-pick={rel}
              className={rel === atual ? 'on' : undefined}
              aria-label={x.nome}
              onClick={() => escolhe(rel)}
            >
              <img src={IMG(rel, 'mini')} alt="" loading="lazy" />
              <span className="cap" aria-hidden="true">
                {x.nome}
              </span>
            </button>
          )
        })}
      </div>
      {pg.nav}
    </>
  )
}

function EscolheImagem({ atual, subir, escolhe }: Readonly<PropsEscolha>) {
  const [figs, setFigs] = useState<ImagemCatalogo[] | null>(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [versao, setVersao] = useState(0)
  const [vez, setVez] = useState(0)

  useEffect(() => {
    let vale = true
    api<{ imagens?: ImagemCatalogo[] }>('/api/c/' + lojaApp.get().cid + '/midia')
      .then((c) => {
        if (!vale) return
        const lista = c?.imagens ?? []
        if (versao === 0) {
          const i = lista.findIndex((x) => arquivoDaImagem(x) === atual)
          vaiParaPagina(PAGINAS, i >= 0 ? Math.floor(i / POR_PAGINA) : 0)
        }
        setFigs(lista)
      })
      .catch((e) => {
        if (vale) setErro(mensagemDeErro(e) || t('Não deu para listar as imagens.'))
      })
    return () => {
      vale = false
    }
  }, [versao, atual, vez])

  async function envia(): Promise<void> {
    const fs = await escolherArquivos({ aceita: 'image/*' })
    if (!fs.length) return
    setEnviando(true)
    try {
      const ultimo = await enviaEmFila(fs, subir)
      const cid = lojaApp.get().cid
      if (cid !== null) carregaCatalogo(cid, true).catch(() => undefined)
      if (fs.length === 1 && ultimo) {
        escolhe(ultimo)
        return
      }
      setVersao((v) => v + 1)
      aviso(t('{{n}} imagens enviadas', { n: fs.length }), 'ok')
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    } finally {
      setEnviando(false)
    }
  }

  let lista
  if (erro)
    lista = (
      <ErroAoCarregar
        texto={erro}
        tentar={() => {
          setErro('')
          setVez((v) => v + 1)
        }}
      />
    )
  else if (figs === null) lista = <CarregandoLista />
  else lista = <Grade figs={figs} atual={atual} escolhe={escolhe} />

  return (
    <>
      <p className="sm muted mb-3 mt-0">{t('Escolha uma imagem ou envie uma nova.')}</p>
      <div id="eiList" aria-busy={figs === null || undefined}>
        {lista}
      </div>
      <div className="addrow mt-4">
        <button
          type="button"
          className="btn"
          id="eiUp"
          disabled={enviando}
          aria-busy={enviando || undefined}
          onClick={() => {
            envia().catch(() => undefined)
          }}
        >
          {enviando ? t('Enviando…') : t('Enviar imagem nova')}
        </button>
        <button type="button" className="btn sec" id="eiClr" onClick={() => escolhe('')}>
          {t('Deixar sem imagem')}
        </button>
      </div>
    </>
  )
}

export function escolherImagem(
  atual: string,
  o: { origem?: Element | null; subir?: Subir } = {},
): Promise<string | null> {
  return new Promise((fim) => {
    let escolhido: string | null = null
    const j = janela(
      t('Escolher imagem'),
      () => (
        <EscolheImagem
          atual={atual}
          subir={o.subir ?? subirImagem}
          escolhe={(rel) => {
            escolhido = rel
            j.fechar()
          }}
        />
      ),
      { larga: true, origem: o.origem, foco: '#eiUp', aoFechar: () => fim(escolhido) },
    )
  })
}
