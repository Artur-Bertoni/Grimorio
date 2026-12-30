import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { escolherArquivos, mb, upload } from '@/shared/lib/transfer'
import { formulario } from '@/shared/forms/form'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { tarefaLonga } from '@/shared/layers/task'
import { emLista, falhou, useCarga } from './common'

type Modelo = { id: string; nome: string; sistema?: string; descricao?: string; tamanho?: number; temCapa?: boolean }

const ICONE_LAPIS = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M11 2.6a1.6 1.6 0 0 1 2.3 0l.1.1a1.6 1.6 0 0 1 0 2.3L5.8 12.6 2.6 13.4l.8-3.2Z" />
    <path d="M9.7 3.9l2.4 2.4" />
  </svg>
)

function rota(m: Modelo, resto = ''): string {
  return '/api/admin/modelos/' + encodeURIComponent(m.id) + resto
}

function editaModelo(m: Modelo, depois: () => void): void {
  const { vmin } = vocabAgora()
  formulario(
    t('Editar · modelo'),
    [
      { k: 'nome', rot: t('Nome'), obrig: true },
      {
        k: 'descricao',
        rot: t('Descrição'),
        tipo: 'area',
        dica: t('Aparece no cartão do modelo, ao criar uma {{campanha}}.', { campanha: vmin('campanha') }),
      },
    ],
    { nome: m.nome, descricao: m.descricao ?? '' },
    {
      salvar: async (w) => {
        await api(rota(m), { method: 'PUT', body: { nome: w.nome, descricao: w.descricao } })
        aviso(t('Modelo salvo'), 'ok')
        depois()
      },
    },
  )
}

async function enviaPacotes(fs: File[], depois: () => void): Promise<void> {
  const h = tarefaLonga(t('Enviando modelos'))
  const falhas: string[] = []
  let prontos = 0
  for (const [i, f] of fs.entries()) {
    const tx = (fs.length > 1 ? t('Pacote {{i}} de {{n}}:', { i: i + 1, n: fs.length }) + ' ' : '') + f.name
    const fd = new FormData()
    fd.append('arquivo', f)
    const progresso = (fr: number) => {
      if (fr >= 1) h.passo(t('{{tx}} · conferindo…', { tx }), null)
      else h.passo(tx, (i + fr) / fs.length)
    }
    try {
      await upload('/api/admin/modelos', fd, progresso) // NOSONAR
      prontos++
    } catch (e) {
      falhas.push(f.name + ': ' + mensagemDeErro(e))
    }
  }
  let msg = prontos === 1 ? t('1 modelo pronto.') : t('{{prontos}} modelos prontos.', { prontos })
  if (falhas.length) msg = (prontos ? msg + ' ' : '') + t('Não entraram:')
  let tipo: 'ok' | 'aviso' | 'erro' = 'ok'
  if (falhas.length) tipo = prontos ? 'aviso' : 'erro'
  h.fim(msg, tipo, falhas)
  depois()
}

function ItemModelo({ m, versao, depois }: Readonly<{ m: Modelo; versao: number; depois: () => void }>) {
  const { vmin } = useVocab()

  async function apaga(): Promise<void> {
    const sim = await confirmar(
      t('“{{nome}}” deixa de aparecer em Como começar. As {{campanhas}} criadas com ele não mudam.', {
        nome: m.nome,
        campanhas: vmin('campanhas'),
      }),
      {
        titulo: t('Apagar este modelo?'),
        sim: t('Apagar o modelo'),
      },
    )
    if (!sim) return
    try {
      await api(rota(m), { method: 'DELETE' })
      aviso(t('Modelo apagado'), 'ok')
      depois()
    } catch (e) {
      falhou(e)
    }
  }

  async function poeCapa(): Promise<void> {
    const fs = await escolherArquivos({ um: true, aceita: '.webp,.png,.jpg,.jpeg,.gif' })
    const f = fs[0]
    if (!f) return
    const fd = new FormData()
    fd.append('arquivo', f)
    try {
      await upload(rota(m, '/capa'), fd)
      aviso(t('Capa de “{{nome}}” trocada', { nome: m.nome }), 'ok')
      depois()
    } catch (e) {
      falhou(e)
    }
  }

  async function tiraCapa(): Promise<void> {
    try {
      await api(rota(m, '/capa'), { method: 'DELETE' })
      aviso(t('Capa tirada'), 'ok')
      depois()
    } catch (e) {
      falhou(e)
    }
  }

  const capa = m.temCapa ? '/api/modelos/' + encodeURIComponent(m.id) + '/capa?v=' + versao : ''
  return (
    <li className="sis-mod">
      <span className="sis-modcapa" aria-hidden="true">
        {capa ? <img src={capa} alt="" loading="lazy" /> : <span className="sis-modsem">{t('Sem capa')}</span>}
      </span>
      <div className="sis-modtx">
        <b>{m.nome}</b>
        <span className="sis-sub">
          {m.sistema || t('Sem sistema')} · {mb(m.tamanho ?? 0)}
        </span>
        {m.descricao && <p className="sm muted m0">{m.descricao}</p>}
      </div>
      <div className="sis-acoes">
        <button
          type="button"
          className="tbtn"
          data-modcapa={m.id}
          onClick={() => {
            void poeCapa()
          }}
        >
          {capa ? t('Trocar capa') : t('Adicionar capa')}
          <span className="sr-only"> {t('de {{nome}}', { nome: m.nome })}</span>
        </button>
        {capa && (
          <button
            type="button"
            className="tbtn"
            data-modsemcapa={m.id}
            onClick={() => {
              void tiraCapa()
            }}
          >
            {frase(t('Tirar capa<1> de {{nome}}</1>', { nome: m.nome }), [(x) => <span className="sr-only">{x}</span>])}
          </button>
        )}
        <button
          type="button"
          className="tbtn ico"
          data-moded={m.id}
          title={t('Editar {{nome}}', { nome: m.nome })}
          aria-label={t('Editar {{nome}}', { nome: m.nome })}
          onClick={() => editaModelo(m, depois)}
        >
          {ICONE_LAPIS}
        </button>
        <button
          type="button"
          className="tbtn d"
          data-modrm={m.id}
          onClick={() => {
            void apaga()
          }}
        >
          {t('Apagar')}
        </button>
      </div>
    </li>
  )
}

