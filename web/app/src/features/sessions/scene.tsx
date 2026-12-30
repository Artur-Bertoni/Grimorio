import { t as traduz } from '@/shared/i18n/i18n'
import {
  useRef,
  useState,
  type KeyboardEvent as EventoTecla,
  type MouseEvent as EventoMouse,
  type ReactNode,
} from 'react'
import { navega } from '@/shared/navigation/navigation'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { corDaCategoria, faixaPorNome, useBiblioteca } from '@/shared/state/catalog'
import type { CenaGuia, SessaoGuia } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import { caminho, grava } from '@/shared/lib/paths'
import { tocar, usePlayer } from '@/features/soundtrack/player'
import {
  ADD_DO_BLOCO,
  blocoAgora,
  blocosDe,
  cenaAgora,
  itensDe,
  limpa,
  MARCAS,
  mudaBloco,
  mudaCena,
  nomeTipo,
  novoItem,
  ordenaBlocos,
  poeBloco,
  temNovoItem,
  territorioDe,
  territoriosDe,
  tiraBloco,
  tiraCena,
  TIPOS_BLOCO,
  txt,
  vazio,
  alternaFeito,
  type BlocoCena,
  type ItemAvancar,
  type ItemDialogo,
  type ItemQuem,
  type ItemTeste,
  type ItemTrilha,
} from './session-state'
import { lojaApp, useVocab, vocabAgora } from '@/shared/state/state'
import { comDesfazer } from '@/shared/state/undo'
import {
  abreEdicao,
  FimEdicao,
  ICONE_TIRAR,
  Lapis,
  LinhaNl,
  pedeFoco,
  teclaDeLista,
  teclaDoBloco,
  TextoNl,
  useBloco,
} from '@/shared/edit/inline'
import { escolherImagem } from '@/shared/forms/image-picker'
import { pedirTeste } from '@/features/dice/dice-window'
import { aviso } from '@/shared/layers/layers'
import { projetar } from '@/features/cast/viewer'
import { ALCA, useOrdena } from '@/shared/ui/sortable'

/* ---------- PECAS ---------- */

const CHECK = (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M2 6.3 4.6 9 10 3.2" />
  </svg>
)

const ICONE_MAPA = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M1.5 3.5 5.5 2l5 1.5 4-1.5v10.5L10.5 14l-5-1.5-4 1.5z" />
    <path d="M5.5 2v10.5M10.5 3.5V14" />
  </svg>
)

async function abreMapaDaCena(cenaId: string, antes?: () => void): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid === null) return
  const { vmin } = vocabAgora()
  try {
    const l = await api<{ id: number; cenaId?: string | null }[]>('/api/c/' + cid + '/mapas')
    const m = (l ?? []).find((x) => String(x.cenaId ?? '') === cenaId)
    if (!m) {
      aviso(
        traduz('Nenhum {{mapa}} está ligado a esta {{cena}}. Ligue no formulário do {{mapa}}.', {
          mapa: vmin('mapa'),
          cena: vmin('cena'),
        }),
        'aviso',
      )
      return
    }
    antes?.()
    navega({ tela: 'campanha', cid, view: 'mapa', sub: String(m.id), extra: '' })
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
  }
}

export function BotaoMapaDaCena({ c, antes }: Readonly<{ c: CenaGuia; antes?: () => void }>) {
  const { vmin } = useVocab()
  const rot = traduz('Abrir o {{mapa}} desta {{cena}}', { mapa: vmin('mapa'), cena: vmin('cena') })
  return (
    <button
      type="button"
      className="edb ico"
      data-act="scn-mapa"
      title={rot}
      aria-label={rot}
      onClick={() => {
        void abreMapaDaCena(c.id, antes)
      }}
    >
      {ICONE_MAPA}
    </button>
  )
}

export function MarcaFeita({ sid, c, rotulo }: Readonly<{ sid: string; c: CenaGuia; rotulo?: string }>) {
  const { vmin } = useVocab()
  return (
    <button
      type="button"
      className="ckbox"
      data-act="ck"
      data-ck={c.id}
      aria-pressed={!!c.feito}
      aria-label={rotulo ?? traduz('Marcar a {{cena}} como feita', { cena: vmin('cena') })}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        alternaFeito(sid, c.id)
      }}
    >
      {CHECK}
    </button>
  )
}

