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
    aviso('Não consegui mostrar para a mesa agora.', 'erro')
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
  const titulo = tipo === 'nivel' ? 'Subiu de nível' : 'Queda'
  formulario(
    titulo,
    [
      { k: 'quem', rot: 'Quem', obrig: true },
      { k: 'texto', rot: tipo === 'nivel' ? 'O que ganhou' : 'Palavras de despedida', tipo: 'area' },
    ],
    { quem: '', texto: '' },
    {
      rotSalvar: 'Mostrar para a mesa',
      origem,
      salvar: (c) => disparaMomento(tipo, { quem: c.quem, texto: c.texto }),
    },
  )
}

async function pedeMensagem(origem: HTMLElement): Promise<void> {
  const { vmin } = vocabAgora()
  const lista = await jogadores()
  formulario(
    'Mensagem',
    [
      { k: 'texto', rot: 'Mensagem', tipo: 'area', obrig: true },
      {
        k: 'para',
        rot: 'Para',
        tipo: 'sel',
        ops: [
          ['', 'Toda a ' + vmin('mesa')],
          ...lista.map((m): [string, string] => [String(m.usuarioId), m.nome || m.login]),
        ],
      },
    ],
    { texto: '', para: '' },
    {
      rotSalvar: 'Enviar',
      origem,
      salvar: (c) => disparaMomento('mensagem', { texto: c.texto, para: c.para ? Number(c.para) : null }),
    },
  )
}

export function menuMomentos(ancora: HTMLElement, sessao?: { numero?: unknown; titulo: string }): void {
  const { vmin } = vocabAgora()
  const itens = [
    ...(sessao ? [{ valor: 'sessao', rotulo: 'Abrir a ' + vmin('sessao') + ' para todos', dica: sessao.titulo }] : []),
    { valor: 'combate', rotulo: 'Começar um combate' },
    { valor: 'fim-combate', rotulo: 'Encerrar o combate' },
    { valor: 'descanso', rotulo: 'Descanso' },
    { valor: 'nivel', rotulo: 'Subiu de nível…' },
    { valor: 'queda', rotulo: 'Queda de um personagem…' },
    { valor: 'mensagem', rotulo: 'Mensagem…' },
    { valor: 'imersao', rotulo: 'Imersão', dica: ROTULO_INTENSIDADE[intensidadeAgora()] },
  ]
  menu(
    ancora,
    'Momentos',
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
  epico: 'Épico',
  equilibrado: 'Equilibrado',
  minimo: 'Mínimo',
  desligado: 'Desligado',
}
const ORDEM: Intensidade[] = ['epico', 'equilibrado', 'minimo', 'desligado']

export function menuImersao(ancora: HTMLElement): void {
  const agora = intensidadeAgora()
  menu(
    ancora,
    'Imersão',
    ORDEM.map((i) => ({ valor: i, rotulo: ROTULO_INTENSIDADE[i], dica: i === agora ? 'agora' : undefined })),
    (v) => {
      escolherIntensidade(v as Intensidade)
      aviso('Imersão: ' + ROTULO_INTENSIDADE[v as Intensidade], 'ok')
    },
  )
}
