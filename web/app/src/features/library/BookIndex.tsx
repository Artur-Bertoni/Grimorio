import { t as traduz } from '@/shared/i18n/i18n'
import { useMemo, useRef, useState, type KeyboardEvent as EventoTecla } from 'react'
import { lojaBiblioteca, nomeDoc, useBiblioteca } from '@/shared/state/catalog'
import { abrirPdf } from './open-book'
import { uid } from '@/shared/lib/paths'
import { lojaGuia, mudaCampanha, type EntradaIndice, type LivroIndice } from '@/shared/state/guide'
import { FimEdicao, ICONE_TIRAR, Lapis, LinhaNl, pedeFoco, teclaDoBloco, useBloco } from '@/shared/edit/inline'

type Linha = { id: string; n: number; t: string; p: string }
type LivroPlano = { id: string; doc: string; nome: string; linhas: Linha[] }
type Plano = { titulo: string; livros: LivroPlano[] }

const TITULO_PADRAO = () => traduz('Índice dos livros')
const CLASSE_DO_NIVEL = ['g', 's', 's2']

function linha(n: number, t = '', p?: number): Linha {
  return { id: uid('l'), n, t, p: p ? String(p) : '' }
}

function indicePlano(d: LivroIndice): Linha[] {
  const l: Linha[] = []
  for (const g of d.grupos ?? []) {
    l.push(linha(0, g.t, g.p))
    for (const it of g.itens ?? []) {
      l.push(linha(1, it.t, it.p))
      for (const s of it.sub ?? []) l.push(linha(2, s.t, s.p))
    }
  }
  return l
}

function planoParaIndice(l: Linha[]): EntradaIndice[] {
  const gs: EntradaIndice[] = []
  let g: EntradaIndice | null = null
  let it: EntradaIndice | null = null
  for (const x of l) {
    const t = x.t.trim()
    if (!t) continue
    const o: EntradaIndice = { t }
    const p = Number.parseInt(x.p, 10)
    if (p > 0) o.p = p
    if (x.n === 2 && it) {
      it.sub = [...(it.sub ?? []), o]
    } else if (x.n >= 1 && g) {
      it = o
      g.itens = [...(g.itens ?? []), o]
    } else {
      g = { ...o, itens: [] }
      it = null
      gs.push(g)
    }
  }
  return gs
}

function livroNovo(): LivroPlano {
  return { id: uid('b'), doc: Object.keys(lojaBiblioteca.get().docs)[0] ?? '', nome: '', linhas: [linha(0)] }
}

function planoDoGuia(): Plano {
  const c = lojaGuia.get().guia?.campanha
  const livros = (c?.indiceAS ?? []).map((d) => {
    const linhas = indicePlano(d)
    return { id: uid('b'), doc: d.doc, nome: d.nome, linhas: linhas.length ? linhas : [linha(0)] }
  })
  return { titulo: c?.indiceTitulo || TITULO_PADRAO(), livros: livros.length ? livros : [livroNovo()] }
}

function gravaPlano(w: Plano): void {
  mudaCampanha((c) => ({
    ...c,
    indiceTitulo: w.titulo.trim() || TITULO_PADRAO(),
    indiceAS: w.livros
      .filter((l) => l.doc.trim())
      .map((l) => {
        const ab = l.doc.trim().toUpperCase()
        return { doc: ab, nome: l.nome.trim() || nomeDoc(ab), grupos: planoParaIndice(l.linhas) }
      }),
  }))
}

type Vista = { nome: string; doc: string; linhas: { cls: string; t: string; p?: number }[] }

function vistaDo(indice: LivroIndice[]): Vista[] {
  return indice.map((d) => {
    const linhas: Vista['linhas'] = []
    for (const g of d.grupos ?? []) {
      linhas.push({ cls: 'g', t: g.t, p: g.p })
      for (const it of g.itens ?? []) {
        linhas.push({ cls: 's', t: it.t, p: it.p })
        for (const s of it.sub ?? []) linhas.push({ cls: 's2', t: s.t, p: s.p })
      }
    }
    return { nome: d.nome, doc: d.doc, linhas }
  })
}

const K = 'idx'

