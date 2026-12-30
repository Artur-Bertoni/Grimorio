import { t } from '@/shared/i18n/i18n'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { TextItem } from 'pdfjs-dist/types/src/display/api'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { abrePdfDeDados } from '@/features/library/pdf'
import { campoLimpo, criaFicha, modeloDaMesa, type CampoFicha, type FichaResumo } from './sheets'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { corta, norm } from '@/shared/lib/text'

type Bruto = { rot: string; val: string; ck?: boolean }
type Lido = { campos: Bruto[]; linhas: string[]; doc: PDFDocumentProxy }
type Montada = { nome: string; campos: CampoFicha[]; semIa?: boolean }
type FimImportacao = { msg: string; tipo: 'ok' | 'erro' | 'aviso'; ficha: FichaResumo | null }

type Widget = {
  subtype?: string
  fieldName?: string
  fieldValue?: unknown
  checkBox?: boolean
  radioButton?: boolean
  buttonValue?: unknown
  alternativeText?: string
}

/* ---------- LER O PDF ---------- */

function campoDoWidget(a: Widget): Bruto | null {
  if (a.subtype !== 'Widget' || !a.fieldName) return null
  let v = a.fieldValue
  if (a.checkBox || a.radioButton) {
    if (!v || v === 'Off') return null
    if (a.radioButton && a.buttonValue != null && v !== a.buttonValue) return null
    v = a.checkBox ? '1' : v
  }
  if (Array.isArray(v)) v = v.join(', ')
  const val = (typeof v === 'string' || typeof v === 'number' ? String(v) : '').trim()
  const rot = String(a.alternativeText || a.fieldName)
    .replaceAll(/[_.[\]]+/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
  return val && rot ? { rot: corta(rot, 80), val, ck: !!a.checkBox } : null
}

function linhasDoTexto(itens: TextItem[]): string[] {
  const ys = new Map<number, TextItem[]>()
  itens.forEach((it) => {
    if (!it.str?.trim()) return
    const y = Math.round((it.transform[5] as number) / 3)
    ys.set(y, [...(ys.get(y) ?? []), it])
  })
  return [...ys.keys()]
    .sort((a, b) => b - a)
    .map((y) =>
      (ys.get(y) ?? [])
        .sort((a, b) => (a.transform[4] as number) - (b.transform[4] as number))
        .map((it) => it.str)
        .join(' ')
        .replaceAll(/\s+/g, ' ')
        .trim(),
    )
}

function numeros(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i + 1)
}

async function lerPagina(doc: PDFDocumentProxy, i: number): Promise<{ campos: Bruto[]; linhas: string[] }> {
  const p = await doc.getPage(i)
  const [anotacoes, texto] = await Promise.all([
    p.getAnnotations().catch(() => [] as Widget[]),
    p.getTextContent().catch(() => ({ items: [] })),
  ])
  const campos = (anotacoes as Widget[]).map(campoDoWidget).filter((c): c is Bruto => c !== null)
  const itens: unknown[] = texto.items
  return {
    campos,
    linhas: linhasDoTexto(itens.filter((x): x is TextItem => typeof x === 'object' && x !== null && 'str' in x)),
  }
}

async function lerPdf(arq: File): Promise<Lido> {
  const doc = await abrePdfDeDados(await arq.arrayBuffer())
  const paginas = await Promise.all(numeros(Math.min(doc.numPages, 8)).map((i) => lerPagina(doc, i)))
  return { campos: paginas.flatMap((p) => p.campos), linhas: paginas.flatMap((p) => p.linhas), doc }
}

async function paginaEmImagem(doc: PDFDocumentProxy, k: number): Promise<string> {
  const p = await doc.getPage(k)
  const v1 = p.getViewport({ scale: 1 })
  const vp = p.getViewport({ scale: Math.min(2.5, 1500 / v1.width) })
  const cv = document.createElement('canvas')
  cv.width = Math.round(vp.width)
  cv.height = Math.round(vp.height)
  const cx = cv.getContext('2d')
  if (!cx) return ''
  cx.fillStyle = 'white'
  cx.fillRect(0, 0, cv.width, cv.height)
  await p.render({ canvas: cv, canvasContext: cx, viewport: vp }).promise
  return cv.toDataURL('image/jpeg', 0.82).split(',')[1] ?? ''
}

async function paginasEmImagem(doc: PDFDocumentProxy, max: number): Promise<string[]> {
  const imagens = await Promise.all(numeros(Math.min(doc.numPages, max)).map((k) => paginaEmImagem(doc, k)))
  return imagens.filter(Boolean)
}

/* ---------- MONTAR A FICHA ---------- */

function tipoDoValor(b: Bruto): Pick<CampoFicha, 'tipo' | 'val' | 'max'> {
  const bar = /^(-?\d+)\s*\/\s*(\d+)$/.exec(b.val)
  if (b.ck) return { tipo: 'check', val: b.val, max: '' }
  if (bar) return { tipo: 'barra', val: bar[1] ?? '', max: bar[2] ?? '' }
  if (/^[+-]?\d{1,4}$/.test(b.val)) return { tipo: 'num', val: b.val, max: '' }
  return { tipo: b.val.length > 70 || b.val.includes('\n') ? 'area' : 'texto', val: b.val, max: '' }
}

