import './styles/tokens.css'
import './styles/base.css'
import './styles/session.css'
import './styles/windows.css'
import './styles/pages.css'
import './styles/board.css'
import './styles/map.css'
import './styles/controls.css'
import './styles/skin.css'
import './styles/styles.css'
import './styles/immersion.css'
import './styles/moments.css'
import './styles/world.css'
import './styles/app.css'
import './styles/motion.css'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { iniciaNavegacao, navega } from './app/navigation'
import { ligaEventosDaPagina } from './app/page-events'
import { carregaSessao, lojaApp } from './core/state'
import { aoFaltarEspaco } from './core/api'
import { acordouNoLogin, avisaQueAcordou } from './core/wakeup'
import { atalho } from './core/shortcuts'
import { emCampoDeTexto } from './layers/focus'
import { aviso, tiraAviso, ultimaAcao } from './layers/layers'
import { iniciaTrilhaDoMundo } from './core/player'
import { avisoArmazenamento } from './layers/storage-full'
import { iniciaImersao, ligaAmbiente } from './immersion'
import { iniciaNivel } from './motion/level'
import { rotaDeEntrada } from './screens/CampaignList'
import { aplicarTema, temaAtivo } from './theme/apply'

iniciaNivel()
iniciaImersao()
iniciaTrilhaDoMundo()
ligaEventosDaPagina()
aoFaltarEspaco(avisoArmazenamento)
atalho({
  tecla: 'z',
  ctrl: true,
  quando: (e) => !!ultimaAcao() && !emCampoDeTexto(e.target),
  faz: () => {
    const a = ultimaAcao()
    if (!a?.acao) return
    tiraAviso(a.id)
    a.acao.faz()
  },
})
aplicarTema(temaAtivo(null, ''), true)
iniciaNavegacao(null)

const raiz = document.getElementById('raiz')
if (raiz) {
  const r = createRoot(raiz)
  flushSync(() => r.render(<App />))
  ligaAmbiente()
}

async function partida(): Promise<void> {
  const { convidou, aviso: msg } = await carregaSessao()
  if (convidou !== null) {
    const c = lojaApp.get().campanhas.find((x) => x.id === convidou)
    navega(rotaDeEntrada(c ?? { id: convidou, papel: 'JOGADOR' }), { substitui: true })
  }
  if (msg) aviso(msg)
  if (acordouNoLogin()) avisaQueAcordou()
}

partida().catch(() => undefined) // NOSONAR
