import { t } from '@/shared/i18n/i18n'
import { useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, fechaTopo } from '@/shared/layers/layers'
import { navega } from '@/shared/navigation/navigation'
import { recarregaSessao, useVocab } from '@/shared/state/state'
import { abreCampanhaPublica } from '@/features/campaigns/discover-window'
import { FundoDoMundo, useVestePele } from './profile-window'
import type { ConviteNaConversa } from './social-state'

export function CartaoDoConvite({ c, minha }: Readonly<{ c: ConviteNaConversa; minha: boolean }>) {
  const { vmin } = useVocab()
  const ref = useVestePele<HTMLDivElement>(c.tema)
  const [vivo, setVivo] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  function abre(id: number, papel: 'diario' | 'home'): void {
    fechaTopo()
    navega({ tela: 'campanha', cid: id, view: papel, sub: '', extra: '' })
  }

  function entra(): void {
    setOcupado(true)
    api<{ id: number; nome: string }>('/api/descobrir/' + c.id + '/entrar', { method: 'POST' })
      .then(async (r) => {
        await recarregaSessao()
        aviso(t('Você entrou em {{nome}}', { nome: r.nome }), 'ok')
        abre(r.id, 'diario')
      })
      .catch((e: unknown) => {
        aviso(mensagemDeErro(e), 'erro')
        setOcupado(false)
      })
  }

  if (c.fora) {
    return (
      <div className="sclconvite fora">
        <span className="muted sm">
          {t('Convite para uma {{campanha}} que não está mais disponível.', { campanha: vmin('campanha') })}
        </span>
      </div>
    )
  }
  return (
    <div
      ref={ref}
      className="sclconvite"
      data-convite={c.id}
      onPointerEnter={() => setVivo(true)}
      onPointerLeave={() => setVivo(false)}
    >
      <FundoDoMundo tema={c.tema} vivo={vivo} />
      {c.capa && <img className="sclcvimg" src={'/api/descobrir/' + c.id + '/capa?mini=1'} alt="" loading="lazy" />}
      <span className="eyebrow m0">{minha ? t('Você convidou para') : t('Convite para jogar')}</span>
      <b className="sclcvnome">{c.nome}</b>
      <span className="muted sm">{c.sistema || t('Sem sistema definido')}</span>
      {!minha && (
        <span className="linha">
          <button
            type="button"
            className="btn sec m"
            data-cvver
            onClick={(e) => abreCampanhaPublica(c.id, e.currentTarget)}
          >
            {t('Ver {{campanha}}', { campanha: vmin('campanha') })}
          </button>
          {c.membro ? (
            <button type="button" className="btn m" data-cvabrir onClick={() => abre(c.id, 'diario')}>
              {t('Abrir')}
            </button>
          ) : (
            <button
              type="button"
              className="btn m"
              data-cventrar
              disabled={ocupado}
              aria-busy={ocupado || undefined}
              onClick={entra}
            >
              {t('Entrar')}
            </button>
          )}
        </span>
      )}
    </div>
  )
}
