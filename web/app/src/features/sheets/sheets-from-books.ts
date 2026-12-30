import { compara } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { lojaGuia } from '@/shared/state/guide'
import type { Indice } from '@/features/library/search'
import { FICHA_PADRAO, formulaDaMesa, type TipoCampoFicha } from './sheets'
import { lojaApp } from '@/shared/state/state'
import { norm, txt } from '@/shared/lib/text'

/* ---------- TERMOS ---------- */

export type GrupoBusca = { sec: string; tipo: TipoCampoFicha; modo: 'termos' | 'lista'; termos: string }

export type TermosFicha = { grupos: GrupoBusca[]; ficha: string; ignorar: string }

const FL_PADRAO: TermosFicha = {
  grupos: [
    {
      get sec() {
        return traduz('Identidade')
      },
      tipo: 'texto',
      modo: 'termos',
      get termos() {
        return traduz(
          'Conceito / Concept; Classe / Class; Origem / Antecedente / Origin / Background; Ancestralidade / Raça / Ancestry / Race; Nível / Level',
        )
      },
    },
    {
      get sec() {
        return traduz('Atributos')
      },
      tipo: 'num',
      modo: 'lista',
      get termos() {
        return traduz('Atributos; Características; Attributes; Ability scores; Abilities')
      },
    },
    {
      get sec() {
        return traduz('Recursos')
      },
      tipo: 'barra',
      modo: 'termos',
      get termos() {
        return traduz(
          'Pontos de vida / PV / Vida / Hit points / HP; Pontos de mana / PM / Mana / MP; Pontos de esforço / Energia / PE; Sorte / Luck',
        )
      },
    },
    {
      get sec() {
        return traduz('Combate')
      },
      tipo: 'num',
      modo: 'termos',
      get termos() {
        return traduz(
          'Defesa / Defense; Classe de armadura / CA / Armor class / AC; Iniciativa / Initiative; Deslocamento / Movimento / Speed; Esquiva / Dodge; Bloqueio / Block',
        )
      },
    },
    {
      get sec() {
        return traduz('Perícias')
      },
      tipo: 'num',
      modo: 'lista',
      get termos() {
        return traduz('Perícias; Skills; Proficiências; Proficiencies')
      },
    },
  ],
  get ficha() {
    return traduz('Ficha de personagem; Ficha do personagem; Character sheet')
  },
  ignorar:
    'Capítulo; Tabela; Página; Exemplo; Exemplos; Nota; Veja; Regras; Introdução; Índice; Sumário; Teste; Testes; Ação; Ações; Total; Valor; Bônus; Chapter; Table; Page; Example; Note; See; Rules; Introduction; Index; Contents; Bonus',
}

const MIN_PAGINAS = 3
const MAX_LISTA = 30

export function termosDaFicha(): TermosFicha {
  const b = lojaGuia.get().guia?.campanha.fichaBusca as TermosFicha | undefined
  return b && Array.isArray(b.grupos) ? b : FL_PADRAO
}

function parte(s: unknown, sep: string): string[] {
  return txt(s)
    .split(sep)
    .map((x) => x.trim())
    .filter(Boolean)
}

