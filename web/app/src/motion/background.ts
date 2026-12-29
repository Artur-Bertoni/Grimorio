import { gravarLocal, lerLocal } from '@/shared/state/store'

const CHAVE = 'grim_pausa_fundo'

export function pausaEmSegundoPlano(): boolean {
  return lerLocal(CHAVE) === '1'
}

export function escolhePausaEmSegundoPlano(ligado: boolean): void {
  gravarLocal(CHAVE, ligado ? '1' : '')
}
