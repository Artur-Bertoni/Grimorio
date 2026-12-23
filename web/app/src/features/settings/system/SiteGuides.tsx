import { usePaginacao } from '@/shared/ui/pagination'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { escolherArquivos, mb, upload } from '@/shared/lib/transfer'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { tarefaLonga } from '@/shared/layers/task'
import { emLista, falhou, useCarga } from './common'

type GuiaSite = { slug: string; titulo: string; rascunho?: boolean; tamanho?: number; atualizado?: string }

function dataDoGuia(s: string | undefined): string {
  const d = String(s ?? '').split('-')
  return d.length === 3 ? d[2] + '/' + d[1] + '/' + d[0] : ''
}

async function enviaGuias(fs: File[], depois: () => void): Promise<void> {
  const h = tarefaLonga('Enviando guias')
  const falhas: string[] = []
  let prontos = 0
  for (const [i, f] of fs.entries()) {
    const tx = (fs.length > 1 ? 'Guia ' + (i + 1) + ' de ' + fs.length + ': ' : '') + f.name
    const fd = new FormData()
    fd.append('arquivo', f)
    try {
      await upload('/api/admin/guias', fd, (fr) => h.passo(tx, (i + Math.min(fr, 1)) / fs.length)) // NOSONAR
      prontos++
    } catch (e) {
      falhas.push(f.name + ': ' + mensagemDeErro(e))
    }
  }
  let msg = prontos === 1 ? '1 guia publicado.' : prontos + ' guias publicados.'
  if (falhas.length) msg = (prontos ? msg + ' ' : '') + 'Não entraram:'
  let tipo: 'ok' | 'aviso' | 'erro' = 'ok'
  if (falhas.length) tipo = prontos ? 'aviso' : 'erro'
  h.fim(msg, tipo, falhas)
  depois()
}

export function GuiasDoSite() {
  const { dado, erro, recarrega } = useCarga<GuiaSite[]>('/api/admin/guias', emLista)
  const lista = dado ?? []
  const pg = usePaginacao('sis:guias', lista, 20, 'Páginas dos guias')

  async function apaga(g: GuiaSite): Promise<void> {
    const sim = await confirmar('“' + g.titulo + '” sai de /guias e do Google com o tempo.', {
      titulo: 'Apagar este guia?',
      sim: 'Apagar o guia',
    })
    if (!sim) return
    try {
      await api('/api/admin/guias/' + encodeURIComponent(g.slug), { method: 'DELETE' })
      aviso('Guia apagado', 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    }
  }

  async function envia(): Promise<void> {
    const fs = await escolherArquivos({ aceita: '.md,.markdown,text/markdown' })
    if (fs.length) await enviaGuias(fs, recarrega)
  }

  let corpo = <CarregandoLista />
  if (erro && !dado) corpo = <ErroAoCarregar texto="Não consegui listar os guias." tentar={recarrega} />
  else if (dado && !lista.length) corpo = <p className="empty">Nenhum guia ainda.</p>
  else if (dado) {
    corpo = (
      <>
        <div className="sis-tabw">
          <table className="sis-tab">
            <caption className="sr-only">Guias</caption>
            <thead>
              <tr>
                <th scope="col">Guia</th>
                <th scope="col">Atualizado</th>
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pg.itens.map((g) => (
                <tr key={g.slug}>
                  <td data-rot="">
                    <b>{g.titulo}</b>
                    <span className="sis-sub">
                      /guias/{g.slug} · {mb(g.tamanho ?? 0)}
                    </span>
                    {g.rascunho && <span className="chip b">rascunho</span>}
                  </td>
                  <td data-rot="Atualizado">{dataDoGuia(g.atualizado)}</td>
                  <td className="sis-acoes">
                    <a className="tbtn" href={'/guias/' + g.slug} target="_blank" rel="noopener">
                      Abrir
                    </a>
                    <a className="tbtn" href={'/api/admin/guias/' + g.slug + '/arquivo'} download={g.slug + '.md'}>
                      Baixar
                    </a>
                    <button
                      type="button"
                      className="tbtn d"
                      data-guirm={g.slug}
                      onClick={() => {
                        void apaga(g)
                      }}
                    >
                      Apagar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pg.nav}
      </>
    )
  }

  return (
    <>
      <p className="lead" data-monta>
        Os artigos de{' '}
        <a href="/guias/" target="_blank" rel="noopener">
          /guias
        </a>
        . Cada arquivo .md é um guia, e o nome do arquivo vira o endereço.
      </p>
      <div id="sisGui" data-monta>
        {corpo}
      </div>
      <section className="fld sis-sec" aria-labelledby="sisGuiT" data-monta>
        <h3 className="flb" id="sisGuiT">
          Adicionar guias
        </h3>
        <div className="addrow">
          <button
            type="button"
            className="btn sec m"
            id="sisGuiEnv"
            onClick={() => {
              envia().catch(falhou)
            }}
          >
            Enviar guias (.md)
          </button>
          <span className="sm muted">Dá para escolher vários. Mesmo nome troca o guia.</span>
        </div>
        <p className="sm muted">
          O arquivo começa pelo cabeçalho com titulo, descricao e atualizado (AAAA-MM-DD). Com rascunho: true, só a
          administração vê.
        </p>
      </section>
    </>
  )
}
