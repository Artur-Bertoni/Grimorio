import { abreInstalar } from '@/features/install/install-window'
export function Sobre() {
  return (
    <>
      <p className="lead" data-monta>
        Um painel de mesa de RPG grátis, sem anúncios e para qualquer sistema.
      </p>
      <div className="fld mt-4" data-monta>
        <span className="flb">Apoie o Grimório</span>
        <p className="sm muted">
          Um Pix de qualquer valor ou um apoio mensal ajuda a manter o Grimório no ar e grátis para todas as mesas.
        </p>
        <div className="addrow">
          <a className="btn m" href="/sobre#apoie" target="_blank" rel="noopener">
            Apoiar o Grimório
          </a>
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Instalar o app</span>
        <p className="sm muted">
          Abra o Grimório direto da tela inicial do celular ou da barra de tarefas do computador.
        </p>
        <div className="addrow">
          <button type="button" className="btn sec m" id="sbInstalar" onClick={(e) => abreInstalar(e.currentTarget)}>
            Como instalar
          </button>
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Guias para mestres</span>
        <p className="sm muted">
          Dicas para preparar sessões e organizar a campanha.{' '}
          <a className="dourado" href="/guias/" target="_blank" rel="noopener">
            Ler os guias
          </a>
        </p>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">O site</span>
        <p className="sm muted">
          <a className="dourado" href="/inicio">
            Página inicial
          </a>
          {' · '}
          <a className="dourado" href="/novidades" target="_blank" rel="noopener">
            Novidades
          </a>
          {' · '}
          <a className="dourado" href="/sobre" target="_blank" rel="noopener">
            Sobre o projeto
          </a>
          {' · '}
          <a className="dourado" href="/privacidade" target="_blank" rel="noopener">
            Política de privacidade
          </a>
          {' · '}
          <a className="dourado" href="/termos" target="_blank" rel="noopener">
            Termos de uso
          </a>
        </p>
      </div>
    </>
  )
}
