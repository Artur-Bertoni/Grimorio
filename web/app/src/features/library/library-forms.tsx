import { compara } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { mudaGuia, type CenaGuia, type Guia } from '@/shared/state/guide'
import {
  recarregaCatalogo,
  SEM_CATEGORIA,
  categoriasDaTrilha,
  type DocCatalogo,
  type FaixaCatalogo,
} from '@/shared/state/catalog'
import { recarregaIndice } from './search'
import { CORES_T } from '@/features/sessions/session-list'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { abrevDe } from '@/shared/lib/transfer'
import { aviso, janela, mudaJanela } from '@/shared/layers/layers'
import { formulario } from '@/shared/forms/form'

/* ---------- TEXTOS ---------- */

export function TextoLivros() {
  const { vmin } = vocabAgora()
  return (
    <>
      <p>
        {frase(
          traduz(
            'Os livros entram na busca<1> (tecla <2>/</2>)</1> e abrem direto na página. PDF escaneado abre, mas não entra na busca.',
          ),
          [(x) => <span className="com-kbd">{x}</span>, (x) => <span className="kbd">{x}</span>],
        )}
      </p>
      <p>
        {traduz('Livro novo fica só para você. Depois, abra o olho dos que a {{mesa}} pode consultar.', {
          mesa: vmin('mesa'),
        })}
      </p>
    </>
  )
}

export function TextoTrilha() {
  const { vmin } = vocabAgora()
  return (
    <>
      <p>
        {traduz(
          'Música e ambiência para tocar durante a {{sessao}}. Enviando uma pasta, cada subpasta vira uma categoria.',
          { sessao: vmin('sessao') },
        )}
      </p>
      <p>
        {traduz(
          'O que você toca, a {{mesa}} ouve junto. Para tocar só para você, desligue “Tocar para a {{mesa}}” na janela da trilha.',
          { mesa: vmin('mesa') },
        )}
      </p>
    </>
  )
}

function rota(id: number): string {
  return '/api/c/' + lojaApp.get().cid + '/midia/' + id
}

/* ---------- CONFERIR ANTES DE ENVIAR ---------- */

export type LivroAEnviar = { f: File; ab: string; nome: string }

type LinhaLivro = { arq: string; nome: string; ab: string }

export function confirmarLivros(arqs: File[]): Promise<LivroAEnviar[]> {
  return new Promise((fim) => {
    if (!arqs.length) {
      fim([])
      return
    }
    let enviou = false
    const linhas: LinhaLivro[] = arqs.map((f) => ({ arq: f.name, ...abrevDe(f.name) }))
    const j = formulario(
      arqs.length === 1 ? traduz('Livro a enviar') : traduz('Livros a enviar'),
      [
        {
          k: 'l',
          rot: traduz('Confira antes de enviar'),
          tipo: 'grupo',
          um: traduz('livro'),
          fixo: true,
          campos: [
            { k: 'arq', rot: traduz('Arquivo'), ro: true },
            { k: 'nome', rot: traduz('Nome do livro') },
            {
              k: 'ab',
              rot: traduz('Abreviação'),
              dica: traduz('Curta e sem espaço, como em LB p.42. Não muda depois.'),
            },
          ],
        },
      ],
      { l: linhas },
      {
        larga: true,
        rotSalvar: traduz('Enviar'),
        intro: (
          <div className="aviso">
            <TextoLivros />
          </div>
        ),
        salvar: (w) => {
          enviou = true
          const por = new Map(w.l.map((x) => [x.arq, x]))
          const usados = new Set<string>()
          const vai: LivroAEnviar[] = []
          for (const f of arqs) {
            const x = por.get(f.name)
            if (!x) continue
            const padrao = abrevDe(f.name)
            const ab =
              String(x.ab || '')
                .toUpperCase()
                .replaceAll(/[^A-Z0-9]/g, '')
                .slice(0, 8) || padrao.ab
            if (usados.has(ab)) {
              aviso(traduz('Abreviação repetida: {{ab}}. Pulei {{name}}', { ab, name: f.name }), 'aviso')
              continue
            }
            usados.add(ab)
            vai.push({ f, ab, nome: String(x.nome || '').trim() || padrao.nome })
          }
          fim(vai)
        },
      },
    )
    mudaJanela(j.id, {
      o: {
        aoFechar: () => {
          if (!enviou) fim([])
        },
      },
    })
  })
}

export function categoriaDoArquivo(f: File): string {
  const p = (f.webkitRelativePath || f.name).split('/')
  return p.length > 1 ? (p.at(-2) ?? SEM_CATEGORIA()) : SEM_CATEGORIA()
}

