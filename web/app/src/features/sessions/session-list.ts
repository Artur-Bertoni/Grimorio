import { t } from '@/shared/i18n/i18n'
import { navega } from '@/shared/navigation/navigation'
import { formulario, type CampoForm } from '@/shared/forms/form'
import { aviso } from '@/shared/layers/layers'
import { lojaGuia, mudaGuia, type Guia, type SessaoGuia } from '@/shared/state/guide'
import { uid } from '@/shared/lib/paths'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { comDesfazer } from '@/shared/state/undo'
import type { Vocab } from '@/shared/lib/vocab'

export const CORES_T: [string, string][] = [
  ['#c2458a', 'rosa'],
  ['#c9a227', 'ouro'],
  ['#c0392b', 'vermelho'],
  ['#4a8fa8', 'azul'],
  ['#8e7cc3', 'roxo'],
  ['#7ba36f', 'verde'],
]

export function estadoSessao(s: SessaoGuia, V: Vocab): string {
  if (s.status === 'encerrada') return 'encerrada'
  const feitas = s.cenas.filter((c) => c.feito).length
  const cenas = V('cenas').toLowerCase()
  return s.cenas.length ? feitas + '/' + s.cenas.length + ' ' + cenas : t('sem {{cenas}}', { cenas })
}

function proximoNumero(g: Guia): number {
  return g.sessoes.reduce((m, x) => Math.max(m, Number(x.numero) || 0), 0) + 1
}

function ordena(l: SessaoGuia[]): SessaoGuia[] {
  return [...l].sort((a, b) => (Number(a.numero) || 0) - (Number(b.numero) || 0))
}

export function novaSessao(
  g: Guia,
  n: number | null,
  titulo: string,
  resumo: string,
  Vm: Vocab,
): { guia: Guia; sessao: SessaoGuia } {
  const num = Number(n) || proximoNumero(g)
  const sessao: SessaoGuia = {
    id: uid('s'),
    numero: num,
    titulo: titulo || Vm('sessao') + ' ' + num,
    status: 'planejada',
    resumo,
    territorios: [{ id: uid('t'), nome: Vm('territorio') + ' 1', cor: CORES_T[0]?.[0], padrao: true }],
    prep: { terPronto: [], mecanicas: [] },
    eventosFixos: { intro: '', lista: [] },
    npcIds: [],
    localIds: [],
    pistaIds: [],
    cenas: [],
    plantado: '',
  }
  return { guia: { ...g, sessoes: ordena([...g.sessoes, sessao]) }, sessao }
}

export function abrirSessao(id: string): void {
  const cid = lojaApp.get().cid
  if (cid !== null) navega({ tela: 'campanha', cid, view: 'sessao', sub: id, extra: '' })
}

type Dados = { numero: number | null; titulo: string; resumo: string; status?: string }

export function editarSessao(s: SessaoGuia | null, origem?: Element | null): void {
  const g = lojaGuia.get().guia
  if (!g) return
  const { V, Vm } = vocabAgora()
  const um = V('sessao').toLowerCase()
  const nova = !s
  const campos: CampoForm[] = [
    { k: 'numero', rot: t('Número'), tipo: 'num' },
    { k: 'titulo', rot: t('Título'), obrig: true, larg: 'mg' },
    {
      k: 'resumo',
      rot: t('O que deve acontecer'),
      tipo: 'area',
      linhas: 4,
      dica: t('Só você vê. O resumo para os {{x}} é escrito ao encerrar.', { x: V('jogadores').toLowerCase() }),
    },
  ]
  if (!nova) {
    campos.push({
      k: 'status',
      rot: t('Situação'),
      tipo: 'sel',
      ops: [
        ['planejada', t('Planejada')],
        ['jogada', t('Em andamento')],
        ['encerrada', t('Encerrada')],
      ],
    })
  }
  const valor: Dados = s
    ? { numero: s.numero ?? null, titulo: s.titulo, resumo: s.resumo, status: s.status || 'planejada' }
    : { numero: proximoNumero(g), titulo: '', resumo: '' }
  formulario<Dados>((nova ? t('Nova') + ' ' : t('Editar') + ' ') + um, campos, valor, {
    origem,
    rotRemover: t('Remover {{um}}', { um }),
    salvar: (w) => {
      const titulo = String(w.titulo).trim()
      if (!s) {
        let criada: SessaoGuia | null = null
        mudaGuia((atual) => {
          const r = novaSessao(atual, w.numero, titulo, w.resumo, Vm)
          criada = r.sessao
          return r.guia
        })
        if (criada) abrirSessao((criada as SessaoGuia).id)
        aviso(t('{{sessao}} criada', { sessao: Vm('sessao') }), 'ok')
        return
      }
      mudaGuia((atual) => ({
        ...atual,
        sessoes: ordena(
          atual.sessoes.map((x) =>
            x.id === s.id
              ? { ...x, numero: Number(w.numero) || x.numero, titulo, resumo: w.resumo, status: w.status }
              : x,
          ),
        ),
      }))
    },
    remover: s
      ? () =>
          comDesfazer(
            t('{{sessao}} removida, com as {{x}} dela', { sessao: Vm('sessao'), x: V('cenas').toLowerCase() }),
            () => {
              mudaGuia((atual) => ({ ...atual, sessoes: atual.sessoes.filter((x) => x.id !== s.id) }))
              const cid = lojaApp.get().cid
              if (cid !== null)
                navega({ tela: 'campanha', cid, view: 'sessoes', sub: '', extra: '' }, { substitui: true })
            },
          )
      : undefined,
  })
}