function BotaoTira({ rotulo, faz }: Readonly<{ rotulo: string; faz: () => void }>) {
  return (
    <button type="button" className="nlx" aria-label={rotulo} onClick={faz}>
      {ICONE_TIRAR}
    </button>
  )
}

function BotaoMais({ rotulo, k, faz }: Readonly<{ rotulo: string; k: string; faz: () => void }>) {
  return (
    <button type="button" className="nladd" data-nl-add={k} onClick={faz}>
      + {rotulo}
    </button>
  )
}

function faixaDoTeste(f: string): { num: string; txt: string } {
  const m = /^(\d+\+?)\s*[·:-]([\s\S]*)$/.exec(f)
  return m ? { num: m[1] ?? '', txt: (m[2] ?? '').trimStart() } : { num: '', txt: f }
}

function Imagem({ src, rotulo }: Readonly<{ src: string; rotulo: string }>) {
  return (
    <button
      type="button"
      className="imgbtn"
      aria-label={rotulo}
      onClick={(e) => projetar(src, '', { origem: e.currentTarget })}
    >
      <img src={IMG(src, 'mini')} alt="" loading="lazy" />
    </button>
  )
}

/* ---------- BLOCO PARADO ---------- */

function Segredo({ texto }: Readonly<{ texto: string }>) {
  const [visto, setVisto] = useState(false)
  return (
    <div className="segredo">
      <span className="lb">{visto ? traduz('Não revele') : traduz('Não revele · clique para ler')}</span>
      {visto ? (
        <div className="blur rev sectxt">{texto}</div>
      ) : (
        <button
          type="button"
          className="blur sectxt"
          aria-label={traduz('Ler o segredo')}
          onClick={() => setVisto(true)}
        >
          {texto}
        </button>
      )}
    </div>
  )
}

