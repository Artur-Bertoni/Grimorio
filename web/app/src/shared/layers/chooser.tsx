import { janela } from './layers'

type Escolha = { id: string | number; nome: string; sub?: string; img?: string }

export function escolheDaLista(
  titulo: string,
  itens: Escolha[],
  vazio: string,
  origem?: Element | null,
): Promise<string | null> {
  return new Promise((fim) => {
    let escolhido: string | null = null
    const j = janela(
      titulo,
      () =>
        itens.length ? (
          <ul className="mpescolha">
            {itens.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  className="mpnome"
                  data-mp-pega={x.id}
                  onClick={() => {
                    escolhido = String(x.id)
                    j.fechar()
                  }}
                >
                  {x.img ? (
                    <img className="mpava" src={x.img} alt="" loading="lazy" />
                  ) : (
                    <span className="mpava" aria-hidden="true" />
                  )}
                  <span className="cresce">
                    {x.nome}
                    {x.sub && <span className="muted sm"> · {x.sub}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">{vazio}</p>
        ),
      { origem, aoFechar: () => fim(escolhido) },
    )
  })
}