export function confirmarFaixas(arqs: File[]): Promise<boolean> {
  const cats = new Map<string, number>()
  for (const f of arqs) {
    const c = categoriaDoArquivo(f)
    cats.set(c, (cats.get(c) ?? 0) + 1)
  }
  const lista = [...cats.entries()].sort((a, b) => compara(a[0], b[0]))
  return new Promise((fim) => {
    let respondeu = false
    const responde = (sim: boolean, fechar: () => void) => {
      respondeu = true
      fechar()
      fim(sim)
    }
    janela(
      arqs.length + (arqs.length === 1 ? ' ' + traduz('faixa a enviar') : ' ' + traduz('faixas a enviar')),
      (fechar) => (
        <>
          <div className="aviso">
            <TextoTrilha />
          </div>
          <div className="fld mt-4">
            <span className="flb">{traduz('Como vão entrar')}</span>
            <ul className="fl">
              {lista.map(([c, n]) => (
                <li key={c}>
                  <b className="forte">{c}</b> · {n} {n === 1 ? traduz('faixa') : traduz('faixas')}
                </li>
              ))}
            </ul>
          </div>
          <div className="formft">
            <button type="button" className="btn" id="cfOk" onClick={() => responde(true, fechar)}>
              {traduz('Enviar')}
            </button>
            <button type="button" className="btn sec" id="cfNo" onClick={() => responde(false, fechar)}>
              {traduz('Cancelar')}
            </button>
          </div>
        </>
      ),
      {
        aoFechar: () => {
          if (!respondeu) fim(false)
        },
      },
    )
  })
}

/* ---------- LIVRO ---------- */

export function renomearLivro(d: DocCatalogo, origem?: Element | null): void {
  formulario(
    traduz('Nome do livro'),
    [{ k: 'nome', rot: traduz('Nome que aparece'), obrig: true }],
    { nome: d.nome },
    {
      origem,
      salvar: (w) => {
        api(rota(d.id), { method: 'PUT', body: { nome: String(w.nome).trim() } })
          .then(() => {
            recarregaCatalogo().catch(() => undefined)
            recarregaIndice().catch(() => undefined)
            aviso(traduz('Nome salvo'), 'ok')
          })
          .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      },
    },
  )
}

/* ---------- CATEGORIA DA TRILHA ---------- */

function renomeiaNaCena(c: CenaGuia, nome: string, novo: string): CenaGuia {
  let mudou = false
  const blocos = c.blocos.map((b) => {
    const o = b as { tipo?: string; itens?: { cat?: string }[] }
    if (o?.tipo !== 'trilha' || !Array.isArray(o.itens) || !o.itens.some((t) => t?.cat === nome)) return b
    mudou = true
    return { ...o, itens: o.itens.map((t) => (t?.cat === nome ? { ...t, cat: novo } : t)) }
  })
  return mudou ? { ...c, blocos } : c
}

function renomeiaNasCenas(g: Guia, nome: string, novo: string): Guia {
  return { ...g, sessoes: g.sessoes.map((s) => ({ ...s, cenas: s.cenas.map((c) => renomeiaNaCena(c, nome, novo)) })) }
}

export function editarCategoria(nome: string, faixas: FaixaCatalogo[], origem?: Element | null): void {
  const reg = categoriasDaTrilha().find((x) => x.id === nome)
  const ops: [string, string][] = [['', traduz('sem cor')], ...CORES_T]
  if (reg?.cor && !ops.some((o) => o[0] === reg.cor)) ops.push([reg.cor, traduz('cor atual')])
  formulario(
    traduz('Categoria da trilha'),
    [
      { k: 'nome', rot: traduz('Nome'), obrig: true },
      { k: 'cor', rot: traduz('Cor'), tipo: 'sel', ops },
    ],
    { nome, cor: reg?.cor ?? '' },
    {
      origem,
      salvar: async (w) => {
        const novo = String(w.nome).trim()
        mudaGuia((g) => {
          const atuais = (Array.isArray(g.trilhaCategorias) ? g.trilhaCategorias : []) as { id: string; cor: string }[]
          const cats = atuais.filter((x) => x.id !== nome && x.id !== novo)
          if (w.cor) cats.push({ id: novo, cor: w.cor })
          const base = { ...g, trilhaCategorias: cats }
          return novo === nome ? base : renomeiaNasCenas(base, nome, novo)
        })
        try {
          if (novo !== nome) {
            for (const f of faixas) await api(rota(f.id), { method: 'PUT', body: { categoria: novo } }) // NOSONAR
          }
          aviso(traduz('Categoria salva'), 'ok')
        } catch (e) {
          aviso(
            traduz('Nem todas as faixas mudaram: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }),
            'aviso',
          )
        } finally {
          recarregaCatalogo().catch(() => undefined)
        }
      },
    },
  )
}

export function moverFaixa(f: FaixaCatalogo, atual: string, cats: string[], origem?: Element | null): void {
  formulario(
    traduz('Categoria de “{{nome}}”', { nome: f.nome }),
    [
      {
        k: 'categoria',
        rot: traduz('Categoria'),
        obrig: true,
        dica: traduz('Existentes: {{cats}}. Escreva um nome novo para criar outra.', { cats: cats.join(', ') }),
      },
    ],
    { categoria: atual },
    {
      origem,
      salvar: (w) => {
        api(rota(f.id), { method: 'PUT', body: { categoria: String(w.categoria).trim() } })
          .then(() => {
            recarregaCatalogo().catch(() => undefined)
            aviso(traduz('Faixa movida'), 'ok')
          })
          .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      },
    },
  )
}