function SalvaComoModelo({ depois }: Readonly<{ depois: () => void }>) {
  const { vmin } = useVocab()
  const campanhas = useApp((e) => e.campanhas)
  const minhas = campanhas.filter((c) => c.papel === 'MESTRE')
  const [escolhida, setEscolhida] = useState('')
  const cid = escolhida || String(minhas[0]?.id ?? '')

  async function salva(): Promise<void> {
    const h = tarefaLonga(t('Salvando como modelo'), t('Preparando o modelo…'))
    try {
      const m = await api<{ nome?: string }>('/api/admin/modelos/campanha/' + encodeURIComponent(cid), {
        method: 'POST',
      })
      h.fim(t('Modelo “{{nome}}” pronto.', { nome: m?.nome ?? '' }), 'ok')
      depois()
    } catch (e) {
      h.fim(t('Não consegui salvar o modelo: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro')
    }
  }

  return (
    <div className="addrow">
      <label className="rotulo cresce">
        <span>{t('Salvar como modelo uma {{campanha}}', { campanha: vmin('campanha') })}</span>
        <select
          className="inp"
          id="sisModCa"
          disabled={!minhas.length}
          value={cid}
          onChange={(e) => setEscolhida(e.target.value)}
        >
          {minhas.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn sec m"
        id="sisModSal"
        disabled={!minhas.length}
        onClick={() => {
          void salva()
        }}
      >
        {t('Salvar como modelo')}
      </button>
    </div>
  )
}

export function Modelos() {
  const { vmin } = useVocab()
  const [versao, setVersao] = useState(() => Date.now())
  const { dado, erro, recarrega } = useCarga<Modelo[]>('/api/modelos', emLista)
  const lista = dado ?? []
  const pg = usePaginacao('sis:modelos', lista, 10, t('Páginas dos modelos'))
  const depois = () => {
    setVersao(Date.now())
    recarrega()
  }

  async function envia(): Promise<void> {
    const fs = await escolherArquivos({ aceita: '.zip' })
    if (fs.length) await enviaPacotes(fs, depois)
  }

  let corpo = <CarregandoLista />
  if (erro && !dado) corpo = <ErroAoCarregar texto={t('Não consegui listar os modelos.')} tentar={recarrega} />
  else if (dado && !lista.length)
    corpo = (
      <p className="empty">
        {t('Nenhum modelo ainda. Envie um pacote ou salve uma {{campanha}} sua.', { campanha: vmin('campanha') })}
      </p>
    )
  else if (dado) {
    corpo = (
      <>
        <ul className="sis-mods">
          {pg.itens.map((m) => (
            <ItemModelo key={m.id} m={m} versao={versao} depois={depois} />
          ))}
        </ul>
        {pg.nav}
      </>
    )
  }

  return (
    <>
      <p className="lead" data-monta>
        {t('Aparecem em “Como começar” para quem cria uma {{campanha}}.', { campanha: vmin('campanha') })}
      </p>
      <div id="sisMod" data-monta>
        {corpo}
      </div>
      <section className="fld sis-sec" aria-labelledby="sisModT" data-monta>
        <h3 className="flb" id="sisModT">
          {t('Adicionar modelos')}
        </h3>
        <div className="addrow">
          <button
            type="button"
            className="btn sec m"
            id="sisModEnv"
            onClick={() => {
              envia().catch(falhou)
            }}
          >
            {t('Enviar pacotes (.zip)')}
          </button>
          <span className="sm muted">{t('Seleção múltipla.')}</span>
        </div>
        <SalvaComoModelo depois={depois} />
      </section>
    </>
  )
}
