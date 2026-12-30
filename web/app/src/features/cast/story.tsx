import { abrirRef, refLivro } from '@/features/library/refs'
import { DonoDaFicha } from '@/features/sheets/sheet-owner'
import { iconeDe } from '@/features/sheets/sheets'
import { t } from '@/shared/i18n/i18n'
import { LAPIS } from '@/shared/edit/inline'
import { IMG } from '@/shared/lib/media'
import type { ItemElenco } from '@/shared/state/guide'
import { useVocab } from '@/shared/state/state'
import type { Pessoa } from './cast-people'
import { editarElenco } from './cast-forms'
import { BotaoLiberar, projetar } from './viewer'

function txt(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

type Props = {
  p: Pessoa & { item: ItemElenco }
  tiraDaSessao?: () => void
  fechar: () => void
}

/* ---------- HISTORIA ---------- */

function Textos({ p }: Readonly<{ p: Props['p'] }>) {
  const x = p.item
  const publico = p.tp === 'npcs' ? txt(x.desc) : txt(x.notas)
  const segredo = p.tp === 'npcs' ? txt(x.segredo) : ''
  const ref = txt(x.ref)
  return (
    <>
      {p.tp === 'personagens' && txt(x.subtitulo) && <p className="eyebrow m0">{txt(x.subtitulo)}</p>}
      {p.ficha?.jogador && (
        <p className="muted sm m0">
          <DonoDaFicha f={p.ficha} />
        </p>
      )}
      {txt(x.etiquetas) && <p className="muted sm m0">{txt(x.etiquetas)}</p>}
      {publico ? (
        <p className="lead sectxt m0">{publico}</p>
      ) : (
        <p className="muted sm m0">{t('Nada escrito ainda. O lápis abre a edição.')}</p>
      )}
      {segredo && (
        <div className="segredo">
          <span className="lb">{t('Só você vê')}</span>
          <span className="sectxt">{segredo}</span>
        </div>
      )}
      {ref && (
        <p className="m0">
          <button type="button" className="lkin" onClick={() => abrirRef(ref)}>
            {refLivro(ref)}
          </button>
        </p>
      )}
    </>
  )
}

export function Historia({ p, tiraDaSessao, fechar }: Readonly<Props>) {
  const { vmin } = useVocab()
  const x = p.item
  const img = txt(x.img)
  const icone = img ? IMG(img) : p.ficha ? iconeDe(p.ficha) : ''
  const anexos = Array.isArray(x.fichas) ? (x.fichas as string[]) : []
  const mostra = (e: { currentTarget: Element }) => projetar(img, x.nome, { origem: e.currentTarget })
  return (
    <div className="itemel" id="hsCorpo">
      {icone &&
        (img ? (
          <button
            type="button"
            className="itemimg"
            aria-label={t('Mostrar em tela cheia: {{nome}}', { nome: x.nome })}
            onClick={mostra}
          >
            <img src={icone} alt={t('Imagem de {{nome}}', { nome: x.nome })} />
          </button>
        ) : (
          <span className="itemimg parada">
            <img src={icone} alt={t('Imagem de {{nome}}', { nome: x.nome })} />
          </span>
        ))}
      <div className="itemtx">
        <Textos p={p} />
        {anexos.length > 0 && (
          <div className="imgrow">
            {anexos.map((f, i) => (
              <button
                key={f + i}
                type="button"
                className="fichaimg"
                aria-label={t('Abrir a imagem {{i}} em tela cheia', { i: i + 1 })}
                onClick={(e) => projetar(f, x.nome, { origem: e.currentTarget })}
              >
                <img src={IMG(f, 'mini')} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
        <div className="addrow">
          {p.tp === 'npcs' && <BotaoLiberar tp="npcs" x={x} id="itLib" />}
          {img && (
            <button type="button" className="btn sec" data-proj onClick={mostra}>
              {t('Mostrar em tela cheia')}
            </button>
          )}
          <button
            type="button"
            className="btn sec ico"
            id="itEd"
            title={t('Editar')}
            aria-label={t('Editar {{nome}}', { nome: x.nome })}
            onClick={(e) => {
              editarElenco(p.tp, x, { origem: e.currentTarget, aoRemover: fechar }).catch(() => undefined)
            }}
          >
            {LAPIS}
          </button>
          {tiraDaSessao && (
            <button
              type="button"
              className="btn sec"
              id="itTira"
              onClick={() => {
                fechar()
                tiraDaSessao()
              }}
            >
              {t('Tirar desta {{sessao}}', { sessao: vmin('sessao') })}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