export function IndiceDosLivros({ indice, titulo }: Readonly<{ indice: LivroIndice[]; titulo?: string }>) {
  const raiz = useRef<HTMLElement>(null)
  const [plano, setPlano] = useState<Plano | null>(null)
  const docs = useBiblioteca((e) => e.docs)

  const ed = useBloco(K, raiz, {
    abre: () => setPlano(planoDoGuia()),
    fecha: () => setPlano(null),
    limpa: () => setPlano(null),
  })

  const reserva = useMemo(() => (ed && !plano ? planoDoGuia() : null), [ed, plano])

  if (!ed && !indice.length) return null
  const w = ed ? (plano ?? reserva) : null

  function muda(novo: Plano): void {
    setPlano(novo)
    gravaPlano(novo)
  }

  function mudaLivro(di: number, fn: (l: LivroPlano) => LivroPlano): Plano | null {
    if (!w) return null
    const novo = { ...w, livros: w.livros.map((l, k) => (k === di ? fn(l) : l)) }
    muda(novo)
    return novo
  }

  function mudaLinha(di: number, li: number, parte: Partial<Linha>): void {
    mudaLivro(di, (l) => ({ ...l, linhas: l.linhas.map((x, k) => (k === li ? { ...x, ...parte } : x)) }))
  }

  function teclaDaLinha(e: EventoTecla<HTMLInputElement>, di: number, li: number): void {
    if (!w || e.nativeEvent.isComposing) return
    const linhas = w.livros[di]?.linhas ?? []
    const x = linhas[li]
    if (!x) return
    const c = e.currentTarget
    const pre = 'livros.' + di + '.linhas.'
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const ini = c.selectionStart ?? c.value.length
      const fim = c.selectionEnd ?? ini
      const nova = [...linhas]
      nova.splice(li, 1, { ...x, t: c.value.slice(0, ini) }, linha(x.n, c.value.slice(fim)))
      pedeFoco(K, pre + (li + 1) + '.t', 0)
      mudaLivro(di, (l) => ({ ...l, linhas: nova }))
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      const teto = li ? Math.min(2, (linhas[li - 1]?.n ?? 0) + 1) : 0
      const n = e.shiftKey ? Math.max(0, x.n - 1) : Math.min(teto, x.n + 1)
      if (n !== x.n) mudaLinha(di, li, { n })
      return
    }
    if (e.key === 'Backspace' && !c.value && linhas.length > 1) {
      e.preventDefault()
      pedeFoco(K, pre + Math.max(0, li - 1) + '.t')
      mudaLivro(di, (l) => ({ ...l, linhas: l.linhas.filter((_, k) => k !== li) }))
    }
  }

  function tiraLivro(di: number): void {
    if (!w) return
    pedeFoco(K, w.livros.length > 1 ? 'livros.' + Math.max(0, di - 1) : 'titulo')
    muda({ ...w, livros: w.livros.filter((_, k) => k !== di) })
  }

  function poeLivro(): void {
    if (!w) return
    pedeFoco(K, 'livros.' + w.livros.length)
    muda({ ...w, livros: [...w.livros, livroNovo()] })
  }

  return (
    <section // NOSONAR
      ref={raiz}
      className={'sec-wrap' + (ed ? ' nled' : '')}
      aria-labelledby="idxT"
      data-nlb={ed ? K : undefined}
      data-monta
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div className="sechd">
        <h2 className="sec" id="idxT">
          {w ? (
            <LinhaNl
              nl="titulo"
              valor={w.titulo}
              placeholder={TITULO_PADRAO()}
              rotulo={traduz('Índice dos livros (título da seção)')}
              muda={(v) => muda({ ...w, titulo: v })}
            />
          ) : (
            titulo || TITULO_PADRAO()
          )}
        </h2>
        <span className="blktools">
          <Lapis k={K} rotulo={traduz('o índice dos livros')} />
        </span>
      </div>
      <p className="sm muted m0">
        {ed
          ? traduz('Enter abre a linha seguinte; Tab e Shift+Tab mudam o nível. O número é a página do PDF.')
          : traduz('Clique numa página para abrir o PDF direto nela.')}
      </p>
      {w ? (
        <div className="grid idx">
          {w.livros.map((d, di) => (
            <div key={d.id} className="doc nlit">
              <h3 className="doctit">
                <LinhaNl
                  nl={'livros.' + di + '.nome'}
                  valor={d.nome}
                  placeholder={traduz('Nome do livro')}
                  rotulo={traduz('Nome do livro')}
                  muda={(v) => mudaLivro(di, (l) => ({ ...l, nome: v }))}
                />
                <LinhaNl
                  nl={'livros.' + di + '.doc'}
                  valor={d.doc}
                  placeholder={traduz('Sigla')}
                  rotulo={traduz('Sigla do livro na Biblioteca')}
                  curto
                  className="nlsigla"
                  lista="dlNlDocs"
                  muda={(v) => mudaLivro(di, (l) => ({ ...l, doc: v }))}
                />
              </h3>
              <ul>
                {d.linhas.map((l, li) => (
                  <li key={l.id} className={CLASSE_DO_NIVEL[l.n]}>
                    <span className="nlrow">
                      <LinhaNl
                        nl={'livros.' + di + '.linhas.' + li + '.t'}
                        valor={l.t}
                        placeholder={traduz('Entrada')}
                        rotulo={traduz('Entrada {{li}}, nível {{n}}', { li: li + 1, n: l.n + 1 })}
                        muda={(v) => mudaLinha(di, li, { t: v })}
                        onKeyDown={(e) => teclaDaLinha(e, di, li)}
                      />
                      <span className="pg nlpg">
                        P
                        <LinhaNl
                          nl={'livros.' + di + '.linhas.' + li + '.p'}
                          valor={l.p}
                          placeholder={traduz('pág.')}
                          rotulo={traduz('pág. da entrada {{li}}', { li: li + 1 })}
                          curto
                          numerico
                          muda={(v) => mudaLinha(di, li, { p: v.replaceAll(/\D/g, '') })}
                        />
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="nlx"
                aria-label={traduz('Tirar o livro {{nome}}', { nome: d.nome || di + 1 })}
                onClick={() => tiraLivro(di)}
              >
                {ICONE_TIRAR}
              </button>
            </div>
          ))}
          <datalist id="dlNlDocs">
            {Object.keys(docs).map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </div>
      ) : (
        <div className="grid idx">
          {vistaDo(indice).map((d, di) => (
            <div key={d.doc + di} className="doc" /* NOSONAR */>
              <h3 className="doctit">{d.nome}</h3>
              <ul>
                {d.linhas.map((l, li) => (
                  <li key={li} className={l.cls} /* NOSONAR */>
                    {l.t}
                    {l.p ? (
                      <>
                        {' '}
                        <button
                          type="button"
                          className="pg"
                          aria-label={traduz('Abrir {{nome}} na página {{p}}', { nome: d.nome, p: l.p })}
                          onClick={() => abrirPdf(d.doc, l.p ?? 1)}
                        >
                          P{l.p}
                        </button>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {ed && <FimEdicao adds={[{ rot: traduz('livro'), faz: poeLivro }]} />}
    </section>
  )
}
