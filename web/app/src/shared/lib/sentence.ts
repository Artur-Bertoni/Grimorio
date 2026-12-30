/* ---------- TODA FRASE COMECA EM MAIUSCULA ---------- */

export const comMaiuscula = (s: string): string => s.replace(/^\p{Ll}/u, (c) => c.toLocaleUpperCase())
