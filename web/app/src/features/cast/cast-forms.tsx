import { ehPessoa, fichaDoItem, fichasLivres, type TipoPessoa } from './cast-people'
import { EL, gravaElenco, novaPessoa, novoElenco, removerElenco, type TipoElenco } from './cast-state'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { lojaGuia, type ItemElenco } from '@/shared/state/guide'
import { comDesfazer } from '@/shared/state/undo'
import { paginaFinal } from '@/shared/state/pages'
import { uid } from '@/shared/lib/paths'
import { basesDaFicha, criaFichaPor, type BaseDaFicha } from '@/features/sheets/sheet-create'
import { apagaFicha, carregaFichas, fichaDaLista, type FichaResumo } from '@/features/sheets/sheets'
import { aviso } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { t } from '@/shared/i18n/i18n'
import { lojaApp, vocabAgora, type useVocab } from '@/shared/state/state'
import { formulario, type CampoForm } from '@/shared/forms/form'

type Vocab = ReturnType<typeof useVocab>

type Opcao = [valor: string, rotulo: string]

type Ligaveis = { fichas: FichaResumo[]; mapas: { id: number; nome: string }[] }

function comNenhum(rotulo: string, lista: Opcao[]): Opcao[] {
  return [['', rotulo], ...lista]
}

function campoFicha(v: Vocab, fichas: FichaResumo[], dica: string): CampoForm {
  return {
    k: 'fichaId',
    rot: v.Vm('ficha'),
    tipo: 'sel',
    ops: comNenhum(
      t('Nenhuma'),
      fichas.map((f) => [String(f.id), f.nome + (f.jogador && f.dono ? ' · ' + f.dono : '')]),
    ),
    dica,
  }
}

function camposElenco(tp: TipoElenco, v: Vocab, { fichas, mapas }: Ligaveis): CampoForm[] {
  const { Vm, vmin } = v
  if (tp === 'personagens') {
    return [
      { k: 'nome', rot: t('Nome'), obrig: true },
      { k: 'subtitulo', rot: t('Conceito, classe ou alcunha') },
      campoFicha(v, fichas, t('Só as {{fichas}} que são de alguém da mesa.', { fichas: vmin('fichas') })),
      { k: 'img', rot: t('Retrato'), tipo: 'img' },
      { k: 'imgAlt', rot: t('Segunda imagem'), tipo: 'img', dica: t('Aparece no cartão ao passar o mouse.') },
      { k: 'etiquetas', rot: t('Etiquetas'), ph: t('separadas por vírgula') },
      {
        k: 'ref',
        rot: t('Página no livro'),
        ph: 'LB p42',
        dica: t('Abreviação do livro e página. Vira um atalho para o PDF.'),
      },
      { k: 'notas', rot: t('Notas'), tipo: 'area', linhas: 4 },
      { k: 'fichas', rot: t('Anexos para mostrar na tela'), tipo: 'imgs' },
    ]
  }
  if (tp === 'npcs') {
    return [
      { k: 'nome', rot: t('Nome'), obrig: true },
      { k: 'img', rot: t('Retrato'), tipo: 'img' },
      campoFicha(v, fichas, t('Só as {{fichas}} que não são de ninguém da mesa.', { fichas: vmin('fichas') })),
      {
        k: 'desc',
        rot: t('O que a mesa pode saber'),
        tipo: 'area',
        linhas: 4,
        dica: t('É isto que os {{jogadores}} veem quando você libera.', { jogadores: vmin('jogadores') }),
      },
      {
        k: 'segredo',
        rot: t('Só para você'),
        tipo: 'area',
        linhas: 4,
        dica: t('Nunca vai para os {{jogadores}}.', { jogadores: vmin('jogadores') }),
      },
    ]
  }
  if (tp === 'locais') {
    return [
      { k: 'nome', rot: t('Nome'), obrig: true },
      { k: 'img', rot: t('Imagem'), tipo: 'img' },
      {
        k: 'desc',
        rot: t('Descrição'),
        tipo: 'area',
        linhas: 5,
        dica: t('É isto que os {{jogadores}} veem quando você libera.', { jogadores: vmin('jogadores') }),
      },
      {
        k: 'mapaId',
        rot: Vm('mapa'),
        tipo: 'sel',
        ops: comNenhum(
          t('Nenhum'),
          mapas.map((m) => [String(m.id), m.nome]),
        ),
        dica: t('Um atalho leva do local ao {{mapa}}, e do {{mapa}} ao local.', { mapa: vmin('mapa') }),
      },
    ]
  }
  return [
    { k: 'nome', rot: t('Nome'), obrig: true },
    { k: 'img', rot: t('Imagem'), tipo: 'img' },
    {
      k: 'texto',
      rot: t('Texto'),
      tipo: 'area',
      linhas: 6,
      dica: t('O que está escrito, ou o que os {{jogadores}} descobrem. Vai para eles quando você libera.', {
        jogadores: vmin('jogadores'),
      }),
    },
  ]
}

type OpcoesElenco = {
  origem?: Element | null
  aoCriar?: (x: ItemElenco) => void
  aoRemover?: () => void
  inicial?: Partial<ItemElenco>
}

async function ligaveis(tp: TipoElenco, x: ItemElenco | null): Promise<Ligaveis> {
  const { cid } = lojaApp.get()
  const g = lojaGuia.get().guia
  if (cid === null || !g) return { fichas: [], mapas: [] }
  if (ehPessoa(tp)) return { fichas: fichasLivres(g.elenco, await carregaFichas(cid), tp, fichaDoItem(x)), mapas: [] }
  if (tp !== 'locais') return { fichas: [], mapas: [] }
  const mapas = await api<Ligaveis['mapas']>('/api/c/' + cid + '/mapas').catch(() => [])
  return { fichas: [], mapas: Array.isArray(mapas) ? mapas : [] }
}

