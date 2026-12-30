import { corta } from '@/shared/lib/text'
import { t as traduz } from '@/shared/i18n/i18n'
import { useState } from 'react'
import { formulario } from '@/shared/forms/form'
import { mensagemDeErro } from '@/shared/lib/api'
import { mudaCampanha } from '@/shared/state/guide'
import { paginaFinal } from '@/shared/state/pages'
import { carregaIndice } from '@/features/library/search'
import { analisa, termosDaFicha, type GrupoBusca, type Leitura, type TermosFicha } from './sheets-from-books'
import { campoLimpo, criaFicha, FICHA_TIPOS, type FichaResumo, type TipoCampoFicha } from './sheets'
import { lojaApp, salvarMesa, vocabAgora } from '@/shared/state/state'
import { aviso, avisoAcao, janela } from '@/shared/layers/layers'
import { abrirFicha } from './sheet-window'

type Escolha = { sec: string; rot: string; tipo: TipoCampoFicha }

function rotuloDoTipo(t: TipoCampoFicha): string {
  return FICHA_TIPOS().find(([k]) => k === t)?.[1] ?? ''
}

function CorpoLivros({ r, o, fechar }: Readonly<{ r: Leitura; o: DaFichaNova; fechar: () => void }>) {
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
      aviso(traduz('Marque pelo menos um campo.'), 'aviso')
      return
    }
    const mesa = lojaApp.get().mesaBruta
    const antes = { fichaModelo: mesa?.fichaModelo, fichaFormula: mesa?.fichaFormula }
    salvarMesa({ fichaModelo: cs.map((x) => ({ sec: x.sec, rot: x.rot, tipo: x.tipo })), fichaFormula: form.trim() })
    avisoAcao(
      traduz('Modelo trocado: {{n}} campos. As {{fichas}} que já existem não mudam.', {
        n: cs.length,
        fichas: vmin('fichas'),
      }),
      traduz('Desfazer'),
      () => {
        salvarMesa(antes)
        aviso(traduz('Desfeito'), 'ok')
      },
    )
  }

  async function criaUma(): Promise<void> {
    const cs = escolhidos()
    if (!cs.length) {
      aviso(traduz('Marque pelo menos um campo.'), 'aviso')
      return
    }
    const cid = lojaApp.get().cid
    if (cid === null) return
    fechar()
    try {
      const f = await criaFicha(
        cid,
        o.nome || traduz('Novo {{personagem}}', { personagem: vmin('personagem') }),
        cs.map((x) => campoLimpo(x)),
        !o.aoCriar,
      )
      if (o.aoCriar) {
        o.aoCriar(f)
        return
      }
      paginaFinal('fichas:pj')
      abrirFicha(f, { editar: true })
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  return (
    <>
      <p className="sm muted m0">{traduz('Desmarque o que não serve; o resto dá para ajustar depois.')}</p>
      {!secoes.length && (
        <p className="empty">
          {traduz('Não achei campos de {{ficha}} nesses livros. Tente outros termos.', { ficha: vmin('ficha') })}
        </p>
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
          <span className="frotx">{traduz('Rolagem ao clicar num número')}</span>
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
          {traduz('Usar como modelo da {{campanha}}', { campanha: vmin('campanha') })}
        </button>
        <button
          type="button"
          className="btn sec"
          id="flFicha"
          onClick={() => {
            void criaUma()
          }}
        >
          {traduz('Criar uma {{ficha}} com isso', { ficha: vmin('ficha') })}
        </button>
        <button
          type="button"
          className="btn fant"
          id="flTermos"
          onClick={() => {
            fechar()
            editaTermos(o)
          }}
        >
          {traduz('Termos da busca')}
        </button>
      </div>
    </>
  )
}

export type DaFichaNova = { nome?: string; aoCriar?: (f: FichaResumo) => void }

export function abrirFichaLivros(o: DaFichaNova = {}): void {
  const { vmin, Vm } = vocabAgora()
  aviso(traduz('Lendo os livros da {{campanha}}…', { campanha: vmin('campanha') }))
  carregaIndice()
    .then((ix) => {
      if (!ix.pages.length) {
        aviso(
          traduz('Nenhum livro com texto nesta {{campanha}}. Envie os PDFs de regras na Biblioteca e tente de novo.', {
            campanha: vmin('campanha'),
          }),
          'aviso',
        )
        return
      }
      setTimeout(() => {
        const r = analisa(ix)
        janela(
          traduz('{{ficha}} pelos livros', { ficha: Vm('ficha') }),
          (fechar) => <CorpoLivros r={r} o={o} fechar={fechar} />,
          { larga: true },
        )
      }, 30)
    })
    .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
}

/* ---------- TERMOS ---------- */

const MODOS = (): [string, string][] => [
  ['termos', traduz('Campos com estes nomes')],
  ['lista', traduz('A lista depois destes títulos')],
]

function editaTermos(o: DaFichaNova): void {
  const { vmin } = vocabAgora()
  const b = termosDaFicha()
  const copia: TermosFicha = { grupos: b.grupos.map((g) => ({ ...g })), ficha: b.ficha || '', ignorar: b.ignorar || '' }
  formulario(
    traduz('Termos da {{ficha}} pelos livros', { ficha: vmin('ficha') }),
    [
      {
        k: 'grupos',
        rot: traduz('Seções'),
        tipo: 'grupo',
        um: traduz('seção'),
        novo: (): GrupoBusca => ({ sec: '', tipo: 'texto', modo: 'termos', termos: '' }),
        campos: [
          { k: 'sec', rot: traduz('Seção da {{ficha}}', { ficha: vmin('ficha') }) },
          { k: 'tipo', rot: traduz('Tipo dos campos'), tipo: 'sel', ops: FICHA_TIPOS() },
          { k: 'modo', rot: traduz('Como achar'), tipo: 'sel', ops: MODOS() },
          {
            k: 'termos',
            rot: traduz('Termos'),
            dica: traduz(
              'Separe com ponto e vírgula. Nos campos por nome, os sinônimos vão com barra: Pontos de vida / PV / HP.',
            ),
          },
        ],
      },
      {
        k: 'ficha',
        rot: traduz('Como os livros chamam a {{ficha}}', { ficha: vmin('ficha') }),
        dica: traduz('As páginas com estes nomes pesam mais. Separe com ponto e vírgula.'),
      },
      {
        k: 'ignorar',
        rot: traduz('Palavras que nunca são campo'),
        tipo: 'area',
        dica: traduz('Títulos e palavras comuns que aparecem em lista mas não são campo. Separe com ponto e vírgula.'),
      },
    ],
    copia,
    {
      larga: true,
      voltar: () => abrirFichaLivros(o),
      rotSalvar: traduz('Salvar e ler de novo'),
      salvar: (c) => {
        const fichaBusca: TermosFicha = {
          grupos: c.grupos
            .map(
              (g) =>
                ({
                  sec: corta(String(g.sec || '').trim(), 60),
                  tipo: FICHA_TIPOS().some(([k]) => k === g.tipo) ? g.tipo : 'texto',
                  modo: g.modo === 'lista' ? 'lista' : 'termos',
                  termos: corta(String(g.termos || '').trim(), 2000),
                }) satisfies GrupoBusca,
            )
            .filter((g) => g.termos),
          ficha: corta(String(c.ficha || '').trim(), 500),
          ignorar: corta(String(c.ignorar || '').trim(), 4000),
        }
        mudaCampanha((cc) => ({ ...cc, fichaBusca }))
        abrirFichaLivros(o)
      },
    },
  )
}
