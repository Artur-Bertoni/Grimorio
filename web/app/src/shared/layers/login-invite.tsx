import { doSite } from '@/shared/i18n/site'
import { t } from '@/shared/i18n/i18n'
import { janela } from './layers'

/* ---------- CONVITE PARA ENTRAR ---------- */

export function enderecoDoLogin(ir = '', criar = false): string {
  const q = new URLSearchParams()
  if (criar) q.set('criar', '1')
  if (ir) q.set('ir', ir)
  const s = q.toString()
  return doSite('/login') + (s ? '?' + s : '')
}

export function BotoesDeEntrar({ ir }: Readonly<{ ir?: string }>) {
  return (
    <>
      <a className="btn" data-entrar href={enderecoDoLogin(ir)}>
        {t('Entrar')}
      </a>
      <a className="btn sec" data-criar href={enderecoDoLogin(ir, true)}>
        {t('Criar conta grátis')}
      </a>
    </>
  )
}

export function convidaAEntrar(texto: string, ir: string, origem?: Element | null): void {
  janela(
    t('Entre para continuar'),
    () => (
      <>
        <p className="lead">{texto}</p>
        <p className="sm muted">{t('Depois de entrar, você volta para onde estava.')}</p>
        <div className="addrow">
          <BotoesDeEntrar ir={ir} />
        </div>
      </>
    ),
    { origem, classe: 'pedeconta', foco: '[data-entrar]' },
  )
}
