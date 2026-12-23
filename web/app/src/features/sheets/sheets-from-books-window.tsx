import { useState } from 'react'
import { formulario } from '@/shared/forms/form'
import { mensagemDeErro } from '@/shared/lib/api'
import { mudaCampanha } from '@/shared/state/guide'
import { paginaFinal } from '@/shared/state/pages'
import { carregaIndice } from '@/features/library/search'
import { analisa, termosDaFicha, type GrupoBusca, type Leitura, type TermosFicha } from './sheets-from-books'
import { campoLimpo, criaFicha, FICHA_TIPOS, type TipoCampoFicha } from './sheets'
import { lojaApp, salvarMesa, vocabAgora } from '@/shared/state/state'
import { aviso, avisoAcao, janela } from '@/shared/layers/layers'
import { abrirFicha } from './sheet'

type Escolha = { sec: string; rot: string; tipo: TipoCampoFicha }

function rotuloDoTipo(t: TipoCampoFicha): string {
  return FICHA_TIPOS.find(([k]) => k === t)?.[1] ?? ''
}

function CorpoLivros({ r, fechar }: Readonly<{ r: Leitura; fechar: () => void }>) {
  const { vmin } = vocabAgora()
  const todos: Escolha[] = []
  const secoes = r.secoes.map((s) => ({
    sec: s.sec,
    campos: s.campos.map((c) => {
      const i = todos.length
      todos.push({ sec: c.sec ?? s.sec, rot: c.rot, tipo: c.tipo })
      return { i, c }
    }),
  }))
  const [fora, setFora] = useState<ReadonlySet<number>>(() => new Set())
  const [form, setForm] = useState(r.formula)

  const escolhidos = () => todos.filter((_, i) => !fora.has(i))
  const alterna = (i: number) =>
    setFora((f) => {
      const n = new Set(f)
      if (n.has(i)) n.delete(i)
      else n.add(i)
      return n
    })

  function usaComoModelo(): void {
    const cs = escolhidos()
    if (!cs.length) {
      aviso('Marque pelo menos um campo.', 'aviso')
      return
    }
    const mesa = lojaApp.get().mesaBruta
    const antes = { fichaModelo: mesa?.fichaModelo, fichaFormula: mesa?.fichaFormula }
    salvarMesa({ fichaModelo: cs.map((x) => ({ sec: x.sec, rot: x.rot, tipo: x.tipo })), fichaFormula: form.trim() })
    avisoAcao(
      'Modelo trocado: ' + cs.length + ' campos. As ' + vmin('fichas') + ' que já existem não mudam.',
      'Desfazer',
      () => {
        salvarMesa(antes)
        aviso('Desfeito', 'ok')
      },
    )
  }

  async function criaUma(): Promise<void> {
    const cs = escolhidos()
    if (!cs.length) {
      aviso('Marque pelo menos um campo.', 'aviso')
      return
    }
    const cid = lojaApp.get().cid
    if (cid === null) return
    fechar()
    try {
      const f = await criaFicha(
        cid,
        'Novo ' + vmin('personagem'),
        cs.map((x) => campoLimpo(x)),
        true,
      )
      paginaFinal('fichas:pj')
      abrirFicha(f, { editar: true })
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  return (
    <>
      <p className="sm muted m0">Desmarque o que não serve; o resto dá para ajustar depois.</p>
      {!secoes.length && (
        <p className="empty">Não achei campos de {vmin('ficha')} nesses livros. Tente outros termos.</p>
      )}
      {secoes.map((s) => (
        <fieldset key={s.sec} className="flsec">
          <legend className="frotx">{s.sec}</legend>
          {s.campos.map(({ i, c }) => (
            <label key={i} className="flcampo">
              <input type="checkbox" data-fl={i} checked={!fora.has(i)} onChange={() => alterna(i)} />
              <span className="cresce">
                {c.rot}
                <span className="muted sm"> · {rotuloDoTipo(c.tipo)}</span>
              </span>
              {c.onde && <span className="flonde">{c.onde}</span>}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="form">
        <label>
          <span className="frotx">Rolagem ao clicar num número</span>
          <input
            className="inp"
            id="flFormula"
            value={form}
            autoComplete="off"
            aria-describedby="flFormulaD"
            onChange={(e) => setForm(e.target.value)}
          />
          <span className="dica" id="flFormulaD">
            {r.dica}
          </span>
        </label>
      </div>
      <div className="linha mt-3">
        <button type="button" className="btn" id="flModelo" onClick={usaComoModelo}>
          Usar como modelo da {vmin('campanha')}
        </button>
        <button
          type="button"
          className="btn sec"
          id="flFicha"
          onClick={() => {
            void criaUma()
          }}
        >
          Criar uma {vmin('ficha')} com isso
        </button>
        <button
          type="button"
          className="btn fant"
          id="flTermos"
          onClick={() => {
            fechar()
            editaTermos()
          }}
        >
          Termos da busca
        </button>
      </div>
    </>
  )
}

export function abrirFichaLivros(): void {
  const { vmin, Vm } = vocabAgora()
  aviso('Lendo os livros da ' + vmin('campanha') + '…')
  carregaIndice()
    .then((ix) => {
      if (!ix.pages.length) {
        aviso(
          'Nenhum livro com texto nesta ' +
            vmin('campanha') +
            '. Envie os PDFs de regras na Biblioteca e tente de novo.',
          'aviso',
        )
        return
      }
      setTimeout(() => {
        const r = analisa(ix)
        janela(Vm('ficha') + ' pelos livros', (fechar) => <CorpoLivros r={r} fechar={fechar} />, { larga: true })
      }, 30)
    })
    .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
}

/* ---------- TERMOS ---------- */

const MODOS: [string, string][] = [
  ['termos', 'Campos com estes nomes'],
  ['lista', 'A lista depois destes títulos'],
]

function editaTermos(): void {
  const { vmin } = vocabAgora()
  const b = termosDaFicha()
  const copia: TermosFicha = { grupos: b.grupos.map((g) => ({ ...g })), ficha: b.ficha || '', ignorar: b.ignorar || '' }
  formulario(
    'Termos da ' + vmin('ficha') + ' pelos livros',
    [
      {
        k: 'grupos',
        rot: 'Seções',
        tipo: 'grupo',
        um: 'seção',
        novo: (): GrupoBusca => ({ sec: '', tipo: 'texto', modo: 'termos', termos: '' }),
        campos: [
          { k: 'sec', rot: 'Seção da ' + vmin('ficha') },
          { k: 'tipo', rot: 'Tipo dos campos', tipo: 'sel', ops: FICHA_TIPOS },
          { k: 'modo', rot: 'Como achar', tipo: 'sel', ops: MODOS },
          {
            k: 'termos',
            rot: 'Termos',
            dica: 'Separe com ponto e vírgula. Nos campos por nome, os sinônimos vão com barra: Pontos de vida / PV / HP.',
          },
        ],
      },
      {
        k: 'ficha',
        rot: 'Como os livros chamam a ' + vmin('ficha'),
        dica: 'As páginas com estes nomes pesam mais. Separe com ponto e vírgula.',
      },
      {
        k: 'ignorar',
        rot: 'Palavras que nunca são campo',
        tipo: 'area',
        dica: 'Títulos e palavras comuns que aparecem em lista mas não são campo. Separe com ponto e vírgula.',
      },
    ],
    copia,
    {
      larga: true,
      voltar: abrirFichaLivros,
      rotSalvar: 'Salvar e ler de novo',
      salvar: (c) => {
        const fichaBusca: TermosFicha = {
          grupos: c.grupos
            .map(
              (g) =>
                ({
                  sec: String(g.sec || '')
                    .trim()
                    .slice(0, 60),
                  tipo: FICHA_TIPOS.some(([k]) => k === g.tipo) ? g.tipo : 'texto',
                  modo: g.modo === 'lista' ? 'lista' : 'termos',
                  termos: String(g.termos || '')
                    .trim()
                    .slice(0, 2000),
                }) satisfies GrupoBusca,
            )
            .filter((g) => g.termos),
          ficha: String(c.ficha || '')
            .trim()
            .slice(0, 500),
          ignorar: String(c.ignorar || '')
            .trim()
            .slice(0, 4000),
        }
        mudaCampanha((cc) => ({ ...cc, fichaBusca }))
        abrirFichaLivros()
      },
    },
  )
}
