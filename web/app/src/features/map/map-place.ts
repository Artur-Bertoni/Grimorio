import { abrirItem } from '@/features/cast/viewer'
import { editarElenco } from '@/features/cast/cast-forms'
import { t } from '@/shared/i18n/i18n'
import { IMG } from '@/shared/lib/media'
import { escolheDaLista } from '@/shared/layers/chooser'
import { aviso } from '@/shared/layers/layers'
import { lojaGuia, mudaGuia, type ItemElenco } from '@/shared/state/guide'
import { vocabAgora } from '@/shared/state/state'

/* ---------- LOCAL DO ELENCO LIGADO AO MAPA ---------- */

export function locais(): ItemElenco[] {
  return lojaGuia.get().guia?.elenco.locais ?? []
}

export function localDoMapa(mapaId: number): ItemElenco | null {
  return locais().find((x) => Number(x.mapaId) === mapaId) ?? null
}

export function ligaLocal(mapaId: number, localId: string): void {
  const antes = localDoMapa(mapaId)
  if ((antes?.id ?? '') === localId) return
  mudaGuia((g) => ({
    ...g,
    elenco: {
      ...g.elenco,
      locais: g.elenco.locais.map((x) => {
        if (x.id === localId) return { ...x, mapaId: String(mapaId) }
        return x.id === antes?.id ? { ...x, mapaId: '' } : x
      }),
    },
  }))
}

export async function abreLocalDoMapa(mapaId: number, origem: Element): Promise<void> {
  const x = localDoMapa(mapaId)
  if (x) {
    abrirItem('locais', x, {
      origem,
      editar: () => {
        editarElenco('locais', x).catch(() => undefined)
      },
    })
    return
  }
  const { vmin } = vocabAgora()
  const id = await escolheDaLista(
    t('De que local é este {{mapa}}?', { mapa: vmin('mapa') }),
    locais().map((l) => ({
      id: l.id,
      nome: l.nome,
      img: typeof l.img === 'string' && l.img ? IMG(l.img, 'mini') : '',
    })),
    t('Nenhum local no elenco ainda.'),
    origem,
  )
  if (!id) return
  ligaLocal(mapaId, id)
  aviso(t('Ligado a {{nome}}', { nome: localDoMapa(mapaId)?.nome ?? '' }), 'ok')
}
