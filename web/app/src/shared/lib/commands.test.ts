import { describe, expect, it } from 'vitest'
import {
  comandosDe,
  filtraComandos,
  formulaDaBusca,
  notaDoComando,
  registraComandos,
  type Comando,
  type ContextoComando,
} from './commands'

const nada = () => undefined

function cmd(id: string, rotulo: string, o: Partial<Comando> = {}): Comando {
  return { id, rotulo, grupo: 'acao', faz: nada, ...o }
}

const LISTA: Comando[] = [
  cmd('d20', 'Rolar d20', { termos: ['dado', 'rolagem'], sugerido: true, peso: 3 }),
  cmd('d6', 'Rolar d6', { termos: ['dado', 'rolagem'] }),
  cmd('tema', 'Trocar o tema', { termos: ['aparencia', 'cores'] }),
  cmd('elenco', 'Elenco', { grupo: 'tela', termos: ['ir', 'aba'] }),
  cmd('vocab', 'Configurações › Vocabulário', { grupo: 'tela', termos: ['configuracoes', 'termos'] }),
  cmd('aparencia', 'Configurações › Aparência', { grupo: 'tela', termos: ['configuracoes', 'tema'] }),
  cmd('sessao', 'Nova sessão', { termos: ['criar'] }),
]

const ids = (l: Comando[]) => l.map((c) => c.id)

describe('notaDoComando', () => {
  it('começo do rótulo vale mais que palavra do meio', () => {
    const c = cmd('x', 'Rolar d20')
    expect(notaDoComando(c, 'rol')).toBe(100)
    expect(notaDoComando(c, 'd2')).toBeGreaterThan(0)
    expect(notaDoComando(c, 'd2')).toBeLessThan(100)
  })

  it('ignora acento e caixa', () => {
    expect(notaDoComando(cmd('x', 'Configurações › Aparência'), 'APARENCIA')).toBeGreaterThan(0)
    expect(notaDoComando(cmd('x', 'Nova sessão'), 'sessao')).toBeGreaterThan(0)
  })

  it('o rótulo vale mais que o termo', () => {
    const noRotulo = notaDoComando(cmd('x', 'Trocar o tema'), 'tema')
    const noTermo = notaDoComando(cmd('x', 'Configurações › Aparência', { termos: ['tema'] }), 'tema')
    expect(noRotulo).toBeGreaterThan(noTermo)
    expect(noTermo).toBeGreaterThan(0)
  })

  it('cada pedaço da busca precisa casar', () => {
    const c = cmd('x', 'Abrir a sessão da vez', { termos: ['proxima'] })
    expect(notaDoComando(c, 'abrir sessao')).toBeGreaterThan(0)
    expect(notaDoComando(c, 'abrir mapa')).toBe(0)
  })

  it('palavras miúdas não atrapalham', () => {
    expect(notaDoComando(cmd('x', 'Mostrar aos jogadores'), 'mostrar para os jogadores')).toBeGreaterThan(0)
  })

  it('trecho no meio da palavra só a partir de 3 letras', () => {
    const c = cmd('x', 'Vocabulário')
    expect(notaDoComando(c, 'ab')).toBe(0)
    expect(notaDoComando(c, 'bul')).toBeGreaterThan(0)
  })

  it('busca vazia não casa', () => {
    expect(notaDoComando(cmd('x', 'Elenco'), '   ')).toBe(0)
  })
})

describe('filtraComandos', () => {
  it('sem busca, só os sugeridos', () => {
    expect(ids(filtraComandos(LISTA, ''))).toEqual(['d20'])
  })

  it('ordena pela nota', () => {
    expect(ids(filtraComandos(LISTA, 'tema'))).toEqual(['tema', 'aparencia'])
  })

  it('na mesma nota, ação antes de tela e o peso decide', () => {
    expect(ids(filtraComandos(LISTA, 'dado'))).toEqual(['d20', 'd6'])
    const l = [cmd('t', 'Dados', { grupo: 'tela' }), cmd('a', 'Dados')]
    expect(ids(filtraComandos(l, 'dad'))).toEqual(['a', 't'])
  })

  it('o rótulo mais curto vem antes', () => {
    const l = [cmd('b', 'Rolar d100'), cmd('a', 'Rolar d10')]
    expect(ids(filtraComandos(l, 'rolar d10'))).toEqual(['a', 'b'])
  })

  it('respeita o máximo', () => {
    expect(filtraComandos(LISTA, 'configuracoes', 1)).toHaveLength(1)
  })

  it('nada casa, nada volta', () => {
    expect(filtraComandos(LISTA, 'zzz')).toEqual([])
  })
})

describe('registro', () => {
  const ctx: ContextoComando = { cid: 1, mestre: true, admin: false }

  it('junta as fontes, sem repetir id, e solta ao sair', () => {
    const a = registraComandos(() => [cmd('um', 'Um'), cmd('dois', 'Dois')])
    const b = registraComandos((c) => (c.mestre ? [cmd('dois', 'Outro dois'), cmd('tres', 'Três')] : []))
    expect(ids(comandosDe(ctx))).toEqual(['um', 'dois', 'tres'])
    expect(ids(comandosDe({ ...ctx, mestre: false }))).toEqual(['um', 'dois'])
    a()
    b()
    expect(comandosDe(ctx)).toEqual([])
  })

  it('a fonte recebe a busca', () => {
    const solta = registraComandos((_, q) => (q ? [cmd('q', 'Rolar ' + q)] : []))
    expect(comandosDe(ctx, '')).toEqual([])
    expect(comandosDe(ctx, '2d6')[0]?.rotulo).toBe('Rolar 2d6')
    solta()
  })
})

describe('formulaDaBusca', () => {
  it('reconhece rolagens escritas', () => {
    expect(formulaDaBusca('2d6+3')).toBe('2d6+3')
    expect(formulaDaBusca(' 2D20kh1 ')).toBe('2d20kh1')
    expect(formulaDaBusca('4d6 dl1')).toBe('4d6dl1')
    expect(formulaDaBusca('d20')).toBe('d20')
    expect(formulaDaBusca('1d8+1d6-2')).toBe('1d8+1d6-2')
  })

  it('recusa o que não é rolagem', () => {
    expect(formulaDaBusca('dado')).toBeNull()
    expect(formulaDaBusca('d')).toBeNull()
    expect(formulaDaBusca('20')).toBeNull()
    expect(formulaDaBusca('2d6+')).toBeNull()
  })
})
