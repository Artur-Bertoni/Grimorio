import { useMemo, useState } from 'react'
import { IMG } from '@/shared/lib/media'
import { navega } from '@/shared/navigation/navigation'
import { useApp, useVocab } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { IconeFechar } from '@/shared/ui/icons'
import { projetar } from '@/features/cast/viewer'
import { t } from '@/shared/i18n/i18n'
import {
  anteriormente,
  chaveDaEvidencia,
  vistoAgora,
  type EvidenciaCurta,
  type ResumoCurto,
  type Visto,
} from './previously'

/* ---------- ANTERIORMENTE EM… ---------- */

function leVisto(chave: string): Visto | null {
  try {
    const v = JSON.parse(lerLocal(chave) || 'null') as Partial<Visto> | null
    return v && typeof v.resumo === 'string' && Array.isArray(v.ev) ? { resumo: v.resumo, ev: v.ev } : null
  } catch {
    return null
  }
}

const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])

export function Anteriormente({ cid }: Readonly<{ cid: number }>) {
  const uid = useApp((e) => e.eu?.id)
  const bruta = useApp((e) => e.mesaBruta)
  const nome = useApp((e) => e.campanhas.find((c) => c.id === cid)?.nome ?? '')
  const { Vm, vmin } = useVocab()
  const chave = 'grim_anterior_' + cid + '_' + (uid ?? 0)
  const [visto, setVisto] = useState(() => leVisto(chave))
  const resumos = useMemo(() => lista<ResumoCurto>(bruta?.resumos), [bruta])
  const ev = useMemo(() => lista<EvidenciaCurta>(bruta?.ev), [bruta])
  const a = useMemo(() => anteriormente(resumos, ev, visto), [resumos, ev, visto])
  if (!a) return null

  function fecha(): void {
    const v = vistoAgora(resumos, ev)
    gravarLocal(chave, JSON.stringify(v))
    setVisto(v)
  }

  return (
    <section className="anterior" aria-labelledby="antT" data-monta>
      <header>
        <p className="eyebrow">{t('Anteriormente em {{campanha}}', { campanha: nome })}</p>
        <h2 id="antT">
          {Vm('sessao')} {a.resumo.n}
          {a.resumo.titulo ? ' · ' + a.resumo.titulo : ''}
        </h2>
        <button type="button" className="btn fant m ico" aria-label={t('Fechar')} title={t('Fechar')} onClick={fecha}>
          <IconeFechar />
        </button>
      </header>
      <p className="sectxt anttx">{a.resumo.texto}</p>
      {!!a.ev.length && (
        <div className="antev">
          <span className="flb">{t('Vocês encontraram')}</span>
          <ul>
            {a.ev.map((x) => (
              <li key={chaveDaEvidencia(x)}>
                {x.img ? (
                  <button
                    type="button"
                    aria-label={t('Ver em tela cheia: {{nome}}', { nome: x.nome })}
                    onClick={(e) => projetar(x.img ?? '', x.nome, { origem: e.currentTarget, so: true })}
                  >
                    <img src={IMG(x.img, 'mini')} alt="" loading="lazy" />
                  </button>
                ) : null}
                <span>{x.nome}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="linha">
        <button type="button" className="btn sec m" id="antOk" onClick={fecha}>
          {t('Estou em dia')}
        </button>
        {!!ev.length && (
          <button
            type="button"
            className="btn fant m"
            onClick={() => navega({ tela: 'campanha', cid, view: 'descobertas', sub: '', extra: '' })}
          >
            {t('Ver todas as {{evidencias}}', { evidencias: vmin('evidencias') })}
          </button>
        )}
      </div>
    </section>
  )
}
