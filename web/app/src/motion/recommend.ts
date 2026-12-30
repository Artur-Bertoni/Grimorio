import { t } from '@/shared/i18n/i18n'
import type { Intensidade } from '@/immersion/types'

export type Recomendacao = { nivel: Intensidade; motivos: string[] }

type Bateria = { level: number; charging: boolean }
type NavegadorRico = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean }
  getBattery?: () => Promise<Bateria>
}

const ORDEM: Intensidade[] = ['desligado', 'minimo', 'equilibrado', 'epico']
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|microsoft basic|software/i

function placaDeVideo(): { webgl2: boolean; software: boolean } {
  try {
    const cv = document.createElement('canvas')
    const gl = cv.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) return { webgl2: false, software: false }
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const nome = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return { webgl2: true, software: SOFTWARE.test(nome) }
  } catch {
    return { webgl2: false, software: false }
  }
}

async function bateriaFraca(n: NavegadorRico): Promise<boolean> {
  try {
    const b = await n.getBattery?.()
    return !!b && !b.charging && b.level < 0.2
  } catch {
    return false
  }
}

function desce(i: Intensidade): Intensidade {
  return ORDEM[Math.max(1, ORDEM.indexOf(i) - 1)] ?? 'minimo'
}

export async function recomendaIntensidade(): Promise<Recomendacao> {
  const n = navigator as NavegadorRico
  const motivos: string[] = []
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return { nivel: 'minimo', motivos: [t('o aparelho pede menos movimento')] }
  }
  const nucleos = n.hardwareConcurrency || 2
  const memoria = n.deviceMemory
  const gpu = placaDeVideo()
  motivos.push(t('{{nucleos}} núcleos', { nucleos }))
  if (memoria) motivos.push(t('{{x}} de memória', { x: memoria >= 8 ? t('8 GB ou mais') : memoria + ' GB' }))
  let nivel: Intensidade
  if (!gpu.webgl2 || gpu.software) {
    motivos.push(t('sem aceleração de vídeo'))
    nivel = 'minimo'
  } else {
    motivos.push(t('com aceleração de vídeo'))
    const mem = memoria ?? 8
    if (nucleos >= 8 && mem >= 8) nivel = 'epico'
    else if (nucleos >= 4 && mem >= 4) nivel = 'equilibrado'
    else nivel = 'minimo'
  }
  const telaGrande = screen.width * screen.height * devicePixelRatio ** 2 > 3840 * 2160
  if (telaGrande && nivel === 'epico' && nucleos < 12) {
    motivos.push(t('tela muito grande'))
    nivel = 'equilibrado'
  }
  if (n.connection?.saveData) {
    motivos.push(t('economia de dados ligada'))
    nivel = desce(nivel)
  }
  if (await bateriaFraca(n)) {
    motivos.push(t('bateria fraca'))
    nivel = desce(nivel)
  }
  return { nivel, motivos }
}
