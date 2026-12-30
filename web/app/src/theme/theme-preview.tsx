import { t } from '@/shared/i18n/i18n'
import { useEffect, useRef } from 'react'
import { useApp, useVocab } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'
import { temaAtivo } from './apply'
import { gravaPreferencia, mostraPrevia, useTema } from './preference'
import { TEMAS } from './themes'

export function PreviaDoTema() {
  const { previa } = useTema()
  const cid = useApp((e) => e.cid)
  const temaMesa = useApp((e) => e.mesa?.tema ?? '')
  const { vmin } = useVocab()
  const antes = useRef(cid)

  useEffect(() => {
    if (antes.current !== cid) mostraPrevia(null)
    antes.current = cid
  }, [cid])

  if (cid === null || previa === null || previa === temaAtivo(cid, temaMesa)) return null
  const nome = TEMAS[previa]?.nome ?? previa

  function define(): void {
    if (cid === null || previa === null) return
    gravaPreferencia('grim_tema_c' + cid, previa)
    mostraPrevia(null)
    aviso(t('“{{nome}}” é o seu tema nesta {{campanha}}', { nome, campanha: vmin('campanha') }), 'ok')
  }

  return (
    <aside className="previatema" aria-label={t('Prévia do tema')}>
      <p className="previatxt">
        <span>{t('Prévia')}</span>
        <b>{nome}</b>
      </p>
      <div className="previabtns">
        <button type="button" className="btn sec m" id="temaCancela" onClick={() => mostraPrevia(null)}>
          {t('Cancelar')}
        </button>
        <button type="button" className="btn m" id="temaCamp" onClick={define}>
          {t('Definir para esta {{campanha}}', { campanha: vmin('campanha') })}
        </button>
      </div>
    </aside>
  )
}