export async function editarElenco(tp: TipoElenco, x: ItemElenco | null, o: OpcoesElenco = {}): Promise<void> {
  if (!x && ehPessoa(tp)) {
    await criarPessoa({ tp, origem: o.origem, aoCriar: o.aoCriar })
    return
  }
  const lig = await ligaveis(tp, x)
  const v = vocabAgora()
  const novo = !x
  const um = v.vmin(EL[tp].voc)
  const base: ItemElenco = x ?? ({ id: '', ...novoElenco(tp), ...o.inicial } as ItemElenco)
  formulario((novo ? t('Novo ·') + ' ' : t('Editar ·') + ' ') + um, camposElenco(tp, v, lig), base, {
    origem: o.origem,
    salvar: (w) => {
      const item: ItemElenco = { ...w, nome: String(w.nome ?? '').trim(), id: novo ? uid(EL[tp].pre) : w.id }
      gravaElenco(tp, item)
      if (novo) {
        paginaFinal('elenco:' + tp)
        o.aoCriar?.(item)
      }
    },
    remover: novo || !x ? undefined : () => void apagaDoElenco(tp, x, o.aoRemover),
  })
}

/* ---------- APAGAR ---------- */

export async function apagaDoElenco(tp: TipoElenco, x: ItemElenco | null, depois?: () => void): Promise<void> {
  if (x) await apagaPessoa({ tp, item: x, ficha: ehPessoa(tp) ? (fichaDaLista(fichaDoItem(x)) ?? null) : null }, depois)
}

export async function apagaPessoa(
  p: { tp: TipoElenco; item: ItemElenco | null; ficha: FichaResumo | null },
  depois?: () => void,
): Promise<void> {
  const { tp, item, ficha } = p
  const nome = item?.nome ?? ficha?.nome ?? ''
  const { cid } = lojaApp.get()
  if (!ficha || cid === null) {
    if (item) comDesfazer(t('Removido: {{nome}}', { nome }), () => removerElenco(tp, item))
    depois?.()
    return
  }
  const de = vocabAgora().vmin('ficha')
  const sim = await confirmar(
    item
      ? t('A história e a {{ficha}} somem juntas. Não dá para desfazer.', { ficha: de })
      : t('Não dá para desfazer.'),
    { titulo: t('Apagar “{{nome}}”?', { nome }), sim: t('Apagar'), perigo: true },
  )
  if (!sim) return
  try {
    await apagaFicha(cid, ficha.id)
    if (item) removerElenco(tp, item)
    depois?.()
    aviso(t('Apagado: {{nome}}', { nome }), 'ok')
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
  }
}

/* ---------- CRIAR PERSONAGEM OU NPC, COM A FICHA ---------- */

type Membro = { usuarioId: number; nome?: string; login: string; papel: string }

type NovaPessoa = { nome: string; de: string; base: BaseDaFicha }

type PedidoPessoa = {
  tp?: TipoPessoa
  origem?: Element | null
  aoCriar?: (x: ItemElenco, tp: TipoPessoa) => void
}

const DE_NPC = 'npc'
const DE_NINGUEM = 'livre'

async function jogadoresDaMesa(cid: number): Promise<Opcao[]> {
  const ms = await api<Membro[]>('/api/campanhas/' + cid + '/membros').catch(() => [])
  return (ms ?? []).filter((m) => m.papel !== 'MESTRE').map((m) => [String(m.usuarioId), m.nome || m.login])
}

export async function criarPessoa(o: PedidoPessoa = {}): Promise<void> {
  const { cid } = lojaApp.get()
  if (cid === null) return
  const { Vm, vmin } = vocabAgora()
  const jogadores = o.tp === 'npcs' ? [] : await jogadoresDaMesa(cid)
  const deQuem: CampoForm = {
    k: 'de',
    rot: t('De quem é'),
    tipo: 'sel',
    ops: [
      [DE_NPC, t('{{npc}}, com o {{mestre}}', { npc: Vm('npc'), mestre: vmin('mestre') })],
      ...jogadores,
      [DE_NINGUEM, t('Jogável, ainda sem {{jogador}}', { jogador: vmin('jogador') })],
    ],
  }
  formulario<NovaPessoa>(
    t('Novo · {{vmin}}', { vmin: vmin(o.tp === 'npcs' ? 'npc' : 'personagem') }),
    [
      { k: 'nome', rot: t('Nome'), obrig: true, larg: 'g' },
      ...(o.tp === 'npcs' ? [] : [deQuem]),
      {
        k: 'base',
        rot: Vm('ficha'),
        tipo: 'sel',
        ops: basesDaFicha(),
        dica: t('A {{ficha}} nasce junto. A história e o retrato entram depois.', { ficha: vmin('ficha') }),
      },
    ],
    { nome: '', de: DE_NPC, base: 'branco' },
    {
      origem: o.origem,
      rotSalvar: t('Criar'),
      salvar: (w) => {
        const nome = w.nome.trim()
        const tp: TipoPessoa = w.de === DE_NPC ? 'npcs' : 'personagens'
        void criaFichaPor({ cid, base: w.base, nome, dono: Number(w.de) || 0 }).then((f) => {
          if (!f) return
          const x = novaPessoa(tp, nome, f.id)
          paginaFinal('elenco:' + tp)
          o.aoCriar?.(x, tp)
        })
      },
    },
  )
}
