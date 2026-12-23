export function ErroAoCarregar({ texto, tentar }: Readonly<{ texto: string; tentar: () => void }>) {
  return (
    <div className="errocarga" role="alert" data-monta>
      <p className="m0">{texto}</p>
      <button type="button" className="btn sec m" onClick={tentar}>
        Tentar de novo
      </button>
    </div>
  )
}
