import { duracaoCurta } from '@/shared/i18n/format'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { deInstante, instante } from '@/shared/lib/calendar'
import { formulario, type CampoForm } from '@/shared/forms/form'
import { aviso } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { lojaGuia, type SessaoGuia } from '@/shared/state/guide'
import { vocabAgora } from '@/shared/state/state'
import { t } from '@/shared/i18n/i18n'
import { carregaAgenda, type Encontro } from './schedule-state'

/* ---------- MARCAR E REMARCAR ---------- */

type Dados = { titulo: string; quando: string; minutos: string; nota: string; sessaoId: string }

const DURACOES = [60, 90, 120, 180, 240, 300, 360, 480]

function opcoesDeDuracao(atual: number): [string, string][] {
  const l = DURACOES.includes(atual) ? DURACOES : [...DURACOES, atual].sort((a, b) => a - b)
  return l.map((m) => [String(m), duracaoCurta(m)])
}

function sessaoDaVez(sessoes: readonly SessaoGuia[], marcadas: readonly string[]): SessaoGuia | undefined {
  const abertas = sessoes.filter((s) => s.status !== 'encerrada')
  return abertas.find((s) => !marcadas.includes(s.id)) ?? abertas[0]
}

const nomePublico = (s: SessaoGuia, Vm: (k: string) => string): string => Vm('sessao') + ' ' + (s.numero ?? '')

export function marcarData(
  cid: number,
  e: Encontro | null,
  o: Readonly<{ origem?: Element | null; sessao?: SessaoGuia; marcadas?: readonly string[] }> = {},
): void {
  const { Vm, vmin } = vocabAgora()
  const sessoes = lojaGuia.get().guia?.sessoes ?? []
  const s = o.sessao ?? sessaoDaVez(sessoes, o.marcadas ?? [])
  const campos: CampoForm[] = [
    { k: 'quando', rot: t('Dia e hora'), tipo: 'data', comHora: true, minimo: Date.now(), obrig: true, larg: 'mg' },
    { k: 'minutos', rot: t('Duração'), tipo: 'sel', ops: opcoesDeDuracao(e?.minutos ?? 240), larg: 'p' },
    {
      k: 'titulo',
      rot: t('Nome'),
      obrig: true,
      dica: t('Todos veem este nome. Evite contar o que vai acontecer.'),
    },
    {
      k: 'sessaoId',
      rot: Vm('sessao'),
      tipo: 'sel',
      ops: [
        ['', t('Nenhuma')],
        ...sessoes
          .filter((x) => x.status !== 'encerrada' || x.id === e?.sessaoId)
          .map((x): [string, string] => [x.id, (x.numero ?? '') + ' · ' + (x.titulo || t('Sem título'))]),
      ],
      dica: t('Só você vê a ligação.'),
    },
    { k: 'nota', rot: t('Recado'), tipo: 'area', linhas: 2, dica: t('Onde vai ser, o link da chamada, o que levar.') },
  ]
  const valor: Dados = e
    ? {
        titulo: e.titulo,
        quando: deInstante(Date.parse(e.quando), true),
        minutos: String(e.minutos),
        nota: e.nota,
        sessaoId: e.sessaoId,
      }
    : {
        titulo: s ? nomePublico(s, Vm) : t('Próximo encontro'),
        quando: '',
        minutos: '240',
        nota: '',
        sessaoId: s?.id ?? '',
      }
  formulario<Dados>(e ? t('Remarcar') : t('Marcar uma data'), campos, valor, {
    origem: o.origem,
    espera: true,
    rotSalvar: e ? t('Salvar') : t('Marcar e avisar a {{mesa}}', { mesa: vmin('mesa') }),
    rotRemover: t('Desmarcar'),
    salvar: async (w) => {
      const ms = instante(w.quando)
      if (ms === null) throw new Error(t('Escolha o dia e a hora'))
      await api('/api/c/' + cid + '/agenda' + (e ? '/' + e.id : ''), {
        method: e ? 'PUT' : 'POST',
        body: {
          titulo: w.titulo,
          quando: new Date(ms).toISOString(),
          minutos: Number(w.minutos) || 240,
          nota: w.nota,
          sessaoId: w.sessaoId,
        },
      })
      await carregaAgenda(cid)
      aviso(e ? t('Data atualizada') : t('Data marcada. A {{mesa}} foi avisada.', { mesa: vmin('mesa') }), 'ok')
    },
    remover: e ? () => void desmarca(cid, e) : undefined,
  })
}

async function desmarca(cid: number, e: Encontro): Promise<void> {
  const ok = await confirmar(t('Todos são avisados e as respostas se perdem.'), {
    titulo: t('Desmarcar {{nome}}?', { nome: e.titulo }),
    sim: t('Desmarcar'),
  })
  if (!ok) return
  try {
    await api('/api/c/' + cid + '/agenda/' + e.id, { method: 'DELETE' })
    aviso(t('Data desmarcada'), 'ok')
  } catch (x) {
    aviso(mensagemDeErro(x), 'erro')
  }
  await carregaAgenda(cid)
}
