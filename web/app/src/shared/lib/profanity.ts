import { lerLocal } from '@/shared/state/store'

/* ---------- PALAVRAS COBERTAS ---------- */

export const CHAVE_OFENSAS = 'grim_ofensas'

const RAIZES = [
  'arrombad[oa]s?',
  'babacas?',
  'bast[ao]rd[oa]s?',
  'bich(?:inha|ona)s?',
  'boiolas?',
  'bo(?:sta|st[ií]nha)s?',
  'boquetes?',
  'bucetas?',
  'cace?tes?',
  'cagad?[oa]s?',
  'caralh(?:o|os|inho|ada)',
  'corn[oa]s?',
  'cret[ií]n[oa]s?',
  'cu(?:z[aã]o|z[oõ]es|zinho)?',
  'd[eé]beis',
  'd[eé]bil',
  'desgra[cç]ad[oa]s?',
  'est[uú]pid[oa]s?',
  'escrot[oa]s?',
  'fdp',
  'fod(?:a|as|er|eu|ido|ida|ase|asse|endo)',
  'foda-se',
  'filh[oa] da puta',
  'idiotas?',
  'imbeci(?:l|s)',
  'macac[oa]s? (?:imund[oa]|fedid[oa])s?',
  'merd(?:a|as|inha)',
  'mongol(?:oide|oides)?',
  'ot[aá]ri[oa]s?',
  'piranhas?',
  'pirocas?',
  'porra',
  'pqp',
  'punhet(?:a|as|eiro|eiros)',
  'put(?:a|as|o|os|inha|ona|aria)',
  'retardad[oa]s?',
  'sapat[aã]o',
  'traveco?s?',
  'trouxas?',
  'vadi[oa]s?',
  'vagabund[oa]s?',
  'vai tomar no cu',
  'viad(?:o|os|inho|agem)',
  'vsf',
  'vtnc',
  'xoxotas?',
  'xota',
  'asshole?s?',
  'bitch(?:es)?',
  'bullshit',
  'cunts?',
  'dickheads?',
  'fagg?ots?',
  'fuck(?:er|ers|ing|ed|s)?',
  'motherfuckers?',
  'niggers?',
  'shit(?:s|ty)?',
  'sluts?',
  'whores?',
  'cabr[oó]n(?:es)?',
  'gilipollas',
  'mierda',
  'pendej[oa]s?',
  'coño',
]

const OFENSAS = new RegExp('(?<![\\p{L}\\p{N}])(?:' + RAIZES.join('|') + ')(?![\\p{L}\\p{N}])', 'giu')

function asteriscos(s: string): string {
  return s
    .split(' ')
    .map((p) => {
      const l = Array.from(p)
      return l.length < 2 ? p : l[0] + '*'.repeat(l.length - 1)
    })
    .join(' ')
}

export function cobreOfensas(texto: string): string {
  return texto.replace(OFENSAS, asteriscos)
}

export function cobrindoOfensas(): boolean {
  return lerLocal(CHAVE_OFENSAS) === '1'
}
