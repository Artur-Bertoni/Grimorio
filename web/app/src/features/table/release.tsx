import { t } from '@/shared/i18n/i18n'
import { navega } from '@/shared/navigation/navigation'
import { Vazio } from '@/shared/ui/empty'
import { alternaLib, EL, jaLib, type TipoElenco } from '@/features/cast/cast-state'
import { useGuia, type ItemElenco, type SessaoGuia } from '@/shared/state/guide'
import { useApp, useVocab } from '@/shared/state/state'
import { janela } from '@/shared/layers/layers'

const TIPOS: TipoElenco[] = ['pistas', 'npcs', 'locais']

function idsDaSessao(s: SessaoGuia | null, tp: TipoElenco): string[] {
  const k = EL[tp].ids
  const v = s && k ? s[k] : null
  return Array.isArray(v) ? (v as string[]) : []
}

function Item({ tp, x, daSessao }: Readonly<{ tp: TipoElenco; x: ItemElenco; daSessao: boolean }>) {
  const { vmin } = useVocab()
  const on = useApp((e) => jaLib(tp, x, e.mesaBruta))
  return (
    <button
      type="button"
      className={'libit' + (on ? ' on' : '')}
      data-lib={tp}
      data-id={x.id}
      aria-pressed={on}
      onClick={() => alternaLib(tp, x)}
    >
      <span className="libck" aria-hidden="true">
        {on ? '✓' : ''}
      </span>
      <span className="cresce">{x.nome}</span>
      {daSessao && <span className="mini">{t('Nesta {{sessao}}', { sessao: vmin('sessao') })}</span>}
    </button>
  )
}

function Corpo({ sessaoId, fechar }: Readonly<{ sessaoId: string | null; fechar: () => void }>) {
  const { Vm, vmin } = useVocab()
  const cid = useApp((e) => e.cid)
  const elenco = useGuia((e) => e.guia?.elenco)
  const sessao = useGuia((e) => (sessaoId ? (e.guia?.sessoes.find((s) => s.id === sessaoId) ?? null) : null))
  const grupos = TIPOS.filter((tp) => (elenco?.[tp].length ?? 0) > 0)
  const criar = (
    <button
      type="button"
      className={grupos.length ? 'tbtn' : 'btn sec m'}
      id="libCriar"
      onClick={() => {
        fechar()
        if (cid !== null) navega({ tela: 'campanha', cid, view: 'elenco', sub: 'pistas', extra: '' })
      }}
    >
      {t('Criar {{evidencias}} no Elenco', { evidencias: vmin('evidencias') })}
    </button>
  )
  return (
    <>
      <p className="lead">{t('Marque o que os {{jogadores}} podem ver.', { jogadores: vmin('jogadores') })}</p>
      {grupos.map((tp) => {
        const ids = idsDaSessao(sessao, tp)
        const lista = [...(elenco?.[tp] ?? [])].sort((a, b) => Number(ids.includes(b.id)) - Number(ids.includes(a.id)))
        return (
          <div key={tp} className="fld mt-4">
            <h3 className="flb">{Vm(EL[tp].vocs)}</h3>
            <div className="libgrid">
              {lista.map((x) => (
                <Item key={x.id} tp={tp} x={x} daSessao={ids.includes(x.id)} />
              ))}
            </div>
          </div>
        )
      })}
      {grupos.length > 0 && <p className="mt-4">{criar}</p>}
      {!grupos.length && (
        <Vazio chave="liberar" acao={criar}>
          {t('Nada no Elenco para liberar ainda.')}
        </Vazio>
      )}
    </>
  )
}

export function abrirLiberar(o: { sessaoId?: string | null; origem?: Element | null; titulo: string }): void {
  janela(o.titulo, (fechar) => <Corpo sessaoId={o.sessaoId ?? null} fechar={fechar} />, {
    larga: true,
    origem: o.origem,
  })
}
