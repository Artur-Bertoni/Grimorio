import { IDIOMAS_PRONTOS, NOMES_DOS_IDIOMAS, t, useIdioma, idiomaAgora, type Idioma } from '@/shared/i18n/i18n'
import { aviso, menu } from '@/shared/layers/layers'
import { focar } from '@/shared/layers/focus'
import { escolheIdioma } from '@/shared/state/language'

const bandeira = (i: Idioma): string => '/images/flags/' + i + '.svg'

async function troca(idioma: Idioma, volta: string): Promise<void> {
  const y = scrollY
  if (!(await escolheIdioma(idioma))) {
    aviso(t('Não consegui trocar o idioma agora. Tente de novo em instantes.'), 'erro')
    return
  }
  requestAnimationFrame(() => {
    scrollTo({ top: y, behavior: 'instant' })
    focar(document.getElementById(volta))
  })
}

export function menuDeIdiomas(ancora: HTMLElement): void {
  const volta = ancora.id
  menu(
    ancora,
    t('Idioma'),
    IDIOMAS_PRONTOS.map((i) => ({
      valor: i,
      rotulo: NOMES_DOS_IDIOMAS[i],
      imagem: bandeira(i),
      marcado: i === idiomaAgora(),
      idioma: i,
    })),
    (v) => void troca(v as Idioma, volta),
  )
}

export function BotaoIdioma() {
  const idioma = useIdioma()
  const rotulo = t('Idioma: {{nome}}', { nome: NOMES_DOS_IDIOMAS[idioma] })
  return (
    <button
      type="button"
      className="ibtn"
      id="btnIdioma"
      aria-label={rotulo}
      aria-haspopup="menu"
      aria-expanded="false"
      title={t('Idioma')}
      onClick={(e) => menuDeIdiomas(e.currentTarget)}
    >
      <img className="bandeira" src={bandeira(idioma)} alt="" width="21" height="14" />
    </button>
  )
}