function escapa(s: string): string {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

function ehSigla(s: string): boolean {
  return /^[A-Z]{2,4}$/.test(s)
}

function titulo(s: string): string {
  return s.toLowerCase().replaceAll(/(^|\s)(\S)/g, (_m, a: string, b: string) => a + b.toUpperCase())
}

type Pagina = { d: string; p: number; s: string; t: string; n: string; ab: string }

function paginas(ix: Indice): Pagina[] {
  const ab = new Map(ix.docs.map((d) => [d.id, d.abrev || d.id]))
  return ix.pages.map((p) => {
    const t = String(p.t ?? '')
    return { d: p.d, p: p.p, s: p.s ?? '', t, n: norm(t), ab: String(ab.get(p.d) ?? p.d ?? '').toUpperCase() }
  })
}

function onde(pg: Pagina): string {
  return pg.ab + ' p. ' + pg.p
}

function chave(pg: Pagina): string {
  return pg.d + ':' + pg.p
}

type CampoAchado = { rot: string; tipo: TipoCampoFicha; n: number; onde: string; sec?: string }

/* ---------- CAMPOS POR NOME ---------- */

function paginasDoTermo(pgs: Pagina[], termo: string): Pagina[] {
  const sigla = ehSigla(termo)
  const re = sigla
    ? new RegExp('(^|[^A-Za-zÀ-ÿ])' + escapa(termo) + '(?![A-Za-zÀ-ÿ])')
    : new RegExp('(^|[^a-z0-9])' + escapa(norm(termo)) + '(?![a-z0-9])')
  return pgs.filter((pg) => re.test(sigla ? pg.t : pg.n))
}

type Achado = {
  melhor: { s: string; n: number; pg: Pagina } | null
  sigla: { s: string; n: number } | null
  lista: Pagina[]
}

function achaSinonimos(pgs: Pagina[], sins: string[]): Achado {
  let melhor: Achado['melhor'] = null
  let sigla: Achado['sigla'] = null
  const todas = new Map<string, Pagina>()
  for (const s of sins) {
    const ach = paginasDoTermo(pgs, s)
    ach.forEach((pg) => todas.set(chave(pg), pg))
    const primeira = ach[0]
    if (ehSigla(s)) {
      if (ach.length >= MIN_PAGINAS && (!sigla || ach.length > sigla.n)) sigla = { s, n: ach.length }
    } else if (primeira && (!melhor || ach.length > melhor.n)) {
      melhor = { s, n: ach.length, pg: primeira }
    }
  }
  return { melhor, sigla, lista: [...todas.values()] }
}

function rotuloDoCampo({ melhor, sigla }: Achado, sins: string[]): string {
  let rot = melhor?.s ?? sigla?.s ?? sins[0] ?? ''
  if (melhor && sigla && norm(sigla.s) !== norm(melhor.s)) rot += ' (' + sigla.s + ')'
  return rot.charAt(0).toUpperCase() + rot.slice(1)
}

function camposPorNome(pgs: Pagina[], g: GrupoBusca, daFicha: Set<string>): CampoAchado[] {
  const out: CampoAchado[] = []
  for (const campo of parte(g.termos, ';')) {
    const sins = parte(campo, '/')
    const a = achaSinonimos(pgs, sins)
    const { lista } = a
    const naFicha = lista.some((pg) => daFicha.has(chave(pg)))
    const base = a.melhor?.pg ?? lista[0]
    if ((lista.length < MIN_PAGINAS && !naFicha) || !base) continue
    out.push({
      rot: rotuloDoCampo(a, sins),
      tipo: g.tipo,
      n: lista.length,
      onde: onde(base) + (lista.length > 1 ? ' ' + traduz('e mais {{n}}', { n: lista.length - 1 }) : ''),
    })
  }
  return out
}

/* ---------- LISTAS QUE O LIVRO ENUMERA ---------- */

const RABO = ' \t.:…·•|*+-–—/0123456789'

function aparaFim(x: string): string {
  let n = x.length
  while (n > 0 && RABO.includes(x.charAt(n - 1))) n--
  return x.slice(0, n)
}

type Candidato = { nome: string; abr: string }

function candidato(x0: unknown, ign: Set<string>): Candidato | null {
  let x = aparaFim(
    txt(x0)
      .replace(/^[\s•·\-–—*▪●○◦►✦|]+/, '')
      .replace(/^\d+[.)-]?\s+/, ''),
  ).trim()
  let abr = ''
  const ab = x.lastIndexOf('(')
  if (x.endsWith(')') && ab > 0 && x.length - ab - 2 >= 1 && x.length - ab - 2 <= 12) {
    abr = x.slice(ab + 1, -1).trim()
    x = x.slice(0, ab).trim()
  }
  if (x.length < 3 || x.length > 28 || /[0-9:;!?=@#%&"“”]/.test(x)) return null
  if (!/^[A-ZÀ-Ý]/.test(x)) return null
  if (x.split(/\s+/).length > 3) return null
  if (x === x.toUpperCase()) x = titulo(x)
  if (ign.has(norm(x))) return null
  return { nome: x, abr }
}

function pedacos(linha: string): string[] {
  return linha
    .split(/\t|\s{3,}|[,;•·|]/)
    .map((x) => x.trim())
    .filter(Boolean)
}

function naFrase(ls: string[], i: number, dois: number, ign: Set<string>): Candidato[] {
  const linha = ls[i] ?? ''
  let bruto = linha.slice(dois + 1)
  const seguinte = ls[i + 1]
  if (!linha.includes('.', dois) && seguinte) bruto += ' ' + seguinte
  bruto = bruto.replaceAll(/\s+/g, ' ').split('. ')[0] ?? ''
  return bruto
    .split(/[,;]/)
    .flatMap((x) => x.split(/ (?:e|and|ou|or) /))
    .map((x) => candidato(x, ign))
    .filter((c): c is Candidato => !!c)
}

function emBloco(ls: string[], i: number, ign: Set<string>): Candidato[] {
  const bloco: Candidato[] = []
  let erros = 0
  for (let j = i + 1; j < Math.min(ls.length, i + 40) && erros < 3; j++) {
    const lj = (ls[j] ?? '').trim()
    if (!lj) continue
    if (lj.length > 90 && bloco.length) break
    const ps = pedacos(lj)
      .map((x) => candidato(x, ign))
      .filter((c): c is Candidato => !!c)
    if (ps.length) {
      bloco.push(...ps)
      erros = 0
    } else {
      erros++
    }
  }
  return bloco
}

function listaDaLinha(
  ls: string[],
  i: number,
  gs: string[],
  ign: Set<string>,
): { itens: Candidato[]; peso: number } | null {
  const ln = norm(ls[i]).replaceAll(/\s+/g, ' ').trim()
  const g = gs.find((x) => ln.includes(x))
  if (!g) return null
  const pos = ln.indexOf(g)
  const dois = ln.indexOf(':', pos)
  if (dois > 0) {
    const itens = naFrase(ls, i, dois, ign)
    if (itens.length >= 3) return { itens, peso: 2 }
  }
  if (ln.length > 40 || pos > 3) return null
  const bloco = emBloco(ls, i, ign)
  return bloco.length >= 3 ? { itens: bloco, peso: 1 } : null
}

type Contado = { nome: string; n: number; pags: Set<string>; pg: Pagina; abr: string }

function listas(pgs: Pagina[], gatilhos: string[], ign: Set<string>, daFicha: Set<string>): Map<string, Contado> {
  const cand = new Map<string, Contado>()
  const gs = gatilhos.map((x) => norm(x))
  const soma = (c: Candidato, pg: Pagina, peso: number) => {
    const k = norm(c.nome)
    let o = cand.get(k)
    if (!o) {
      o = { nome: c.nome, n: 0, pags: new Set(), pg, abr: '' }
      cand.set(k, o)
    }
    const ch = chave(pg)
    if (!o.pags.has(ch)) {
      o.pags.add(ch)
      o.n += peso + (daFicha.has(ch) ? 1 : 0)
    }
    if (c.abr && !o.abr) o.abr = c.abr
  }
  for (const pg of pgs) {
    const ls = pg.t.split('\n')
    for (let i = 0; i < ls.length; i++) {
      const r = listaDaLinha(ls, i, gs, ign)
      if (r) r.itens.forEach((c) => soma(c, pg, r.peso + (r.peso === 1 && c.abr ? 1 : 0)))
    }
  }
  return cand
}

function siglas(pgs: Pagina[]): { nomes: Map<string, number>; siglas: string[] } {
  const nomes = new Map<string, number>()
  const conta = new Map<string, number>()
  const re = /([A-ZÀ-Ý][a-zà-ÿ]+(?: [a-zà-ÿ]+)?(?: [A-ZÀ-Ý][a-zà-ÿ]+)?)\s\(([A-ZÀ-Ý][a-zà-ÿ]{1,3}|[A-Z]{2,4})\)/g
  for (const pg of pgs) {
    for (const m of pg.t.matchAll(re)) {
      const nome = norm(m[1])
      nomes.set(nome, (nomes.get(nome) ?? 0) + 1)
      const s = m[2] ?? ''
      conta.set(s, (conta.get(s) ?? 0) + 1)
    }
  }
  return { nomes, siglas: [...conta.entries()].filter(([, n]) => n >= MIN_PAGINAS).map(([s]) => s) }
}

/* ---------- A ROLAGEM QUE OS LIVROS MAIS USAM ---------- */

const FORMULA_DO_DADO: Record<string, string> = {
  '20': '1d20+{v}',
  '100': '1d100',
  '10': '{v}d10',
  '12': '1d12+{v}',
  '8': '1d8+{v}',
  '4': '1d4+{v}',
}

function formulaDoD6(combos: Map<string, number>): string {
  const d2 = combos.get('2d6') ?? 0
  const d3 = combos.get('3d6') ?? 0
  const d1 = combos.get('1d6') ?? 0
  if (d2 < d3) return '3d6'
  return d2 > d1 ? '2d6+{v}' : '{v}d6'
}

function formula(pgs: Pagina[]): { formula: string; dica: string } {
  const dados = new Map<string, number>()
  const combos = new Map<string, number>()
  const re = /(^|[^a-z0-9])(\d{0,2})d(4|6|8|10|12|20|100|%)(?![a-z0-9])/gi
  for (const pg of pgs) {
    for (const m of pg.t.matchAll(re)) {
      const f = m[3] === '%' ? '100' : (m[3] ?? '')
      dados.set(f, (dados.get(f) ?? 0) + 1)
      const k = (m[2] || '1') + 'd' + f
      combos.set(k, (combos.get(k) ?? 0) + 1)
    }
  }
  const top = [...dados.entries()].sort((a, b) => b[1] - a[1])[0]
  if (!top)
    return {
      formula: formulaDaMesa(lojaApp.get().mesaBruta),
      dica: traduz('Os livros não trazem notação de dado; ficou a rolagem de agora.'),
    }
  const [d, n] = top
  const f = d === '6' ? formulaDoD6(combos) : (FORMULA_DO_DADO[d] ?? '1d' + d)
  return {
    formula: f,
    dica: traduz('O d{{d}} aparece {{n}} vezes nos livros. {v} vira o valor do campo; ajuste ao jeito do sistema.', {
      d,
      n,
    }),
  }
}

/* ---------- A LEITURA INTEIRA ---------- */

export type SecaoAchada = { sec: string; campos: CampoAchado[] }

export type Leitura = { secoes: SecaoAchada[]; formula: string; dica: string; paginas: number; livros: number }

function palavrasIgnoradas(b: TermosFicha): Set<string> {
  const ign = new Set(parte(b.ignorar, ';').map((x) => norm(x)))
  for (const g of b.grupos) {
    parte(g.termos, ';').forEach((c) => parte(c, '/').forEach((s) => ign.add(norm(s))))
    if (g.sec) ign.add(norm(g.sec))
  }
  return ign
}

function camposDaLista(l: ListaLida, dono: Map<string, { n: number; gi: number }>): CampoAchado[] {
  return [...l.cand.values()]
    .filter((o) => o.n >= 2 && dono.get(norm(o.nome))?.gi === l.gi)
    .sort((a, b) => b.n - a.n || compara(a.nome, b.nome))
    .slice(0, MAX_LISTA)
    .sort((a, b) => compara(a.nome, b.nome))
    .map((o) => {
      const n = o.pags.size
      return {
        rot: o.nome,
        tipo: l.g.tipo,
        n,
        onde: onde(o.pg) + (n > 1 ? ' ' + traduz('e mais {{n}}', { n: n - 1 }) : ''),
      }
    })
}

type ListaLida = { gi: number; cand: Map<string, Contado>; g: GrupoBusca }

function pontuaSiglas(ls: ListaLida[], sg: ReturnType<typeof siglas>): void {
  for (const l of ls) {
    for (const [k, o] of l.cand) {
      if (sg.nomes.has(k)) o.n += 1
      if (sg.siglas.some((s) => k.startsWith(norm(s)))) o.n += 2
    }
  }
}

function donosDasListas(ls: ListaLida[]): Map<string, { n: number; gi: number }> {
  const dono = new Map<string, { n: number; gi: number }>()
  for (const l of ls) {
    for (const [k, o] of l.cand) {
      const atual = dono.get(k)
      if (!atual || o.n > atual.n) dono.set(k, { n: o.n, gi: l.gi })
    }
  }
  return dono
}

export function analisa(ix: Indice): Leitura {
  const pgs = paginas(ix)
  const b = termosDaFicha()
  const ign = palavrasIgnoradas(b)
  const nomesFicha = parte(b.ficha, ';').map((x) => norm(x))
  const daFicha = new Set(
    pgs
      .filter((pg) => {
        const s = norm(pg.s)
        return nomesFicha.some((f) => pg.n.includes(f) || s.includes(f))
      })
      .map(chave),
  )
  const sg = siglas(pgs)
  const ls: ListaLida[] = []
  const secoes: SecaoAchada[] = b.grupos.map((g, gi) => {
    if (g.modo === 'lista') {
      ls.push({ gi, cand: listas(pgs, parte(g.termos, ';'), ign, daFicha), g })
      return { sec: g.sec || traduz('Geral'), campos: [] }
    }
    return { sec: g.sec || traduz('Geral'), campos: camposPorNome(pgs, g, daFicha) }
  })
  pontuaSiglas(ls, sg)
  const dono = donosDasListas(ls)
  for (const l of ls) {
    const s = secoes[l.gi]
    if (s) s.campos = camposDaLista(l, dono)
  }
  const livres = FICHA_PADRAO.filter((x) => x.tipo === 'area')
  if (livres.length)
    secoes.push({
      sec: traduz('Anotações'),
      campos: livres.map((x) => ({ rot: x.rot, tipo: x.tipo, n: 0, onde: '', sec: x.sec })),
    })
  const fr = formula(pgs)
  return {
    secoes: secoes.filter((s) => s.campos.length),
    formula: fr.formula,
    dica: fr.dica,
    paginas: pgs.length,
    livros: new Set(pgs.map((pg) => pg.d)).size,
  }
}
