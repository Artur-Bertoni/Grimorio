import { mensagemDeErro } from '@/shared/lib/api'
import { escolherArquivos } from '@/shared/lib/transfer'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { tarefaLonga } from '@/shared/layers/task'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { t } from '@/shared/i18n/i18n'
import { importaFichaDoPdf } from './sheet-import'
import { campoLimpo, criaFicha, modeloDaMesa, mudaFicha, trocaDono, type FichaResumo } from './sheets'

export type BaseDaFicha = 'branco' | 'pdf' | 'livros'

export type FichaPedida = { cid: number; base: BaseDaFicha; nome: string; dono?: number }

export function basesDaFicha(): [BaseDaFicha, string][] {
  return [
    ['branco', t('Pelo modelo da mesa')],
    ['pdf', t('De um PDF')],
    ['livros', t('Pelos livros')],
  ]
}

/* ---------- CRIAR A FICHA DE ALGUEM DO ELENCO ---------- */

function esperaOClique(): Promise<void> {
  if (navigator.userActivation?.isActive !== false) return Promise.resolve()
  return new Promise((ok) => avisoAcao(t('Falta escolher o PDF.'), t('Escolher'), ok, { duracao: 20000 }))
}

async function doPdf(p: FichaPedida): Promise<FichaResumo | null> {
  await esperaOClique()
  const [arq] = await escolherArquivos({ aceita: 'application/pdf,.pdf', um: true })
  if (!arq) return null
  const h = tarefaLonga(
    t('Importando a {{ficha}}', { ficha: vocabAgora().vmin('ficha') }),
    t('Lendo {{name}}…', { name: arq.name }),
  )
  const r = await importaFichaDoPdf(p.cid, arq, (x) => h.passo(x, null))
  if (r.ficha && r.ficha.nome !== p.nome) mudaFicha(r.ficha.id, { nome: p.nome })
  return new Promise((ok) => h.fim(r.msg, r.tipo, null, () => ok(r.ficha)))
}

function dosLivros(p: FichaPedida): Promise<FichaResumo | null> {
  return new Promise((ok, erro) => {
    import('./sheets-from-books-window').then((m) => m.abrirFichaLivros({ nome: p.nome, aoCriar: ok })).catch(erro)
  })
}

function emBranco(p: FichaPedida): Promise<FichaResumo> {
  const modelo = modeloDaMesa(lojaApp.get().mesaBruta).map((x) => campoLimpo(x))
  return criaFicha(p.cid, p.nome, modelo, false)
}

const COMO: Record<BaseDaFicha, (p: FichaPedida) => Promise<FichaResumo | null>> = {
  branco: emBranco,
  pdf: doPdf,
  livros: dosLivros,
}

export async function criaFichaPor(p: FichaPedida): Promise<FichaResumo | null> {
  try {
    const f = await COMO[p.base](p)
    if (f && p.dono) await trocaDono(p.cid, f.id, p.dono)
    return f
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return null
  }
}
