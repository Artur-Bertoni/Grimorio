import { abrePerfil } from '@/features/social/profile-window'
import type { FichaResumo } from './sheets'

export function DonoDaFicha({ f }: Readonly<{ f: Pick<FichaResumo, 'dono' | 'donoId' | 'jogador'> }>) {
  if (!f.dono) return null
  if (!f.jogador || !f.donoId) return <>{'de ' + f.dono}</>
  const id = f.donoId
  return (
    <>
      {'de '}
      <button type="button" className="lkin" data-dono={id} onClick={(e) => abrePerfil(id, e.currentTarget)}>
        {f.dono}
        <span className="sr-only"> (abre o perfil)</span>
      </button>
    </>
  )
}
