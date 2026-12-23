import { janela } from './layers'

type EscolhaCopia = 'recupera' | 'descarta' | 'depois'

export function perguntaCopia(em: number, mudouDepois: boolean): Promise<EscolhaCopia> {
  return new Promise((fim) => {
    let feito = false
    const responde = (v: EscolhaCopia) => {
      if (feito) return
      feito = true
      fim(v)
    }
    const quando = new Date(em).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
    const j = janela(
      'Mudanças não salvas',
      () => (
        <>
          <p className="lead confirmatx">
            As mudanças que você fez nesta campanha em {quando} não chegaram a ser salvas. Elas ficaram guardadas neste
            aparelho.
          </p>
          {mudouDepois && (
            <p className="sm muted">A campanha mudou depois disso. Recuperar troca a versão de agora por esta.</p>
          )}
          <div className="formft">
            <button
              type="button"
              className="btn sec"
              data-descarta
              onClick={() => {
                responde('descarta')
                j.fechar()
              }}
            >
              Descartar
            </button>
            <span className="esp" />
            <button
              type="button"
              className="btn"
              data-recupera
              onClick={() => {
                responde('recupera')
                j.fechar()
              }}
            >
              Recuperar
            </button>
          </div>
        </>
      ),
      { alerta: true, classe: 'confirma', foco: '[data-recupera]', aoFechar: () => responde('depois') },
    )
  })
}
