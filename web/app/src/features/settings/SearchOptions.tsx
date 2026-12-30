import { t } from '@/shared/i18n/i18n'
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
  aviso(t('Busca atualizada'), 'ok')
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
    t('Assuntos da busca'),
    [
      {
        k: 'l',
        rot: t('Assuntos'),
        tipo: 'grupo',
        um: t('assunto'),
        novo: () => ({ nome: '', termos: [] }),
        campos: [
          { k: 'nome', rot: t('Nome do filtro'), ph: t('ex.: Combate, Magia, Criaturas') },
          {
            k: 'termos',
            rot: t('Palavras que marcam esse assunto'),
            tipo: 'linhas',
            linhas: 5,
            dica: t('Uma palavra ou expressão por linha.'),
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
    t('Sinônimos'),
    [
      {
        k: 'l',
        rot: t('Termos'),
        tipo: 'grupo',
        um: t('termo'),
        novo: () => ({ termo: '', iguais: [] }),
        campos: [
          { k: 'termo', rot: t('Quando buscarem por'), ph: t('ex.: pv') },
          {
            k: 'iguais',
            rot: t('Achar também'),
            tipo: 'linhas',
            linhas: 3,
            dica: t('Um por linha. Ex.: pontos de vida'),
          },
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
    t('Páginas certas'),
    [
      {
        k: 'l',
        rot: t('Termos'),
        tipo: 'grupo',
        um: t('termo'),
        novo: () => ({ termo: '', paginas: [] }),
        campos: [
          { k: 'termo', rot: t('Quando buscarem por'), ph: t('ex.: agarrar') },
          {
            k: 'paginas',
            rot: t('Mostrar primeiro'),
            tipo: 'linhas',
            linhas: 3,
            dica: t(
              'Uma por linha: abreviação do livro, página e, se quiser, um rótulo. Ex.: LB 78 | Manobras de combate',
            ),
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
      titulo: t('Assuntos'),
      n: assuntos(c).length,
      edita: editaAssuntos,
      texto: t(
        'Viram filtros na busca. Uma página entra no assunto quando tem uma dessas palavras no título ou no começo.',
      ),
    },
    {
      id: 'bsSin',
      titulo: t('Sinônimos'),
      n: Object.keys(c.sinonimos ?? {}).length,
      edita: editaSinonimos,
      texto: t('Quem busca um termo também acha os outros. Bom para siglas e apelidos de regra.'),
    },
    {
      id: 'bsCan',
      titulo: t('Páginas certas'),
      n: Object.keys(c.canonicas ?? {}).length,
      edita: editaCertas,
      texto: t('Para um termo, a página que deve aparecer sempre em primeiro lugar.'),
    },
  ]
  return (
    <section className="fld" aria-labelledby="bsT" data-monta>
      <h3 className="flb" id="bsT">
        {t('Busca')}
      </h3>
      <p className="sm muted m0">{t('Ensine a busca a falar a língua do seu sistema.')}</p>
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
              title={t('Editar {{x}}', { x: b.titulo.toLowerCase() })}
              aria-label={t('Editar {{x}}', { x: b.titulo.toLowerCase() })}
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
