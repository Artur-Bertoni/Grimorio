import { compara } from '@/shared/i18n/format'
import { frase } from '@/shared/i18n/phrase'
import { Vazio } from '@/shared/ui/empty'
import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { Troca } from '@/shared/ui/stage'
import { ComGuia, EsqueletoLista } from '@/shared/ui/guide-gate'
import { Cabeca } from '@/shared/ui/page'
import { usePaginacao } from '@/shared/ui/pagination'
import { SubNav, useDirecaoSub } from '@/shared/ui/subnav'
import {
  confirmarFaixas,
  confirmarLivros,
  editarCategoria,
  moverFaixa,
  renomearLivro,
  categoriaDoArquivo,
  type LivroAEnviar,
} from './library-forms'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { abrirPdf } from './open-book'
import {
  arquivoDaImagem,
  carregaCatalogo,
  corDaCategoria,
  recarregaCatalogo,
  SEM_CATEGORIA,
  tentaCatalogoDeNovo,
  useBiblioteca,
  type DocCatalogo,
  type FaixaCatalogo,
  type ImagemCatalogo,
} from '@/shared/state/catalog'
import { IMG } from '@/shared/lib/media'
import { BotaoMais } from '@/shared/ui/item-menu'
import { Dica } from '@/shared/ui/hint'
import { IconeOlho, IconeTocar } from '@/shared/ui/icons'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { alternaPausa, tocar, usePlayer } from '@/features/soundtrack/player'
import { t } from '@/shared/i18n/i18n'
import { recarregaIndice } from './search'
import { useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { escolherArquivos, mb, upload, type Progresso } from '@/shared/lib/transfer'
import { editarElenco } from '@/features/cast/cast-forms'
import { confirmar } from '@/shared/layers/confirm'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { tarefaLonga } from '@/shared/layers/task'
import { projetar } from '@/features/cast/viewer'
import { CapaDoLivro } from './covers'
import { gravarLocal, lerLocal } from '@/shared/state/store'

type Aba = 'livros' | 'trilha' | 'imagens'

const ABAS: Aba[] = ['livros', 'trilha', 'imagens']

function ehAba(x: string): x is Aba {
  return (ABAS as string[]).includes(x)
}

/* ---------- ENVIO ---------- */

type Envio = { nome: string; manda: (p: Progresso) => Promise<unknown> }

function rotaMidia(cid: number, resto: string): string {
  return '/api/c/' + cid + '/midia' + resto
}

function enviaLivro(cid: number, l: LivroAEnviar): Envio {
  return {
    nome: l.f.name,
    manda: (p) => {
      const fd = new FormData()
      fd.append('abrev', l.ab)
      fd.append('nome', l.nome)
      fd.append('arquivo', l.f)
      return upload(rotaMidia(cid, '/pdf'), fd, p)
    },
  }
}

function enviaFaixa(cid: number, f: File): Envio {
  return {
    nome: f.name,
    manda: (p) => {
      const fd = new FormData()
      fd.append('categoria', categoriaDoArquivo(f))
      fd.append('nome', f.name.replace(/\.[^.]+$/, ''))
      fd.append('arquivo', f)
      return upload(rotaMidia(cid, '/audio'), fd, p)
    },
  }
}

function enviaImagem(cid: number, f: File): Envio {
  return {
    nome: f.name,
    manda: (p) => {
      const fd = new FormData()
      fd.append('nome', f.name.replace(/\.[^.]+$/, ''))
      fd.append('arquivo', f)
      return upload(rotaMidia(cid, '/img'), fd, p)
    },
  }
}

const TITULO_DO_ENVIO: Record<Aba, string> = {
  get livros() {
    return t('Enviando livros')
  },
  get trilha() {
    return t('Enviando faixas')
  },
  get imagens() {
    return t('Enviando imagens')
  },
}

function atualizaTudo(): void {
  recarregaCatalogo().catch(() => undefined)
  recarregaIndice().catch(() => undefined)
}

async function fila(aba: Aba, envios: Envio[]): Promise<void> {
  if (!envios.length) {
    aviso(t('Nenhum arquivo desse tipo no que você escolheu'), 'aviso')
    return
  }
  const h = tarefaLonga(TITULO_DO_ENVIO[aba])
  const erros: string[] = []
  for (const [i, e] of envios.entries()) {
    const tx = (envios.length > 1 ? t('Arquivo {{i}} de {{n}}:', { i: i + 1, n: envios.length }) + ' ' : '') + e.nome
    h.passo(tx, i / envios.length)
    const progresso = (fr: number) => {
      if (fr >= 1) h.passo(t('{{tx}} · processando…', { tx }), null)
      else h.passo(tx, (i + fr) / envios.length)
    }
    try {
      await e.manda(progresso) // NOSONAR
    } catch (err) {
      erros.push(e.nome + ': ' + mensagemDeErro(err))
    }
  }
  atualizaTudo()
  const ok = envios.length - erros.length
  if (!erros.length) {
    h.fim(
      envios.length === 1
        ? t('Arquivo enviado e pronto para usar.')
        : t('{{n}} arquivos enviados e prontos para usar.', { n: envios.length }),
      'ok',
    )
    return
  }
  h.fim(
    ok ? t('{{ok}} de {{n}} enviados. Estes falharam:', { ok, n: envios.length }) : t('Nenhum arquivo entrou:'),
    ok ? 'aviso' : 'erro',
    erros,
  )
}

const TIPOS: Record<Aba, { re: RegExp; aceita: string }> = {
  livros: { re: /\.pdf$/i, aceita: '.pdf' },
  trilha: { re: /\.(mp3|m4a|ogg|wav)$/i, aceita: 'audio/*' },
  imagens: { re: /\.(webp|png|jpe?g|gif|avif|svg)$/i, aceita: 'image/*' },
}

async function manda(cid: number, aba: Aba, pasta: boolean): Promise<void> {
  const tipo = TIPOS[aba]
  const escolhidos = await escolherArquivos({ pasta, aceita: pasta ? undefined : tipo.aceita })
  if (!escolhidos.length) return
  const bons = escolhidos.filter((f) => tipo.re.test(f.name))
  if (aba === 'livros' && bons.length) {
    const l = await confirmarLivros(bons)
    if (l.length)
      await fila(
        aba,
        l.map((x) => enviaLivro(cid, x)),
      )
  } else if (aba === 'trilha' && bons.length) {
    if (await confirmarFaixas(bons))
      await fila(
        aba,
        bons.map((f) => enviaFaixa(cid, f)),
      )
  } else {
    await fila(
      aba,
      bons.map((f) => (aba === 'trilha' ? enviaFaixa(cid, f) : enviaImagem(cid, f))),
    )
  }
}

/* ---------- ACOES ---------- */

function trava(botao: HTMLElement, sim: boolean): void {
  if (botao instanceof HTMLButtonElement) botao.disabled = sim
}

async function apagaArquivo(cid: number, id: number, nome: string, botao: HTMLElement): Promise<void> {
  const sim = await confirmar(t('Não dá para desfazer.'), {
    titulo: t('Apagar “{{nome}}”?', { nome }),
    sim: t('Apagar o arquivo'),
  })
  if (!sim) return
  trava(botao, true)
  botao.setAttribute('aria-busy', 'true')
  try {
    await api(rotaMidia(cid, '/' + id), { method: 'DELETE' })
    aviso(t('Arquivo apagado'), 'ok')
    atualizaTudo()
  } catch (e) {
    trava(botao, false)
    botao.removeAttribute('aria-busy')
    aviso(mensagemDeErro(e), 'erro')
  }
}

function apagar(cid: number, id: number, nome: string, botao: HTMLElement): void {
  apagaArquivo(cid, id, nome, botao).catch(() => undefined)
}

function alternaPublico(cid: number, d: DocCatalogo, botao: HTMLButtonElement): void {
  botao.disabled = true
  api(rotaMidia(cid, '/' + d.id), { method: 'PUT', body: { publico: !d.publico } })
    .then(() => {
      atualizaTudo()
    })
    .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
    .finally(() => {
      botao.disabled = false
    })
}

function releCapitulos(cid: number, d: DocCatalogo): void {
  const h = tarefaLonga(t('Relendo o livro'), t('Relendo o PDF…'))
  api<{ paginas?: number; comCapitulo?: number }>(rotaMidia(cid, '/' + d.id + '/reindexar'), { method: 'POST' })
    .then((r) => {
      atualizaTudo()
      h.fim(
        r?.comCapitulo
          ? t('{{comCapitulo}} de {{paginas}} páginas ganharam capítulo.', {
              comCapitulo: r.comCapitulo,
              paginas: r.paginas ?? 0,
            })
          : t('Pronto. Este PDF não tem sumário, então fica sem capítulos.'),
        'ok',
      )
    })
    .catch((e: unknown) =>
      h.fim(t('Não consegui reler o livro: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro'),
    )
}

function reescanear(cid: number): void {
  const h = tarefaLonga(t('Procurando arquivos novos'), t('Procurando…'))
  api<{ pdfs?: number; audios?: number; imagens?: number }>(rotaMidia(cid, '/reescanear'), { method: 'POST' })
    .then((r) => {
      atualizaTudo()
      const p = r?.pdfs ?? 0
      const a = r?.audios ?? 0
      const i = r?.imagens ?? 0
      h.fim(
        p + a + i ? t('{{p}} PDFs, {{a}} faixas e {{i}} imagens registrados.', { p, a, i }) : t('Nenhum arquivo novo.'),
        'ok',
      )
    })
    .catch((e: unknown) =>
      h.fim(t('A procura falhou: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro'),
    )
}

/* ---------- LIVROS ---------- */

function OlhoDoLivro({ cid, x }: Readonly<{ cid: number; x: DocCatalogo }>) {
  const { vmin } = useVocab()
  const j = vmin('jogadores')
  return (
    <button
      type="button"
      className="edb ico"
      data-pub={x.id}
      aria-pressed={!!x.publico}
      aria-label={t('Mostrar aos {{j}}: {{nome}}', { j, nome: x.nome })}
      title={
        x.publico
          ? t('Os {{j}} veem. Clique para esconder.', { j })
          : t('Só você vê. Clique para mostrar aos {{j}}.', { j })
      }
      onClick={(e) => alternaPublico(cid, x, e.currentTarget)}
    >
      <IconeOlho aberto={!!x.publico} />
    </button>
  )
}

function MaisDoLivro({ cid, x }: Readonly<{ cid: number; x: DocCatalogo }>) {
  return (
    <BotaoMais
      nome={x.nome}
      data-mais={x.id}
      acoes={[
        { rotulo: t('Renomear'), faz: (a) => renomearLivro(x, a) },
        { rotulo: t('Reler capítulos'), dica: t('Lê o livro de novo para a busca'), faz: () => releCapitulos(cid, x) },
        { rotulo: t('Remover'), perigo: true, faz: (a) => apagar(cid, x.id, x.nome, a) },
      ]}
    />
  )
}

function NomeDoLivro({ x }: Readonly<{ x: DocCatalogo }>) {
  return (
    <b>
      <button
        type="button"
        className="cadabre"
        data-abrir={x.abrev}
        onClick={(e) => abrirPdf(x.abrev, 1, { origem: e.currentTarget.closest('[data-doc]') })}
      >
        {x.nome}
      </button>
    </b>
  )
}

function DadosDoLivro({ x }: Readonly<{ x: DocCatalogo }>) {
  return (
    <p className="muted sm m0">
      {frase(
        t('<1>{{abrev}}</1> · {{paginas}} páginas · {{mb}}', {
          abrev: x.abrev,
          paginas: x.paginas ?? 0,
          mb: mb(x.tamanho ?? 0),
        }),
        [(x) => <span title={t('Abreviação')}>{x}</span>],
      )}
    </p>
  )
}

const VER_LISTA = 'grim_bib_lista'

function Livros({ cid, docs }: Readonly<{ cid: number; docs: DocCatalogo[] }>) {
  const [lista, setLista] = useState(() => lerLocal(VER_LISTA) === '1')
  const pg = usePaginacao('bib:livros', docs, 24, t('Páginas dos livros'))
  if (!docs.length) return <Vazio chave="livros">{t('Nenhum livro ainda.')}</Vazio>

  function ver(emLista: boolean): void {
    gravarLocal(VER_LISTA, emLista ? '1' : '')
    setLista(emLista)
  }

  return (
    <>
      <fieldset className="vmodes mb-3" aria-label={t('Como ver os livros')}>
        <button type="button" data-lv="capas" aria-pressed={!lista} onClick={() => ver(false)}>
          {t('Capas')}
        </button>
        <button type="button" data-lv="lista" aria-pressed={lista} onClick={() => ver(true)}>
          {t('Lista')}
        </button>
      </fieldset>
      {lista ? (
        <div className="alist">
          {pg.itens.map((x) => (
            <div key={x.id} className="arow lvlinha" data-doc={x.abrev}>
              <div className="arowtx">
                <NomeDoLivro x={x} />
                <DadosDoLivro x={x} />
              </div>
              <OlhoDoLivro cid={cid} x={x} />
              <MaisDoLivro cid={cid} x={x} />
            </div>
          ))}
        </div>
      ) : (
        <div className="lvgrid">
          {pg.itens.map((x) => (
            <article key={x.id} className="lvcard" data-doc={x.abrev}>
              <CapaDoLivro d={x} />
              <div className="lvtx">
                <NomeDoLivro x={x} />
                <DadosDoLivro x={x} />
                <div className="lvacoes">
                  <OlhoDoLivro cid={cid} x={x} />
                  <span className="cresce" />
                  <MaisDoLivro cid={cid} x={x} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {pg.nav}
    </>
  )
}

/* ---------- TRILHA ---------- */

type PropsCategoria = { cid: number; nome: string; faixas: FaixaCatalogo[]; todas: string[] }

function Categoria({ cid, nome, faixas, todas }: Readonly<PropsCategoria>) {
  const pg = usePaginacao('bib:trilha:' + nome, faixas, 20, t('Páginas de {{nome}}', { nome }))
  return (
    <div className="fld mb-3" data-cat={nome}>
      <div className="sechd">
        <span className="flb cresce" style={{ '--cor': corDaCategoria(nome) } as CSSProperties}>
          <i className="catdot" aria-hidden="true" />
          {nome} ({faixas.length})
        </span>
        <button
          type="button"
          className="edb ico"
          data-cated={nome}
          title={t('Editar categoria')}
          aria-label={t('Editar a categoria {{nome}}', { nome })}
          onClick={(e) => editarCategoria(nome, faixas, e.currentTarget)}
        >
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
        </button>
      </div>
      <div className="alist">
        {pg.itens.map((f) => (
          <div key={f.id} className="arow">
            <BotaoTocar nome={f.nome} />
            <div className="arowtx curto">
              <b>{f.nome}</b> <span className="muted sm">{mb(f.tamanho ?? 0)}</span>
            </div>
            <BotaoMais
              nome={f.nome}
              data-mais={f.id}
              acoes={[
                { rotulo: t('Mudar categoria'), faz: (a) => moverFaixa(f, nome, todas, a) },
                { rotulo: t('Remover'), perigo: true, faz: (a) => apagar(cid, f.id, f.nome, a) },
              ]}
            />
          </div>
        ))}
      </div>
      {pg.nav}
    </div>
  )
}

function BotaoTocar({ nome }: Readonly<{ nome: string }>) {
  const nesta = usePlayer((e) => !e.base && e.nome === nome)
  const tocando = usePlayer((e) => e.tocando) && nesta
  const rotulo = tocando ? t('Pausar {{nome}}', { nome }) : t('Tocar {{nome}}', { nome })
  return (
    <button
      type="button"
      className={'ibtn ico tocafx' + (tocando ? ' on' : '')}
      data-toca={nome}
      title={rotulo}
      aria-label={rotulo}
      onClick={() => {
        if (nesta) alternaPausa()
        else tocar(nome).catch(() => undefined)
      }}
    >
      <IconeTocar tocando={tocando} />
    </button>
  )
}

function Trilha({ cid, faixas }: Readonly<{ cid: number; faixas: FaixaCatalogo[] }>) {
  const grupos = new Map<string, FaixaCatalogo[]>()
  for (const f of faixas) {
    const c = f.cat || SEM_CATEGORIA()
    grupos.set(c, [...(grupos.get(c) ?? []), f])
  }
  const nomes = [...grupos.keys()].sort((a, b) => compara(a, b))
  if (!nomes.length) return <Vazio chave="faixas">{t('Nenhuma faixa ainda.')}</Vazio>
  return (
    <>
      {nomes.map((c) => (
        <Categoria key={c} cid={cid} nome={c} faixas={grupos.get(c) ?? []} todas={nomes} />
      ))}
    </>
  )
}

/* ---------- IMAGENS ---------- */

function criarEvidencia(cid: number, x: ImagemCatalogo, origem: Element): void {
  const v = vocabAgora()
  const inicial = { nome: x.nome.replace(/\.[a-z0-9]{2,5}$/i, ''), img: arquivoDaImagem(x) }
  editarElenco('pistas', null, {
    origem,
    inicial,
    aoCriar: (item) =>
      avisoAcao(
        t('{{evidencia}} criada: {{nome}}', { evidencia: v.V('evidencia'), nome: item.nome }),
        t('Ver no Elenco'),
        () => {
          navega({ tela: 'campanha', cid, view: 'elenco', sub: 'pistas', extra: '' })
        },
      ),
  }).catch(() => undefined)
}

function origemDaImagem(x: ImagemCatalogo): Element {
  const caminho = CSS.escape(arquivoDaImagem(x))
  return document.querySelector('[data-ver="' + caminho + '"]') ?? document.body
}

function Imagens({ cid, imagens }: Readonly<{ cid: number; imagens: ImagemCatalogo[] }>) {
  const { V } = useVocab()
  const pg = usePaginacao('bib:imagens', imagens, 48, t('Páginas das imagens'))
  if (!imagens.length) return <Vazio chave="imagens">{t('Nenhuma imagem ainda.')}</Vazio>
  const ver = (x: ImagemCatalogo, e: MouseEvent<HTMLElement>) =>
    projetar(arquivoDaImagem(x), x.nome, {
      origem: e.currentTarget,
      extra: (fechar) => (
        <button
          type="button"
          className="btn"
          data-projev
          onClick={() => {
            fechar()
            criarEvidencia(cid, x, origemDaImagem(x))
          }}
        >
          {t('Criar {{x}}', { x: V('evidencia').toLowerCase() })}
        </button>
      ),
    })
  return (
    <>
      <p className="sm muted">{t('{{n}} imagens', { n: imagens.length })}</p>
      <div className="eigrid">
        {pg.itens.map((x) => (
          <span key={x.id} className="pkit">
            <button
              type="button"
              className="zoom"
              data-ver={arquivoDaImagem(x)}
              aria-label={t('Ver em tela cheia: {{nome}}', { nome: x.nome })}
              onClick={(e) => ver(x, e)}
            >
              <img src={IMG(arquivoDaImagem(x), 'mini')} alt="" loading="lazy" />
            </button>
            <BotaoMais
              nome={x.nome}
              className="pkmais"
              data-mais={x.id}
              acoes={[
                {
                  rotulo: t('Criar {{x}}', { x: V('evidencia').toLowerCase() }),
                  faz: (a) => criarEvidencia(cid, x, a.closest('.pkit') ?? a),
                },
                { rotulo: t('Remover'), perigo: true, faz: (a) => apagar(cid, x.id, x.nome, a) },
              ]}
            />
            <span className="cap">{x.nome}</span>
          </span>
        ))}
      </div>
      {pg.nav}
    </>
  )
}

/* ---------- TELA ---------- */

const ROTULO_ENVIAR: Record<Aba, string> = {
  get livros() {
    return t('Enviar PDFs')
  },
  get trilha() {
    return t('Enviar faixas')
  },
  get imagens() {
    return t('Enviar imagens')
  },
}

const ROTULO_DA_DICA: Record<Aba, string> = {
  get livros() {
    return t('Livros')
  },
  get trilha() {
    return t('Trilha')
  },
  get imagens() {
    return t('Imagens')
  },
}

function textoDaDica(aba: Aba, vmin: (k: string) => string): string {
  if (aba === 'livros')
    return t(
      'Os livros entram na busca (tecla /) e abrem direto na página. PDF escaneado abre, mas não entra na busca. Livro novo fica só para você: abra o olho dos que a {{mesa}} pode consultar.',
      { mesa: vmin('mesa') },
    )
  if (aba === 'trilha')
    return t(
      'Música e ambiência para a {{sessao}}. Enviando uma pasta, cada subpasta vira uma categoria. O que você toca, a {{mesa}} ouve junto. Para tocar só para você, desligue “Tocar para a {{mesa}}” na janela da trilha.',
      { sessao: vmin('sessao'), mesa: vmin('mesa') },
    )
  return t('Retratos, mapas e {{evidencias}}. Os {{jogadores}} só veem as que você liberar.', {
    evidencias: vmin('evidencias'),
    jogadores: vmin('jogadores'),
  })
}

function Lista({ cid, aba }: Readonly<{ cid: number; aba: Aba }>) {
  const { carregado, falhou, listaDocs, listaFaixas, imagens } = useBiblioteca((e) => e)
  if (!carregado) return <CarregandoLista />
  if (falhou) return <ErroAoCarregar texto={t('Não consegui listar.')} tentar={() => tentaCatalogoDeNovo(cid)} />
  if (aba === 'livros') return <Livros cid={cid} docs={listaDocs} />
  if (aba === 'trilha') return <Trilha cid={cid} faixas={listaFaixas} />
  return <Imagens cid={cid} imagens={imagens} />
}

function Parte({ cid, aba }: Readonly<{ cid: number; aba: Aba }>) {
  const { vmin } = useVocab()
  const envia = (pasta: boolean) => {
    manda(cid, aba, pasta).catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
  }
  return (
    <div className="bibparte">
      <div className="addrow">
        <button type="button" className="btn" id="bbUp" onClick={() => envia(false)}>
          {ROTULO_ENVIAR[aba]}
        </button>
        <button type="button" className="btn sec" id="bbPasta" onClick={() => envia(true)}>
          {t('Enviar uma pasta inteira')}
        </button>
        <Dica id="bbDica" rotulo={ROTULO_DA_DICA[aba]} texto={textoDaDica(aba, vmin)} />
      </div>
      <div id="bbList" className="mt-4">
        <Lista cid={cid} aba={aba} />
      </div>
      {aba === 'livros' && (
        <details className="mt-6 avancado">
          <summary className="sm muted">{t('Avançado')}</summary>
          <div className="mt-3">
            <button type="button" className="btn sec" id="bbScan" onClick={() => reescanear(cid)}>
              {t('Procurar arquivos novos')}
            </button>
            <p className="sm muted leitura-larga">
              {t('Encontra livros, faixas e imagens que chegaram por fora do app.')}
            </p>
          </div>
        </details>
      )}
    </div>
  )
}

function Biblioteca({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  const { Vm } = useVocab()
  const nome = useApp((e) => e.campanhas.find((c) => c.id === cid)?.nome ?? '')
  const aba: Aba = ehAba(sub) ? sub : 'livros'
  const dir = useDirecaoSub(ABAS, aba)
  const itens = [
    { id: 'livros', rotulo: t('Livros') },
    { id: 'trilha', rotulo: Vm('trilha') },
    { id: 'imagens', rotulo: t('Imagens') },
  ]

  useEffect(() => {
    carregaCatalogo(cid, true).catch(() => undefined)
  }, [cid])

  return (
    <>
      <Cabeca eyebrow={nome} titulo={t('Biblioteca')} />
      <p className="lead mt-2 mb-3" data-monta>
        {t('Envie uma vez e abra de qualquer aparelho.')}
      </p>
      <div data-monta>
        <SubNav
          rotulo={t('Partes da biblioteca')}
          itens={itens}
          atual={aba}
          traco="traco-bib"
          dado="bib"
          vai={(k) => navega({ tela: 'campanha', cid, view: 'biblioteca', sub: k, extra: '' }, { manterRolagem: true })}
        />
      </div>
      <Troca chave={aba} dir={dir} modo="parte">
        <Parte cid={cid} aba={aba} />
      </Troca>
    </>
  )
}

export function TelaBiblioteca({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  return (
    <ComGuia cid={cid} esqueleto={<EsqueletoLista titulo={t('Biblioteca')} />}>
      <Biblioteca cid={cid} sub={sub} />
    </ComGuia>
  )
}
