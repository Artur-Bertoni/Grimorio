import { EL, gravaElenco, novoElenco, removerElenco, type TipoElenco } from './cast-state'
import type { ItemElenco } from '@/shared/state/guide'
import { comDesfazer } from '@/shared/state/undo'
import { paginaFinal } from '@/shared/state/pages'
import { uid } from '@/shared/lib/paths'
import { carregaFichas, type FichaResumo } from '@/features/sheets/sheets'
import { lojaApp, vocabAgora, type useVocab } from '@/shared/state/state'
import { formulario, type CampoForm } from '@/shared/forms/form'

type Vocab = ReturnType<typeof useVocab>

function opcoesFicha(fichas: FichaResumo[]): [string, string][] {
  return [['', 'Nenhuma'] as [string, string]].concat(
    fichas.map((f) => [String(f.id), f.nome + (f.jogador && f.dono ? ' · ' + f.dono : '')]),
  )
}

function camposElenco(tp: TipoElenco, v: Vocab, fichas: FichaResumo[]): CampoForm[] {
  const { Vm, vmin } = v
  if (tp === 'personagens') {
    return [
      { k: 'nome', rot: 'Nome', obrig: true },
      { k: 'subtitulo', rot: 'Conceito, classe ou alcunha' },
      { k: 'jogador', rot: 'Quem joga' },
      {
        k: 'fichaId',
        rot: Vm('ficha') + ' na ' + vmin('mesa'),
        tipo: 'sel',
        ops: opcoesFicha(fichas),
        dica:
          'A ' + vmin('ficha') + ' de jogo deste ' + vmin('personagem') + '. O cartão ganha um atalho para abri-la.',
      },
      { k: 'img', rot: 'Retrato', tipo: 'img' },
      { k: 'imgAlt', rot: 'Segunda imagem', tipo: 'img', dica: 'Aparece no cartão ao passar o mouse.' },
      { k: 'etiquetas', rot: 'Etiquetas', ph: 'separadas por vírgula' },
      {
        k: 'ref',
        rot: 'Página no livro',
        ph: 'LB p42',
        dica: 'Abreviação do livro e página. Vira um atalho para o PDF.',
      },
      { k: 'notas', rot: 'Notas', tipo: 'area', linhas: 4 },
      { k: 'fichas', rot: 'Fichas e imagens para mostrar na tela', tipo: 'imgs' },
    ]
  }
  if (tp === 'npcs') {
    return [
      { k: 'nome', rot: 'Nome', obrig: true },
      { k: 'img', rot: 'Retrato', tipo: 'img' },
      {
        k: 'desc',
        rot: 'O que a mesa pode saber',
        tipo: 'area',
        linhas: 4,
        dica: 'É isto que os ' + vmin('jogadores') + ' veem quando você libera.',
      },
      {
        k: 'segredo',
        rot: 'Só para você',
        tipo: 'area',
        linhas: 4,
        dica: 'Nunca vai para os ' + vmin('jogadores') + '.',
      },
    ]
  }
  if (tp === 'locais') {
    return [
      { k: 'nome', rot: 'Nome', obrig: true },
      { k: 'img', rot: 'Imagem', tipo: 'img' },
      {
        k: 'desc',
        rot: 'Descrição',
        tipo: 'area',
        linhas: 5,
        dica: 'É isto que os ' + vmin('jogadores') + ' veem quando você libera.',
      },
    ]
  }
  return [
    { k: 'nome', rot: 'Nome', obrig: true },
    { k: 'img', rot: 'Imagem', tipo: 'img' },
    {
      k: 'texto',
      rot: 'Texto',
      tipo: 'area',
      linhas: 6,
      dica: 'O que está escrito, ou o que os ' + vmin('jogadores') + ' descobrem. Vai para eles quando você libera.',
    },
  ]
}

type OpcoesElenco = { origem?: Element | null; aoCriar?: (x: ItemElenco) => void; inicial?: Partial<ItemElenco> }

export async function editarElenco(tp: TipoElenco, x: ItemElenco | null, o: OpcoesElenco = {}): Promise<void> {
  const cid = lojaApp.get().cid
  const fichas = tp === 'personagens' && cid !== null ? await carregaFichas(cid) : []
  const v = vocabAgora()
  const novo = !x
  const um = v.vmin(EL[tp].voc)
  const base: ItemElenco = x ?? ({ id: '', ...novoElenco(tp), ...o.inicial } as ItemElenco)
  formulario((novo ? 'Novo · ' : 'Editar · ') + um, camposElenco(tp, v, fichas), base, {
    origem: o.origem,
    salvar: (w) => {
      const item: ItemElenco = { ...w, nome: String(w.nome ?? '').trim(), id: novo ? uid(EL[tp].pre) : w.id }
      gravaElenco(tp, item)
      if (novo) {
        paginaFinal('elenco:' + tp)
        o.aoCriar?.(item)
      }
    },
    remover: novo || !x ? undefined : () => comDesfazer('Removido: ' + x.nome, () => removerElenco(tp, x)),
  })
}
