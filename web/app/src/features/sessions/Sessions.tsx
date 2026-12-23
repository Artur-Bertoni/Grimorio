import { Vazio } from '@/shared/ui/empty'
import { ComGuia, EsqueletoLista, useGuiaDaTela } from '@/shared/ui/guide-gate'
import { Cabeca } from '@/shared/ui/page'
import { usePaginacao } from '@/shared/ui/pagination'
import type { Guia } from '@/shared/state/guide'
import { abrirSessao, editarSessao, estadoSessao } from './session-list'
import { useApp, useVocab } from '@/shared/state/state'

const POR_PAGINA = 20
const PAGINAS = 'sessoes'

function paginaDaVez(g: Guia): number {
  const vez = g.sessoes.findIndex((s) => s.status !== 'encerrada')
  return Math.max(0, Math.floor((vez < 0 ? g.sessoes.length - 1 : vez) / POR_PAGINA))
}

function Lista() {
  const guia = useGuiaDaTela()
  const { V, Vm, vmin } = useVocab()
  const nome = useApp((e) => e.campanhas.find((c) => c.id === e.cid)?.nome ?? '')
  const pg = usePaginacao(PAGINAS, guia.sessoes, POR_PAGINA, 'Páginas das ' + vmin('sessoes'), {
    inicial: () => paginaDaVez(guia),
  })

  return (
    <>
      <Cabeca eyebrow={nome} titulo={Vm('sessoes')}>
        <button type="button" className="btn" id="sesNova" onClick={(e) => editarSessao(null, e.currentTarget)}>
          + {Vm('sessao')}
        </button>
      </Cabeca>
      {guia.sessoes.length === 0 ? (
        <div className="vazio-tela" data-monta>
          <Vazio chave="sessoes">Nenhuma {vmin('sessao')} ainda.</Vazio>
          <p className="sm muted">
            Cada {vmin('sessao')} guarda as {vmin('cenas')} num quadro, com texto para ler, pistas e testes.
          </p>
        </div>
      ) : (
        <div className="sec-wrap mt-4" data-monta>
          <div className="eps">
            {pg.itens.map((s) => (
              <button
                key={s.id}
                type="button"
                className={'ep' + (s.status === 'encerrada' ? ' done' : '')}
                data-ses={s.id}
                onClick={() => abrirSessao(s.id)}
              >
                <span className="n">{s.numero}</span>
                <div>
                  <b>{s.titulo || 'Sem título'}</b>
                  {s.resumo && <p>{s.resumo}</p>}
                </div>
                <span className="go">{estadoSessao(s, V)} ›</span>
              </button>
            ))}
          </div>
          {pg.nav}
        </div>
      )}
    </>
  )
}

export function TelaSessoes({ cid }: Readonly<{ cid: number }>) {
  const { Vm } = useVocab()
  return (
    <ComGuia cid={cid} esqueleto={<EsqueletoLista titulo={Vm('sessoes')} />}>
      <Lista />
    </ComGuia>
  )
}