function fichaDoLido(lido: Lido, nomeArq: string): Montada {
  const secDe = new Map(modeloDaMesa(lojaApp.get().mesaBruta).map((m) => [norm(m.rot), m]))
  const bruto = [...lido.campos]
  if (!bruto.length) {
    lido.linhas.forEach((l) => {
      const m = /^(.{2,40}?)\s*:\s*(.{1,400})$/.exec(l)
      if (m) bruto.push({ rot: (m[1] ?? '').trim(), val: (m[2] ?? '').trim() })
    })
  }
  let nome = ''
  const campos: CampoFicha[] = []
  bruto.slice(0, 200).forEach((b) => {
    if (!nome && /^(nome|name|personagem|character)\b/i.test(b.rot) && b.val.length < 80) {
      nome = b.val
      return
    }
    const m = secDe.get(norm(b.rot))
    campos.push(campoLimpo({ sec: m ? m.sec : t('Importado do PDF'), rot: b.rot, ...tipoDoValor(b) }))
  })
  return { nome: nome || nomeArq.replace(/\.pdf$/i, '') || t('Ficha importada'), campos }
}

function fichaDaIa(r: unknown): Montada {
  const o = (typeof r === 'string' ? JSON.parse(r) : r) as { nome?: unknown; campos?: Partial<CampoFicha>[] } | null
  return {
    nome: typeof o?.nome === 'string' ? o.nome.trim() : '',
    campos: (o?.campos ?? []).map(campoLimpo).filter((x) => x.rot),
  }
}

function fim(msg: string, tipo: FimImportacao['tipo'] = 'aviso', ficha: FichaResumo | null = null): FimImportacao {
  return { msg, tipo, ficha }
}

type Passo = (texto: string) => void

async function daImagem(cid: number, lido: Lido, arq: File, passo: Passo, ia: boolean): Promise<FimImportacao> {
  if (!ia) return fim(t('Esse PDF é só imagem e não dá para ler sem a IA.'), 'erro')
  try {
    passo(t('O PDF é só imagem: pedindo ajuda à IA…'))
    const imagens = await paginasEmImagem(lido.doc, 3)
    passo(t('A IA está lendo as páginas…'))
    const lida = fichaDaIa(
      await api('/api/c/' + cid + '/fichas/importar', { method: 'POST', body: { texto: '', imagens } }),
    )
    if (!lida.campos.length) return fim(t('A IA não achou campos nessa ficha.'))
    passo(t('Criando a {{ficha}}…', { ficha: vocabAgora().vmin('ficha') }))
    const f = await criaFicha(
      cid,
      lida.nome || arq.name.replace(/\.pdf$/i, '') || t('Ficha'),
      lida.campos,
      lojaApp.get().papel !== 'MESTRE',
    )
    const vazios = lida.campos.filter((x) => !x.val).length
    const branco = vazios === lida.campos.length ? ' ' + t('(ficha em branco: preencha os valores)') : ''
    return fim(t('A IA leu {{n}} campos{{branco}}. Confira e ajuste.', { n: lida.campos.length, branco }), 'ok', f)
  } catch (e) {
    return fim(t('A IA não conseguiu ler a imagem: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro')
  }
}

async function montada(cid: number, lido: Lido, arq: File, passo: Passo, ia: boolean): Promise<Montada> {
  const local = fichaDoLido(lido, arq.name)
  if (!ia) return local
  passo(t('A IA está organizando os campos…'))
  const texto = corta(
    lido.campos.map((c) => c.rot + ': ' + c.val).join('\n') + '\n--- TEXTO DAS PAGINAS ---\n' + lido.linhas.join('\n'),
    40000,
  )
  try {
    const fi = fichaDaIa(await api('/api/c/' + cid + '/fichas/importar', { method: 'POST', body: { texto } }))
    if (!fi.campos.length) return { ...local, semIa: true }
    return { nome: fi.nome || local.nome, campos: fi.campos }
  } catch {
    return { ...local, semIa: true }
  }
}

async function doTexto(cid: number, lido: Lido, arq: File, passo: Passo, ia: boolean): Promise<FimImportacao> {
  const fi = await montada(cid, lido, arq, passo, ia)
  if (!fi.campos.length) return fim(t('Li o PDF, mas não achei campos com rótulo e valor.'))
  passo(t('Criando a {{ficha}}…', { ficha: vocabAgora().vmin('ficha') }))
  const f = await criaFicha(cid, fi.nome, fi.campos, lojaApp.get().papel !== 'MESTRE')
  const aviso = fi.semIa ? t('A IA não respondeu; montei a ficha só com a leitura do PDF.') + ' ' : ''
  return fim(
    t('{{aviso}}Li {{n}} campos do PDF. Confira e ajuste.', { aviso, n: fi.campos.length }),
    fi.semIa ? 'aviso' : 'ok',
    f,
  )
}

export async function importaFichaDoPdf(cid: number, arq: File, passo: Passo): Promise<FimImportacao> {
  const ia = !!lojaApp.get().eu?.iaConfigurada
  try {
    const lido = await lerPdf(arq)
    const semTexto = !lido.campos.length && lido.linhas.join('').replaceAll(/\s/g, '').length < 20
    return await (semTexto ? daImagem : doTexto)(cid, lido, arq, passo, ia)
  } catch (e) {
    return fim(t('Não consegui ler esse PDF: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro')
  }
}
