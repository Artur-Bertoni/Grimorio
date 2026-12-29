type Marca = { n: number | null; em: number; vivo?: boolean; abre?: (origem: Element | null) => Promise<void> }

const g = globalThis as { GRIM_AMIGOS?: Marca }
g.GRIM_AMIGOS ??= { n: null, em: 0 }
g.GRIM_AMIGOS.abre = async (origem) => {
  const m = await import('./site-panel')
  m.abre(origem)
}
