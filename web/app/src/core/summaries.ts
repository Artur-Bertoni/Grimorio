export type ResumoPedido = { n: number; titulo: string; data: string; texto: string }

let pendente: ResumoPedido | null = null

export function pedeResumo(r: ResumoPedido): void {
  pendente = r
}

export function tomaResumo(): ResumoPedido | null {
  const r = pendente
  pendente = null
  return r
}
