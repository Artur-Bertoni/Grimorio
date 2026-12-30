import { t } from '@/shared/i18n/i18n'
import { useState } from 'react'
import { useApp, useVocab } from '@/shared/state/state'
import { useLoja } from '@/shared/state/store'
import { aviso } from '@/shared/layers/layers'
import { somLigado } from '@/motion/sounds'
import { abrirGuia, gruposDeGuias, guiaInfo, guiaInicial, guiaVisto } from '@/tour/guides'
import { musicaQuer } from '@/tour/music'
import { lojaTour } from '@/tour/state'
import { PreferenciaLigada } from './switch-pref'

function ItemGuia({ id }: Readonly<{ id: string }>) {
  const v = useVocab()
  const g = guiaInfo(id, v)
  return (
    <li className="guiait">
      <div className="cresce">
        <b>{g.nome}</b>
        <p className="sm muted m0">{g.desc}</p>
      </div>
      {guiaVisto(id) && <span className="chip">{t('Visto')}</span>}
      <button
        type="button"
        className="btn sec m"
        data-guia={id}
        aria-label={t('Ver o tour: {{nome}}', { nome: g.nome })}
        onClick={() => {
          void abrirGuia(id)
        }}
      >
        {t('Ver')}
      </button>
    </li>
  )
}

export function GuiasDaConta() {
  const papel = useApp((e) => e.papel)
  const v = useVocab()
  useLoja(lojaTour, (e) => e.aberto)
  useApp((e) => e.eu?.toursVistos)
  const som = somLigado()
  const [musica, setMusica] = useState(musicaQuer)
  const inicial = guiaInicial(papel)

  function trocaMusica(on: boolean): void {
    try {
      localStorage.setItem('grim_guia_musica', on ? '1' : '0')
      setMusica(on)
      aviso(on ? t('Música dos tours ligada') : t('Música dos tours desligada'), 'ok')
    } catch {
      aviso(t('Não consegui guardar a escolha neste aparelho.'), 'erro')
    }
  }

  return (
    <>
      <p className="lead" data-monta>
        {t(
          'Um tour rápido por todas as abas e um para cada aba, quando você quiser. Eles também abrem pelo botão ? ao lado do título.',
        )}
      </p>
      <div className="addrow" data-monta>
        <button
          type="button"
          className="btn"
          data-guia={inicial}
          onClick={() => {
            void abrirGuia(inicial)
          }}
        >
          {t('Rever o tour inicial')}
        </button>
      </div>
      {gruposDeGuias(papel, v).map((g) => (
        <section key={g.titulo} className={'fld mt-4' + (g.abas ? ' guiasabas' : '')} aria-label={g.titulo} data-monta>
          <h3 className="flb">{g.titulo}</h3>
          <ul className="guialista">
            {g.itens.map((id) => (
              <ItemGuia key={id} id={id} />
            ))}
          </ul>
        </section>
      ))}
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Música')}</span>
        <label className="sw">
          <input
            type="checkbox"
            role="switch"
            id="guiaMus"
            checked={musica && som}
            disabled={!som}
            aria-describedby="guiaMusD"
            onChange={(e) => trocaMusica(e.target.checked)}
          />
          <span>{t('Música medieval de fundo durante os tours')}</span>
          <span className="dica" id="guiaMusD">
            {som ? t('Segue o volume dos sons, em Imersão.') : t('Ligue os sons em Imersão para ouvir.')}
          </span>
        </label>
      </div>
      <div className="fld form mt-4" data-monta>
        <span className="flb">{t('Atalhos')}</span>
        <PreferenciaLigada
          id="pvAtalhos"
          chave="grim_atalhos"
          rotulo={t('Atalhos de uma tecla (a tecla / abre a busca)')}
          dica={t('Desligue se usa leitor de tela ou comando de voz. Ctrl+K continua abrindo a busca.')}
        />
      </div>
    </>
  )
}