function Testes({ itens, mestre }: Readonly<{ itens: ItemTeste[]; mestre: boolean }>) {
  const { vmin } = useVocab()
  return (
    <div className="testes">
      {itens.map((t, j) => (
        <div key={j} /* NOSONAR */ className="teste">
          {t.p && <span className="per">{t.p}</span>}
          <div className="itbody">
            {t.t}
            {!!t.f?.length && (
              <div>
                {t.f.map((f, m) => {
                  const x = faixaDoTeste(f)
                  return (
                    <span key={m} /* NOSONAR */ className="faixa">
                      {x.num && <b>{x.num}</b>}
                      {x.txt}
                    </span>
                  )
                })}
              </div>
            )}
          </div>
          {mestre && (
            <button
              type="button"
              className="tbtn"
              data-pedir={t.p || t.t}
              title={traduz('Pedir esta rolagem aos {{jogadores}}', { jogadores: vmin('jogadores') })}
              onClick={() => pedirTeste(t.p || t.t || '')}
            >
              {traduz('Pedir')}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

function Trilha({ itens }: Readonly<{ itens: ItemTrilha[] }>) {
  const tocando = usePlayer((e) => e.nome)
  return (
    <div className="trilharow">
      {itens.map((tr, j) => (
        <button
          key={j} /* NOSONAR */
          type="button"
          className={'tplay' + (tocando && tocando === faixaPorNome(tr.faixa)?.nome ? ' nowplaying' : '')}
          data-faixa={tr.faixa}
          onClick={() => {
            tocar(tr.faixa).catch(() => undefined)
          }}
        >
          <span className="dot" style={{ background: corDaCategoria(tr.cat ?? '') }} />
          {tr.sit && <span className="sit">{tr.sit}</span>}
          <b>{tr.faixa}</b>
        </button>
      ))}
    </div>
  )
}

function BlocoParado({ b, mestre }: Readonly<{ b: BlocoCena; mestre: boolean }>): ReactNode {
  const itens = itensDe<unknown>(b)
  if (b.tipo === 'leitura' && b.texto)
    return (
      <div className="leitura">
        {b.nota && <span className="hint">{b.nota}</span>}
        {b.texto}
      </div>
    )
  if (b.tipo === 'nota' && b.texto) return <Segredo texto={b.texto} />
  if (b.tipo === 'leitura' || b.tipo === 'nota' || !itens.length)
    return <p className="muted sm m0">{traduz('Vazio. Use o lápis para preencher.')}</p>
  switch (b.tipo) {
    case 'lista':
      return (
        <ul className="fl">
          {itensDe<string>(b).map((x, j) => (
            <li key={j} /* NOSONAR */>{txt(x)}</li>
          ))}
        </ul>
      )
    case 'quem':
      return (
        <ul className="fl">
          {itensDe<ItemQuem>(b).map((q, j) => (
            <li key={j} /* NOSONAR */ className="q">
              <div className="quem">
                {q.img && (
                  <Imagem
                    src={q.img}
                    rotulo={traduz('Ver a imagem em tela cheia: {{t}}', { t: q.t || traduz('pessoa') })}
                  />
                )}
                <div className="itbody">
                  {q.t}
                  {q.motiva && (
                    <span className="motiva">
                      <b>{traduz('Quer:')}</b> {q.motiva}
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )
    case 'avancar':
      return (
        <ul className="fl">
          {itensDe<ItemAvancar>(b).map((a, j) => (
            <li key={j} /* NOSONAR */>
              {a.tipo && a.tipo !== 'nota' && (
                <span className={'tag ' + a.tipo}>{a.tipo === 'forcado' ? traduz('Obrigatório') : a.tipo}</span>
              )}
              {a.t}
              {!!a.sub?.length && (
                <ul>
                  {a.sub.map((x, m) => (
                    <li key={m} /* NOSONAR */>{x}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )
    case 'dialogo':
      return (
        <>
          {itensDe<ItemDialogo>(b).map((d, j) => (
            <div key={j} /* NOSONAR */ className="dlg">
              <b>{d.quem}</b>
              <q>{d.fala}</q>
            </div>
          ))}
        </>
      )
    case 'testes':
      return <Testes itens={itensDe<ItemTeste>(b)} mestre={mestre} />
    case 'trilha':
      return <Trilha itens={itensDe<ItemTrilha>(b)} />
    case 'imagens':
      return (
        <div className="imgrow">
          {itensDe<string>(b).map((src, j) => (
            <Imagem key={src + j} src={src} rotulo={traduz('Ver a imagem {{j}} em tela cheia', { j: j + 1 })} />
          ))}
        </div>
      )
    default:
      return null
  }
}

/* ---------- BLOCO ABERTO ---------- */

type Editor = {
  b: BlocoCena
  k: string
  muda: (p: string, v: unknown) => void
  mudaItens: (fn: (l: unknown[]) => unknown[]) => void
  tira: (p: string, desfaz?: boolean) => void
  poe: (p: string, novo: unknown) => void
}

function listaEm(b: BlocoCena, p: string): unknown[] {
  let atual: unknown = b
  for (const parte of caminho(p))
    atual = atual && typeof atual === 'object' ? (atual as Record<string | number, unknown>)[parte] : undefined
  return Array.isArray(atual) ? atual : []
}

function ListaDeTexto({
  ed,
  base,
  rotulo,
  placeholder,
}: Readonly<{ ed: Editor; base: string; rotulo: (j: number) => string; placeholder?: string }>) {
  const itens = listaEm(ed.b, base).map(txt)
  const grava = (nova: string[]) => ed.muda(base, nova)
  return (
    <>
      {itens.map((x, j) => (
        <li key={j} /* NOSONAR */>
          <span className="nlrow">
            <TextoNl
              nl={base + '.' + j}
              valor={x}
              rotulo={rotulo(j)}
              placeholder={placeholder}
              muda={(v) => ed.muda(base + '.' + j, v)}
              onKeyDown={(e) => teclaDeLista(e, ed.k, base, itens, j, grava)}
            />
            <BotaoTira rotulo={traduz('Tirar o item {{j}}', { j: j + 1 })} faz={() => ed.tira(base + '.' + j)} />
          </span>
        </li>
      ))}
    </>
  )
}

function EdQuem({ ed }: Readonly<{ ed: Editor }>) {
  const itens = itensDe<ItemQuem>(ed.b)
  function imagem(j: number, alvo: HTMLElement): void {
    escolherImagem(itens[j]?.img ?? '', { origem: alvo })
      .then((rel) => {
        if (rel !== null) ed.muda('itens.' + j + '.img', rel)
      })
      .catch(() => undefined)
  }
  return (
    <ul className="fl">
      {itens.map((q, j) => (
        <li key={j} /* NOSONAR */ className="q">
          <div className="quem nlit">
            <button
              type="button"
              className="nlimg nlava"
              aria-label={q.img ? traduz('Trocar a imagem') : traduz('Adicionar uma imagem')}
              onClick={(e) => imagem(j, e.currentTarget)}
            >
              {q.img ? <img src={IMG(q.img, 'mini')} alt="" /> : <span aria-hidden="true">+</span>}
            </button>
            <div className="itbody">
              <TextoNl
                nl={'itens.' + j + '.t'}
                valor={q.t ?? ''}
                placeholder={traduz('Nome: descrição curta')}
                rotulo={traduz('Nome: descrição curta (quem é e o que faz ali)')}
                muda={(v) => ed.muda('itens.' + j + '.t', v)}
              />
              <span className="motiva">
                <b>{traduz('Quer:')}</b>{' '}
                <LinhaNl
                  nl={'itens.' + j + '.motiva'}
                  curto
                  valor={q.motiva ?? ''}
                  placeholder={traduz('o que quer (opcional)')}
                  rotulo={traduz('O que quer (opcional)')}
                  muda={(v) => ed.muda('itens.' + j + '.motiva', v)}
                />
              </span>
            </div>
            <BotaoTira rotulo={traduz('Tirar esta pessoa')} faz={() => ed.tira('itens.' + j, true)} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function EdAvancar({ ed }: Readonly<{ ed: Editor }>) {
  const itens = itensDe<ItemAvancar>(ed.b)
  return (
    <ul className="fl">
      {itens.map((a, j) => (
        <li key={j} /* NOSONAR */>
          <span className="nlrow">
            <select
              className={'nl tag ' + (a.tipo ?? 'nota')}
              data-nl={'itens.' + j + '.tipo'}
              aria-label={traduz('Marca')}
              value={a.tipo ?? 'nota'}
              onChange={(e) => ed.muda('itens.' + j + '.tipo', e.target.value)}
            >
              {MARCAS().map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </select>
            <TextoNl
              nl={'itens.' + j + '.t'}
              valor={a.t ?? ''}
              placeholder={traduz('O que acontece')}
              rotulo={traduz('O que acontece')}
              muda={(v) => ed.muda('itens.' + j + '.t', v)}
            />
            <BotaoTira rotulo={traduz('Tirar o item')} faz={() => ed.tira('itens.' + j, true)} />
          </span>
          <ul>
            <ListaDeTexto ed={ed} base={'itens.' + j + '.sub'} rotulo={() => traduz('Detalhe')} />
          </ul>
          <BotaoMais
            rotulo={traduz('detalhe')}
            k={'itens.' + j + '.sub'}
            faz={() => ed.poe('itens.' + j + '.sub', '')}
          />
        </li>
      ))}
    </ul>
  )
}

function EdDialogo({ ed }: Readonly<{ ed: Editor }>) {
  return (
    <>
      {itensDe<ItemDialogo>(ed.b).map((d, j) => (
        <div key={j} /* NOSONAR */ className="dlg nlit">
          <b>
            <LinhaNl
              nl={'itens.' + j + '.quem'}
              valor={d.quem ?? ''}
              placeholder={traduz('Quem fala')}
              rotulo={traduz('Quem fala')}
              muda={(v) => ed.muda('itens.' + j + '.quem', v)}
            />
          </b>
          <TextoNl
            nl={'itens.' + j + '.fala'}
            className="nlfala"
            valor={d.fala ?? ''}
            placeholder={traduz('A fala')}
            rotulo={traduz('A fala')}
            muda={(v) => ed.muda('itens.' + j + '.fala', v)}
          />
          <BotaoTira rotulo={traduz('Tirar a fala')} faz={() => ed.tira('itens.' + j, true)} />
        </div>
      ))}
    </>
  )
}

function EdTestes({ ed }: Readonly<{ ed: Editor }>) {
  return (
    <div className="testes">
      {itensDe<ItemTeste>(ed.b).map((t, j) => {
        const base = 'itens.' + j
        const faixas = (t.f ?? []).map(txt)
        return (
          <div key={j} /* NOSONAR */ className="teste nlit">
            <span className="per">
              <LinhaNl
                nl={base + '.p'}
                valor={t.p ?? ''}
                placeholder={traduz('Perícia ou rolagem')}
                rotulo={traduz('Perícia ou rolagem')}
                muda={(v) => ed.muda(base + '.p', v)}
              />
            </span>
            <div className="itbody">
              <TextoNl
                nl={base + '.t'}
                valor={t.t ?? ''}
                placeholder={traduz('O que o personagem tenta')}
                rotulo={traduz('O que o personagem tenta')}
                muda={(v) => ed.muda(base + '.t', v)}
              />
              <div>
                {faixas.map((f, m) => (
                  <span key={m} /* NOSONAR */ className="faixa nlrow">
                    <TextoNl
                      nl={base + '.f.' + m}
                      valor={f}
                      placeholder={traduz('15 · o que acontece')}
                      rotulo={traduz('15 · o que acontece (resultado; comece com o número para destacar)')}
                      muda={(v) => ed.muda(base + '.f.' + m, v)}
                      onKeyDown={(e) =>
                        teclaDeLista(e, ed.k, base + '.f', faixas, m, (nova) => ed.muda(base + '.f', nova))
                      }
                    />
                    <BotaoTira rotulo={traduz('Tirar o resultado')} faz={() => ed.tira(base + '.f.' + m)} />
                  </span>
                ))}
                <BotaoMais rotulo={traduz('resultado')} k={base + '.f'} faz={() => ed.poe(base + '.f', '')} />
              </div>
            </div>
            <BotaoTira rotulo={traduz('Tirar o teste')} faz={() => ed.tira(base, true)} />
          </div>
        )
      })}
    </div>
  )
}

function EdTrilha({ ed }: Readonly<{ ed: Editor }>) {
  const faixas = useBiblioteca((e) => e.listaFaixas)
  const lista = 'dlNlFaixas-' + ed.k.replaceAll(':', '-')
  function mudaFaixa(j: number, v: string): void {
    ed.muda('itens.' + j + '.faixa', v)
    ed.muda('itens.' + j + '.cat', faixaPorNome(v)?.cat ?? '')
  }
  return (
    <div className="trilharow">
      {itensDe<ItemTrilha>(ed.b).map((tr, j) => (
        <span key={j} /* NOSONAR */ className="tplay nlit">
          <span className="dot" style={{ background: corDaCategoria(tr.cat ?? '') }} />
          <LinhaNl
            nl={'itens.' + j + '.sit'}
            curto
            className="sit"
            valor={tr.sit ?? ''}
            placeholder={traduz('Quando tocar')}
            rotulo={traduz('Quando tocar')}
            muda={(v) => ed.muda('itens.' + j + '.sit', v)}
          />
          <LinhaNl
            nl={'itens.' + j + '.faixa'}
            curto
            lista={lista}
            valor={tr.faixa ?? ''}
            placeholder={traduz('Faixa da Biblioteca')}
            rotulo={traduz('Faixa da Biblioteca')}
            muda={(v) => mudaFaixa(j, v)}
          />
          <BotaoTira rotulo={traduz('Tirar a faixa')} faz={() => ed.tira('itens.' + j)} />
        </span>
      ))}
      <datalist id={lista}>
        {faixas.map((f) => (
          <option key={f.id} value={f.nome} />
        ))}
      </datalist>
    </div>
  )
}

function EdImagens({ ed }: Readonly<{ ed: Editor }>) {
  const itens = itensDe<string>(ed.b)
  function poe(alvo: HTMLElement): void {
    escolherImagem('', { origem: alvo })
      .then((rel) => {
        if (rel) ed.mudaItens((l) => [...l, rel])
      })
      .catch(() => undefined)
  }
  return (
    <div className="imgrow">
      {itens.map((src, j) => (
        <span key={src + j} className="nlit nlthumb">
          <img src={IMG(src, 'mini')} alt="" />
          <BotaoTira rotulo={traduz('Tirar a imagem {{j}}', { j: j + 1 })} faz={() => ed.tira('itens.' + j)} />
        </span>
      ))}
      <button
        type="button"
        className="nlimg nlthumb"
        data-nl-addimg="itens"
        aria-label={traduz('Adicionar uma imagem')}
        onClick={(e) => poe(e.currentTarget)}
      >
        +
      </button>
    </div>
  )
}

function BlocoAberto({ ed }: Readonly<{ ed: Editor }>): ReactNode {
  const { b } = ed
  switch (b.tipo) {
    case 'leitura':
      return (
        <div className="leitura">
          <LinhaNl
            nl="nota"
            className="hint"
            valor={b.nota ?? ''}
            placeholder={traduz('Instrução para você (opcional)')}
            rotulo={traduz('Instrução para você (opcional)')}
            muda={(v) => ed.muda('nota', v)}
          />
          <TextoNl
            nl="texto"
            foco
            valor={b.texto ?? ''}
            placeholder={traduz('O texto para ler em voz alta')}
            rotulo={traduz('O texto para ler em voz alta')}
            muda={(v) => ed.muda('texto', v)}
          />
        </div>
      )
    case 'nota':
      return (
        <div className="segredo">
          <span className="lb">{traduz('Não revele · só você vê')}</span>
          <TextoNl
            nl="texto"
            foco
            className="sectxt"
            valor={b.texto ?? ''}
            placeholder={traduz('O segredo')}
            rotulo={traduz('O segredo')}
            muda={(v) => ed.muda('texto', v)}
          />
        </div>
      )
    case 'lista':
      return (
        <ul className="fl">
          <ListaDeTexto ed={ed} base="itens" rotulo={(j) => traduz('Item {{j}}', { j: j + 1 })} />
        </ul>
      )
    case 'quem':
      return <EdQuem ed={ed} />
    case 'avancar':
      return <EdAvancar ed={ed} />
    case 'dialogo':
      return <EdDialogo ed={ed} />
    case 'testes':
      return <EdTestes ed={ed} />
    case 'trilha':
      return <EdTrilha ed={ed} />
    case 'imagens':
      return <EdImagens ed={ed} />
    default:
      return null
  }
}

/* ---------- BLOCO ---------- */

type PropsBloco = {
  sid: string
  cid: string
  b: BlocoCena
  bi: number
  mestre: boolean
  origem: boolean
  cabeca: ReturnType<ReturnType<typeof useOrdena>['cabeca']>
  alca: ReturnType<ReturnType<typeof useOrdena>['alca']>
}

function Bloco({ sid, cid, b, bi, mestre, origem, cabeca, alca }: Readonly<PropsBloco>) {
  const raiz = useRef<HTMLDivElement>(null)
  const k = 'blk:' + cid + ':' + bi
  const rotulo = b.rotulo || nomeTipo(b.tipo)

  const ed = useBloco(k, raiz, {
    abre: () => {
      const x = blocoAgora(sid, cid, bi)
      if (x && Array.isArray(x.itens) && !x.itens.length && temNovoItem(x.tipo))
        mudaBloco(sid, cid, bi, (y) => ({ ...y, itens: [novoItem(y.tipo)] }))
    },
    limpa: () => mudaBloco(sid, cid, bi, (y) => limpa(y)),
    vazio: () => vazio(blocoAgora(sid, cid, bi)),
    tira: () => tiraBloco(sid, cid, bi),
  })

  const editor: Editor = {
    b,
    k,
    muda: (p, v) => mudaBloco(sid, cid, bi, (y) => grava(y, caminho(p), v)),
    mudaItens: (fn) => mudaBloco(sid, cid, bi, (y) => ({ ...y, itens: fn(itensDe(y)) })),
    tira: (p, desfaz) => {
      const partes = caminho(p)
      const j = partes.pop()
      const lista = listaEm(b, partes.join('.'))
      if (typeof j !== 'number') return
      const sem = () =>
        mudaBloco(sid, cid, bi, (y) =>
          grava(
            y,
            partes,
            listaEm(y, partes.join('.')).filter((_, n) => n !== j),
          ),
        )
      pedeFoco(k, lista.length > 1 ? partes.join('.') + '.' + Math.max(0, j - 1) : 'rotulo')
      if (desfaz && !vazio(lista[j])) comDesfazer(traduz('Item removido'), sem)
      else sem()
    },
    poe: (p, novo) => {
      const n = listaEm(b, p).length
      pedeFoco(k, p + '.' + n)
      mudaBloco(sid, cid, bi, (y) => grava(y, caminho(p), [...listaEm(y, p), novo]))
    },
  }

  const add = ADD_DO_BLOCO[b.tipo]
  const adds = add ? [{ rot: add, k: 'itens', faz: () => editor.poe('itens', novoItem(b.tipo)) }] : []

  return (
    <div // NOSONAR
      ref={raiz}
      className={'blk' + (ed ? ' nled' : '') + (origem ? ' ord-origem' : '')}
      data-item={bi}
      data-nlb={ed ? k : undefined}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div className="blkhd" {...cabeca}>
        <button
          {...alca}
          aria-label={traduz('Mover o bloco {{rotulo}} (arraste, use as setas ou clique para escolher a posição)', {
            rotulo,
          })}
        >
          {ALCA}
        </button>
        {ed ? (
          <span className="flb">
            <LinhaNl
              nl="rotulo"
              valor={b.rotulo ?? ''}
              placeholder={nomeTipo(b.tipo)}
              rotulo={traduz('Título do bloco')}
              muda={(v) => editor.muda('rotulo', v)}
            />
          </span>
        ) : (
          <span className="flb">{rotulo}</span>
        )}
        <span className="blktools">
          <Lapis k={k} rotulo={traduz('o bloco {{rotulo}}', { rotulo })} />
        </span>
      </div>
      {ed ? <BlocoAberto ed={editor} /> : <BlocoParado b={b} mestre={mestre} />}
      {ed && (
        <FimEdicao
          adds={adds}
          tira={{
            rot: traduz('Remover bloco'),
            faz: () => comDesfazer(traduz('Bloco removido'), () => tiraBloco(sid, cid, bi)),
          }}
        />
      )}
    </div>
  )
}

/* ---------- CORPO DA CENA ---------- */

function novoBlocoNaCena(sid: string, cid: string, tipo: string): void {
  const bi = poeBloco(sid, cid, tipo)
  if (bi >= 0) abreEdicao('blk:' + cid + ':' + bi, { novo: true })
}

export function CorpoCena({ sid, c, mestre }: Readonly<{ sid: string; c: CenaGuia; mestre: boolean }>) {
  const { vmin } = useVocab()
  const blocos = blocosDe(c)
  const [tipo, setTipo] = useState('lista')
  const ord = useOrdena<HTMLDivElement>({
    n: blocos.length,
    rotulo: (i) => blocos[i]?.rotulo || nomeTipo(blocos[i]?.tipo ?? ''),
    move: (de, para) => ordenaBlocos(sid, c.id, de, para),
  })
  return (
    <div className="sbody" ref={ord.lista} data-c={c.id}>
      {ord.ordem().map((bi) => {
        const b = blocos[bi]
        if (!b) return null
        return (
          <Bloco
            key={bi /* NOSONAR */}
            sid={sid}
            cid={c.id}
            b={b}
            bi={bi}
            mestre={mestre}
            origem={ord.arrastando === bi}
            cabeca={ord.cabeca(bi)}
            alca={ord.alca(bi)}
          />
        )
      })}
      {!blocos.length && (
        <p className="muted sm m0">{traduz('Esta {{cena}} ainda está vazia.', { cena: vmin('cena') })}</p>
      )}
      <div className="addrow centro-v">
        <select
          className="selmini"
          aria-label={traduz('Tipo de bloco')}
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
        >
          {TIPOS_BLOCO().map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
        <button type="button" className="addbtn" data-act="blk-add" onClick={() => novoBlocoNaCena(sid, c.id, tipo)}>
          {traduz('+ bloco')}
        </button>
      </div>
    </div>
  )
}

/* ---------- CABECALHO DA CENA ---------- */

export function useCabecaCena(sid: string, c: CenaGuia, raiz: React.RefObject<HTMLElement | null>): boolean {
  return useBloco('scn:' + c.id, raiz, {
    vazio: () => {
      const x = cenaAgora(sid, c.id)
      return !x || (!txt(x.titulo).trim() && !blocosDe(x).length)
    },
    tira: () => tiraCena(sid, c.id),
    fecha: () =>
      mudaCena(sid, c.id, (x) => {
        const titulo = txt(x.titulo).trim() || traduz('Sem título')
        const n = txt(x.n).trim()
        return titulo === x.titulo && n === x.n ? x : { ...x, titulo, n }
      }),
  })
}

export function CamposCena({ s, c }: Readonly<{ s: SessaoGuia; c: CenaGuia }>) {
  const { Vm } = useVocab()
  const terr = territorioDe(s, c.territorio)
  const muda = (parte: Partial<CenaGuia>) => mudaCena(s.id, c.id, (x) => ({ ...x, ...parte }))
  const para = (e: EventoMouse | EventoTecla) => e.stopPropagation()
  return (
    <>
      <span className="sn">
        <LinhaNl
          nl="n"
          curto
          valor={txt(c.n)}
          placeholder={traduz('Rótulo')}
          rotulo={traduz('Rótulo curto (aparece no cartão do quadro)')}
          muda={(v) => muda({ n: v })}
        />
      </span>
      <span className="st">
        <LinhaNl
          nl="titulo"
          foco
          valor={txt(c.titulo)}
          placeholder={traduz('O que acontece nela')}
          rotulo={traduz('Título: o que acontece nela')}
          muda={(v) => muda({ titulo: v })}
        />
      </span>
      <select
        className="nl mini"
        data-nl="territorio"
        style={{ borderColor: terr.cor, ['--cor' as string]: terr.cor }}
        aria-label={Vm('territorio')}
        value={txt(c.territorio)}
        onClick={para}
        onChange={(e) => muda({ territorio: e.target.value })}
      >
        {territoriosDe(s).map((t) => (
          <option key={t.id} value={t.id}>
            {t.nome}
          </option>
        ))}
      </select>
      <button
        type="button"
        className={'mini nlalt' + (c.forcado ? ' f' : '')}
        data-nl-alt="forcado"
        aria-pressed={!!c.forcado}
        title={traduz('Acontece de qualquer jeito, seja qual for o caminho da mesa')}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          muda({ forcado: !c.forcado })
        }}
      >
        {traduz('Obrigatória')}
      </button>
    </>
  )
}

export function MarcasCena({ s, c }: Readonly<{ s: SessaoGuia; c: CenaGuia }>) {
  const terr = territorioDe(s, c.territorio)
  return (
    <>
      <span className="mini" style={{ borderColor: terr.cor, ['--cor' as string]: terr.cor }}>
        {terr.nome}
      </span>
      {!!c.forcado && <span className="mini f">{traduz('Obrigatória')}</span>}
    </>
  )
}

export function FimCena({ sid, c }: Readonly<{ sid: string; c: CenaGuia }>) {
  const { Vm } = useVocab()
  return (
    <FimEdicao
      tira={{
        rot: traduz('Remover {{x}}', { x: Vm('cena').toLowerCase() }),
        faz: () => comDesfazer(traduz('{{cena}} removida', { cena: Vm('cena') }), () => tiraCena(sid, c.id)),
      }}
    />
  )
}

export function tituloDaCena(c: CenaGuia): string {
  const n = txt(c.n)
  const t = txt(c.titulo) || traduz('Sem título')
  return n ? n + ' · ' + t : t
}
