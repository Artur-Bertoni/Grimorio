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
import './styles/empty.css'
import './styles/app.css'
import './styles/social.css'
import './styles/profile.css'
import './styles/motion.css'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { iniciaNavegacao } from './shared/navigation/navigation'
import { ligaEventosDaPagina } from './app/page-events'
import { carregaSessao, naVitrine } from './shared/state/state'
import { seguirIr } from './shared/navigation/go-to'
import { aoFaltarEspaco } from './shared/lib/api'
import { acordouNoLogin, avisaQueAcordou } from './shared/state/wakeup'
import { atalho } from './shared/lib/shortcuts'
import { emCampoDeTexto } from './shared/layers/focus'
import { aviso, tiraAviso, ultimaAcao } from './shared/layers/layers'
import { iniciaTrilhaDoMundo } from './features/soundtrack/player'
import { ligaInstalacao } from './features/install/install'
import { avisoArmazenamento } from './features/support/storage-full'
import { iniciaImersao, ligaAmbiente } from './immersion'
import { iniciaNivel } from './motion/level'
import { abreConviteDoLink } from './features/campaigns/discover-window'
import { iniciaIdioma, vesteAPagina } from './shared/i18n/i18n'
import { aplicarTema, temaAtivo } from './theme/apply'
import { preparaSorteio } from './theme/draw'

const falta = iniciaIdioma()
if (falta) await falta
vesteAPagina()

iniciaNivel()
iniciaImersao()
iniciaTrilhaDoMundo()
ligaInstalacao()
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
preparaSorteio()

function tomaDestino(): void {
  try {
    const ir = sessionStorage.getItem('grim_ir') ?? ''
    sessionStorage.removeItem('grim_ir')
    if (ir.startsWith('#/')) history.replaceState(history.state, '', ir)
  } catch {
    return
  }
}

if (!naVitrine()) tomaDestino()
const IR_NA_PARTIDA = location.hash

iniciaNavegacao(null)

const raiz = document.getElementById('raiz')
const SAINDO = 'GRIM_SAINDO' in globalThis
if (raiz && !SAINDO) {
  const r = createRoot(raiz)
  flushSync(() => r.render(<App />))
  ligaAmbiente()
}

async function partida(): Promise<void> {
  const { convite, aviso: msg } = await carregaSessao()
  seguirIr(IR_NA_PARTIDA)
  addEventListener('hashchange', () => seguirIr())
  if (convite) {
    const erro = await abreConviteDoLink(convite)
    if (erro) aviso(erro, 'erro')
  }
  if (msg) aviso(msg)
  if (acordouNoLogin()) avisaQueAcordou()
}

if (!SAINDO) partida().catch(() => undefined) // NOSONAR
