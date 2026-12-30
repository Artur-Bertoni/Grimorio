import { t } from '@/shared/i18n/i18n'
import { api } from '@/shared/lib/api'
import { avisosAoVivo } from '@/shared/state/live-status'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { formulario } from '@/shared/forms/form'
import { aviso, menu } from '@/shared/layers/layers'
import { escolherIntensidade, intensidadeAgora } from '@/motion/level'
import { emite } from './bus'
import { murmura } from './murmur'
import { ehMomentoDoMurmurio } from './murmur-plan'
import type { DadosEvento, EventoJogo, Intensidade } from './types'

type TipoMomento = 'sessao' | 'combate' | 'fim-combate' | 'descanso' | 'nivel' | 'queda' | 'mensagem'

const EVENTO_DO_MOMENTO: Record<TipoMomento, EventoJogo> = {
  sessao: 'sessao:inicio',
  combate: 'combate:inicio',
  'fim-combate': 'combate:fim',
  descanso: 'descanso',
  nivel: 'nivel',
  queda: 'queda',
  mensagem: 'mensagem',
}

type Extra = { texto?: string; quem?: string; para?: number | null; titulo?: string; numero?: string }

function dadosDoMomento(d: { texto?: string; quem?: string; privado?: boolean }): DadosEvento {
  const r: DadosEvento = { remoto: true, minha: false }
  if (d.texto) r.texto = d.texto
  if (d.quem) r.quem = d.quem
  if (d.privado) r.privado = true
  return r
}

export function recebeMomento(d: { momento?: string; texto?: string; quem?: string; privado?: boolean }): void {
  const ev = EVENTO_DO_MOMENTO[d.momento as TipoMomento]
  if (!ev) return
  const dados = dadosDoMomento(d)
  if (ev === 'sessao:inicio') {
    const [numero, ...resto] = (d.quem ?? '').split('|')
    dados.numero = numero ?? ''
    dados.titulo = resto.join('|') || d.texto || ''
  }
  emite(ev, dados)
  if (ehMomentoDoMurmurio(d.momento)) murmura(d.momento)
}

async function disparaMomento(tipo: TipoMomento, x: Extra = {}): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid === null) return
  const quem = tipo === 'sessao' ? (x.numero ?? '') + '|' + (x.titulo ?? '') : (x.quem ?? '')
  try {
    await api('/api/c/' + cid + '/momentos', {
      method: 'POST',
      body: { tipo, texto: x.texto ?? '', quem, para: x.para ?? null },
    })
    if (!avisosAoVivo()) recebeMomento({ momento: tipo, texto: x.texto, quem, privado: !!x.para })
  } catch {
    aviso(t('Não consegui mostrar para a mesa agora.'), 'erro')
  }
}

/* ---------- MENU DO MESTRE ---------- */

type Membro = { usuarioId: number; nome?: string; login: string; papel: 'MESTRE' | 'JOGADOR' }

async function jogadores(): Promise<Membro[]> {
  const cid = lojaApp.get().cid
  if (cid === null) return []
  try {
    const l = await api<Membro[]>('/api/campanhas/' + cid + '/membros')
    return l.filter((m) => m.papel === 'JOGADOR')
  } catch {
    return []
  }
}

function pedeQuem(tipo: 'nivel' | 'queda', origem: HTMLElement): void {
  const titulo = tipo === 'nivel' ? t('Subiu de nível') : t('Queda')
  formulario(
    titulo,
    [
      { k: 'quem', rot: t('Quem'), obrig: true },
      { k: 'texto', rot: tipo === 'nivel' ? t('O que ganhou') : t('Palavras de despedida'), tipo: 'area' },
    ],
    { quem: '', texto: '' },
    {
      rotSalvar: t('Mostrar para a mesa'),
      origem,
      salvar: (c) => disparaMomento(tipo, { quem: c.quem, texto: c.texto }),
    },
  )
}

async function pedeMensagem(origem: HTMLElement): Promise<void> {
  const { vmin } = vocabAgora()
  const lista = await jogadores()
  formulario(
    t('Mensagem'),
    [
      { k: 'texto', rot: t('Mensagem'), tipo: 'area', obrig: true },
      {
        k: 'para',
        rot: t('Para'),
        tipo: 'sel',
        ops: [
          ['', t('Toda a {{mesa}}', { mesa: vmin('mesa') })],
          ...lista.map((m): [string, string] => [String(m.usuarioId), m.nome || m.login]),
        ],
      },
    ],
    { texto: '', para: '' },
    {
      rotSalvar: t('Enviar'),
      origem,
      salvar: (c) => disparaMomento('mensagem', { texto: c.texto, para: c.para ? Number(c.para) : null }),
    },
  )
}

export function menuMomentos(ancora: HTMLElement, sessao?: { numero?: unknown; titulo: string }): void {
  const { vmin } = vocabAgora()
  const itens = [
    ...(sessao
      ? [
          {
            valor: 'sessao',
            rotulo: t('Abrir a {{sessao}} para todos', { sessao: vmin('sessao') }),
            dica: sessao.titulo,
          },
        ]
      : []),
    { valor: 'combate', rotulo: t('Começar um combate') },
    { valor: 'fim-combate', rotulo: t('Encerrar o combate') },
    { valor: 'descanso', rotulo: t('Descanso') },
    { valor: 'nivel', rotulo: t('Subiu de nível…') },
    { valor: 'queda', rotulo: t('Queda de um personagem…') },
    { valor: 'mensagem', rotulo: t('Mensagem…') },
    { valor: 'imersao', rotulo: t('Imersão'), dica: ROTULO_INTENSIDADE[intensidadeAgora()] },
  ]
  menu(
    ancora,
    t('Momentos'),
    itens,
    (v) => {
      if (v === 'imersao') menuImersao(ancora)
      else if (v === 'nivel' || v === 'queda') pedeQuem(v, ancora)
      else if (v === 'mensagem') void pedeMensagem(ancora)
      else if (v === 'sessao' && sessao) {
        const numero =
          typeof sessao.numero === 'number' || typeof sessao.numero === 'string' ? String(sessao.numero) : ''
        void disparaMomento('sessao', { numero: vocabAgora().Vm('sessao') + ' ' + numero, titulo: sessao.titulo })
      } else void disparaMomento(v as TipoMomento)
    },
    { alinha: 'direita' },
  )
}

/* ---------- INTENSIDADE RAPIDA ---------- */

export const ROTULO_INTENSIDADE: Record<Intensidade, string> = {
  get epico() {
    return t('Épico')
  },
  get equilibrado() {
    return t('Equilibrado')
  },
  get minimo() {
    return t('Mínimo')
  },
  get desligado() {
    return t('Desligado')
  },
}
const ORDEM: Intensidade[] = ['epico', 'equilibrado', 'minimo', 'desligado']

export function menuImersao(ancora: HTMLElement): void {
  const agora = intensidadeAgora()
  menu(
    ancora,
    t('Imersão'),
    ORDEM.map((i) => ({ valor: i, rotulo: ROTULO_INTENSIDADE[i], dica: i === agora ? t('Agora') : undefined })),
    (v) => {
      escolherIntensidade(v as Intensidade)
      aviso(t('Imersão: {{x}}', { x: ROTULO_INTENSIDADE[v as Intensidade] }), 'ok')
    },
  )
}
