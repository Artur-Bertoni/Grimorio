import { formulario } from '@/shared/forms/form'
import { mudaCampanha, useGuia, type CampanhaGuia } from '@/shared/state/guide'
import { publicaCampanhaNaMesa } from '@/shared/state/state'
import { norm } from '@/shared/lib/text'
import { aviso } from '@/shared/layers/layers'

type Assunto = { nome: string; termos: string[] }
type Sinonimo = { termo: string; iguais: string[] }
type Certa = { termo: string; paginas: string[] }

function grava(fn: (c: CampanhaGuia) => CampanhaGuia): void {
  mudaCampanha(fn)
  publicaCampanhaNaMesa()
  aviso('Busca atualizada', 'ok')
}

function linhas(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => String(x ?? '')).filter((x) => x.trim()) : []
}

function assuntos(c: CampanhaGuia): Assunto[] {
  return (Array.isArray(c.categoriasBusca) ? c.categoriasBusca : []).map((x) => {
    const o = (x ?? {}) as { nome?: unknown; termos?: unknown }
    return { nome: typeof o.nome === 'string' ? o.nome : '', termos: linhas(o.termos) }
  })
}

function editaAssuntos(c: CampanhaGuia, origem: Element): void {
  formulario(
    'Assuntos da busca',
    [
      {
        k: 'l',
        rot: 'Assuntos',
        tipo: 'grupo',
        um: 'assunto',
        novo: () => ({ nome: '', termos: [] }),
        campos: [
          { k: 'nome', rot: 'Nome do filtro', ph: 'ex.: Combate, Magia, Criaturas' },
          {
            k: 'termos',
            rot: 'Palavras que marcam esse assunto',
            tipo: 'linhas',
            linhas: 5,
            dica: 'Uma palavra ou expressão por linha.',
          },
        ],
      },
    ],
    { l: assuntos(c) },
    {
      larga: true,
      origem,
      salvar: (w) => {
        const l = w.l
          .filter((x) => x.nome.trim() && x.termos.length)
          .map((x) => ({ nome: x.nome.trim(), termos: x.termos }))
        grava((cc) => ({ ...cc, categoriasBusca: l }))
      },
    },
  )
}

function editaSinonimos(c: CampanhaGuia, origem: Element): void {
  const l: Sinonimo[] = Object.entries(c.sinonimos ?? {}).map(([termo, v]) => ({ termo, iguais: linhas(v) }))
  formulario(
    'Sinônimos',
    [
      {
        k: 'l',
        rot: 'Termos',
        tipo: 'grupo',
        um: 'termo',
        novo: () => ({ termo: '', iguais: [] }),
        campos: [
          { k: 'termo', rot: 'Quando buscarem por', ph: 'ex.: pv' },
          { k: 'iguais', rot: 'Achar também', tipo: 'linhas', linhas: 3, dica: 'Um por linha. Ex.: pontos de vida' },
        ],
      },
    ],
    { l },
    {
      larga: true,
      origem,
      salvar: (w) => {
        const o: Record<string, string[]> = {}
        for (const x of w.l) {
          const k = norm(x.termo).trim()
          if (k && x.iguais.length) o[k] = x.iguais
        }
        grava((cc) => ({ ...cc, sinonimos: o }))
      },
    },
  )
}

const LINHA_CERTA = /^(\S+)\s+(?:p\.?\s*|\.\s*)?(\d+)\s*(?:\|(.*))?$/i

function editaCertas(c: CampanhaGuia, origem: Element): void {
  const l: Certa[] = Object.entries(c.canonicas ?? {}).map(([termo, v]) => ({
    termo,
    paginas: (Array.isArray(v) ? v : []).map((e: unknown) => {
      const [ab, p, rot] = Array.isArray(e) ? e : []
      return String(ab ?? '') + ' ' + String(p ?? '') + (rot ? ' | ' + String(rot) : '')
    }),
  }))
  formulario(
    'Páginas certas',
    [
      {
        k: 'l',
        rot: 'Termos',
        tipo: 'grupo',
        um: 'termo',
        novo: () => ({ termo: '', paginas: [] }),
        campos: [
          { k: 'termo', rot: 'Quando buscarem por', ph: 'ex.: agarrar' },
          {
            k: 'paginas',
            rot: 'Mostrar primeiro',
            tipo: 'linhas',
            linhas: 3,
            dica: 'Uma por linha: abreviação do livro, página e, se quiser, um rótulo. Ex.: LB 78 | Manobras de combate',
          },
        ],
      },
    ],
    { l },
    {
      larga: true,
      origem,
      salvar: (w) => {
        const o: Record<string, [string, number, string][]> = {}
        for (const x of w.l) {
          const k = norm(x.termo).trim()
          if (!k) continue
          const ps = x.paginas.flatMap((ln): [string, number, string][] => {
            const m = LINHA_CERTA.exec(ln.trim())
            return m?.[1] && m[2] ? [[m[1].toUpperCase(), Number(m[2]), (m[3] ?? '').trim()]] : []
          })
          if (ps.length) o[k] = ps
        }
        grava((cc) => ({ ...cc, canonicas: o }))
      },
    },
  )
}

const LAPIS = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M11 2.6a1.6 1.6 0 0 1 2.3 0l.1.1a1.6 1.6 0 0 1 0 2.3L5.8 12.6 2.6 13.4l.8-3.2Z" />
    <path d="M9.7 3.9l2.4 2.4" />
  </svg>
)

export function OpcoesDaBusca() {
  const c = useGuia((e) => e.guia?.campanha)
  if (!c) return null
  const blocos = [
    {
      id: 'bsCat',
      titulo: 'Assuntos',
      n: assuntos(c).length,
      edita: editaAssuntos,
      texto:
        'Viram filtros na busca. Uma página entra no assunto quando tem uma dessas palavras no título ou no começo.',
    },
    {
      id: 'bsSin',
      titulo: 'Sinônimos',
      n: Object.keys(c.sinonimos ?? {}).length,
      edita: editaSinonimos,
      texto: 'Quem busca um termo também acha os outros. Bom para siglas e apelidos de regra.',
    },
    {
      id: 'bsCan',
      titulo: 'Páginas certas',
      n: Object.keys(c.canonicas ?? {}).length,
      edita: editaCertas,
      texto: 'Para um termo, a página que deve aparecer sempre em primeiro lugar.',
    },
  ]
  return (
    <section className="fld" aria-labelledby="bsT" data-monta>
      <h3 className="flb" id="bsT">
        Busca
      </h3>
      <p className="sm muted m0">Ensine a busca a falar a língua do seu sistema.</p>
      {blocos.map((b) => (
        <div key={b.id} className="npcrow entre">
          <div className="minw0">
            <b>
              {b.titulo} ({b.n})
            </b>
            <p className="sm muted m0">{b.texto}</p>
          </div>
          <div className="linha">
            <button
              type="button"
              className="btn sec ico"
              id={b.id}
              title={'Editar ' + b.titulo.toLowerCase()}
              aria-label={'Editar ' + b.titulo.toLowerCase()}
              onClick={(e) => b.edita(c, e.currentTarget)}
            >
              {LAPIS}
            </button>
          </div>
        </div>
      ))}
    </section>
  )
}
